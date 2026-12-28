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
async function comics(file){
 const {entries}=await zip(file)
 const pages=[...entries.keys()].filter(k=>!/(^|\/)(__MACOSX|\.)/.test(k)&&/\.(png|jpe?g|gif|webp|avif)$/i.test(k)).sort(new Intl.Collator('en',{numeric:true}).compare)
 if(!pages.length)throw Error('No comic pages found.')
 return {count:pages.length,load:i=>entries.get(pages[i])()}
}
window.prepareArchive=async file=>{
 if(/\.epub$/i.test(file.name))return epub(file)
 const comic=await comics(file)
 const preview=await createImageBitmap(await comic.load(0));preview.close()
 return Object.assign(new Blob([]),{visual:true})
}
window.pickBooks=(button,done)=>collectionFiles.pick('.txt,.pdf,.epub,.cbz,.zip',async files=>{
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
   }else blob=await (await comics(file)).load(0)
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
window.pageReader=async (book,host)=>{
 const file=await collectionFiles.access('pdf:'+book.id)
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
 dialog.setAttribute('aria-label',book.name)
 dialog.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#151411;color:#eddcc2;font:16px Georgia'
 dialog.innerHTML='<div style="height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto"><header style="display:flex;gap:16px;align-items:center;padding:12px"><button>← Library</button><i style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;text-align:center"></i><button>Fit width</button></header><div style="overflow:auto;display:flex"><img alt="" style="margin:auto;max-width:100%;max-height:100%;object-fit:contain"></div><footer style="display:flex;align-items:center;justify-content:center;gap:16px;padding:12px 10px max(12px,env(safe-area-inset-bottom))"><button aria-label="Previous page">←</button><input aria-label="Page" type="range" min="1" style="accent-color:#d49d74;width:min(40vw,380px)"><output></output><button aria-label="Next page">→</button></footer></div>'
 const buttons=dialog.querySelectorAll('button'),[close,fit,prev,next]=buttons,img=dialog.querySelector('img'),range=dialog.querySelector('input'),out=dialog.querySelector('output')
 for(const b of buttons)b.style.cssText='font:italic 17px Georgia;color:inherit;background:none;border:none;cursor:pointer;padding:8px'
 dialog.querySelector('i').textContent=book.name
 range.max=doc.count
 const key='cntknw.page.'+book.id
 let pos=-1,url,wide=false,serial=0
 async function turn(i){
  if(i<0||i>=doc.count||i===pos)return
  const seq=++serial;img.style.visibility='hidden'
  pos=i;dialog.pageIndex=i;range.value=i+1;out.textContent=(i+1)+' / '+doc.count
  prev.disabled=i===0;next.disabled=i===doc.count-1
  try{
   const blob=await doc.load(i)
   if(seq!==serial)return
   URL.revokeObjectURL(url);img.alt='';img.src=url=URL.createObjectURL(blob);img.onload=()=>{if(seq!==serial)return;img.style.visibility='visible';img.alt='Page '+(i+1)}
   img.parentElement.scrollTop=0;localStorage.setItem(key,i)
  }catch{if(seq===serial){img.style.visibility='visible';img.removeAttribute('src');img.alt='Could not open this page.'}}
 }
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>{serial++;URL.revokeObjectURL(url);job?.destroy();dialog.remove()}
 fit.onclick=()=>{wide=!wide;fit.textContent=wide?'Fit page':'Fit width';img.style.width=wide?'100%':'auto';img.style.maxHeight=wide?'none':'100%'}
 prev.onclick=()=>turn(pos-1);next.onclick=()=>turn(pos+1)
 img.onerror=()=>{img.style.visibility='visible';img.alt='Could not open this page.'}
 range.onchange=()=>turn(Number(range.value)-1)
 dialog.onkeydown=e=>{if(e.target!==range&&['ArrowLeft','ArrowRight'].includes(e.key)){e.stopPropagation();e.preventDefault();turn(pos+(e.key==='ArrowLeft'?-1:1))}}
 let start
 dialog.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null
 dialog.ontouchend=e=>{if(!start||e.target===range)return;const t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>Math.max(50,2*Math.abs(t.clientY-start.clientY)))turn(pos+(dx<0?1:-1))}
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
 turn(Math.min(doc.count-1,Number(localStorage.getItem(key))||0))
}
})()
