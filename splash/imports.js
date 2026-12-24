window.collectionFiles=(()=>{
 const db=new Promise((resolve,reject)=>{
  const req=indexedDB.open('cntknw.imports',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result)
 })
 async function access(id,file){
  const conn=await db
  return new Promise((resolve,reject)=>{
   const tx=conn.transaction('files',file?'readwrite':'readonly'),store=tx.objectStore('files')
   const r=file?store.put(file,id):store.get(id)
   tx.oncomplete=()=>resolve(r.result)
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
