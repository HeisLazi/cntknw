// Same-network WebRTC. Only the offer and answer use private account storage.
const block=4*1024*1024, packet=16384
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const offline='Keep CNTKNW open on both devices on the same Wi-Fi, then try again.'
const active=new Set()
function openPeer(valid,discovery=false){
 const pc=new RTCPeerConnection({iceServers:discovery?[{urls:'stun:stun.cloudflare.com:3478'}]:[]})
 const stillHere=()=>{if(!valid()||['failed','closed'].includes(pc.connectionState))throw Error(offline)}
 let timer
 const touch=()=>{clearTimeout(timer);timer=setTimeout(close,65000)}
 function close(){clearTimeout(timer);pc.close()}
 touch()
 async function description(sdp){
  await pc.setLocalDescription(sdp)
  for(let i=0;i<50&&pc.iceGatheringState!=='complete';i++)await delay(100)
  stillHere()
  return pc.localDescription.toJSON()
 }
 return {pc,close,touch,stillHere,description}
}
async function hash(blob){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
}
export function serve(channel,file,peer){
 let busy=false
 channel.onmessage=async e=>{
  try{
   peer.stillHere()
   if(e.data==='done'){peer.close();return}
   const at=Number(e.data)
   if(busy||!Number.isSafeInteger(at)||at<0||at>=file.size||at%block)throw Error()
   busy=true
   const part=file.slice(at,at+block)
   const bytes=await part.arrayBuffer()
   for(let p=0;p<bytes.byteLength;p+=packet){
    while(channel.bufferedAmount>512*1024){peer.stillHere();await delay(12)}
    peer.stillHere()
    channel.send(new Uint8Array(bytes,p,Math.min(packet,bytes.byteLength-p)))
   }
   channel.send(await hash(part));peer.touch()
   busy=false
  }catch{peer.close()}
 }
 channel.onclose=peer.close
}
export async function listen(box,lookup,valid){
 const entries=await box.list()
 const expired=entries.filter(x=>Date.now()-Date.parse(x.created_at)>120000)
 if(expired.length)await box.remove(expired.map(x=>x.name))
 for(const item of entries){
  if(/^batch-[a-f0-9-]{36}$/.test(item.name)&&!expired.includes(item)&&!active.has(item.name)){
   try{
    const {id,size,at}=await box.get(item.name)
    if(!Number.isSafeInteger(id)||id>=0||!Number.isSafeInteger(at)||at<0||at%block||at>=size||!valid())continue
    const file=await lookup(id)
    if(!file||file.size!==size)continue
    active.add(item.name)
    setTimeout(()=>active.delete(item.name),125000).unref?.()
    for(let p=at;p<Math.min(size,at+4*block)&&valid();p+=block){
     const part=file.slice(p,p+block)
     if(p!==at&&!(await box.list()).some(x=>x.name===item.name))break
     await box.putPart('piece-'+item.name.slice(6)+'-'+p+'-'+await hash(part),part)
    }
   }catch{}
   continue
  }
  if(!/^ask-[a-f0-9-]{36}$/.test(item.name)||expired.includes(item)||active.has(item.name))continue
  active.add(item.name)
  setTimeout(()=>active.delete(item.name),125000)
  let peer
  try{
   const {id,size,offer,discovery}=await box.get(item.name)
   if(!Number.isSafeInteger(id)||id>=0||offer.type!=='offer'||!valid())continue
   const file=await lookup(id)
   if(!file||file.size!==size)continue
   peer=openPeer(valid,discovery===true)
   peer.pc.ondatachannel=e=>serve(e.channel,file,peer)
   await peer.pc.setRemoteDescription(offer)
   const answer=await peer.description(await peer.pc.createAnswer())
   await box.put('reply-'+item.name.slice(4),{answer})
  }catch{peer?.close()}
 }
}
export async function receive(channel,book,cache,prefix,peer,progress){
 const checkpoint=prefix+':offset'
 let at=await cache(checkpoint)||0
 if(!Number.isSafeInteger(at)||at<0||at>book.size||(at!==book.size&&at%block))at=0
 progress(at)
 if(at<book.size)await new Promise((resolve,reject)=>{
  let pieces=[],length=0,timer
  const fail=e=>{clearTimeout(timer);reject(e)}
  function ask(){
   peer.stillHere()
   clearTimeout(timer)
   timer=setTimeout(()=>fail(Error(offline)),60000)
   channel.send(String(at))
  }
  channel.binaryType='arraybuffer'
  channel.onclose=()=>fail(Error(offline))
  channel.onerror=()=>fail(Error(offline))
  channel.onmessage=async e=>{
   try{
    peer.stillHere()
    if(typeof e.data!=='string'){
     length+=e.data.byteLength
     if(length>block)throw Error('Invalid transfer.')
     pieces.push(e.data);return
    }
    const part=new Blob(pieces)
    if(length!==Math.min(block,book.size-at)||await hash(part)!==e.data)throw Error('Transfer interrupted. Open the book again to resume.')
    await cache(prefix+':'+at,part)
    at+=length;pieces=[];length=0
    await cache(checkpoint,at)
    progress(at);peer.touch()
    if(at===book.size){clearTimeout(timer);resolve()}else ask()
   }catch(e){fail(e)}
  }
  if(channel.readyState==='open')ask()
  else channel.onopen=()=>{try{ask()}catch(e){fail(e)}}
  timer??=setTimeout(()=>fail(Error(offline)),60000)
 })
 return finish(book,cache,prefix,peer)
}
async function finish(book,cache,prefix,peer){
 const checkpoint=prefix+':offset'
 const parts=[]
 for(let p=0;p<book.size;p+=block){
  const part=await cache(prefix+':'+p)
  if(!part||part.size!==Math.min(block,book.size-p)){
   await cache(checkpoint,p);throw Error('Open the book again to resume.')
  }
  parts.push(part)
 }
 peer.stillHere()
 const file=new File(parts,book.name+'.'+book.format.toLowerCase(),{type:'application/octet-stream'})
 await cache(prefix,file)
 await cache(checkpoint,null)
 for(let p=0;p<book.size;p+=block)await cache(prefix+':'+p,null)
 return file
}
// Diagnose connection stages locally without recording network addresses or file names.
export async function connectionProblem(pc,offer,answer){
 const hasRoute=s=>typeof s?.sdp!=='string'||/^a=candidate:/m.test(s.sdp)
 if(!hasRoute(offer))return 'This browser offered no connection. Try opening CNTKNW in your main browser.'
 if(!hasRoute(answer))return 'Your other browser offered no connection. Check local network access on that device.'
 try{
  const stats=[...(await pc.getStats()).values()]
  const pairs=stats.filter(x=>x.type==='candidate-pair')
  if(pairs.some(x=>x.state==='succeeded'))return 'The devices connected but could not start sending the comic.'
  if(!pairs.length)return 'These browsers could not find a shared network path. Check local network access on both devices.'
  if(pairs.some(x=>x.requestsSent>0)&&pairs.every(x=>!x.responsesReceived))return 'The network did not answer the connection checks. Try a shared hotspot or a different network.'
 }catch{}
 return 'The devices found each other but could not open a direct connection.'
}
export async function download(box,book,cache,prefix,valid,progress,signal){
 try{return await connect(box,book,cache,prefix,valid,progress,signal,false)}
 catch(e){
  if(!e.retryDirect||signal.aborted||!valid())throw e
  progress(null,'Trying another direct connection…')
  return connect(box,book,cache,prefix,valid,progress,signal,true)
 }
}
async function connect(box,book,cache,prefix,valid,progress,signal,discovery){
 if(!globalThis.RTCPeerConnection)throw Error('This browser does not support direct transfers.')
 const peer=openPeer(()=>valid()&&!signal.aborted,discovery)
 const key=crypto.randomUUID(),ask='ask-'+key,reply='reply-'+key
 active.add(ask)
 signal.addEventListener('abort',peer.close,{once:true})
 try{
  const channel=peer.pc.createDataChannel('book')
  const offer=await peer.description(await peer.pc.createOffer())
  await box.put(ask,{id:book.id,size:book.size,offer,discovery})
  for(let i=0;i<24;i++){
   await delay(1500);peer.stillHere()
   if(!(await box.list()).some(x=>x.name===reply))continue
   const {answer}=await box.get(reply)
   if(answer.type!=='answer')throw Error(offline)
   await peer.pc.setRemoteDescription(answer)
   progress(null,'Device found. Connecting…')
   if(channel.readyState!=='open')await new Promise((resolve,reject)=>{
    const fail=async()=>{
     clearTimeout(timer)
     const reason=await connectionProblem(peer.pc,offer,answer)
     reject(Object.assign(Error(reason),{retryDirect:true}))
    }
    const timer=setTimeout(fail,15000)
    channel.onopen=()=>{clearTimeout(timer);resolve()}
    channel.onclose=fail
    signal.addEventListener('abort',fail,{once:true})
   })
   return await receive(channel,book,cache,prefix,peer,progress)
  }
  throw Error(offline)
 }finally{
  peer.close();active.delete(ask)
  box.remove([ask,reply]).catch(()=>{})
 }
}

