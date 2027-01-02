;(()=>{
 const by=id=>document.getElementById(id),studio=by('studio'),bar=by('mapbar')
 const compact=matchMedia('(max-width:760px),(max-width:960px) and (max-height:540px)')
 function arrangeDesk(){
  by('folio').classList.toggle('deskTools',!compact.matches)
  by('newIdea').textContent=compact.matches?'＋ Note':'Note'
  by('mapUndo').setAttribute('aria-label','Undo')
  by('mapRedo').setAttribute('aria-label','Redo')
 }
 compact.addEventListener('change',arrangeDesk)
 arrangeDesk()
 let active=null
 function collapse(){
  if(active)active.setAttribute('aria-expanded','false')
  active=null;delete studio.dataset.panel
 }
 function toggle(parent,kind,label,text){
  const btn=document.createElement('button')
  btn.type='button';btn.className='compactToggle';btn.textContent=text
  btn.setAttribute('aria-label',label);btn.setAttribute('aria-expanded','false')
  btn.onclick=()=>{
   const open=active!==btn
   collapse()
   if(!open)return
   if(kind==='ink'&&by('inkbar').hidden)by('brushToggle').click()
   active=btn;studio.dataset.panel=kind;btn.setAttribute('aria-expanded','true')
  }
  parent.append(btn)
  return btn
 }
 // On phones Draw selects a pen directly. Desktop keeps its ink-strip toggle.
 const draw=document.createElement('button')
 draw.className='compactToggle';draw.type='button';draw.textContent='Draw'
 const rail=by('railTools')
 const selected=()=>rail.querySelector('[aria-pressed=true]')?.title
 const reflect=()=>draw.setAttribute('aria-pressed',String(selected()==='Pen'))
 new MutationObserver(reflect).observe(rail,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed']})
 draw.onclick=()=>{
  collapse()
  const name=selected()==='Pen'?'Select':'Pen'
  rail.querySelector('button[title="'+name+'"]')?.click()
 }
 by('brushToggle').before(draw);reflect()
 const ink=toggle(bar,'ink','Brush settings','Brush')
 by('brushToggle').after(ink)
 toggle(bar,'rail','Drawing tools and zoom','Tools')
 toggle(bar,'tools','More board tools','•••')
 toggle(by('format'),'type','More formatting','•••')
 studio.addEventListener('pointerdown',e=>{
  if(!active||e.target.closest('.compactToggle,#inkbar,#format,#mapbar,#railTools,#zoomBar'))return
  collapse()
 },true)
 studio.addEventListener('click',e=>{
  if(e.target.closest('.compactToggle'))return
  if(e.target.closest('#railTools button,#mapbar button,#brushMenu,#sampleInk,#stabs'))collapse()
 })
 document.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();active.focus();collapse()}
 },true)
 compact.addEventListener('change',collapse)
 by('folio').addEventListener('close',collapse)
})()
