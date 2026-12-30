window.collectionFiles=(()=>{
 const db=new Promise((resolve,reject)=>{
  const req=indexedDB.open('cntknw.imports',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result)
 })
 async function access(id,file){
  const original=/^pdf:-[0-9]+$/.test(id)
  if(original&&file?.size>=48*1024*1024&&/\.(cbz|cbr|zip)$/i.test(file.name)&&localStorage.getItem('cnt.auth')){
   const {localComic}=await import('/sync.js')
   if(await localComic(Number(id.slice(4)),file))return
  }
  const conn=await db
  return new Promise((resolve,reject)=>{
   const tx=conn.transaction('files',file?'readwrite':'readonly'),store=tx.objectStore('files')
   const r=file?store.put(file,id):store.get(id)
   tx.oncomplete=()=>{
    if(!r.result&&!file&&original&&localStorage.getItem('cnt.auth')){
     resolve(import('/sync.js').then(m=>m.localComic(Number(id.slice(4)))))
    }else resolve(r.result)
   }
   tx.onabort=()=>reject(tx.error)
  })
 }
 function pick(accept,run){
  const input=document.createElement('input')
  input.type='file';input.accept=accept;input.multiple=true
  input.onchange=async()=>{try{await run([...input.files])}catch(e){alert('Import stopped. '+e.message)}}
  input.click()
 }
 return {access,pick}
})()
