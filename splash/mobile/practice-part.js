 const pad=box.querySelector('canvas')
 const padCtx=pad.getContext('2d')
 const strokes=[]
 let pointer=null,frame=0,sampleShown=true
 const undo=document.createElement('button'),clear=document.createElement('button')
 undo.type=clear.type='button'
 undo.textContent='Undo';clear.textContent='Clear'
 undo.setAttribute('aria-label','Undo practice stroke')
 clear.setAttribute('aria-label','Clear practice pad')
 pad.setAttribute('aria-label','Brush practice pad')
 pad.practiceControls=[undo,clear]
 function preview(){
  if(!frame)frame=requestAnimationFrame(renderPractice)
 }
 function renderPractice(){
  frame=0
  const w=pad.clientWidth,h=pad.clientHeight
  if(!w||!h||!pad.isConnected)return
  const scale=Math.min(3,window.devicePixelRatio||1)
  if(pad.width!==Math.round(w*scale)||pad.height!==Math.round(h*scale)){
   pad.width=Math.round(w*scale);pad.height=Math.round(h*scale)
  }
  padCtx.setTransform(pad.width/w,0,0,pad.height/h,0,0)
  padCtx.clearRect(0,0,w,h)
  padCtx.globalAlpha=b.opacity/100
  function render(path){
   const item={type:'Pen',stamp:b,...b}
   setPts(item,path);stampPath(padCtx,item)
  }
  if(sampleShown)render(Array.from({length:145},(_,i)=>[w*(.08+.84*i/144),h*(.5+.21*Math.sin(i*Math.PI/36)),1]))
  for(const path of strokes)render(path.map(([x,y,p,pen])=>[x*w,y*h,pen&&!b.pressure?1:p]))
  undo.disabled=!strokes.length
  clear.disabled=!sampleShown&&!strokes.length
 }
 function addPoint(e){
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
  const path=strokes.at(-1),last=path.at(-1)
  const d=last?Math.hypot(x-last[0]*r.width,y-last[1]*r.height):0
  if(last&&d<1.45)return
  const pen=e.pointerType==='pen'
  const force=pen?.12+1.5*e.pressure:last?last[2]*.78+.22*Math.max(.48,1.12-d/50):1
  path.push([x/r.width,y/r.height,force,pen])
 }
 pad.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  e.preventDefault();e.stopPropagation()
  pointer=e.pointerId;pad.setPointerCapture(pointer)
  sampleShown=false;strokes.push([]);addPoint(e);preview()
 }
 pad.onpointermove=e=>{
  if(pointer!==e.pointerId)return
  const samples=e.getCoalescedEvents?.()||[]
  for(const s of samples.length?samples:[e])addPoint(s)
  preview()
 }
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(pointer!==e.pointerId)return
  if(e.type==='pointerup')addPoint(e)
  pointer=null;preview()
 }
 undo.onclick=()=>{if(pointer===null){strokes.pop();preview()}}
 clear.onclick=()=>{if(pointer===null){sampleShown=false;strokes.length=0;preview()}}
 const resizePad=new ResizeObserver(preview)
 resizePad.observe(pad)
 const disposePad=new MutationObserver(()=>{
  if(box.hidden||!box.contains(pad)||R('nibs').hidden){
   resizePad.disconnect();disposePad.disconnect();cancelAnimationFrame(frame)
  }
 })
 disposePad.observe(box,{attributes:true,attributeFilter:['hidden'],childList:true})
 disposePad.observe(R('nibs'),{attributes:true,attributeFilter:['hidden']})
