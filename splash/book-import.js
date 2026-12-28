// PDF.js extracts text locally. Keep the source as a separate recoverable file.
window.prepareBook=async function(file,progress){
 if(/\.(epub|cbz|zip)$/i.test(file.name))return prepareArchive(file)
 const isPDF=/\.pdf$/i.test(file.name)
 if(!isPDF&&!/\.txt$/i.test(file.name))throw Error('Choose a TXT, PDF, EPUB, CBZ or ZIP file.')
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
