const createBoard=$('create')
const head=document.querySelector('header')
head.innerHTML='<div class="views"><button id="allArt">All art</button><button id="showBoards">Collections</button><button id="moreArt" aria-label="Add art or collection" aria-expanded="false">＋</button></div><div id="artActions" hidden></div><div id="artFind" hidden><input type="search" placeholder="Search art or artist" aria-label="Search artwork or artist"><button aria-label="Close search" class="closeFind">×</button></div><div id="activeBoard"></div>'
const actions=$('artActions'),find=$('artFind'),field=find.firstChild
clearAtlas=mountArtSearch(find,find.lastChild,field)
const atlasDialog=document.querySelector('.artAtlas')
const atlasHeader=atlasDialog.querySelector('form>div')
const atlasClose=atlasHeader.querySelector('button')
atlasHeader.querySelector('strong').remove()
atlasHeader.prepend(atlasDialog.querySelector('input[type=search]'))
atlasHeader.className='atlasSearchRow'
atlasClose.className='closeFind'
for(const button of [atlasClose,find.lastChild]){
 button.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
}
atlasClose.onclick=()=>{atlasDialog.close();searchArt(false)}
actions.append(addArt,createBoard)
$('activeBoard').append(select,browse)
const noArt=node(document.body,'p','','noArt')
function menu(open){actions.hidden=!open;$('moreArt').setAttribute('aria-expanded',String(open))}
$('moreArt').onclick=()=>menu(actions.hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#moreArt'))menu(false)})
$('allArt').onclick=()=>{clearAtlas();state.active=0;switchView(false)}
$('showBoards').onclick=()=>{searchArt(false);switchView(true)}
function searchArt(open){
 menu(false)
 head.querySelector('.views').hidden=open
 find.hidden=!open
 parent.document.getElementById('artSearch').setAttribute('aria-expanded',String(open))
 if(open){if(boardView){state.active=0;switchView(false)}field.focus()}
 else{clearAtlas();field.value='';field.oninput();render();scrollTo(0,0)}
}
window.toggleFind=()=>searchArt(find.hidden)
find.lastChild.onclick=()=>searchArt(false)
const queryURL=new URL(parent.location.href)
field.oninput=()=>{
 const url=new URL(parent.location.href)
 url.searchParams.set('space','gallery')
 if(field.value)url.searchParams.set('artSearch',field.value);else url.searchParams.delete('artSearch')
 parent.history.replaceState(null,'',url)
 render();scrollTo(0,0)
}
if(queryURL.searchParams.has('artSearch')){
 field.value=queryURL.searchParams.get('artSearch')
 queueMicrotask(()=>searchArt(true))
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){menu(false);if(!find.hidden)searchArt(false)}})
const ids=new WeakMap()
let gridColumns
function arrange(batch){
 const append=Array.isArray(batch)&&gridColumns?.width===wall.clientWidth
 if(append){
  for(const id of batch){
   const card=marks[id].parentElement
   ids.set(card,id)
   card.classList.remove('filtered')
  }
 }else{
 $('allArt').setAttribute('aria-pressed',String(!boardView))
 $('showBoards').setAttribute('aria-pressed',String(boardView))
 $('activeBoard').hidden=boardView||!state.active
 noArt.hidden=true
 if(boardView)return
 const query=field.value.trim().toLowerCase()
 searchOrder=query?galleryOrder.filter(id=>{
   const work=museumById.get(id)
   return [marks[id]?.parentElement.querySelector('img').alt,window.artLabel(id),work?.artist,work?.place,work?.culture,work?.type,work?.medium].join(' ').toLowerCase().includes(query)
 }):null
 ensureCards(visibleOrder())
 const wanted=new Set(visibleOrder().slice(0,wallLimit))
 for(const k of Object.keys(marks)){
  const card=marks[k].parentElement
  ids.set(card,+k);card.hidden=!wanted.has(+k)
 }
 if(query)for(const id of wanted)if(marks[id])wall.append(marks[id].parentElement)
 }
 const query=field.value.trim().toLowerCase()
 const column=append?gridColumns.column:[0,0],gap=8,w=(wall.clientWidth-gap)/2
 gridColumns={column,width:wall.clientWidth}
 for(const card of append?batch.map(id=>marks[id].parentElement):wall.children){
   if(card.hidden)continue
   const id=ids.get(card),img=card.querySelector('img')
   const work=museumById.get(id)
   const match=!query||[img.alt,window.artLabel(id),work?.artist,work?.place,work?.culture,work?.type,work?.medium].join(' ').toLowerCase().includes(query)
   card.classList.toggle('filtered',!match)
   if(!match)continue
   const [x,y]=sizes[urls[id]]||[img.naturalWidth||1,img.naturalHeight||1]
   const col=column[0]<=column[1]?0:1,h=w*y/x
   Object.assign(card.style,{width:w+'px',height:h+'px',top:column[col]+'px',left:col*(w+gap)+'px'})
   column[col]+=h+gap
 }
 wall.style.height=Math.max(...column)+'px'
 noArt.hidden=!!Math.max(...column)
 noArt.textContent=query?'No matching artwork':current().name
}
wall.addEventListener('load',e=>{if(e.target.src.startsWith('blob:'))arrange()},true)
new ResizeObserver(()=>{if(gridColumns?.width!==wall.clientWidth)arrange()}).observe(document.documentElement)
{
 const dialog=$('view'),pic=dialog.querySelector('img'),foot=dialog.querySelector('footer')
 const stage=node(dialog,'section','','artStage'),panel=node(dialog,'section','','artPanel')
 stage.append(pic);pic.draggable=false
 const layer=node(dialog,'section','','veilLayer');stage.before(layer)
 dialog.dataset.look=2;const mode=2;let stamp=0
 function backdropFrame(){
   if(!dialog.open||!blurOn||!pic.naturalWidth||!pic.complete)return
   const key=mode+pic.src
   if(layer.dataset.frame===key)return
   const token=++stamp
   const frame=document.createElement('div')
   frame.className='atmos style'+mode
   const c=document.createElement('canvas');c.width=12;c.height=12
   const ctx=c.getContext('2d')
   ctx.drawImage(pic,0,0,12,12)
   const data=ctx.getImageData(0,0,12,12).data
   function colour(x,y){
     const tones=[]
     for(let i=x;i<x+6;i++)for(let j=y;j<y+4;j++){
       const k=(j*12+i)*4,rgb=Array.from(data.slice(k,k+3))
       tones.push([Math.max(...rgb)-Math.min(...rgb)+Math.max(...rgb)*.12,rgb])
     }
     tones.sort((a,b)=>b[0]-a[0])
     return 'rgb('+[0,1,2].map(i=>Math.round(tones.slice(0,8).reduce((n,t)=>n+t[1][i],0)/8)).join(',')+')'
   }
   for(const [key,x,y] of [['a',0,0],['b',6,0],['c',0,8],['d',6,8],['e',0,4]])frame.style.setProperty('--'+key,colour(x,y))
   const glow=node(frame,'div','','glow')
   if(mode===1){const still=pic.cloneNode();still.removeAttribute('style');still.alt='';glow.append(still)}
   if(mode===2){
     const grain=document.createElement('canvas');grain.width=grain.height=150
     const g=grain.getContext('2d'),pixels=g.createImageData(150,150)
     for(let i=0;i<pixels.data.length;i+=4){pixels.data.fill(Math.random()*255,i,i+3);pixels.data[i+3]=255}
     g.putImageData(pixels,0,0)
     frame.style.setProperty('--grain','url('+grain.toDataURL()+')')
   }
   layer.dataset.frame=key
   layer.append(frame)
   const finish=()=>{if(token===stamp)layer.replaceChildren(frame)}
   if(layer.children.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
     frame.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-out'}).onfinish=finish
   else finish()
 }
 const backdrop=node(panel,'button','Blurred background','artBlur')
 backdrop.type='button';backdrop.setAttribute('role','switch')
 let blurOn=true
 try{blurOn=localStorage.getItem('cntknw.gallery.blur')!=='off'}catch{}
 function syncBlur(){
   backdrop.setAttribute('aria-checked',String(blurOn))
   dialog.classList.toggle('blurOn',blurOn)
   if(blurOn)backdropFrame()
 }
 backdrop.onclick=()=>{
   blurOn=!blurOn;syncBlur()
   try{localStorage.setItem('cntknw.gallery.blur',blurOn?'on':'off')}catch{}
 }
 panel.prepend(credit);panel.append(foot);syncBlur()
 const close=foot.firstElementChild
 dialog.append(close);close.textContent='×';close.className='artClose';close.setAttribute('aria-label','Close artwork')
 const info=node(dialog,'button','•••','artInfo'),count=node(dialog,'output','','artCount')
 info.setAttribute('aria-label','Artwork options')
 const strip=node(dialog,'section','','captionBar')
 const caption=node(strip,'button','','artCaption')
 const details=node(strip,'button','Details')
 const save=node(strip,'button','Save')
 const hide=node(strip,'button','×');hide.setAttribute('aria-label','Hide artwork caption')
 hide.onclick=()=>{strip.hidden=true;info.focus()}
 const panelHead=node(panel,'div','','infoHead')
 const panelTitle=node(panelHead,'strong','Details')
 const done=node(panelHead,'button','Done')
 done.onclick=()=>expand(false)
 panel.prepend(panelHead)
 const openPanel=mode=>{
  panel.dataset.page=mode
  panelTitle.textContent={save:'Save to',details:'Artwork details',settings:'Viewing options'}[mode]
  expand(true);panel.scrollTop=0
 }
 save.onclick=()=>openPanel('save')
 caption.onclick=details.onclick=()=>openPanel('details')
 function expand(on){panel.hidden=!on;info.setAttribute('aria-expanded',String(on))}
 info.onclick=()=>panel.hidden?openPanel('settings'):expand(false)
 function showCredit(i){
  const x=museumById.get(i)
  credit.replaceChildren()
  node(credit,'h2',artLabel(i))
  node(credit,'p',x?.artist||(window.galleryRecords[i]?'Artist unknown':'My upload'))
  if(!x)return
  const fields=node(credit,'dl')
  for(const [key,val] of [['Date',x.date],['Origin',x.culture||x.place],['Medium',x.medium||x.type],['Credit',x.credit]]){
   if(!val||val===x.artist)continue
   node(fields,'dt',key);node(fields,'dd',val)
  }
  const source=node(credit,'a',x.source+' ↗')
  source.href=x.url;source.target='_blank';source.rel='noopener'
 }
 const openDesk=node(dialog,'button','Study','openDesk')
 openDesk.onclick=()=>{expand(false);studyArt.click()}
 const original=window.show
 let list=[],pos=0,z=1,x=0,y=0,base,swipe=0,zoomed=false,lastTap=null
 const points=new Map()
 function paint(){
   const w=stage.clientWidth,h=stage.clientHeight
   const fit=Math.min(w/(pic.naturalWidth||1),h/(pic.naturalHeight||1))
   const bound=(v,max)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,max))
   x=bound(x,(fit*pic.naturalWidth*z-w)/2)
   y=bound(y,(fit*pic.naturalHeight*z-h)/2)
   pic.style.transform='translate3d('+(x+swipe)+'px,'+y+'px,0) scale('+z+')'
 }
 function reset(){z=1;x=y=swipe=0;points.clear();base=lastTap=null;zoomed=false;paint()}
 const arrows=[-1,1].map(dir=>{
   const btn=node(dialog,'button','','artArrow')
   btn.setAttribute('aria-label',dir<0?'Previous artwork':'Next artwork')
   btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+(dir<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>'
   btn.onclick=()=>step(dir)
   return btn
 })
 function display(){
   arrows[0].disabled=pos===0;arrows[1].disabled=pos===list.length-1
   const i=list[pos]
   original(i);syncBlur();reset();expand(false);dialog.classList.remove('quiet')
   strip.hidden=false;showCredit(i)
   const record=window.galleryRecords[i]
   caption.replaceChildren()
   node(caption,'strong',artLabel(i).split(' (')[0].split(', also known as')[0])
   node(caption,'span',record?.artist||(record?'Artist unknown':'My upload'))
   pic.alt=artLabel(i);count.textContent=(pos+1)+' / '+list.length
   for(const j of [pos-1,pos+1])if(list[j]!=null)new Image().src=urls[list[j]]
 }
 window.show=(i,group)=>{
   list=group?group.filter(k=>urls[k]):visibleOrder().slice()
   if(!list.includes(i))list=[i]
   pos=list.indexOf(i)
   parent.document.body.classList.add('artOpen')
   display()
 }
 dialog.addEventListener('close',()=>{parent.document.body.classList.remove('artOpen');reset()})
 dialog.addEventListener('cancel',e=>{if(!panel.hidden){e.preventDefault();expand(false)}})
 function step(d){
   if(list[pos+d]==null){swipe=0;paint();return}
   pos+=d;display()
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)stage.animate([{transform:'translateX('+d*9+'%)',opacity:.45},{transform:'none',opacity:1}],{duration:185,easing:'ease-out'})
 }
 function keyNav(e){
   if(!dialog.open||!panel.hidden||e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
   if(document.querySelector('dialog[open]:not(#view)'))return
   e.preventDefault()
   step(e.key==='ArrowRight'?1:-1)
 }
 window.addEventListener('keydown',keyNav)
 if(parent!==window)parent.addEventListener('keydown',keyNav)
 let scrollAt=0,travel=0,switched=false
 function geometry(){
   const [a,b=a]=points.values()
   return {u:(a.clientX+b.clientX-stage.clientWidth)/2,v:(a.clientY+b.clientY-stage.clientHeight)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function anchor(){base={...geometry(),x,y,z,time:performance.now()}}
 function zoom(next,p,q){
   z=Math.min(8,Math.max(1,next))
   x=q.u-(p.u-p.x)*z/p.z;y=q.v-(p.v-p.y)*z/p.z;paint()
 }
 stage.onpointerdown=e=>{
   if(e.button!==0||points.size>=2)return
   if(e.pointerType==="mouse")e.preventDefault();stage.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
   if(points.size===1)zoomed=z>1
   else{zoomed=true;swipe=0;lastTap=null}
   anchor()
 }
 stage.onpointermove=e=>{
   if(!points.has(e.pointerId))return
   points.set(e.pointerId,e)
   const p=geometry()
   if(points.size===2)return zoom(base.z*p.d/base.d,base,p)
   if(zoomed){x=base.x+p.u-base.u;y=base.y+p.v-base.v}
   else swipe=(p.u-base.u)*.55
   paint()
 }
 stage.onpointerup=e=>{
   if(!points.has(e.pointerId))return
   points.set(e.pointerId,e)
   const p=geometry(),dx=p.u-base.u,dy=p.v-base.v
   points.delete(e.pointerId)
   if(points.size){anchor();base.multi=true;return}
   swipe=0;paint()
   if(base.multi)return
   if(!panel.hidden){expand(false);return}
   if(!zoomed&&Math.abs(dx)>(e.pointerType==="mouse"?22:40)&&Math.abs(dx)>Math.abs(dy)*1.3)return step(dx<0?1:-1)
   if(!zoomed&&dy>90&&dy>Math.abs(dx)*1.5)return dialog.close()
   if(Math.hypot(dx,dy)>9||performance.now()-base.time>450)return
   if(lastTap&&performance.now()-lastTap.time<320&&Math.hypot(lastTap.u-p.u,lastTap.v-p.v)<38){
     zoom(z>1?1:2.5,base,p);lastTap=null;dialog.classList.toggle('quiet',z>1)
   }else{lastTap={...p,time:performance.now()};dialog.classList.toggle('quiet')}
 }
 stage.onpointercancel=()=>{points.clear();swipe=0;paint()}
 stage.onwheel=e=>{
   if(!panel.hidden)return
   const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey
   if(horizontal&&!e.ctrlKey){
     e.preventDefault()
     const now=performance.now()
     if(now-scrollAt>200){travel=0;switched=false}
     scrollAt=now
     travel+=(e.deltaX||e.deltaY)*(e.deltaMode===1?16:1)
     if(!switched&&Math.abs(travel)>35){switched=true;step(Math.sign(travel))}
     return
   }
   if(!e.deltaY)return
   e.preventDefault()
   const p={u:e.clientX-stage.clientWidth/2,v:e.clientY-stage.clientHeight/2,x,y,z}
   zoom(z*Math.exp(-e.deltaY*.002),p,p)
 }
 pic.onload=()=>{paint();backdropFrame()}
 new ResizeObserver(paint).observe(stage)
 expand(false)
}



galleryPicker(select,'Collections')
const syncChoices=[...document.querySelectorAll('.artAtlas select')].map((el,i)=>galleryPicker(el,i?'Art forms':'Places'))
document.querySelector('.artAtlas').addEventListener('click',()=>queueMicrotask(()=>syncChoices.forEach(fn=>fn())))
find.addEventListener('click',()=>syncChoices.forEach(fn=>fn()))

function galleryTone(){document.documentElement.dataset.ui=localStorage.getItem('cntknw.workspace.theme')||'dark'}
galleryTone()
window.addEventListener('storage',e=>{if(e.key==='cntknw.workspace.theme')galleryTone()})
