// Local-only imports. Never insert ebook markup into the live document.
(()=>{
const decoder=new TextDecoder()
function clean(raw){
 const lines=raw.replace(/^\ufeff/,'').replace(/\r\n?|\u2028/g,'\n').replace(/\u2029|\f/g,'\n\n').replace(/[\u00ad\u200b]/g,'').split('\n')
 const output=[]
 let previous=''
 for(const row of lines){
  const s=row.trim().replace(/[ \t\u00a0]+/g,' ')
  if(!s){previous='';continue}
  const heading=/^(chapter|part|book|section|volume)\s+(?:[\divxlc]+\b|one\b|two\b|three\b)/i
  const separate=!previous||heading.test(s)||heading.test(previous)||/^\s{2,}|^\t/.test(row)||/^(?:[•*–—-] |\d+[.)] |[“"‘])/.test(s)
  const hyphen=/\p{L}-$/u.test(previous)&&/^\p{Ll}/u.test(s)
  if(!separate&&(hyphen||previous.length>=48&&!/[.!?…”":]$/u.test(previous))){
   output[output.length-1]=(hyphen?output.at(-1).slice(0,-1):output.at(-1)+' ')+s
  }else output.push(s)
  previous=s
 }
 return output.join('\n\n')
}
window.cleanBookText=clean
window.decodeText=async file=>{
 const b=new Uint8Array(await file.arrayBuffer())
 let enc=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':'utf-8'
 try{return new TextDecoder(enc,{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}
}
async function zip(file){
 const tail=await file.slice(Math.max(0,file.size-65557)).arrayBuffer(),v=new DataView(tail)
 let i=v.byteLength-22
 while(i>=0&&v.getUint32(i,true)!==0x06054b50)i--
 if(i<0)throw Error('This archive could not be opened.')
 const count=v.getUint16(i+10,true),offset=v.getUint32(i+16,true),size=v.getUint32(i+12,true)
 if(count>10000||size>8000000||offset+size>file.size)throw Error('Archive is too large.')
 const dir=new DataView(await file.slice(offset,offset+size).arrayBuffer()),entries=new Map()
 let p=0,total=0
 for(let j=0;j<count;j++){
  if(dir.getUint32(p,true)!==0x02014b50)throw Error('Invalid archive directory.')
  const u=k=>dir.getUint16(p+k,true),n=k=>dir.getUint32(p+k,true)
  const name=decoder.decode(new Uint8Array(dir.buffer,p+46,u(28))).replaceAll('\\','/')
  const start=n(42),len=n(20),plain=n(24),method=u(10),locked=u(8)&1
  p+=46+u(28)+u(30)+u(32)
  entries.set(name,async()=>{
   if(locked||![0,8].includes(method))throw Error('Choose an unlocked EPUB or CBZ.')
   if(plain>48000000||start+len>file.size)throw Error('Page is too large.')
   const header=new DataView(await file.slice(start,start+30).arrayBuffer())
   if(header.getUint32(0,true)!==0x04034b50)throw Error('Invalid page.')
   const from=start+30+header.getUint16(26,true)+header.getUint16(28,true)
   const src=file.slice(from,from+len)
   if(!method&&len===plain&&src.size===plain)return src
   if(!method)throw Error('Damaged archive.')
   const reader=src.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   let bytes=0,chunks=[]
   for(;;){
    const {value,done}=await reader.read()
    if(done)break
    bytes+=value.length
    if(bytes>plain){await reader.cancel();throw Error('Damaged page.')}
    chunks.push(value)
   }
   if(bytes!==plain)throw Error('Incomplete page.')
   return new Blob(chunks)
  })
 }
 async function xml(name){
  const load=entries.get(name)
  if(!load)throw Error('Missing EPUB section. Check the original file.')
  const page=await load()
  if((total+=page.size)>32000000)throw Error('Book text is too large.')
  const raw=(await page.text()).replace(/<!DOCTYPE[^>]*>/gi,'').replaceAll('&nbsp;','&#160;')
  if(/<!ENTITY/i.test(raw))throw Error('Unsupported XML.')
  const doc=new DOMParser().parseFromString(raw,'application/xml')
  if(doc.querySelector('parsererror'))throw Error('This EPUB contains unreadable markup.')
  return doc
 }
 return {entries,xml}
}
async function epub(file){
 const {xml}=await zip(file)
 const opf=(await xml('META-INF/container.xml')).querySelector('rootfile')?.getAttribute('full-path')
 const doc=await xml(opf),items=new Map([...doc.querySelectorAll('manifest item')].map(e=>[e.id,e.getAttribute('href')]))
 const paragraphs=[],chapters=[]
 for(const ref of doc.querySelectorAll('spine itemref')){
  const href=items.get(ref.getAttribute('idref'))
  if(!href)throw Error('Missing chapter.')
  const name=decodeURIComponent(new URL(href,'https://book.invalid/'+opf).pathname.slice(1))
  const chapter=await xml(name),body=chapter.querySelector('body')
  if(!body)continue
  body.querySelectorAll('style,script,svg,nav,head').forEach(el=>el.remove())
  const start=paragraphs.length
  const label=(body.querySelector('h1,h2,h3')?.textContent.trim()||chapter.querySelector('title')?.textContent.trim()||'').replace(/\s+/g,' ').replace(/[<>&]/g,'')
  for(const el of body.querySelectorAll('br'))el.replaceWith('\n\n')
  for(const el of body.querySelectorAll('p,div,section,li,h1,h2,h3,h4,h5,h6,blockquote,tr,pre')){el.before('\n\n');el.after('\n\n')}
  for(const t of body.textContent.split(/\n\s*\n/)){
   const line=t.replace(/\s+/g,' ').trim()
   if(line)paragraphs.push(line)
  }
  if(paragraphs.length>start)chapters.push([(label||'Section '+(chapters.length+1)).slice(0,100),start,start])
 }
 if(!paragraphs.length)throw Error('This EPUB has no readable text. For illustrated pages, use PDF or CBZ.')
 const blob=new Blob([paragraphs.join('\n\n')],{type:'text/plain'})
 blob.chapters=chapters
 return blob
}
async function rarComic(file){
 const worker=new Worker('/rar/reader.js',{type:'module'})
 const pending=new Map()
 let serial=0,closed=false
 function close(error=Error('Comic closed.')){
  closed=true;worker.terminate()
  for(const item of pending.values()){clearTimeout(item.timer);item.reject(error)}
  pending.clear()
 }
 function request(data){
  return new Promise((resolve,reject)=>{
   if(closed)return reject(Error('Reopen the comic.'))
   const id=++serial,timer=setTimeout(()=>close(Error('This comic took too long to open.')),60000)
   pending.set(id,{resolve,reject,timer})
   worker.postMessage({id,...data})
  })
 }
 worker.onerror=()=>close(Error('Could not load the CBR reader.'))
 worker.onmessage=({data:{id,value,error}})=>{
  const item=pending.get(id)
  if(!item)return
  clearTimeout(item.timer);pending.delete(id)
  if(error)close(Error(error))
  else item.resolve(value)
 }
 return {count:await request({file}),load:index=>request({index}),close}
}
async function comics(file){
 if(decoder.decode(await file.slice(0,4).arrayBuffer())==='Rar!')return rarComic(file)
 const {entries}=await zip(file)
 const pages=[...entries.keys()].filter(k=>!/(^|\/)(__MACOSX|\.)/.test(k)&&/\.(png|jpe?g|gif|webp|avif)$/i.test(k)).sort(new Intl.Collator('en',{numeric:true}).compare)
 if(!pages.length)throw Error('No comic pages found.')
 return {count:pages.length,load:i=>entries.get(pages[i])()}
}
window.prepareArchive=async file=>{
 if(/\.epub$/i.test(file.name))return epub(file)
 const comic=await comics(file)
 try{const preview=await createImageBitmap(await comic.load(0));preview.close()}finally{comic.close?.()}
 return Object.assign(new Blob([]),{visual:true})
}
window.pickBooks=(button,done)=>collectionFiles.pick('.txt,.pdf,.epub,.cbr,.cbz,.zip',async files=>{
 const label=[...button.childNodes]
 button.disabled=true
 const added=[]
 try{
  for(const file of files){
   button.textContent='Opening…'
   const prepared=await prepareBook(file,msg=>button.textContent=msg)
   const format=file.name.split('.').pop().toUpperCase()
   const id=-Date.now()-added.length
   await collectionFiles.access(id,prepared)
   if(format!=='TXT')await collectionFiles.access('pdf:'+id,file)
   added.push({id,format,pdf:format==='PDF',visual:!!prepared.visual,chapters:prepared.chapters,name:file.name.replace(/\.[^.]+$/,'').replace(/[<>&"']/g,'').slice(0,120)||'Untitled',size:file.size})
  }
 }finally{button.disabled=false;button.replaceChildren(...label);if(added.length)done(added)}
})
// Derive the jacket locally, including for books already in the library.
const jackets=new Map()
window.importJacket=id=>{
 if(jackets.has(id))return jackets.get(id)
 const image=(async()=>{
  const file=await collectionFiles.access('pdf:'+id)
  if(!file)return ''
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
   const pdf=await import('./pdf/pdf.js')
   pdf.GlobalWorkerOptions.workerSrc='/pdf/worker.js'
   const job=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false})
   try{
    const page=await (await job.promise).getPage(1)
    const size=page.getViewport({scale:1}),viewport=page.getViewport({scale:640/Math.max(size.width,size.height)})
    canvas.width=viewport.width;canvas.height=viewport.height
    await page.render({canvasContext:ctx,viewport}).promise
   }finally{await job.destroy()}
  }else{
   let blob
   if(/\.epub$/i.test(file.name)){
    const {entries,xml}=await zip(file)
    const opf=(await xml('META-INF/container.xml')).querySelector('rootfile')?.getAttribute('full-path')
    const doc=await xml(opf),ref=doc.querySelector('meta[name="cover"]')?.getAttribute('content')
    const item=doc.querySelector('item[properties~="cover-image"]')||[...doc.querySelectorAll('manifest item')].find(e=>e.id===ref)
    const href=item?.getAttribute('href')
    const name=href&&decodeURIComponent(new URL(href,'https://book.invalid/'+opf).pathname.slice(1))
    const load=entries.get(name)||entries.get([...entries.keys()].find(k=>/(^|\/)cover[^/]*\.(jpe?g|png|webp)$/i.test(k)))
    if(!load)return ''
    blob=await load()
   }else {const comic=await comics(file);try{blob=await comic.load(0)}finally{comic.close?.()}}
   const img=await createImageBitmap(blob)
   const scale=Math.min(1,640/Math.max(img.width,img.height))
   canvas.width=img.width*scale;canvas.height=img.height*scale
   ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
  }
  return canvas.toDataURL('image/jpeg',.87)
 })().catch(()=> '')
 jackets.set(id,image)
 return image
}
window.comicPage=async id=>{
 const [,book,index]=id.split(':')
 const file=await collectionFiles.access('pdf:'+book)
 if(!file)throw Error('Original comic not found.')
 const comic=await comics(file)
 try{return await comic.load(Number(index))}finally{comic.close?.()}
}
async function receiveComic(book){
 const {requestComic}=await import('/sync.js')
 const ui=document.createElement('dialog')
 let abort=new AbortController(),temporary=false
 ui.className='comicTransfer'
 ui.style.cssText='width:min(310px,76vw);padding:24px;background:#211e19;color:#eee0cb;border:1px solid #665748;font:16px/1.45 Georgia'
 ui.innerHTML='<strong></strong><p role="status">Looking for your other device…</p><progress style="width:100%;accent-color:#c99370"></progress><p>Keep CNTKNW open on both devices on the same Wi-Fi.</p><section><small>If direct connection fails, send private chunks through your account. They’re removed after download. This uses your shared free data allowance.</small><button style="display:block;font:inherit;color:#efcb98;background:none;border:0;padding:12px 0">Use temporary transfer</button></section><button style="background:none;color:inherit;font:inherit;border:0;padding:10px 0">Cancel</button>'
 ui.querySelector('strong').textContent=book.name
 const bar=ui.querySelector('progress')
 bar.max=book.size
 ui.lastElementChild.onclick=()=>ui.close()
 const relay=ui.querySelector('section button')
 relay.onclick=()=>{
  temporary=true;relay.parentElement.hidden=true
  ui.querySelector('p:nth-of-type(2)').textContent='Keep CNTKNW open and both screens awake.'
  abort.abort()
 }
 ui.onclose=()=>abort.abort()
 document.body.append(ui);ui.showModal()
 try{
  for(;;){
  const mode=temporary
  abort=new AbortController()
  try{return await requestComic(book,(bytes,message)=>{
   if(bytes>0)relay.parentElement.hidden=true
   if(message){ui.querySelector('[role=status]').textContent=message;return}
   bar.value=bytes
   ui.querySelector('[role=status]').textContent=bytes===book.size?'Saving on this device…':'Receiving comic · '+Math.floor(100*bytes/book.size)+'%'
  },abort.signal,mode)}catch(e){
   if(!ui.open||mode||bar.value>0&&!temporary)throw e
   if(!temporary){
    ui.querySelector('[role=status]').textContent=e.message
    await new Promise(resolve=>abort.signal.addEventListener('abort',resolve,{once:true}))
   }
   if(!ui.open)throw e
  }
  }
 }catch(e){
  if(abort.signal.aborted)throw Error('Transfer paused. Open the comic to resume.')
  if(e.name==='QuotaExceededError')throw Error('Free up space on this device and open the comic again.')
  throw e
 }finally{ui.close();ui.remove()}
}
// Native fullscreen is optional. The in-page layout works in browsers without it.
window.readingScreen=(root,button,change)=>{
 let active=false,owned=false
 const target=document.documentElement
 function paint(on){
  active=on
  root.classList.toggle('readingScreen',on)
  button.title=on?'Exit full screen':'Full screen'
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-pressed',String(on))
  change(on)
 }
 function leave(){
  if(!active)return
  paint(false)
  if(owned&&document.fullscreenElement===target)document.exitFullscreen().catch(()=>{})
  owned=false
 }
 function sync(){
  if(document.fullscreenElement===target&&active)owned=true
  else if(owned&&!document.fullscreenElement)leave()
 }
 function cancel(e){if(active){e.preventDefault();leave()}}
 root.addEventListener('cancel',cancel)
 document.addEventListener('fullscreenchange',sync)
 button.onclick=()=>{
  if(active)return leave()
  paint(true)
  if(!document.fullscreenElement&&document.fullscreenEnabled&&target.requestFullscreen){
   target.requestFullscreen({navigationUI:'hide'}).then(()=>{
    if(!active&&document.fullscreenElement===target)document.exitFullscreen().catch(()=>{})
   }).catch(()=>{})
  }
 }
 root.addEventListener('close',()=>{
  leave();document.removeEventListener('fullscreenchange',sync)
  root.removeEventListener('cancel',cancel)
 },{once:true})
 return leave
}
function comicGestures(dialog,viewport,img,fit,study,step){
 const full=document.createElement('button')
 full.style.cssText=fit.style.cssText
 full.title='Full screen';full.setAttribute('aria-label',full.title)
 full.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>'
 study.after(full)
 img.draggable=false
 const pointers=new Map()
 let zoom=1,x=0,y=0,origin,multi=false,tap,timer,wide=false
 const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
 function bounds(){
  const w=viewport.clientWidth,h=viewport.clientHeight
  const ratio=Math.min(w/img.naturalWidth,h/img.naturalHeight)
  return {w,h,width:img.naturalWidth*ratio,height:img.naturalHeight*ratio}
 }
 function paint(){
  if(!img.naturalWidth)return
  const {w,h,width,height}=bounds()
  x=clamp(x,Math.max(0,(width*zoom-w)/2))
  y=clamp(y,Math.max(0,(height*zoom-h)/2))
  img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')'
  fit.textContent=zoom>1?'Fit page':'Fit width'
  viewport.style.cursor=zoom>1?'grab':'default'
 }
 function reset(){
  clearTimeout(timer);tap=null
  x=y=0;zoom=1
  if(wide&&img.naturalWidth){
   const {w,h,width,height}=bounds()
   zoom=Math.max(1,w/width);y=(height*zoom-h)/2
   if(zoom===1)wide=false
  }
  paint()
 }
 const leave=readingScreen(dialog,full,()=>requestAnimationFrame(paint))
 const resize=new ResizeObserver(()=>wide?reset():paint())
 resize.observe(viewport)
 dialog.addEventListener('close',()=>{resize.disconnect();clearTimeout(timer)},{once:true})
 fit.onclick=()=>{wide=zoom===1;reset()}
 function point(e){
  const r=viewport.getBoundingClientRect()
  return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
 }
 function focus(a,b,scale){
  const next=Math.min(8,Math.max(1,scale))
  x=b.x-(a.x-x)*next/zoom;y=b.y-(a.y-y)*next/zoom
  zoom=next;wide=false;paint()
 }
 function pair(){
  const [a,b]=pointers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 viewport.onpointerdown=e=>{
  if(e.button!==0||!img.naturalWidth||pointers.size>=2)return
  viewport.setPointerCapture(e.pointerId)
  const p=point(e)
  pointers.set(e.pointerId,p)
  if(pointers.size===1){origin={...p,time:performance.now()};multi=false}
  else{multi=true;clearTimeout(timer);tap=null}
 }
 viewport.onpointermove=e=>{
  const prev=pointers.get(e.pointerId)
  if(!prev)return
  const p=point(e),before=pointers.size===2?pair():null
  pointers.set(e.pointerId,p)
  if(before){const after=pair();focus(before,after,zoom*after.d/before.d)}
  else if(zoom>1){x+=p.x-prev.x;y+=p.y-prev.y;paint()}
 }
 viewport.onpointercancel=viewport.onlostpointercapture=e=>{
  if(pointers.delete(e.pointerId))multi=true
 }
 viewport.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||multi)return
  const p=point(e),dx=p.x-origin.x,dy=p.y-origin.y,now=performance.now()
  if(zoom===1&&Math.abs(dx)>Math.max(42,1.5*Math.abs(dy)))return step(dx<0?1:-1)
  if(Math.hypot(dx,dy)>9||now-origin.time>400)return
  clearTimeout(timer)
  if(tap&&now-tap.time<320&&Math.hypot(p.x-tap.x,p.y-tap.y)<38){
   tap=null
   if(zoom>1){wide=false;reset()}else focus(p,{x:0,y:0},2.6)
  }else{
   tap={...p,time:now}
   if(dialog.classList.contains('readingScreen'))timer=setTimeout(leave,330)
  }
 }
 return reset
}
window.pageReader=async (book,host,link)=>{
 let file=await collectionFiles.access('pdf:'+book.id)
 if(!file&&book.size>=48*1024*1024&&/^(CBR|CBZ|ZIP)$/i.test(book.format)){
  file=await receiveComic(book);jackets.delete(book.id)
 }
 if(!file)throw Error('Original file not found.')
 let doc,job
 if(book.pdf){
  const pdf=await import('./pdf/pdf.js')
  pdf.GlobalWorkerOptions.workerSrc='/pdf/worker.js'
  job=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false})
  const source=await job.promise
  doc={count:source.numPages,async load(i){
   const page=await source.getPage(i+1),base=page.getViewport({scale:1})
   const viewport=page.getViewport({scale:Math.min(2400/base.height,3000/base.width)})
   const canvas=document.createElement('canvas')
   canvas.width=viewport.width;canvas.height=viewport.height
   try{
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    return await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
   }finally{page.cleanup();canvas.width=canvas.height=0}
  }}
 }else doc=await comics(file)
 const dialog=document.createElement(host?'div':'dialog')
 dialog.className='comicReader';dialog.setAttribute('aria-label',book.name)
 dialog.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#151411;color:#eddcc2;font:16px Georgia'
 dialog.innerHTML='<div style="height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto"><header style="display:flex;gap:16px;align-items:center;padding:12px"><button>← Library</button><i style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;text-align:center"></i><button>Fit width</button></header><div style="overflow:auto;display:flex"><img alt="" style="margin:auto;max-width:100%;max-height:100%;object-fit:contain"></div><footer style="display:flex;align-items:center;justify-content:center;gap:16px;padding:12px 10px max(12px,env(safe-area-inset-bottom))"><button aria-label="Previous page">←</button><input aria-label="Page" type="range" min="1" style="accent-color:#d49d74;width:min(40vw,380px)"><output></output><button aria-label="Next page">→</button></footer></div>'
 const buttons=dialog.querySelectorAll('button'),[close,fit,prev,next]=buttons,img=dialog.querySelector('img'),range=dialog.querySelector('input'),out=dialog.querySelector('output')
 for(const b of buttons)b.style.cssText='font:italic 17px Georgia;color:inherit;background:none;border:none;cursor:pointer;padding:8px'
 dialog.querySelector('i').textContent=book.name
 const layout=document.createElement('style')
 layout.textContent=`
 html:has(dialog.comicReader[open]){overflow:hidden}
 .comicReader{box-sizing:border-box;overscroll-behavior:contain}
 dialog.comicReader{height:100dvh!important;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)!important}
 .comicReader>div{grid-template-columns:minmax(0,1fr)}
 .comicReader>div>:is(header,footer){position:static!important;width:auto!important;height:auto!important;min-width:0;gap:6px!important;padding:4px 10px!important;background:none!important;box-sizing:border-box}
 dialog.comicReader>div>footer{padding-bottom:max(6px,env(safe-area-inset-bottom))!important}
 .comicReader>div>header i{min-width:0;font:italic 15px Georgia}
 .comicReader>div :is(header,footer) button{white-space:nowrap;min-height:44px;min-width:40px;font-size:15px!important;padding:6px!important}
 .comicReader button:disabled{opacity:.4}
 .comicReader footer output{white-space:nowrap;font:14px Georgia}
 .comicReader footer input{flex:1;min-width:24px;max-width:380px}
 .comicReader .sheetViewport{display:block!important;min-height:0;min-width:0;margin:0 12px;overscroll-behavior:contain}
 .comicReader .sheetViewport img{display:block;width:100%!important;height:100%!important;max-height:none!important;object-fit:contain}
 .comicReader[data-pan] .sheetViewport{overflow:hidden!important;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
 .comicReader[data-pan] .sheetViewport img{pointer-events:none;transform-origin:center}
 .comicReader.readingScreen>div>:is(header,footer){display:none!important}
 .comicReader.readingScreen>div{grid-template-rows:minmax(0,1fr)!important}
 .comicReader.readingScreen .sheetViewport{margin:0}
 dialog.comicReader.readingScreen{padding:0!important;background:#080808!important}
 .comicReader .sheetViewport.wide img{height:auto!important}
 `
 dialog.append(layout)
 const viewport=img.parentElement
 viewport.className='sheetViewport'
 const study=document.createElement('button')
 if(!book.pdf){
  study.textContent='Study';study.style.cssText=fit.style.cssText;fit.after(study)
  study.onclick=()=>{
   if(study.disabled||!url)return
   const frame=document.createElement('iframe')
   const name=book.name+' · Page '+(pos+1)
   frame.artwork={id:'comic:'+book.id+':'+pos,name,src:url,link}
   frame.title=name
   frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;z-index:10;background:#151411'
   frame.leaveStudy=()=>{
    frame.remove();link=null;study.focus()
    window.dispatchEvent(new Event('comicStudyClosed'))
   }
   frame.src=(matchMedia('(max-width: 900px)').matches?'/mobile/art-reader.html':'/Reader.html')+'?artStudy=1'
   dialog.append(frame)
  }
 }
 range.max=doc.count
 const key='cntknw.page.'+book.id
 let pos=-1,url,wide=false,serial=0
 async function turn(i){
  if(i<0||i>=doc.count||i===pos)return
  const seq=++serial;study.disabled=true;img.style.visibility='hidden'
  pos=i;dialog.pageIndex=i;range.value=i+1;out.textContent=(i+1)+' / '+doc.count
  prev.disabled=i===0;next.disabled=i===doc.count-1
  try{
   const blob=await doc.load(i)
   if(seq!==serial)return
   URL.revokeObjectURL(url)
   img.src=url=URL.createObjectURL(blob)
   await img.decode()
   if(seq!==serial)return
   img.style.visibility='visible';img.alt='Page '+(i+1)
   resetPage?.();viewport.scrollTop=0;localStorage.setItem(key,i)
   dialog.progress=Math.round(100*(i+1)/doc.count)
   dialog.dispatchEvent(new Event('pagechange'))
   study.disabled=false
   if(link){study.click();link=null}
  }catch{if(seq===serial){img.style.visibility='visible';img.removeAttribute('src');img.alt='Could not open this page.'}}
 }
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>{serial++;doc.close?.();URL.revokeObjectURL(url);job?.destroy();dialog.remove()}
 fit.onclick=()=>{wide=!wide;fit.textContent=wide?'Fit page':'Fit width';viewport.classList.toggle('wide',wide);viewport.scrollTop=0}
 prev.onclick=()=>turn(pos-1);next.onclick=()=>turn(pos+1)
 img.onerror=()=>{img.style.visibility='visible';img.alt='Could not open this page.'}
 range.onchange=()=>turn(Number(range.value)-1)
 dialog.onkeydown=e=>{if(e.target!==range&&['ArrowLeft','ArrowRight'].includes(e.key)){e.stopPropagation();e.preventDefault();turn(pos+(e.key==='ArrowLeft'?-1:1))}}
 let start,resetPage
 dialog.oncancel=e=>{const frame=dialog.querySelector('iframe');if(frame){e.preventDefault();frame.leaveStudy()}}
 if(!book.pdf){
  dialog.dataset.pan=''
  resetPage=comicGestures(dialog,viewport,img,fit,study,d=>turn(pos+d))
 }else{
 viewport.ontouchstart=e=>start=e.touches.length===1&&!(window.visualViewport?.scale>1)?e.touches[0]:null
 viewport.ontouchcancel=()=>start=null
 viewport.ontouchend=e=>{if(!start||e.target===range)return;const t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>Math.max(50,2*Math.abs(t.clientY-start.clientY)))turn(pos+(dx<0?1:-1))}
 }
 if(host){
  const folio=host.closest('dialog')
  if(!folio.open){job?.destroy();return}
  dialog.id='pdfPages'
  dialog.turn=turn
  const style=document.createElement('style')
  style.textContent='#folio:has(#pdfPages) .entry:has(.writeArea:empty) select+button,#paper:has(#pdfPages)>:not(#pdfPages),#folio:has(#pdfPages) :is(#transport,#tocOpen,#mark,#styleOpen,#voiceSwitch,#prev,#next){display:none!important}'
  dialog.append(style)
  Object.assign(dialog.style,{position:'absolute',zIndex:5,background:'var(--paper,#211f1b)',color:'inherit'})
  dialog.querySelector('header').style.cssText='display:flex;justify-content:space-between;align-items:center;padding:0 8px'
  dialog.querySelector('i').remove()
  dialog.querySelector('footer').style.cssText='display:flex;justify-content:center;align-items:center;gap:8px;padding:3px'
  range.style.cssText='flex:1;min-width:20px;max-width:340px;accent-color:#bf875c'
  close.textContent='Read as text'
  fit.style.marginLeft='auto'
  host.style.position='relative'
  const cleanup=()=>{dialog.onclose();dialog.remove();folio.removeEventListener('close',cleanup)}
  dialog.close=cleanup
  close.onclick=()=>{
   const k=pos+1
   cleanup()
   folio.pdfTextPage(k,doc.count)
  }
  folio.addEventListener('close',cleanup)
  host.append(dialog)
 }else{document.body.append(dialog);dialog.showModal()}
 turn(Math.min(doc.count-1,link?Number(link.split('/')[1].split(':')[2]):Number(localStorage.getItem(key))||0))
 return dialog
}
})()
