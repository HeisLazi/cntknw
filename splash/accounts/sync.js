const url='https://rtzlgzxfidbqcrswwesn.supabase.co',apikey='sb_publishable_nxGte1l6Rb00fa2ie7ZcTg_SaUEp3SO'
const keys=['open-lib-v1','cnt-study-projects-v1','cntknw.library.shelves.1','cntknw.art.files.1','cntknw.exhibition.v1','cntknw.covers.personal','cntknw.words.1','cntknw.proto.p1.v1']
const databases=[['cntknw.imports','files'],['cntknw-board-art','images']]
function files([name,table],rows){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(name,1)
  req.onupgradeneeded=()=>req.result.createObjectStore(table)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction(table,rows?'readwrite':'readonly'),store=tx.objectStore(table)
   const ids=store.getAllKeys(),values=store.getAll()
   tx.onabort=()=>reject(tx.error)
   tx.oncomplete=()=>resolve(ids.result.map((id,i)=>[id,values.result[i]]))
   try{if(rows){store.clear();for(const [id,v] of rows)store.put(v,id)}}catch(e){tx.abort();reject(e)}
   db.close()
  }
 })
}

const authKey='cnt.auth',owner='cnt.owner',root='/storage/v1/object/',bucket='workspaces/'
export const session=()=>JSON.parse(localStorage.getItem(authKey)||'null')
const lock=(name,fn)=>navigator.locks.request('cnt.'+name,fn)
const json=x=>JSON.stringify(x)
const equal=(x,y)=>json(x)===json(y)
function remember(s){
 localStorage.setItem(authKey,json({access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in,user:{id:s.user.id,email:s.user.email}}))
}
export async function request(path,body,token,method){
 const binary=body instanceof Blob
 const r=await fetch(url+path,{method:method||(body?'POST':'GET'),headers:{apikey,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':binary?'application/octet-stream':'application/json'}:{})},body:binary?body:json(body)})
 if(!r.ok){
  const e=await r.json().catch(()=>({}))
  throw Error(e.msg||e.message||e.error_description||'Could not connect. Try again.')
 }
 if(r.status===204)return null
 return r.headers.get('content-type')?.includes('json')?r.json():r.blob()
}
async function api(path,body,method){
 const s=session()
 if(!s)throw Error('Sign in again.')
 if(s.expires_at*1000<Date.now()+90000)await lock('refresh',async()=>{
  const active=session()
  if(active?.user.id!==s.user.id)throw Error('Account changed.')
  if(active.expires_at*1000>=Date.now()+90000)return
  const updated=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:active.refresh_token})
  if(updated.user.id!==s.user.id||session()?.refresh_token!==active.refresh_token)throw Error('Account changed.')
  remember(updated)
 })
 if(session()?.user.id!==s.user.id)throw Error('Account changed.')
 return request(path,body,session().access_token,method)
}
function cache(key,value){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('cnt.sync',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('copies')
  r.onerror=()=>reject(r.error)
  r.onsuccess=()=>{
   const db=r.result,t=db.transaction('copies','readwrite'),b=t.objectStore('copies')
   const op=value===undefined?b.get(key):value===null?b.delete(key):b.put(value,key)
   t.oncomplete=()=>resolve(op.result)
   t.onabort=()=>reject(t.error)
   db.close()
  }
 })
}
keys.push('cntknw.workspace.theme','cntknw.study.readSize','cntknw.study.readFace','cntknw.gallery.blur')
const tracked=k=>keys.includes(k)||k.startsWith('cntknw.page.')
function read(){
 const result={}
 for(const k of Object.keys(localStorage).filter(tracked).sort()){
  const raw=localStorage.getItem(k)
  if(keys.indexOf(k)>=0&&keys.indexOf(k)<8)result[k]=JSON.parse(raw)
  else result[k]=raw
 }
 return result
}
function write(values){
 for(const k of Object.keys(localStorage).filter(tracked))if(!(k in values))localStorage.removeItem(k)
 for(const [k,v] of Object.entries(values)){
  if(!tracked(k))throw Error('Unknown record.')
  localStorage.setItem(k,keys.indexOf(k)>=0&&keys.indexOf(k)<8?json(v):v)
 }
}
async function capture(){
 return {values:read(),media:await Promise.all(databases.map(d=>files(d)))}
}
async function replace(next){
 const before=await capture()
 const apply=async copy=>{
  for(const [i,d] of databases.entries())await files(d,copy.media[i])
  write(copy.values)
 }
 try{await apply(next)}catch(e){await apply(before);throw e}
}
const folder=()=>bucket+session().user.id+'/'
const chunkSize=8388608
const directBook=b=>b?.size>=48*1024*1024&&/^(CBR|CBZ|ZIP)$/i.test(b.format)
const directKey=(uid,id)=>'comic:'+uid+':'+id
const current=uid=>!!uid&&session()?.user.id===uid&&localStorage.getItem(owner)===uid
const library=()=>JSON.parse(localStorage.getItem('cntknw.library.shelves.1')||'{}').files||[]
export async function localComic(id,file){
 const uid=session()?.user.id
 if(!current(uid))return
 const key=directKey(uid,id)
 if(file){await cache(key,file);return true}
 return cache(key)
}
function mailbox(uid){
 const dir=uid+'/peer/'
 async function call(path,body,method){
  if(!current(uid))throw Error('Account changed.')
  return api(root+path,body,method)
 }
 return {
  list:()=>call('list/workspaces',{prefix:dir,limit:100,sortBy:{column:'created_at',order:'desc'}}),
  putPart:(name,data)=>call(bucket+dir+name,data),
  getPart:name=>call('authenticated/'+bucket+dir+name),
  put:(name,data)=>call(bucket+dir+name,new Blob([json(data)],{type:'application/octet-stream'})),
  get:async name=>{
   const blob=await call('authenticated/'+bucket+dir+name)
   if(blob.size>65536)throw Error('Invalid connection request.')
   return JSON.parse(await blob.text())
  },
  remove:names=>call('workspaces',{prefixes:names.map(n=>dir+n)},'DELETE')
 }
}
export async function requestComic(book,progress,signal,temporary=false){
 const uid=session()?.user.id
 if(!directBook(book)||!current(uid))throw Error('Sign in on both devices to receive this comic.')
 const {download,temporaryDownload}=await import('./direct.js')
 return lock('comic.'+book.id,async()=>{
  const file=await localComic(book.id)
  if(file)return file
  return (temporary?temporaryDownload:download)(mailbox(uid),book,cache,directKey(uid,book.id),()=>current(uid),progress,signal)
 })
}
async function checkPeers(){
 const uid=session()?.user.id
 if(!current(uid)||document.hidden||!navigator.onLine)return
 const books=library().filter(b=>directBook(b)&&!b.removed)
 if(!books.length)return
 const {listen}=await import('./direct.js')
 await navigator.locks.request('cnt.mailbox',{ifAvailable:true},async held=>{
  if(held)await listen(mailbox(uid),async id=>{
   if(!books.some(b=>b.id===id))return
   return localComic(id)
  },()=>current(uid))
 })
}
async function digest(part){
 const bytes=await crypto.subtle.digest('SHA-256',await part.arrayBuffer())
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
// Checkpoints are private to this account. Only acknowledge successful writes.
async function sendPart(tag,part){
 const key='sent:'+folder()+tag
 if(await cache(key)===part.size)return
 try{await api(root+folder()+tag+'.bin',part)}
 catch(e){
  if(!/already exists|duplicate/i.test(e.message)){
   const existing=await api(root+'authenticated/'+folder()+tag+'.bin').catch(()=>null)
   if(existing?.size!==part.size||await digest(existing)!==tag)throw e
  }
 }
 await cache(key,part.size)
}
async function pack(copy,base){
 const manifest={values:copy.values,media:[[],[]]}
 for(const [i,rows] of copy.media.entries()){
  for(const [id,value] of rows){
   const old=base?.media[i].find(x=>x[0]===id)?.[1]
   if(i===0&&!old&&String(id).startsWith('pdf:')&&value.size>=48*1024*1024){
    const book=copy.values['cntknw.library.shelves.1']?.files?.find(b=>'pdf:'+b.id===id)
    if(directBook(book)){
     const key=directKey(baseKey(),book.id)
     if(!(await cache(key)))await cache(key,value)
     continue
    }
   }
   const text=typeof value==='string',blob=text?new Blob([value]):value
   // Original imports are immutable. Notes, covers and OCR use separate keys.
   if(i===0&&String(id).startsWith('pdf:')&&old&&old.size===blob.size&&
      old.name===value.name&&old.modified===value.lastModified&&old.type===blob.type){
    manifest.media[i].push([id,old]);continue
   }
   const ref={size:blob.size,type:blob.type,name:value.name,modified:value.lastModified,text,chunks:[]}
   for(let at=0;at<blob.size;at+=chunkSize){
    const part=blob.slice(at,at+chunkSize),tag=await digest(part)
    if(!old?.chunks.includes(tag))await sendPart(tag,part)
    ref.chunks.push(tag)
   }
   manifest.media[i].push([id,ref])
  }
 }
 return manifest
}
async function unpack(manifest,localMedia,localCopy){
 const copy={values:manifest.values,media:[[],[]]}
 for(const [i,rows] of manifest.media.entries()){
  const known=new Map(localMedia?.[i]),available=new Map(localCopy?.media[i])
  for(const [id,ref] of rows){
   if(available.has(id)&&equal(known.get(id),ref)){
    copy.media[i].push([id,available.get(id)]);continue
   }
   const parts=[]
   for(const tag of ref.chunks){
    if(!/^[a-f0-9]{64}$/.test(tag))throw Error('Invalid file reference.')
    const key='part:'+folder()+tag
    const staged=ref.chunks.length>1
    let part=staged?await cache(key):null
    if(!part){
     part=await api(root+'authenticated/'+folder()+tag+'.bin')
     if(await digest(part)!==tag)throw Error('Incomplete download. Retrying shortly.')
     if(staged)await cache(key,part)
    }
    parts.push(part)
   }
   const file=ref.name?new File(parts,ref.name,{type:ref.type,lastModified:ref.modified}):new Blob(parts,{type:ref.type})
   if(file.size!==ref.size)throw Error('Incomplete file. Try again.')
   copy.media[i].push([id,ref.text?await file.text():file])
  }
 }
 return copy
}
async function clearParts(data){
 for(const rows of data.media)for(const [,ref] of rows){
  if(ref.chunks.length>1)for(const tag of ref.chunks)await cache('part:'+folder()+tag,null)
 }
}
async function getCopy(id){
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid copy.')
 const blob=await api(root+'authenticated/'+folder()+id+'.gz')
 const data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json()
 if(data.version!==2)throw Error('This copy uses an earlier format.')
 return data
}
async function upload(data){
 const revision=crypto.randomUUID()
 const blob=await new Response(new Blob([json({...data,version:2})]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
 await api(root+folder()+revision+'.gz',blob)
 return revision
}
export function merge(base,local,remote,field='',parent=''){
 if(equal(local,remote)||equal(remote,base))return local
 if(equal(local,base))return remote
 const progress=['pos','progress'].includes(parent)||['page','chapter','pages','pdfCount','mode','open','boardOpen'].includes(field)
 if((progress||field.startsWith('cntknw.page.'))&&local!=null&&remote!=null&&typeof local!=='object'&&typeof remote!=='object')return local
 if(['active','section','space','view','trigger','filters','recentSearches'].includes(field))return local
 if(['recent','recentReads'].includes(field)&&Array.isArray(local)&&Array.isArray(remote))return [...new Set([...local,...remote])].slice(0,10)
 if(field==='files'&&[base||[],local,remote].every(a=>Array.isArray(a)&&a.every(f=>typeof f?.id==='number'))){
  const byId=items=>Object.fromEntries((items||[]).map(item=>[item.id,item]))
  return Object.values(merge(byId(base),byId(local),byId(remote)))
 }
 if(field==='fav'&&[base||[],local,remote].every(Array.isArray)){
  const old=new Set(base)
  return [...new Set([...local,...remote])].filter(id=>!old.has(id)||local.includes(id)&&remote.includes(id))
 }
 if([local,remote].every(x=>x&&typeof x==='object'&&!Array.isArray(x))&&(base===undefined||base&&typeof base==='object'&&!Array.isArray(base))){
  const out=Object.create(null)
  for(const key of new Set([...Object.keys(local),...Object.keys(remote)])){
   const v=merge(base?.[key],local[key],remote[key],key,field)
   if(v!==undefined)out[key]=v
  }
  return out
 }
 throw Error('Both devices changed the same item. Open Account to choose a copy.')
}
async function head(){return (await api('/rest/v1/workspace_heads?select=revision'))[0]?.revision||null}
const baseKey=()=>session().user.id
async function commit(data,expected){
 const revision=await upload(data)
 if(!await api('/rest/v1/rpc/advance_workspace',{expected,next_id:revision}))throw Error('Another device just saved. Retrying shortly.')
 await cache(baseKey(),{revision,data})
}
export async function signIn(s){
 return lock('sync',async()=>{
  const uid=s.user.id
  if(localStorage.getItem(owner)&&localStorage.getItem(owner)!==uid)throw Error('Sign out before changing accounts.')
  const guest=await capture()
  if(!localStorage.getItem(owner))await cache('guest',guest)
  remember(s)
  try{
   const rev=await head()
   const pending=await cache('pending:'+uid)
   if(pending){
    await replace(pending)
    await cache('pending:'+uid,null)
   }else if(rev){
    const remote=await getCopy(rev)
    const restored=await unpack(remote)
    await cache(uid,{revision:rev,data:remote})
    await replace(restored)
    await clearParts(remote)
   }else{
    const carry=!Object.keys(guest.values).length||confirm('Include the books, artwork and notes already on this device in your new account?')
    const copy=carry?guest:{values:{},media:[[],[]]}
    await commit(await pack(copy),null)
    if(!carry)await replace(copy)
   }
   localStorage.setItem(owner,uid)
   localStorage.setItem('cnt.welcomed','1')
  }catch(e){localStorage.removeItem(authKey);throw e}
 })
}
let lastCheck=0,dirtyAt=0,lastSeen='',problem=false
const report=message=>{
 const el=document.getElementById('syncState')
 if(el)el.textContent=message==='Synced'?'':message
 localStorage.setItem('cnt.sync.status',message)
}
function reading(root=document){
 if(root.querySelector?.('#folio[open],.comicReader[open],.comicTransfer[open],#readerLayer,[contenteditable=true]:focus'))return true
 for(const frame of root.querySelectorAll?.('iframe')||[]){
  if(frame.contentDocument&&reading(frame.contentDocument))return true
 }
 return false
}
async function step(force=false){
 if(!session()||session().user.id!==localStorage.getItem(owner))return
 const before=read(),stamp=json(before)
 if(lastSeen!==stamp){lastSeen=stamp;dirtyAt=Date.now()}
 if(!force&&Date.now()-dirtyAt<1700)return
 if(!force&&lastSynced===stamp&&Date.now()-lastCheck<30000)return
 const base=await cache(baseKey())
 if(!base)throw Error('Sync history missing. Reopen Account.')
 const dirty=!equal(before,base.data.values)
 if(!force&&!dirty&&Date.now()-lastCheck<30000){lastSynced=stamp;return}
 const rev=await head()
 lastCheck=Date.now()
 if(!rev)throw Error('No cloud copy found.')
 const localCopy=dirty?await capture():null
 if(localCopy&&!equal(before,localCopy.values))return
 let data=dirty?await pack(localCopy,base.data):base.data
 const localData=data,localMedia=data.media
 let update=false,writeRemote=dirty
 if(rev!==base.revision){
  const remote=await getCopy(rev)
  if(dirty){
   try{
    const values=merge(base.data.values,before,remote.values)
    const media=base.data.media.map((rows,i)=>Object.entries(merge(Object.fromEntries(rows),Object.fromEntries(data.media[i]),Object.fromEntries(remote.media[i]))).map(([k,v])=>[i===0&&/^-?\d+$/.test(k)?Number(k):k,v]))
    data={values,media}
   }catch(e){
    await cache('conflict:'+baseKey(),true)
    throw e
   }
  }else data=remote
  update=!equal(data,localData)
  if(!update&&!dirty)await cache(baseKey(),{revision:rev,data})
 }
 if(update){
  // Publish independent edits, but defer changing a live reader until it closes.
  if(reading()){
   if(writeRemote){
    await commit(data,rev)
    await cache(baseKey(),{revision:rev,data:localData})
   }
   lastSynced=stamp
   return
  }
  const mediaChanged=!equal(data.media,localMedia)
  const restored=mediaChanged?await unpack(data,localMedia,localCopy||await capture()):null
  if(!equal(before,read()))throw Error('New changes on this device. Retrying shortly.')
  if(reading()||!force&&document.hasFocus()&&Date.now()-lastInput<6000)return
  if(writeRemote)await commit(data,rev)
  else await cache(baseKey(),{revision:rev,data})
  if(reading()||!equal(before,read())){await cache(baseKey(),base);return}
  try{
   if(restored)await replace(restored)
   else write(data.values)
  }catch(e){write(before);await cache(baseKey(),base);throw e}
  if(restored)await clearParts(data)
  if(!document.getElementById('syncState'))location.reload()
 }else if(dirty)await commit(data,rev)
 await cache('conflict:'+baseKey(),null)
 problem=false
 lastSynced=json(data.values)
 report('Synced')
}
export const sync=(force=true)=>lock('sync',()=>step(force))
export const versions=()=>lock('sync',async()=>{
 const items=await api(root+'list/workspaces',{prefix:session().user.id+'/',search:'.gz',limit:20,sortBy:{column:'created_at',order:'desc'}})
 return items.filter(x=>/^[a-f0-9-]{36}\.gz$/.test(x.name))
})
export const restore=id=>lock('sync',async()=>{
 const revision=await head(),remote=await getCopy(id),copy=await unpack(remote)
 const old=await capture()
 await upload(await pack(old))
 await replace(copy)
 try{await commit(remote,revision)}catch(e){await replace(old);throw e}
 await clearParts(remote)
})
export const useLocal=()=>lock('sync',async()=>commit(await pack(await capture()),await head()))
export const signOut=()=>lock('sync',async()=>{
 try{await step(true)}catch(e){
  await cache('pending:'+baseKey(),await capture())
 }
 const guest=await cache('guest')
 if(!guest)throw Error('Guest workspace missing.')
 await replace(guest)
 try{await api('/auth/v1/logout?scope=local',{})}catch{}
 localStorage.removeItem(authKey);localStorage.removeItem(owner)
 await cache('guest',null)
})
let lastInput=0,lastSynced=null
if(typeof window!=='undefined'&&window!==top){
 for(const event of ['input','pointerdown','keydown'])window.addEventListener(event,()=>top.postMessage('cnt.activity',location.origin),true)
}
if(typeof window!=='undefined'&&window===top){
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='cnt.activity')lastInput=Date.now()})
 window.addEventListener('storage',e=>{if(e.key===owner)location.reload()})
 if(!document.getElementById('syncState')&&session()){
  let running=false
  const tick=(closing=false)=>{if(!navigator.onLine||document.hidden&&!closing||problem||running)return
   running=true
   sync(closing).catch(e=>{problem=/Both devices/.test(e.message);report(e.message)
    if(problem&&!document.getElementById('syncAlert')){
     const link=document.createElement('a');link.id='syncAlert';link.href='/Account.html';link.textContent='Review two different edits'
     link.style.cssText='position:fixed;z-index:2147483647;bottom:20px;right:20px;background:#291e15;color:#f5e6cb;padding:14px'
     document.body.append(link)
    }
   }).finally(()=>{running=false})
  }
  for(const event of ['pointerdown','keydown','input'])window.addEventListener(event,()=>lastInput=Date.now(),true)
  window.addEventListener('online',()=>tick())
  document.addEventListener('visibilitychange',()=>{lastCheck=0;tick(document.hidden)})
  setInterval(tick,2500);tick()
  const poll=()=>checkPeers().catch(()=>{})
  setInterval(poll,10000);poll()
 }
}
