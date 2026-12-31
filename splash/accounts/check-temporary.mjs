import assert from 'node:assert/strict'
import {listen} from './direct.js?sender'
import {temporaryDownload} from './direct.js'
const objects=new Map(),saved=new Map()
const file=new Blob([new Uint8Array(17*1024*1024), 'ok'])
const book={size:file.size,id:-23,name:'Example',format:'CBZ'}
let corrupt=true,peak=0
const valid=()=>true
const box={
 list:async()=>[...objects.keys()].map(name=>({name,created_at:new Date(Date.now()).toISOString()})),
 get:async k=>objects.get(k),
 put:async(k,v)=>{objects.set(k,v);await listen(box,async id=>id===book.id?file:null,valid)},
 putPart:async(k,v)=>{objects.set(k,v);peak=Math.max(peak,objects.size)},
 getPart:async k=>corrupt&&k.includes('-4194304-')?new Blob(['oops']):objects.get(k),
 remove:async keys=>keys.forEach(k=>objects.delete(k))
}
const cache=async(k,v)=>v===undefined?saved.get(k):saved.set(k,v)
const controller=new AbortController()
const run=()=>temporaryDownload(box,book,cache,'a',valid,()=>{},controller.signal)
await assert.rejects(run(),/interrupted/)
assert.equal(objects.size,0)
assert.equal(saved.get('a:offset'),4194304)
corrupt=false
assert.deepEqual(await (await run()).arrayBuffer(),await file.arrayBuffer())
assert.equal(objects.size,0)
assert.equal(peak,5)
controller.abort()
await assert.rejects(run(),/paused/)
console.log('Temporary transfer, corruption, resume, cleanup and cancellation passed')

const clock=Date.now
let now=clock(),batches=[]
Date.now=()=>now
try{
 const slow={...box,put:async(k,v)=>{batches.push(v.at);await box.put(k,v)},getPart:async k=>{now+=55000;return box.getPart(k)}}
 const copy=await temporaryDownload(slow,book,cache,'slow',valid,()=>{},new AbortController().signal)
 assert.deepEqual(await copy.arrayBuffer(),await file.arrayBuffer())
 assert.deepEqual(batches,[0,8388608,16777216])
 assert.equal(objects.size,0)
 console.log('Slow transfers renew automatically from the verified offset')
}finally{Date.now=clock}
