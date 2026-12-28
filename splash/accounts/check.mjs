globalThis.FileReader=class{async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}}
import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=fs.readFileSync(new URL('account.js',import.meta.url),'utf8')
const storage=new Map,media=[[],[]]
const localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,removeItem:k=>storage.delete(k)}
let saved
const code=source.slice(source.indexOf('const keys='),source.indexOf('let session='))+source.slice(source.indexOf('async function snapshot'),source.indexOf('async function list'))
const {upload,snapshot,openCopy}=Function('localStorage','files','request','session','location','matchMedia',code+';return {upload,snapshot,openCopy}')(
 localStorage,([name],rows)=>{const i=name==='cntknw.imports'?0:1;if(rows)media[i]=rows;return structuredClone(media[i])},
 (_,blob)=>blob?saved=blob:saved,{user:{id:'sample'}},{replace(){}},()=>({matches:false}))
storage.set('open-lib-v1','{"pos":{"1":0.3}}')
storage.set('cnt-study-projects-v1','{"notes":["example"]}')
storage.set('cntknw.editor.art','private')
media[0]=[[14,new Blob(['text'],{type:'text/plain'})]]
media[1]=[['drawing','data:image/png;base64,YQ==']]
const copy=await snapshot()
assert(!JSON.stringify(copy).includes('private'))
await upload(copy)
storage.clear();media[0]=[];media[1]=[]
storage.set('cntknw.words.1','["other device"]')
await openCopy('a.gz')
assert.deepEqual(await snapshot(),copy)
assert.equal(await media[0][0][1].text(),'text')
await openCopy('b.gz')
assert.equal(storage.get('cntknw.words.1'),'["other device"]')
console.log('Simulated two-device transfer and recovery passed')
