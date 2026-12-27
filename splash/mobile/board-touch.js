function installBoardTouch(canvas,ops){
 const contacts=new Map()
 const down=canvas.onpointerdown,move=canvas.onpointermove,up=canvas.onpointerup
 let first,baseline,navigating=false,checkpoint
 // Decide on the last release so a three-finger tap cannot undo first.
 const origins=new Map()
 let started=0,peak=0,tap=false,releasing=false
 const clock=e=>e.timeStamp??performance.now()
 function track(e){
  const a=origins.get(e.pointerId)
  if(!a||Math.hypot(e.clientX-a.x,e.clientY-a.y)>7||clock(e)-started>300)tap=false
 }
 function pair(){
  const [a,b]=contacts.values(),r=canvas.getBoundingClientRect()
  return {x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top,d:Math.max(4,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function begin(){
  if(!first)return
  checkpoint=ops.checkpoint()
  down.call(canvas,first)
  first=null
 }
 function resetPair(){
  const q=pair(),v=ops.view()
  baseline={...q,...v,px:v.cx+(q.x-v.w/2)/v.z,py:v.cy+(q.y-v.h/2)/v.z}
 }
 canvas.onpointerdown=e=>{
  if(e.pointerType!=='touch'){if(!contacts.size)down.call(canvas,e);return}
  if(!contacts.size&&ops.busy())return
  if(!contacts.size){started=clock(e);peak=0;tap=true;releasing=false}
  if(releasing||clock(e)-started>150||contacts.size>=3)tap=false
  origins.set(e.pointerId,{x:e.clientX,y:e.clientY})
  peak=Math.max(peak,contacts.size+1)
  canvas.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,e)
  if(contacts.size===1){first=e;return}
  if(contacts.size===2){
   first=null
   if(checkpoint)ops.rollback(checkpoint)
   checkpoint=null;navigating=true;resetPair()
  }
 }
 canvas.onpointermove=e=>{
  if(e.pointerType!=='touch'){if(!contacts.size)move.call(canvas,e);return}
  if(!contacts.has(e.pointerId))return
  track(e)
  contacts.set(e.pointerId,e)
  if(navigating){
   if(contacts.size<2||tap)return
   const q=pair(),a=baseline,z=Math.max(.04,Math.min(8,a.z*q.d/a.d))
   ops.navigate(a.px-(q.x-a.w/2)/z,a.py-(q.y-a.h/2)/z,z)
   return
  }
  if(first&&Math.hypot(e.clientX-first.clientX,e.clientY-first.clientY)<4)return
  tap=false;begin();move.call(canvas,e)
 }
 function finish(e){
  if(e.pointerType!=='touch'){if(!contacts.size&&e.type!=='lostpointercapture')up.call(canvas,e);return}
  if(!contacts.has(e.pointerId))return
  track(e)
  releasing=true
  if(e.type!=='pointerup')tap=false
  origins.delete(e.pointerId)
  if(!navigating){
   if(e.type==='pointerup'){begin();up.call(canvas,e)}
   else if(checkpoint)ops.rollback(checkpoint)
  }
  contacts.delete(e.pointerId)
  first=null;checkpoint=null
  if(contacts.size>=2)resetPair()
  if(!contacts.size){
   if(navigating){
    if(tap&&peak===2)ops.undo()
    else if(tap&&peak===3)ops.redo()
    else ops.save()
   }
   navigating=false;baseline=null
  }
 }
 canvas.onpointerup=canvas.onpointercancel=finish
 canvas.addEventListener('lostpointercapture',finish)
 canvas.addEventListener('contextmenu',e=>{if(contacts.size)e.preventDefault()})
}
