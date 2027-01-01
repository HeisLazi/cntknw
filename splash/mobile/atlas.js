window.phoneGlobe=function(map,places,selector,refresh,min,max,dates,start,end,results){
 const panel=map.parentElement,scroll=panel.closest('dialog,#searchPanel')
 const root=document.createElement('cnt-atlas')
 root.className='phoneAtlas'
 root.innerHTML='<div class="orb"><div id="globe"><output>Loading globe…</output></div><button type="button" class="expand">Expand ↗</button></div><div class="timeBand"></div>'
 map.before(root)
 for(let el=map;el&&el.tagName!=='SMALL';el=el.nextElementSibling)el.style.setProperty('display','none','important')
 const q=s=>root.querySelector(s)
 const band=q('.timeBand'),orb=q('.orb'),toggle=q('.expand')
 let lon=12,lat=28,mag=1,world,activePins={},hover='',screenPins=[],originalPath,place='',counts={},range=''
 function atlas(){selector.value=place;selector.dispatchEvent(new Event('change'));if(panel.tagName==='FORM')refresh()}
 function expand(on){
  root.classList.toggle('expanded',on)
  toggle.setAttribute('aria-label',on?'Collapse globe':'Expand globe')
  toggle.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+(on?'M3 14h7v7m-7 0 7-7m4-11v7h7m0-7-7 7':'M3 14v7h7m-7 0 7-7m4-11h7v7m0-7-7 7')+'"/></svg>'
  toggle.setAttribute('aria-expanded',String(on))
  if(on)scroll.scrollTop=0
  else mag=1
  world?.render()
 }
 expand(false)
 toggle.onclick=()=>expand(!root.classList.contains('expanded'))
 // Keep the filters together while the catalogue scrolls underneath.
 const tools=document.createElement('cnt-atlas-tools')
 const choices=selector.parentElement
 const header=panel.querySelector('.atlasSearchRow')
 panel.prepend(tools)
 if(header)tools.append(header)
 tools.append(choices,root)
 const restore=document.createElement('button')
 restore.type='button';restore.className='restoreGlobe';restore.textContent='Globe'
 restore.setAttribute('aria-label','Show globe')
 root.append(restore)
 function collapse(on){
  if(root.classList.contains('folded')===on)return
  if(on&&root.classList.contains('expanded'))expand(false)
  root.classList.toggle('folded',on)
  orb.inert=on
 }
 restore.onclick=()=>{scroll.scrollTop=0;collapse(false)}
 let touchY=null
 tools.addEventListener('touchstart',e=>{
  touchY=e.touches.length===1&&!e.target.closest('#globe,input')?e.touches[0].clientY:null
 },{passive:true})
 scroll.addEventListener('touchstart',e=>{
  if(!tools.contains(e.target))touchY=e.touches.length===1?e.touches[0].clientY:null
 },{passive:true})
 scroll.addEventListener('touchmove',e=>{
  if(touchY===null||e.touches.length!==1||scroll.scrollTop>0)return
  if(Math.abs(e.touches[0].clientY-touchY)>24){
   collapse(true);touchY=null
  }
 },{passive:true})
 scroll.addEventListener('scroll',()=>{
  if(scroll.scrollTop>12&&root.offsetHeight)collapse(true)
 },{passive:true})
 scroll.addEventListener('wheel',e=>{
  if(e.deltaY>0&&!e.target.closest('#globe')&&root.offsetHeight)collapse(true)
 },{passive:true})
 new ResizeObserver(()=>{if(!root.offsetHeight)collapse(false)}).observe(root)
 function update(next){
  scroll.scrollTop=0
  counts=next
  if(place!==selector.value){
   place=selector.value
   if(places[place])[lon,lat]=places[place]
   else{lon=12;lat=28;mag=1}
  }
  if(range!==start.value+':'+end.value){
   range=start.value+':'+end.value
   timeSearch(band,{min,max,dates,from:+start.value,to:+end.value,change(a,b){
    start.value=a;end.value=b;range=a+':'+b;refresh()
   }})
  }
  world?.mount(counts)
 }
 new ResizeObserver(()=>world?.render()).observe(q('#globe'))
 if(!document.querySelector('link[data-globe-paint]')){
   const hint=document.createElement('link')
   hint.rel='preload';hint.as='image';hint.href='/watercolour.jpg';hint.dataset.globePaint=''
   document.head.append(hint)
  }
  Promise.all([import('/three.module.js'),fetch('/art-map.json').then(r=>r.json())]).then(([module,path])=>{
  originalPath=path
  world=makeWorld(module)
  world.mount(counts)
  const canvas=q('canvas'),points=new Map()
  let distance=0,pinch=false
  const span=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel']){
   canvas.addEventListener(name,e=>{
    if(name==='pointerdown'){points.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)}
    if(points.size>=2){
     if(!pinch){pinch=true;canvas.onpointercancel();distance=span()}
     if(name==='pointermove'){
      points.set(e.pointerId,e)
      const d=span();if(distance&&d)world.zoomBy(d/distance);distance=d
     }
    }
    if(pinch)e.stopImmediatePropagation()
    if(name==='pointerup'||name==='pointercancel'){
     points.delete(e.pointerId)
     if(!points.size)pinch=false
    }
   },true)
  }
  canvas.addEventListener('pointerdown',e=>{
   const {clientX:x,clientY:y}=e
   canvas.addEventListener('pointerup',ev=>{
    if(!pinch&&Math.hypot(ev.clientX-x,ev.clientY-y)<5&&!screenPins.some(([,px,py])=>{
     const r=canvas.getBoundingClientRect();return Math.hypot(px+r.left-x,py+r.top-y)<13
    }))expand(!root.classList.contains('expanded'))
   },{once:true})
  })
 }).catch(()=>{orb.hidden=true})
 return {update}
 // LIBRARY_GLOBE
}
