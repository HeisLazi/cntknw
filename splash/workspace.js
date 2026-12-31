;(()=>{
 const key='cntknw.workspace.theme',wide=matchMedia('(min-width:761px)')
 const root=document.documentElement
 const find=s=>document.querySelector(s)
 const reader=find('#folio'),art=reader?.classList.contains('artMode')
 const old=JSON.parse(localStorage.getItem('open-lib-v1')||'{}')?.theme
 const value=()=>localStorage.getItem(key)||old||'dark'
 const picker=find('#appearance')||(art?document.createElement('div'):null)
 if(picker){
  picker.id='appearance';picker.setAttribute('role','group');picker.setAttribute('aria-label','Workspace theme')
  picker.innerHTML='<button data-tone="dark">Ink</button><button data-tone="cream">Ivory</button>'
  picker.onclick=e=>{if(e.target.dataset.tone)window.setWorkspaceTheme(e.target.dataset.tone)}
 }
 if(art){
  const title=find('#rt')
  title.title=window.frameElement?.artwork?.credit||title.textContent
  if(!location.pathname.endsWith('art-reader.html')){
   const credit=document.createElement('dialog')
   credit.style.cssText='box-sizing:border-box;height:fit-content;max-height:85dvh;inset:0;margin:auto;width:min(430px,90vw);background:#27231e;color:#f3e7d0;padding:24px;border:0;font:18px/1.5 Georgia;overflow-wrap:anywhere'
   credit.textContent=title.title
   const close=document.createElement('button');close.textContent='Close';close.style.cssText='display:block;margin-top:16px;color:inherit';close.onclick=()=>credit.close()
   credit.append(close);document.body.append(credit)
   title.tabIndex=0;title.setAttribute('role','button');title.onclick=()=>credit.showModal()
   title.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();title.click()}}
  }
  title.textContent=title.textContent.split(' (')[0].split(', also known as')[0]
  find('.rbar').append(picker)
  if(parent!==window&&parent.parent.openPassage){
   const spaces=document.createElement('button')
   spaces.id='artSpaces';spaces.type='button';spaces.textContent='Spaces'
   spaces.onclick=()=>parent.parent.openPassage()
   find('.rbar').append(spaces)
  }
  find('#addArtwork').title='Add the full artwork to your sketchboard'
  find('#artZoom button').setAttribute('aria-label','Zoom out')
  find('#artZoom button:nth-of-type(2)').setAttribute('aria-label','Zoom in')
 }
 if(reader){
  const ink=find('#inkbar'),sketch=find('#sketch'),size=find('#nibSize'),alpha=find('#nibAlpha')
  size.setAttribute('aria-label','Brush size');alpha.setAttribute('aria-label','Brush opacity')
  const stroke=document.createElement('button'),panel=document.createElement('div')
  stroke.id='strokeOptions';stroke.textContent='Stroke ▾';stroke.setAttribute('aria-expanded','false')
  panel.id='strokeSettings';panel.hidden=true
  const secondary=['fillMode','paintColour','strokeMode','symmetry','pointEdit'].map(id=>find('#'+id))
  const sliders=document.createElement('div')
  sliders.id='brushSliders'
  function close(){panel.hidden=true;stroke.setAttribute('aria-expanded','false')}
  function arrange(){
   close()
   if(wide.matches){
    panel.append(...secondary)
    sliders.append(size.parentElement,alpha.parentElement)
    ink.append(stroke,sliders,panel)
   }else if(stroke.isConnected){
    ink.append(size.parentElement,alpha.parentElement,...secondary)
    sliders.remove();panel.remove();stroke.remove()
   }
  }
  stroke.onclick=()=>{panel.hidden=!panel.hidden;stroke.setAttribute('aria-expanded',String(!panel.hidden))}
  reader.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&e.target!==stroke)close()})
  reader.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close();stroke.focus()}},true)
  function colour(){
   sketch.style.setProperty('--paint-ink',find('#nibColour').value)
   sketch.style.setProperty('--paint-alpha',alpha.value/100)
  }
  sketch.addEventListener('input',colour)
  new MutationObserver(colour).observe(find('#nibPercent'),{childList:true,subtree:true})
  new MutationObserver(colour).observe(find('#chips'),{subtree:true,attributes:true,childList:true})
  const menu=find('#nibs'),list=find('#nibList'),builder=find('#designer'),settings=find('#nibs .inkOptions'),launch=find('#brushMenu')
  const tabs=document.createElement('div')
  tabs.id='brushTabs'
  tabs.innerHTML='<button>Brushes</button><button>Settings</button><button aria-label="Close brushes">×</button>'
  const [brushTab,settingsTab,dismiss]=tabs.children
  menu.prepend(tabs)
  const create=find('#newBrush')
  function pane(options){
   list.hidden=options;settings.hidden=!options;create.hidden=options
   brushTab.setAttribute('aria-pressed',String(!options))
   settingsTab.setAttribute('aria-pressed',String(options))
   menu.scrollTop=0
  }
  brushTab.onclick=()=>pane(false);settingsTab.onclick=()=>pane(true)
  dismiss.onclick=()=>{menu.hidden=true;launch.focus()}
  const families={'Sketching':['Pencil','Chalk'],'Inking':['Ink','Monoline'],'Painting':['Wash','Marker'],'Lettering':['Calligraphy','Ribbon']}
  function groupBrushes(){
   const selected=launch.textContent.replace(/ ▾$/,'')
   const entries=[...list.children]
   list.replaceChildren()
   for(const [name,types] of Object.entries({'My brushes':[],...families})){
    const rows=entries.filter(el=>types.length?types.includes(el.textContent)&&el.matches('button'):el.matches('div'))
    if(!rows.length)continue
    const group=document.createElement('section'),title=document.createElement('h4')
    title.textContent=name;group.append(title)
    for(const el of rows){
     const b=el.matches('button')?el:el.firstElementChild
     b.classList.toggle('chosenBrush',b.textContent===selected)
     group.append(el)
    }
    list.append(group)
   }
  }
  launch.addEventListener('click',()=>{if(wide.matches&&!menu.hidden){pane(false);groupBrushes()}})
  function updateRange(el){
   const low=Number(el.min||0),high=Number(el.max||100)
   el.style.setProperty('--amount',100*(Number(el.value)-low)/(high-low)+'%')
  }
  sketch.addEventListener('input',e=>{if(e.target.type==='range')updateRange(e.target)})
  function ranges(){sketch.querySelectorAll('input[type=range]').forEach(updateRange)}
  new MutationObserver(ranges).observe(sketch,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
  ranges()
  reader.addEventListener('keydown',e=>{
   if(!menu.hidden&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();if(!builder.hidden)builder.hidden=true;else dismiss.click()}
  },true)
  wide.addEventListener('change',()=>{menu.hidden=true;list.hidden=settings.hidden=create.hidden=false})
  colour();arrange();wide.addEventListener('change',arrange)
 }
 function sync(){
  const theme=value()
  if(wide.matches||location.pathname.endsWith('/Study.html'))root.dataset.ui=theme
  else delete root.dataset.ui
  for(const b of picker?.querySelectorAll('[data-tone]')||[])b.setAttribute('aria-pressed',String(b.dataset.tone===theme))
  const night=find('#prefs [data-theme=dark]')
  if(night)night.textContent=wide.matches?'Ink':'Night'
  if(reader&&wide.matches)window.dispatchEvent(new CustomEvent('workspaceTheme',{detail:theme}))
 }
 window.setWorkspaceTheme=theme=>{localStorage.setItem(key,theme);sync()}
 window.addEventListener('storage',e=>{if(e.key===key)sync()})
 wide.addEventListener('change',sync)
 sync()
})()