// Only the receiving device opts in. Request at most 16 MiB at a time.
export async function temporaryDownload(box,book,cache,prefix,valid,progress,signal){
 const stillHere=()=>{if(!valid()||signal.aborted)throw Error('Transfer paused.')}
 const checkpoint=prefix+':offset'
 let at=await cache(checkpoint)||0
 if(!Number.isSafeInteger(at)||at<0||at>book.size||(at!==book.size&&at%block))at=0
 progress(at)
 let stalled=0
 while(at<book.size){
  stillHere()
  const key=crypto.randomUUID(),request='batch-'+key,end=Math.min(book.size,at+4*block)
  const cleanup=new Set([request]),initial=at,until=Date.now()+105000
  active.add(request)
  try{
   await box.put(request,{id:book.id,size:book.size,at})
   while(at<end){
    stillHere()
    // The sender expires old requests after two minutes. Renew from the
    // last verified offset when a slow upload outlives its request.
    if(Date.now()>until){
     if(at===initial&&++stalled>1)throw Error('Keep both devices awake and open the comic again to resume.')
     break
    }
    const entries=await box.list()
    for(const x of entries)if(x.name.startsWith('piece-'+key+'-'))cleanup.add(x.name)
    const start='piece-'+key+'-'+at+'-'
    const name=entries.find(x=>x.name.startsWith(start)&&/^[a-f0-9]{64}$/.test(x.name.slice(start.length)))?.name
    if(!name){await delay(1200);continue}
    const part=await box.getPart(name)
    stillHere()
    if(part.size!==Math.min(book.size-at,block)||await hash(part)!==name.slice(start.length))throw Error('Transfer interrupted. Open the comic again to resume.')
    await cache(prefix+':'+at,part)
    stalled=0
    at+=part.size
    await cache(checkpoint,at)
    progress(at)
   }
  }finally{
   active.delete(request)
   await box.remove([...cleanup])
  }
 }
 return finish(book,cache,prefix,{stillHere})
}
