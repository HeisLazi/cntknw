import assert from 'node:assert/strict'
import {download,connectionProblem} from './direct.js'
const attempts=[],saved=new Map(),messages=[]
const data=new Uint8Array([11,42,73])
const hash=Buffer.from(await crypto.subtle.digest('SHA-256',data)).toString('hex')
globalThis.RTCPeerConnection=class {
 constructor(config){this.config=config;this.iceGatheringState='complete'}
 createOffer(){return {type:'offer'}}
 setLocalDescription(sdp){this.localDescription={toJSON:()=>sdp}}
 createDataChannel(){
  return this.channel={readyState:'connecting',send(){
   this.onmessage({data:data.buffer});this.onmessage({data:hash})
  }}
 }
 setRemoteDescription(){
  if(!this.config.iceServers.length)setTimeout(()=>this.channel.onclose(),10)
  else this.channel.readyState='open'
 }
 close(){}
}
let reply
const box={
 put:async(k,v)=>{attempts.push(v.discovery);reply=k.replace('ask-','reply-')},
 list:async()=>[{name:reply}],get:async()=>({answer:{type:'answer'}}),remove:async()=>{}
}
const file=await download(box,{name:'Test',id:-1,size:3,format:'CBZ'},async(k,v)=>v===undefined?saved.get(k):saved.set(k,v),'test',()=>true,(n,m)=>messages.push(m||n),new AbortController().signal)
assert.deepEqual(attempts,[false,true])
assert.deepEqual(new Uint8Array(await file.arrayBuffer()),data)
assert.ok(messages.indexOf('Trying another direct connection…')<messages.indexOf(0))
console.log('Forced first connection failure, STUN retry, progress and file checks passed')

const route={sdp:'a=candidate:1'},missing={sdp:''}
assert.match(await connectionProblem({},route,missing),/other browser/)
assert.match(await connectionProblem({},missing,route),/This browser/)
const stats=row=>({getStats:async()=>[{type:'candidate-pair',...row}]})
assert.match(await connectionProblem(stats({requestsSent:4,responsesReceived:0}),route,route),/did not answer/)
assert.match(await connectionProblem(stats({state:'succeeded'}),route,route),/start sending/)
console.log('Connection failure classification passed')
