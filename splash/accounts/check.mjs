import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=fs.readFileSync(new URL('sync.js',import.meta.url),'utf8')
const objects=new Map()
let head=null,skipUpload=0,skipDownload=0,uploaded=0,downloaded=0
const cloud=async(path,body)=>{
 if(path.startsWith('/rest/v1/workspace_heads'))return head?[{revision:head}]:[]
 if(path.includes('advance_workspace')){
  if(head!==body.expected)return false
  head=body.next_id;return true
 }
 if(path.includes('logout'))return null
 const key=path.split('/').at(-1)
 if(key.endsWith('.bin')){
  if(body){uploaded++;if(skipUpload&&!--skipUpload)throw Error('Interrupted upload')}
  else{downloaded++;if(skipDownload&&!--skipDownload)throw Error('Interrupted download')}
 }
 if(body&&objects.has(key)&&key.endsWith('.bin'))throw Error('Object already stored')
 if(body)objects.set(key,body)
 else{assert(objects.has(key));return objects.get(key)}
}
const user={user:{id:'sample',email:'test@example.invalid'}}
function device(){
 const store=Object.create(null),media=[[],[]],cache=new Map()
 Object.defineProperties(store,{
  getItem:{value:k=>store[k]??null},setItem:{value:(k,v)=>store[k]=String(v)},removeItem:{value:k=>delete store[k]}
 })
 const doc={getElementById:()=>null,querySelector:()=>doc.reading}
 const runtime=source.replaceAll('export ','').replace(/function files\([\s\S]*?const authKey/,'const authKey').replace(/async function api\([\s\S]*?keys.push/,'keys.push')
 const app=Function('localStorage','navigator','api','cache','files','confirm','document','location',runtime+'\nreturn {signIn,signOut,sync,restore,merge,localComic}')(
  store,{locks:{request:(_,fn)=>fn()}},cloud,(key,value)=>value===undefined?cache.get(key):cache.set(key,structuredClone(value)),
  ([d],rows)=>{let i=d==='cntknw.imports'?0:1;if(rows)media[i]=rows;return structuredClone(media[i])},()=>true,doc,{reload(){}})
 return {store,media,doc,...app}
}
const a=device(),b=device(),key='cnt-study-projects-v1'
a.store[key]='{"one":"A"}'
a.media[0].push([12,new Blob(['Book text'])])
a.media[1].push(['art','data:image/jpeg;base64,aQ=='])
await a.signIn(user)
b.store[key]='{"guest":true}'
await b.signIn(user)
assert.equal(b.store[key],a.store[key])
assert.equal(await b.media[0][0][1].text(),'Book text')
assert.deepEqual(b.media[1],a.media[1])
// A phone import can reach the desktop before the journal is edited.
const library='cntknw.library.shelves.1',reader='open-lib-v1',id=-12345678
b.media[0].push([id,new Blob(['First chapter'],{type:'text/plain'})])
b.media[0].push(['pdf:'+id,new Blob(['Book text'])])
a.store[reader]=JSON.stringify({fav:[123]})
await a.sync()
b.store[library]=JSON.stringify({files:[{id,name:'Mobile sample',format:'PDF',pdf:true}],shelves:[],active:0})
await b.sync();await a.sync()
assert.equal(JSON.parse(a.store[library]).files[0].id,id)
assert.equal(await a.media[0].find(([n])=>n===id)[1].text(),'First chapter')
assert.equal(await a.media[0].find(([n])=>n==='pdf:'+id)[1].text(),'Book text')
assert.deepEqual(JSON.parse(b.store[reader]).fav,[123])
b.store[reader]=JSON.stringify({reading:{[id]:{memo:'phone test 42'}},pos:{[id]:0.25},fav:[]})
await b.sync();await a.sync()
assert.equal(JSON.parse(a.store[reader]).reading[id].memo,'phone test 42')
assert.equal(await a.media[0].find(([n])=>n===id)[1].text(),'First chapter')
// An incoming edit must not replace an active reader or prevent uploads.
b.doc.reading=true
a.store[key]='{"one":"A","remote":1}'
await a.sync()
b.store[key]='{"one":"A","local":2}'
await b.sync()
assert.equal(JSON.parse(b.store[key]).remote,undefined)
await a.sync()
assert.equal(JSON.parse(a.store[key]).local,2)
b.doc.reading=false
await b.sync()
assert.equal(JSON.parse(b.store[key]).remote,1)
a.store[key]=b.store[key]='{"one":"A"}'
await a.sync();await b.sync()
a.store[key]='{"one":"A","second":"B"}'
b.store[key]='{"one":"C"}'
await a.sync();await b.sync();await a.sync()
assert.deepEqual(JSON.parse(a.store[key]),{one:'C',second:'B'})
assert.equal(a.store[key],b.store[key])
a.store[key]='{"one":"A"}';b.store[key]='{"one":"B"}'
await a.sync()
await assert.rejects(b.sync(),/Both devices/)
await b.restore(head)
await b.signOut()
assert.equal(b.store[key],'{"guest":true}')
assert.equal(b.store['cnt.auth'],undefined)
console.log('Cross-device sync, media, conflicts, restore and guest isolation passed')

head=null
const pc=device(),phone=device()
await pc.signIn(user)
await phone.signIn(user)
const comic={id:-999,name:'Large test',size:900*1048576,format:'CBR',visual:true}
pc.store[library]=JSON.stringify({files:[comic],shelves:[]})
pc.media[0].push([comic.id,new Blob([])])
// Legacy imports move into account-scoped local storage without uploading bytes.
pc.media[0].push(['pdf:'+comic.id,{size:comic.size,name:'Large test.cbr'}])
uploaded=0
await pc.sync();await phone.sync()
assert.equal(uploaded,0)
assert.equal((await pc.localComic(comic.id)).size,comic.size)
assert.equal(await phone.localComic(comic.id),undefined)
assert.deepEqual(JSON.parse(phone.store[library]).files,[comic])
phone.store['cntknw.page.-999']='26'
await phone.sync();await pc.sync()
assert.equal(pc.store['cntknw.page.-999'],'26')
const sample=new Blob([new Uint8Array(8388608).fill(66),new Uint8Array(8388608).fill(33),new Uint8Array(22)])
pc.media[0].push(['pdf:-111',sample])
pc.store[key]='{"edit":1}'
skipUpload=2;uploaded=0
await assert.rejects(pc.sync(),/Interrupted upload/)
await pc.sync()
assert.equal(uploaded,4)
skipDownload=2;downloaded=0
await assert.rejects(phone.sync(),/Interrupted download/)
await phone.sync()
assert.equal(downloaded,4)
assert.equal(phone.media[0].find(([k])=>k==='pdf:-111')[1].size,sample.size)
await pc.signOut()
assert.equal(await pc.localComic(comic.id),undefined)
console.log('Direct comic metadata, page progress, account isolation and interrupted uploads/downloads passed')
