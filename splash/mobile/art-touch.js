 const fingers=new Map()
 let pinch
 stage.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||shape||e.target.closest('button'))return
   fingers.set(e.pointerId,e)
   stage.setPointerCapture(e.pointerId)
   if(fingers.size===2){
     cancelAnimationFrame(anim);start=null
     pinch=measure()
   }
 },true)
 function measure(){
   const [a,b]=fingers.values(),r=stage.getBoundingClientRect()
   return {d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),mx:(a.clientX+b.clientX-r.left-r.right)/2,my:(a.clientY+b.clientY-r.top-r.bottom)/2}
 }
 stage.addEventListener('pointermove',e=>{
   if(!fingers.has(e.pointerId))return
   fingers.set(e.pointerId,e)
   if(!pinch)return
   e.stopImmediatePropagation()
   const m=measure()
   scale(z*m.d/pinch.d,pinch.mx,pinch.my)
   x+=m.mx-pinch.mx;y+=m.my-pinch.my;update();pinch=m
 },true)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{
   fingers.delete(e.pointerId)
   if(fingers.size<2)pinch=null
 },true)
