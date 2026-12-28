const url='https://rtzlgzxfidbqcrswwesn.supabase.co',apikey='sb_publishable_nxGte1l6Rb00fa2ie7ZcTg_SaUEp3SO'
const $=id=>document.getElementById(id)
const keys=['open-lib-v1','cnt-study-projects-v1','cntknw.library.shelves.1','cntknw.art.files.1','cntknw.exhibition.v1','cntknw.covers.personal','cntknw.words.1','cntknw.proto.p1.v1']
const databases=[['cntknw.imports','files'],['cntknw-board-art','images']]
let session=JSON.parse(sessionStorage.getItem('cnt-account')||'null')
async function request(path,body){
 const binary=body instanceof Blob
 const r=await fetch(url+path,{method:body?'POST':'GET',headers:{apikey,...(session?{Authorization:'Bearer '+session.access_token}:{}),...(body?{'Content-Type':binary?'application/octet-stream':'application/json'}:{})},body:binary?body:JSON.stringify(body)})
 if(!r.ok){
  const e=await r.json().catch(()=>({}))
  if(r.status===401&&session)change(null)
  throw Error(e.msg||e.message||'Please sign in again.')
 }
 return body?r.json():r.blob()
}
function change(s){
 session=s
 if(s)sessionStorage.setItem('cnt-account',JSON.stringify({access_token:s.access_token,user:{id:s.user.id,email:s.user.email}}))
 else sessionStorage.removeItem('cnt-account')
 $('emailLabel').textContent=s?.user.email||''
 $('desk').hidden=!s;$('login').hidden=!!s;$('versions').replaceChildren()
}
async function run(fn){
 if(document.body.hasAttribute('aria-busy'))return
 document.body.setAttribute('aria-busy','true')
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 $('status').textContent='Working…'
 try{$('status').textContent=await fn()||''}catch(e){$('status').textContent=e.message}
 finally{document.body.removeAttribute('aria-busy');document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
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
async function snapshot(){
 const data=keys.map(k=>localStorage.getItem(k))
 const media=await Promise.all(databases.map(d=>files(d)))
 for(const rows of media)for(const row of rows){
  const v=row[1]
  if(v instanceof Blob){
   const r=new FileReader()
   row[1]={blob:await new Promise((ok,no)=>{r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(v)}),name:v.name}
  }else if(typeof v!=='string')throw Error('Unsupported file. No changes made.')
 }
 return {version:1,data,media}
}
const path='/storage/v1/object/'
async function upload(copy){
 const blob=await new Response(new Blob([JSON.stringify(copy)]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
 if(blob.size>52428800)throw Error('This copy exceeds 50 MB. Your work is still on this device.')
 await request(path+'workspaces/'+session.user.id+'/'+crypto.randomUUID()+'.gz',blob)
}
async function apply(copy){
 for(let i=0;i<databases.length;i++){
  const rows=[]
  for(const [id,value] of copy.media[i]){
   let v=value
   if(typeof v!=='string'){
    if(!v.blob.startsWith('data:'))throw Error('Invalid file')
    const b=await (await fetch(v.blob)).blob()
    v=v.name?new File([b],v.name,{type:b.type}):b
   }
   rows.push([id,v])
  }
  await files(databases[i],rows)
 }
 keys.forEach(k=>localStorage.removeItem(k))
 copy.data.forEach((v,i)=>{if(v!==null)localStorage.setItem(keys[i],v)})
}
async function openCopy(name){
 const blob=await request(path+'authenticated/workspaces/'+session.user.id+'/'+name)
 const copy=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json()
 if(copy.version!==1||copy.data.length!==keys.length||copy.media.length!==2)throw Error('Unsupported copy')
 copy.data.forEach(v=>{if(v!==null)JSON.parse(v)})
 const old=await snapshot()
 await upload(old)
 try{await apply(copy)}catch(e){await apply(old);throw e}
 location.replace(matchMedia('(max-width:760px)').matches?'/mobile/#library':'/Navigate.html#library')
}
async function list(){
 const items=await request(path+'list/workspaces',{prefix:session.user.id+'/',limit:100,sortBy:{column:'created_at',order:'desc'}})
 $('versions').replaceChildren()
 for(const item of items){
  if(!/^[a-f0-9-]+\.gz$/.test(item.name))continue
  const row=document.createElement('article'),b=document.createElement('button')
  row.textContent=new Date(item.created_at).toLocaleString()
  b.textContent='Open'
  b.onclick=()=>{if(confirm('Save your current work to this account and replace it on this device with the selected copy?'))run(()=>openCopy(item.name))}
  row.append(b);$('versions').append(row)
 }
}
$('login').onsubmit=e=>{
 e.preventDefault()
 const signup=registering
 run(async()=>{
  const s=await request('/auth/v1/'+(signup?'signup':'token?grant_type=password'),{email:$('email').value.trim(),password:$('password').value})
  $('password').value=''
  if(!s.access_token)return 'Check your email to confirm your account, then sign in here.'
  change(s);await list()
 })
}
$('logout').onclick=()=>run(async()=>{try{await request('/auth/v1/logout?scope=local',{})}catch{}finally{change(null)}return 'Signed out on this device.'})
$('save').onclick=()=>run(async()=>{await upload(await snapshot());await list();return 'Saved to your account.'})
$('refresh').onclick=()=>run(list)
$('back').onclick=()=>location.replace(matchMedia('(max-width:760px)').matches?'/mobile/':'/Navigate.html#library')
change(session)
if(session)run(list)

let registering=false
$('toggle').onclick=()=>{
 registering=!registering
 $('heading').textContent=$('submitAuth').textContent=registering?'Create account':'Sign in'
 $('toggle').textContent=registering?'Sign in':'Create account'
 $('password').autocomplete=registering?'new-password':'current-password'
 $('password').placeholder=registering?'Choose a password':'Enter your password'
 $('password').value=''
 if($('password').type==='text')$('reveal').click()
 $('status').textContent=''
}
$('reveal').onclick=()=>{
 const show=$('password').type==='password'
 $('password').type=show?'text':'password'
 $('reveal').setAttribute('aria-pressed',String(show))
 $('reveal').setAttribute('aria-label',show?'Hide password':'Show password')
}
const painting=$('painting'),motion=$('motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const art=[painting.getAttribute('src'),...JSON.parse(painting.dataset.scenes)]
let animate=!reduced.matches
function playback(){
 if(animate&&!document.hidden)painting.play().catch(()=>{})
 else painting.pause()
}
function icon(){
 motion.classList.toggle('paused',painting.paused)
 motion.setAttribute('aria-label',painting.paused?'Play artwork':'Pause artwork')
}
painting.onplay=painting.onpause=icon
motion.onclick=()=>{animate=painting.paused;playback()}
document.addEventListener('visibilitychange',playback)
reduced.onchange=()=>{animate=!reduced.matches;playback()}
const names=['Fresco','Gallery','Library','Study']
function selectArt(index){
 if(painting.getAttribute('src')!==art[index])painting.src=art[index]
 $('scene').textContent=names[index]
 Array.from($('scenes').children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
 playback()
}
names.forEach((name,i)=>{
 const button=document.createElement('button')
 button.title=name;button.setAttribute('aria-label',name)
 button.onclick=()=>selectArt(i)
 $('scenes').append(button)
})
selectArt(0)
