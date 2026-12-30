// PDF.js extracts text locally. Keep the source as a separate recoverable file.
window.prepareBook=async function(file,progress){
 if(/\.(epub|cbr|cbz|zip)$/i.test(file.name))return prepareArchive(file)
 const isPDF=/\.pdf$/i.test(file.name)
 if(!isPDF&&!/\.txt$/i.test(file.name))throw Error('Choose a TXT, PDF, EPUB, CBR, CBZ or ZIP file.')
 if(!isPDF){
 const raw=await decodeText(file)
 if(!raw.trim()||raw.includes('\0')||raw.startsWith('%PDF-'))throw Error('Choose a non-empty TXT or the original PDF.')
 return file
 }
 const pdf=await import('./pdf/pdf.js')
 pdf.GlobalWorkerOptions.workerSrc='/pdf/worker.js'
 const job=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true})
 try{
 const doc=await job.promise, pages=[],frequency=new Map()
 const key=s=>s.toLowerCase().replace(/\d+/g,'#').trim()
 for(let i=1;i<=doc.numPages;i++){
 progress('Reading PDF · '+i+' / '+doc.numPages)
 const page=await doc.getPage(i),{items}=await page.getTextContent(),lines=[]
 for(const t of items){
 if(!t.str?.trim())continue
 const [,,,,x,y]=t.transform,h=Math.abs(t.height)||10,prev=lines.at(-1)
 if(prev&&Math.abs(y-prev.y)<Math.max(h,prev.h)*.35&&x>=prev.x-1){
 const gap=x-prev.end
 prev.s+=(gap>h*.14&&!prev.s.endsWith(' ')?' ':'')+t.str;prev.end=x+t.width
 }else lines.push({x,y,h,end:x+t.width,s:t.str})
 }
 for(const l of lines)l.s=l.s.replace(/\s+/g,' ').trim()
 for(const k of new Set([...lines.slice(0,2),...lines.slice(-2)].map(l=>key(l.s))))frequency.set(k,(frequency.get(k)||0)+1)
 pages.push(lines);page.cleanup()
 }
 const paras=[]
 for(const rows of pages){
 const lines=rows.filter((l,i)=>!(rows.length>4&&(i<2||i>=rows.length-2)&&(/^\d+$/.test(l.s)||frequency.get(key(l.s))>=Math.max(3,pages.length*.35))))
 if(!lines.length)continue
 const size=lines.map(l=>l.h).sort((a,b)=>a-b)[Math.floor(lines.length/2)]
 const left=Math.min(...lines.map(l=>l.x)),right=Math.max(...lines.map(l=>l.end))
 let prev
 for(const l of lines){
 const heading=l.h>size*1.17||/^(chapter|part|book)\s+[\divxlc]+\b/i.test(l.s)
 const br=!paras.length||heading||(!prev?/[.!?…”"]$/.test(paras.at(-1)):prev.y-l.y>size*1.7||l.y>prev.y+size||prev.heading||l.x>left+size*1.2||prev.end<right-(right-left)*.18)
 if(br)paras.push(l.s)
 else if(/[\p{L}]-$/u.test(paras.at(-1))&&/^\p{Ll}/u.test(l.s))paras[paras.length-1]=paras.at(-1).slice(0,-1)+l.s
 else paras[paras.length-1]+=' '+l.s
 prev={...l,heading}
 }
 }
 if(!paras.length)return Object.assign(new Blob([]),{visual:true})
 return new Blob([paras.join('\n\n')],{type:'text/plain'})
 }finally{await job.destroy()}
}

// Reuse one local document and recognition worker while reading successive scans.
;(()=>{
 let active,job,worker,notify,timer,queue=Promise.resolve()
 async function documentFor(id){
  if(active!==id||!job){
   job?.destroy()
   const pdf=await import('./pdf/pdf.js')
   pdf.GlobalWorkerOptions.workerSrc='/pdf/worker.js'
   const file=await collectionFiles.access('pdf:'+id)
   active=id
   job=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false})
  }
  return job.promise
 }
 function enqueue(action){
  const result=queue.then(async()=>{
   clearTimeout(timer)
   try{return await action()}
   finally{timer=setTimeout(()=>{worker?.terminate();worker=null;job?.destroy();job=null},60000)}
  })
  queue=result.catch(()=>{})
  return result
 }
 window.pdfLength=id=>enqueue(async()=> (await documentFor(id)).numPages)
 const recognize=(id,k,progress)=>enqueue(async()=>{
  notify=progress;progress('Preparing page '+k+'…')
  const page=await (await documentFor(id)).getPage(k)
  const canvas=document.createElement('canvas')
  try{
   const {items}=await page.getTextContent()
   const text=items.map(t=>t.str||'').join(' ').replace(/\s+/g,' ').trim()
   if(text.length>90)return text
   const base=page.getViewport({scale:1})
   const viewport=page.getViewport({scale:Math.min(2000/base.height,1650/base.width)})
   canvas.width=viewport.width;canvas.height=viewport.height
   await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
   if(!worker){
    progress('Loading English reader…')
    const {default:T}=await import('./pdf/ocr/tesseract.esm.min.js')
    const root=location.origin+'/pdf/ocr/'
    worker=await new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(Error('Recognition timed out')),45000)
     T.createWorker('eng',1,{logger:m=>{if(m.status==='recognizing text')notify?.('Reading page · '+Math.round(100*m.progress)+'%')},workerBlobURL:false,workerPath:root+'local.js',corePath:root+'tesseract-core-lstm.wasm.js',langPath:root.slice(0,-1),errorHandler:reject})
      .then(resolve,reject).finally(()=>clearTimeout(timeout))
    })
   }
   progress('Reading page '+k+'…')
   const result=await worker.recognize(canvas)
   return result.data.text.trim().replace(/([a-z])-\n([a-z])/g,'$1$2').replace(/([^\n])\n(?=[^\n])/g,'$1 ')||text
  }finally{page.cleanup();canvas.width=canvas.height=0}
 })
 // Only one recognition task is queued ahead. A jump supersedes the old window.
 const pending=new Map(),ready=new Map()
 const key=(id,k)=>id+':'+k
 let generation=0
 window.cancelPDFLookahead=()=>{generation++;ready.clear()}
 window.preparedPDFText=(id,k)=>ready.get(key(id,k))
 window.readPDFText=(id,k,progress)=>{
  const tag=key(id,k)
  if(ready.has(tag))return Promise.resolve(ready.get(tag))
  let entry=pending.get(tag)
  if(!entry){
   entry={}
   pending.set(tag,entry)
   entry.task=recognize(id,k,t=>entry.progress?.(t)).then(text=>{
    ready.set(tag,text)
    while(ready.size>6)ready.delete(ready.keys().next().value)
    return text
   }).finally(()=>pending.delete(tag))
  }
  if(progress)entry.progress=progress
  return entry.task
 }
 window.prepareNextPDFPages=async(id,k,count,known,valid,paint)=>{
  const token=++generation
  const current=()=>generation===token&&valid()
  for(let i=k+1;i<=Math.min(k+3,count);i++){
   if(!current())break
   if(known?.[i]!=null)continue
   try{
    const text=await window.readPDFText(id,i)
    if(!current())break
    paint(i,text)
   }catch{/* A foreground visit will retry this page. */}
  }
 }
})()
