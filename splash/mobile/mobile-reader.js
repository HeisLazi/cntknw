(()=>{
const $=id=>document.getElementById(id),viewer=$('folio'),paper=$('paper'),listen=document.currentScript.dataset.listen==='true'
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
function button(id,label,d){
 const b=$(id);if(!b)return
 b.title=label;b.setAttribute('aria-label',label);b.innerHTML=icon(d)
}
function setup(){
 const spread=$('spread'), picker=$('workMode'), grip=document.createElement('button')
 grip.id='studyGrip';grip.type='button';grip.setAttribute('aria-label','Resize Study. Tap to switch between Compare and Split, or drag for Focus.')
 $('studio').before(grip)
 const studio=$('studio')
 spread.classList.remove('left')
 const peek=document.createElement('button')
 peek.id='studyPeek';peek.type='button';peek.setAttribute('aria-label','Pull up Study')
 spread.append(peek)
 function reveal(){
 if(!spread.classList.contains('study'))$('studyOpen').click()
 }
 peek.onclick=reveal
 let startY
 peek.onpointerdown=e=>{startY=e.clientY;peek.setPointerCapture(e.pointerId)}
 peek.onpointerup=e=>{if(startY-e.clientY>25)reveal()}
 const barBoard=$('mapbar'),extra=document.createElement('div'),menu=document.createElement('button')
 extra.id='boardExtras';extra.hidden=true
 menu.type='button';menu.id='boardMore';menu.textContent='•••'
 menu.setAttribute('aria-label','More board tools');menu.setAttribute('aria-controls',extra.id)
 const toggleExtra=on=>{extra.hidden=!on;menu.setAttribute('aria-expanded',String(on))}
 toggleExtra(false)
 const icons={
 brushToggle:['Draw','M4 16L16 4l4 4L8 20H4zM13 7l4 4'],
 newIdea:['Note','M4 3h16v12l-6 6H4zM14 21v-6h6M8 9h8M12 5v8'],
 importPhoto:['Image','M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M8 8h1'],
 linker:['Connect','M9 15l6-6M7 11l-2 2a4 4 0 0 0 6 6l2-2M11 7l2-2a4 4 0 0 1 6 6l-2 2']
 }
 for(const btn of [...barBoard.querySelectorAll('button')]){
 const item=icons[btn.id]
 if(!item){extra.append(btn);continue}
 btn.innerHTML=icon(item[1])+'<span>'+item[0]+'</span>'
 }
 barBoard.append(menu);barBoard.after(extra)
 menu.onclick=()=>toggleExtra(extra.hidden)
 document.addEventListener('pointerdown',e=>{if(!extra.hidden&&!extra.contains(e.target)&&!menu.contains(e.target))toggleExtra(false)},true)
 extra.addEventListener('click',()=>toggleExtra(false))
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!extra.hidden){toggleExtra(false);menu.focus()}})
 const brush=$('brushToggle')
 const sketch=$('sketch'),rail=$('railTools'),inkRow=$('inkbar'),nibs=$('nibs'),colour=$('nibColour')
 const make=(tag,cls,label='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=label;return el}
 const panel=make('section','toolSheet'),head=make('div','toolHead'),heading=make('i',''),done=make('button','','Done')
 head.append(heading,done);panel.append(head);panel.hidden=true;sketch.append(panel)
 const palette=make('div','palettePane'),settings=make('div','strokePane')
 const swatch=make('button','colourOpen'),adjust=make('button','strokeOpen')
 swatch.setAttribute('aria-label','Stroke colour palette')
 adjust.setAttribute('aria-label','Stroke settings')
 adjust.innerHTML=icon('M3 7h6m4 0h8M3 17h10m4 0h4M9 4v6h4V4zM13 14v6h4v-6z')
 const custom=make('label','customInk','Custom colour')
 custom.append(colour)
 $('sampleInk').textContent='Eyedropper'
 const colours=make('div','colourLine')
 colours.append(custom,$('sampleInk'))
 palette.append($('chips'),colours,$('nibAlpha').parentElement)
 const fill=make('label','customInk','Fill')
 fill.append($('paintColour'))
 settings.append($('geometry'),$('strokeMode'),$('fillMode'),fill,$('symmetry'),$('pointEdit'))
 const panes=[rail,palette,settings,nibs]
 panel.append(...panes)
 const sizeLabel=$('nibSize').parentElement
 sizeLabel.firstChild.textContent=''
 $('nibSize').setAttribute('aria-label','Brush size')
 inkRow.append($('brushMenu'),swatch,sizeLabel,adjust)
 const oldToggle=brush.onclick
 function syncColour(){
  sketch.style.setProperty('--paint-ink',colour.value)
  sketch.style.setProperty('--paint-alpha',Number($('nibAlpha').value)/100)
  swatch.style.setProperty('--stroke',colour.value);swatch.title=colour.value}
 new MutationObserver(syncColour).observe($('brushMenu'),{childList:true})
 syncColour()
 function closeTools(){
  restoreWheel()
  panel.hidden=true;nibs.hidden=true;brush.setAttribute('aria-expanded','false')
 }
 function openTools(which,title){
  if(!panel.hidden&&heading.textContent===title){closeTools();return}
  toggleExtra(false)
  switchColours.hidden=which!==palette;heading.textContent=title
  for(const part of panes)part.hidden=part!==which
  panel.hidden=false;which.scrollTop=0
  brush.setAttribute('aria-expanded',String(which===rail))
 }
 done.onclick=closeTools
 brush.onclick=()=>openTools(rail,'Tools')
 const showBrushes=$('brushMenu').onclick
 $('brushMenu').onclick=()=>{
  if(!panel.hidden&&heading.textContent==='Brushes'){closeTools();return}
  nibs.hidden=true;showBrushes();openTools(nibs,'Brushes')
 }
 swatch.onclick=()=>openTools(palette,'Colour')
 adjust.onclick=()=>openTools(settings,'Stroke')
 const launch=make('button','','Stroke')
 launch.innerHTML=adjust.innerHTML+'<span>Stroke</span>'
 launch.onclick=()=>openTools(settings,'Stroke')
 rail.append(launch)
 for(const btn of rail.querySelectorAll('[data-tool]')){
  btn.append(make('span','',btn.dataset.tool))
 }
 rail.addEventListener('click',e=>{
  const tool=e.target.closest('[data-tool]')?.dataset.tool
  if(!tool)return
  closeTools()
  if(/select|pan|text|connect/i.test(tool)&&!inkRow.hidden)oldToggle()
 })
 $('sampleInk').addEventListener('click',closeTools)
 $('geometry').addEventListener('change',closeTools)
 $('pointEdit').addEventListener('click',closeTools)
 new MutationObserver(()=>{if(!panel.hidden&&heading.textContent==='Brushes'&&nibs.hidden)closeTools()}).observe(nibs,{attributes:true,attributeFilter:['hidden']})
 viewer.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!inkRow.contains(e.target)&&!brush.contains(e.target))closeTools()},true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)closeTools()})
 if(rail.querySelector('[data-tool="Select"][aria-pressed=true]')&&!inkRow.hidden)oldToggle()
 const layoutLabel=make('label','modeLabel')
 picker.before(layoutLabel);layoutLabel.append(picker)
 function modeLabel(){layoutLabel.dataset.label=picker.selectedOptions[0].textContent}
 picker.addEventListener('change',modeLabel)
 new MutationObserver(modeLabel).observe(spread,{attributes:true,attributeFilter:['data-mode']})
 modeLabel()

 const wheel=make('canvas','colourWheel'),wheelTools=make('div','colourTools'),history=make('div','recentInk')
 const recentRow=make('div','recentRow'),hexText=make('span','hexText')
 wheel.width=wheel.height=420
 wheel.setAttribute('aria-label','Choose hue on the outer ring, saturation and brightness inside')
 custom.firstChild.remove();custom.prepend(hexText)
 colours.replaceChildren(custom,$('sampleInk'))
 wheelTools.append(colours,$('nibAlpha').parentElement)
 history.append(make('span','','Recent'),recentRow)
 const pickArea=make('div','pickArea')
 pickArea.append(wheel,wheelTools)
 const choices=make('div','wheelChoices');choices.append(pickArea,$('chips'));palette.replaceChildren(choices,history)
 const switchColours=make('button','switchColours','Swatches')
 head.insertBefore(switchColours,done)
 const switchPalette=presets=>{
  wheel.hidden=presets;$('chips').hidden=!presets
  switchColours.textContent=presets?'Wheel':'Swatches'
 }
 pickArea.insertBefore($('chips'),wheel)
 switchColours.onclick=()=>switchPalette(!wheel.hidden)
 switchPalette(false)
 let wheelTarget=colour,restoreWheel=()=>{}
 const storageKey='cntknw.recentInk.v1'
 let recent=[]
 try{recent=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(x=>/^#[a-f0-9]{6}$/i.test(x)).slice(0,7)}catch{}
 function drawHistory(){
  recentRow.replaceChildren()
  for(let i=0;i<7;i++){
   const c=recent[i],dot=make(c?'button':'span','historyDot')
   if(c){
    dot.style.background=c;dot.setAttribute('aria-label','Use '+c)
    dot.onclick=()=>{wheelTarget.value=c;wheelTarget.dispatchEvent(new Event('input'));wheelTarget.dispatchEvent(new Event('change'));readColour()}
   }
   recentRow.append(dot)
  }
 }
 function remember(c){
  if(!/^#[a-f0-9]{6}$/i.test(c))return
  c=c.toLowerCase()
  recent=[c,...recent.filter(v=>v!==c)].slice(0,7)
  try{localStorage.setItem(storageKey,JSON.stringify(recent))}catch{}
  drawHistory()
 }
 drawHistory()
 colour.addEventListener('change',()=>{remember(wheelTarget.value);readColour()})
 $('chips').addEventListener('click',()=>{remember(wheelTarget.value);readColour()})
 viewer.addEventListener('ink-used',e=>remember(e.detail))
 const ctx=wheel.getContext('2d'),tau=2*Math.PI
 let hue=0,sat=0,val=1,dragWheel=null
 function rgb(h,s,v){
  const channel=n=>{const k=(n+h*6)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))}
  return [channel(5),channel(3),channel(1)]
 }
 function readColour(){
  const [r,g,b]=wheelTarget.value.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
  const m=Math.max(r,g,b),d=m-Math.min(r,g,b)
  if(d)hue=(((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)+6)%6)/6
  sat=m?d/m:0;val=m;renderWheel()
 }
 const disc=document.createElement('canvas');disc.width=disc.height=420
 const dc=disc.getContext('2d'),pixels=dc.createImageData(420,420)
 let cachedHue=-1
 function renderWheel(){
  hexText.textContent=wheelTarget.value.toUpperCase()
  if(cachedHue!==hue){
   cachedHue=hue
   for(let y=-210,i=0;y<210;y++)for(let x=-210;x<210;x++,i+=4){
    const r=Math.sqrt(x*x+y*y),k=r/(Math.max(Math.abs(x),Math.abs(y))||1)/316
    if(r>203||(r>158&&r<170)){pixels.data[i+3]=0;continue}
    const c=r>158?rgb((Math.atan2(y,x)/tau+1.25)%1,1,1):rgb(hue,.5+x*k,.5-y*k)
    pixels.data[i]=c[0];pixels.data[i+1]=c[1];pixels.data[i+2]=c[2];pixels.data[i+3]=255
   }
   dc.putImageData(pixels,0,0)
  }
  ctx.clearRect(0,0,420,420);ctx.drawImage(disc,0,0)
  function ring(x,y){
   ctx.beginPath();ctx.arc(210+x,210+y,12,0,tau);ctx.lineWidth=8;ctx.strokeStyle='#211b18aa';ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='white';ctx.stroke()
  }
  ring(186*Math.sin(hue*tau),-186*Math.cos(hue*tau))
  const x=2*sat-1,y=1-2*val,k=158*Math.max(Math.abs(x),Math.abs(y))/(Math.hypot(x,y)||1)
  ring(x*k,y*k)
 }
 function pick(e){
  const rect=wheel.getBoundingClientRect(),x=(e.clientX-rect.left)*420/rect.width-210,y=(e.clientY-rect.top)*420/rect.height-210,r=Math.hypot(x,y)
  if(!dragWheel)dragWheel={id:e.pointerId,outer:r>=164}
  if(dragWheel.outer)hue=(Math.atan2(y,x)/tau+1.25)%1
  else{const k=Math.min(158,r)/(Math.max(Math.abs(x),Math.abs(y))||1)/316;sat=.5+x*k;val=.5-y*k}
  wheelTarget.value='#'+rgb(hue,sat,val).map(x=>x.toString(16).padStart(2,'0')).join('')
  wheelTarget.dispatchEvent(new Event('input'));renderWheel()
 }
 wheel.onpointerdown=e=>{if(dragWheel)return;wheel.setPointerCapture(e.pointerId);pick(e)}
 wheel.onpointermove=e=>{if(dragWheel?.id===e.pointerId)pick(e)}
 wheel.onpointerup=wheel.onpointercancel=wheel.onlostpointercapture=e=>{
  if(dragWheel?.id!==e.pointerId)return
  dragWheel=null;wheelTarget.dispatchEvent(new Event('change'))
 }
 swatch.onclick=()=>{switchPalette(false);readColour();openTools(palette,'Colour')}

 for(const input of sketch.querySelectorAll('input[type=range]'))input.addEventListener('input',syncColour)
 function fillRange(el){el.style.setProperty('--amount',100*(+el.value-Number(el.min||0))/(Number(el.max||100)-Number(el.min||0))+'%')}
 nibs.addEventListener('input',e=>{if(e.target.type==='range')fillRange(e.target)})
 const builder=$('designer'),library=$('nibList'),options=nibs.querySelector('.inkOptions')
 const nav=make('div','brushNav'),presets=make('button','','Brushes'),prefsInk=make('button','','Settings')
 const create=$('newBrush')
 create.textContent='＋ New'
 create.setAttribute('aria-label','Create brush')
 const finishBrush=make('button','','Done');finishBrush.onclick=closeTools;nav.append(presets,prefsInk,create,finishBrush);nibs.prepend(nav)
 function listMode(settings){
  options.hidden=!settings;library.hidden=settings
  presets.setAttribute('aria-pressed',!settings)
  prefsInk.setAttribute('aria-pressed',settings)
  nibs.scrollTop=0
 }
 presets.onclick=()=>listMode(false)
 prefsInk.onclick=()=>listMode(true)
 listMode(false)
 const families={'Sketching':['Pencil','Chalk'],'Inking':['Ink','Monoline'],'Painting':['Wash','Marker'],'Lettering':['Calligraphy','Ribbon']}
 const recipes={
  Pencil:[3,84,45,14,24,18,28,32],Chalk:[18,88,65,22,30,31,8,28],
  Ink:[6,100,88,25,9,0,42,55],Monoline:[4,100,100,0,8,0,0,80],
  Wash:[35,35,82,18,18,7,62,65],Marker:[22,52,49,35,9,0,5,65],
  Calligraphy:[16,100,18,42,6,0,15,68],Ribbon:[20,100,13,115,7,0,52,80]
 }
 function groupLibrary(){
  const rows=[...library.children].filter(row=>row.dataset.brushType)
  library.replaceChildren()
  for(const [group,types] of Object.entries({...families,'My brushes':['Custom']})){
   const matches=rows.filter(row=>types.includes(row.dataset.brushType))
   if(matches.length)library.append(make('h4','inkFamily',group),...matches)
  }
 }
 function alignSelect(select){
  const wrap=make('span','inkSelect')
  select.before(wrap);wrap.append(select)
  const sync=()=>wrap.dataset.value=select.selectedOptions[0]?.textContent||''
  select.addEventListener('change',sync);sync()
  return sync
 }
 alignSelect($('persp'))
 const syncStrokeMenus=['geometry','strokeMode','fillMode','symmetry'].map(id=>alignSelect($(id)))
 new MutationObserver(()=>syncStrokeMenus.forEach(fn=>fn())).observe(settings,{attributes:true,attributeFilter:['hidden']})
 const fields={width:'Size',angle:'Angle',flatness:'Flatness',opacity:'Opacity',smooth:'Smoothing',pressure:'Pen pressure',color:'Colour',spacing:'Spacing',scatter:'Scatter',taper:'Taper'}
 const units={angle:'°',width:' px',opacity:'%',flatness:'%',scatter:'%',spacing:'%',taper:'%',smooth:'%'}
 function prepareBrush(){
  if(builder.hidden){restoreWheel();return}
  if(builder.querySelector('.brushActions'))return
  restoreWheel()
  const name=builder.querySelector('input'),preview=builder.querySelector('canvas')
  const actions=make('div','brushActions'),params=make('div','brushParams')
  const [save,cancel,remove]=builder.querySelectorAll('button')
  const byKey={},base=make('select',''),typeRow=make('label','','Brush type')
  base.setAttribute('aria-label','Brush type')
  base.add(new Option('Custom','Custom'))
  for(const [label,types] of Object.entries(families)){
   const group=make('optgroup','');group.label=label
   for(const type of types)group.append(new Option(type,type))
   base.append(group)
  }
  base.value=builder.dataset.brushType
  typeRow.append(base);params.append(typeRow);alignSelect(base)
  const original={}
  for(const label of builder.querySelectorAll('label')){
   const key=label.firstChild.textContent,control=label.querySelector('input')
   label.firstChild.textContent=fields[key]||key
   if(control.type==='range'){
    const output=label.querySelector('small')
    control.dataset.parameter=key
    fillRange(control);const update=()=>{
     output.textContent=control.value+(units[key]||'')
     control.setAttribute('aria-valuetext',output.textContent)
    }
    control.addEventListener('input',update);update()
   }
   byKey[key]=label;original[key]=control.value
  }
  for(const [category,keys] of Object.entries({'Brush tip':['width','flatness','angle'],'Stroke':['spacing','scatter','taper','smooth'],'Colour & input':['color','opacity','pressure']})){
   params.append(make('h4','inkFamily',category),...keys.map(k=>byKey[k]))
  }
  base.onchange=()=>{
   builder.dataset.brushType=base.value
   const recipe=recipes[base.value]
   ;['width','opacity','flatness','angle','spacing','scatter','taper','smooth'].forEach((key,i)=>{
    const ctl=byKey[key].querySelector('input')
    ctl.value=recipe?recipe[i]:original[key];ctl.dispatchEvent(new Event('input',{bubbles:true}))
   })
  }
  if(remove){remove.className='deleteBrush';params.append(remove)}
  name.required=true;name.autocomplete='off'
  save.textContent='Save';save.className='saveBrush'
  name.setAttribute('enterkeyhint','done')
  name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();name.blur()}}
  name.oninput=()=>name.setCustomValidity('')
  save.addEventListener('click',()=>{if(!name.value.trim()){name.setCustomValidity('Give your brush a name');name.reportValidity()}})
  actions.append(cancel,name,save)
  const practice=make('div','practice'),padBar=make('div','padBar')
  padBar.append(make('i','','Test brush'),...preview.practiceControls)
  practice.append(preview,padBar)
  builder.replaceChildren(actions,practice,params)
  installPracticeColour(byKey,params,padBar)
  nibs.scrollTop=0
 }
 function installPracticeColour(rows,params,padBar){
  const draft=rows.color.querySelector('input')
  const quick=make('button','draftQuick','Colour')
  const row=make('button','draftRow','Colour')
  const editor=make('div','draftEditor')
  const side=make('div','draftSide'),back=make('button','','Done')
  const value=make('label','draftHex'),code=make('span','')
  const sets=make('button','','Swatches'),grid=make('div','draftGrid')
  const area=make('div','draftArea'),recentBox=make('div','recentInk')
  quick.setAttribute('aria-label','Brush colour')
  row.setAttribute('aria-label','Choose brush colour')
  draft.setAttribute('aria-label','Custom brush colour')
  rows.color.replaceWith(row)
  value.append(draft,code);side.append(value,sets,back)
  padBar.insertBefore(quick,padBar.children[1])
  function update(){
   code.textContent=draft.value.toUpperCase()
   builder.style.setProperty('--draft',draft.value)
  }
  draft.onchange=()=>{remember(draft.value);readColour()}
  draft.addEventListener('input',update)
  update()
  for(const chip of $('chips').children){
   const btn=make('button','historyDot')
   btn.style.background=chip.title;btn.setAttribute('aria-label','Use '+chip.title)
   btn.onclick=()=>{draft.value=chip.title;draft.dispatchEvent(new Event('input'));draft.dispatchEvent(new Event('change'))}
   grid.append(btn)
  }
  sets.onclick=()=>{
   wheel.hidden=!wheel.hidden;grid.hidden=!wheel.hidden
   sets.textContent=wheel.hidden?'Wheel':'Swatches'
  }
  function leave(){
   if(wheelTarget!==draft)return
   dragWheel=null;wheelTarget=colour
   pickArea.insertBefore(wheel,wheelTools);history.append(recentRow)
   switchPalette(false);editor.remove();params.hidden=false
   builder.classList.remove('testingColour');restoreWheel=()=>{}
   readColour()
  }
  function enter(){
   if(wheelTarget===draft){leave();return}
   restoreWheel=leave;wheelTarget=draft
   params.hidden=true;builder.classList.add('testingColour')
   wheel.hidden=false;grid.hidden=true;sets.textContent='Swatches'
   area.append(wheel,grid,side);recentBox.replaceChildren(make('i','','Recent'),recentRow)
   editor.append(area,recentBox);builder.append(editor)
   readColour()
  }
  quick.onclick=row.onclick=enter;back.onclick=leave
 }
 new MutationObserver(prepareBrush).observe(builder,{attributes:true,attributeFilter:['hidden']})
 new MutationObserver(()=>{
  if(!nibs.hidden){
   groupLibrary();listMode(false);$('steady').dispatchEvent(new Event('refreshSlider'))
   const current=$('brushMenu').textContent.replace(/ ▾$/,'')
   for(const btn of library.querySelectorAll('button:not(:last-child),:scope>button,div>button:first-child')){
    if(btn.textContent===current)btn.classList.add('currentBrush')
   }
  }
 }).observe(nibs,{attributes:true,attributeFilter:['hidden']})
 for(const id of ['pressure','snapInk','magnet','steady','horizon','persp']){
  const input=$(id),row=input.closest('label')
  options.append(row)
  if(input.type==='range'){
   const out=make('output','')
   const update=()=>{fillRange(input);out.textContent=input.value+'%'}
   input.addEventListener('input',update);input.addEventListener('refreshSlider',update);row.append(out);update()
  }
 }
 new MutationObserver(()=>{if(builder.hidden)groupLibrary()}).observe(builder,{attributes:true,attributeFilter:['hidden']})
 const updatePerspective=()=>{
  const off=$('persp').value==='0'
  for(const id of ['magnet','horizon']) $(id).closest('label').hidden=off
 }
 $('persp').addEventListener('change',updatePerspective);updatePerspective()

 const pane=document.createElement('div'),textPage=paper.querySelector('article')
 pane.id='textPane'
 textPage.before(pane);pane.append(textPage)
 const atEdge=forward=>forward?pane.scrollTop+pane.clientHeight>=pane.scrollHeight-2:pane.scrollTop<=2
 const key='cntknw.reader.pageTurn'
 let vertical=false,start=null
 try{vertical=localStorage.getItem(key)==='vertical'}catch{}
 pane.classList.toggle('flow',vertical)
 const ready=()=>viewer.dispatchEvent(new Event('mobile-ready'))
 const css=document.querySelector('link[href="/mobile-reader.css"]')
 if(css&&!css.sheet)css.addEventListener('load',ready,{once:true});else ready()
 let drag
 function resetDrag(){grip.removeAttribute('data-preview')}
 function choose(v){
 resetDrag()
 if(v==='read'){$('studyOpen').click();return}
 picker.value=v;picker.dispatchEvent(new Event('change',{bubbles:true}))
 }
 grip.onpointerdown=e=>{
 grip.setPointerCapture(e.pointerId)
 drag={y:e.clientY,top:grip.getBoundingClientRect().top-spread.getBoundingClientRect().top+grip.offsetHeight/2}
 e.preventDefault()
 }
 grip.onpointermove=e=>{
 if(!drag||Math.abs(e.clientY-drag.y)<6)return
 const h=spread.clientHeight,y=drag.top+e.clientY-drag.y
 const ratio=(spread.classList.contains('left')?y:h-y)/h
 drag.next=ratio<.29?'read':ratio>.8?'focus':ratio>.55?'split':'compare'
 grip.dataset.preview=drag.next
 }
 grip.onpointerup=()=>{if(!drag)return;const v=drag.next;drag=null;choose(v||(picker.value==='compare'?'split':'compare'))}
 grip.onpointercancel=()=>{resetDrag();drag=null}
 grip.onclick=e=>{if(!e.detail)choose(picker.value==='compare'?'split':'compare')}

 const format=$('format'), expand=document.createElement('button')
 expand.id='formatMore';expand.type='button';expand.textContent='⋯'
 expand.setAttribute('aria-label','Show all writing tools')
 expand.setAttribute('aria-expanded','false')
 expand.onmousedown=e=>e.preventDefault()
 expand.onclick=()=>{
 const open=format.classList.toggle('expanded')
 format.scrollLeft=0
 expand.setAttribute('aria-expanded',open)
 expand.setAttribute('aria-label',open?'Collapse writing tools':'Show all writing tools')
 expand.textContent=open?'×':'⋯'
 }
 format.prepend(expand)
 $('notebook').addEventListener('focusin',()=>studio.classList.add('writing'))
 $('drawTab').addEventListener('click',()=>studio.classList.remove('writing'))
 const fonts=new MutationObserver(()=>{
 const search=document.querySelector('dialog.specimen input[type=search]')
 if(search){search.placeholder='Search fonts';fonts.disconnect()}
 })
 fonts.observe(document.body,{childList:true})
 if(viewer.classList.contains('artMode')){
   button('exit','Back to artwork','M20 12H4m7-7-7 7 7 7')
   const add=$('rt').nextElementSibling
   add.id='addArtwork'
   const title=$('rt'),full=window.frameElement.artwork.name
   const short=full.split(/\s+\(|, from the series/i)[0]||full
   title.textContent=short
   title.tabIndex=0;title.setAttribute('role','button');title.setAttribute('aria-label',full)
   const pop=make('div','fullArtTitle',window.frameElement.artwork.credit||full)
   pop.hidden=true;viewer.append(pop)
   const toggleTitle=on=>{pop.hidden=!on;title.setAttribute('aria-expanded',String(on))}
   title.onclick=()=>toggleTitle(pop.hidden)
   title.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();title.click()}}
   viewer.addEventListener('pointerdown',e=>{if(!title.contains(e.target))toggleTitle(false)},true)
   button('addArtwork','Add artwork to sketchboard','M4 4h10v4M4 4v16h16v-9M4 16l5-5 5 5 2-2 4 4M19 2v6M16 5h6')
   $('exit').blur()
   $('artZoom').querySelector('button:last-child').textContent='Fit'
   window.dispatchEvent(new Event('resize'))
   return
 }
 button('exit','Back to Library','M20 12H4m7-7-7 7 7 7')
 button('tocOpen','Contents','M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11')
 button('wordBook','Dictionary','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')
 button('studyOpen','Study this book','M4 16 16 4l4 4L8 20H4zM14 6l4 4M13 20h7')
 button('showHighlights','Highlights','M6 16 16 3l5 4-10 13zM6 17l-3 4h6')
 const bar=viewer.querySelector('.rbar')
 const more=document.createElement('button'),tools=document.createElement('div')
 more.id='moreReader';more.type='button';more.setAttribute('aria-controls','readerTools')
 tools.id='readerTools';tools.hidden=true
 bar.append(more);viewer.append(tools)
 more.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
 more.setAttribute('aria-label','More reading tools')
 for(const id of ['wordBook','showHighlights']){
 const el=$(id);if(!el)continue
 el.append(document.createTextNode(el.title));tools.append(el)
 }
 const full=document.createElement('button')
 full.type='button';full.innerHTML=icon('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5')+'Full screen'
 tools.append(full)
 const leaveFull=readingScreen(viewer,full,on=>{
  if(on)toggle(false)
  requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
 })
 paper.addEventListener('click',e=>{
  if(viewer.classList.contains('readingScreen')&&!e.target.closest('button,a,input,select,[contenteditable]')&&getSelection().isCollapsed)leaveFull()
 })
 const restore=document.createElement('button')
 restore.id='restoreReading';restore.type='button';restore.setAttribute('aria-label','Exit full screen')
 restore.innerHTML=icon('M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5')
 restore.onclick=leaveFull;viewer.append(restore)
 function toggle(open){tools.hidden=!open;more.setAttribute('aria-expanded',String(open))}
 toggle(false)
 more.onclick=()=>toggle(tools.hidden)
 viewer.addEventListener('click',e=>{if(!more.contains(e.target))toggle(false)},true)
 viewer.addEventListener('keydown',e=>{if(!tools.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();toggle(false);more.focus()}},true)
 $('styleOpen').setAttribute('aria-label','Reading settings')
 const study=$('studyOpen'),glyph=study.innerHTML
 function syncStudy(){
 const on=$('spread').classList.contains('study')
 if(study.dataset.active===String(on)&&study.querySelector('svg'))return
 study.dataset.active=String(on)
 study.setAttribute('aria-label',on?'Return to reading':'Study this book')
 study.title=study.getAttribute('aria-label')
 study.innerHTML=on?icon('M3 4h18v16H3zM12 4v16'):glyph
 }
 syncStudy()
 new MutationObserver(syncStudy).observe($('spread'),{attributes:true,attributeFilter:['class']})
 const b=document.createElement('button');b.id='voiceSwitch';$('turns').append(b)
 button('voiceSwitch','Audio controls','M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z')
 b.onclick=()=>{b.setAttribute('aria-expanded',viewer.classList.toggle('audioOpen'));window.dispatchEvent(new Event('resize'))}
 if(listen){b.click();const play=$('deck').hidden?$('deviceSpeech')?.querySelector('button'):$('play');play?.click()}

 const turns=document.createElement('div')
 turns.className='turnChoice'
 turns.innerHTML='<span>Page turning</span><div role="group" aria-label="Page turning"><button type="button">Swipe</button><button type="button">Scroll</button></div>'
 $('prefs').querySelector('.actions').before(turns)
 function syncTurns(){
   turns.querySelectorAll('button').forEach((btn,i)=>{
     btn.setAttribute('aria-pressed',String(vertical===!!i))
     btn.onclick=()=>{
       vertical=!!i
       viewer.setFlow?.(vertical)
       syncTurns()
       try{localStorage.setItem(key,vertical?'vertical':'horizontal')}catch{}
     }
   })
 }
 syncTurns()
 const selected=()=>!getSelection().isCollapsed
 const canTurn=()=>!selected()&&(window.visualViewport?.scale??1)===1&&$('prefs').hidden&&$('contents').hidden
 function finishTurn(dx,dy,elapsed){
   const distance=vertical?dy:dx,cross=vertical?dx:dy
   if(canTurn()&&elapsed<850&&Math.abs(distance)>=40&&Math.abs(distance)>1.4*Math.abs(cross))
     $(distance<0?'next':'prev').click()
 }
 paper.addEventListener('touchstart',e=>{
   start=null
   if(e.touches.length!==1||!canTurn()||e.target.closest('button,input,a,select,textarea,[contenteditable]')||!e.target.closest('article'))return
   const p=e.touches[0];start=[p.clientX,p.clientY,performance.now(),atEdge(true),atEdge(false)]
 },{passive:true})
 // Let the browser scroll normally unless a fresh drag starts at the page boundary.
 paper.addEventListener('touchmove',e=>{
   if(!start||!vertical||!e.cancelable||e.touches.length!==1||!canTurn())return
   const [x,y,,bottom,top]=start,p=e.touches[0]
   if((p.clientY<y?bottom:top)&&Math.abs(p.clientY-y)>Math.abs(p.clientX-x))e.preventDefault()
 },{passive:false})
 paper.addEventListener('touchcancel',()=>start=null)
 paper.addEventListener('touchend',e=>{
   if(!start)return
   const [x,y,t,bottom,top]=start;start=null
   const p=e.changedTouches[0]
   if(vertical&&!(p.clientY<y?bottom:top))return
   if(!e.touches.length)finishTurn(p.clientX-x,p.clientY-y,performance.now()-t)
 })
 let lastWheel=0,total=0,turned=false
 paper.querySelector('article').addEventListener('wheel',e=>{
   if(e.ctrlKey||!canTurn())return
   const delta=vertical?e.deltaY:e.deltaX
   if(!delta||Math.abs(delta)<Math.abs(vertical?e.deltaX:e.deltaY)*1.4)return
   if(vertical&&!atEdge(delta>0)){lastWheel=performance.now();turned=true;total=0;return}
   e.preventDefault()
   const now=performance.now()
   if(now-lastWheel>220||total*delta<0){total=0;turned=false}
   lastWheel=now
   total+=delta*(e.deltaMode===1?16:e.deltaMode===2?100:1)
   if(!turned&&Math.abs(total)>=40){turned=true;finishTurn(vertical?0:-total,vertical?-total:0,0)}
 },{passive:false})
 window.dispatchEvent(new Event('resize'))
}
if(viewer.open)setup()
else {const obs=new MutationObserver(()=>{if(viewer.open){obs.disconnect();setup()}});obs.observe(viewer,{attributes:true,attributeFilter:['open']})}
})()
