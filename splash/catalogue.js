const $=id=>document.getElementById(id), select=$('boards')
const key='cntknw.exhibition.v1'
const state=JSON.parse(localStorage.getItem(key)||'null')||{active:0,list:[{name:'All works',ids:urls.map((_,i)=>i)}]}
const current=()=>state.list[state.active], marks=[]
let pendingPin=null
const form=document.createElement('dialog')
form.innerHTML='<form method=dialog><p>Name your collection</p><input required maxlength=42 placeholder="Collection name"> <button>Create</button> <button formnovalidate value="cancel">Cancel</button></form>'
document.body.append(form)
$('create').onclick=()=>{form.returnValue='';form.querySelector('input').value='';form.showModal()}
form.onclose=()=>{
 const name=form.querySelector('input').value.trim()
 const pin=pendingPin;pendingPin=null;if(name&&form.returnValue!=='cancel'){browsing=pin==null;state.active=state.list.push({name,ids:pin==null?[]:[pin]})-1;render()}
}
function toggle(i){if(!target()){pendingPin=i;$('create').click();return}
 if(!state.active||current().curated)browsing=false
 const a=target().ids
 if(a.includes(i))a.splice(a.indexOf(i),1)
 else a.push(i)
 render()
}
const originalCount=urls.length,importKey='cntknw.art.files.1'
const uploads=JSON.parse(localStorage.getItem(importKey)||'[]')
const all=state.list[0]
const likes=state.list.find(b=>b.curated)||{name:'Lazi’s List',curated:true,ids:Array.from({length:originalCount},(_,i)=>i)}
if(!state.list.includes(likes))state.list.push(likes)
likes.name='Lazi’s List'
const museum=await fetch('public-art/list.json').then(r=>r.json()).catch(()=>[])
const museumById=new Map(museum.map(x=>[100000+x.id,x]))
const curatedArt=JSON.parse(localStorage.getItem('cntknw.editor.art')||'null')
likes.ids=curatedArt??Array.from({length:originalCount},(_,i)=>i)
function group(kind,name,ids){
 let g=state.list.find(b=>b.kind===kind)
 if(!g){g={kind,curated:true};state.list.push(g)}
 Object.assign(g,{name,ids})
 return g
}
const publicArt=group('public','Public art',[...museumById.keys()])
const personal=group('uploads','My uploads',[])
const addArt=document.createElement('button')
addArt.textContent='＋ Add art'; addArt.title='Import images on this device'
$('create').after(addArt)
function target(){return state.active&&!current().curated?current():state.list.find(x=>x!==all&&!x.curated)}
function attach(b,i){
 b.onclick=()=>show(i)
 const wrap=document.createElement('article'),m=document.createElement('button')
 b.replaceWith(wrap);wrap.append(b,m);marks[i]=m;m.className='mark';m.onclick=()=>toggle(i)
}
document.querySelectorAll('main button').forEach(attach)
// Defer requests until masonry has placed each card near the viewport.
const artObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const entry of entries){
  const img=entry.target.querySelector('img')
  if(!img?.dataset.artSrc)continue
  if(entry.isIntersecting){img.loading='eager';if(!img.hasAttribute('src'))img.src=img.dataset.artSrc}
  else if(gridSizes[img.dataset.artSrc]){img.style.opacity='0';img.removeAttribute('src')}
 }
},{rootMargin:'650px 0px'}):null
function appendImage(file,name,i){
 const img=new Image(),b=document.createElement('button')
 urls[i]=typeof file==="string"?file:URL.createObjectURL(file);img.loading='lazy';img.decoding='async';img.alt=name;b.title=name;b.append(img)
 document.querySelector('main').append(b);attach(b,i)
 if(artObserver&&museumById.has(i)){
  img.dataset.artSrc=urls[i]
  const size=gridSizes[urls[i]]
  if(size)img.style.aspectRatio=size.join('/')
  img.style.opacity='0'
  img.onload=img.onerror=()=>img.style.removeProperty('opacity')
  artObserver.observe(b.parentElement)
 }
 else img.src=urls[i]
}
for(const [k,entry] of uploads.entries()){
 const file=await collectionFiles.access(entry.key)
 if(file)appendImage(file,entry.name,k+originalCount)
}
personal.ids=uploads.map((_,i)=>originalCount+i).filter(i=>urls[i])
const initial=Array.from({length:originalCount},(_,i)=>i)
for(const [i,x] of museumById)urls[i]=x.src
let galleryOrder=[],wallLimit=72,searchOrder=null
function ensureCards(order){
 for(const i of order.slice(0,wallLimit)){
  const x=museumById.get(i)
  if(x&&!marks[i])appendImage(x.src,[x.title,x.artist,x.date].filter(Boolean).join(' · '),i)
 }
}
function visibleOrder(){return searchOrder??galleryOrder}
function moreCards(){
 if(boardView||wallLimit>=visibleOrder().length)return
 const next=visibleOrder().slice(wallLimit,wallLimit+72)
 wallLimit+=72
 // Only extend the current grid. Rebuilding the whole wall loses keyboard
 // focus and repeatedly reflows every previous batch.
 if(curatingArt||searchOrder)return render()
 ensureCards(next)
 for(const i of next){
  const mark=marks[i],card=mark.parentElement
  card.hidden=false
  updateMark(i,mark)
  wall.append(card)
 }
 if(location.pathname.endsWith('/art-grid.html'))arrange(next)
 else positionGrid(next)
}
window.addEventListener('scroll',()=>{
 if(!boardView&&wall.getBoundingClientRect().bottom<innerHeight+1000)moreCards()
},{passive:true})
wallFocusSetup()
function wallFocusSetup(){
 document.querySelector('main').addEventListener('focusin',e=>{
  if(e.target.closest('article')===wall.lastElementChild)moreCards()
 })
}
const visibleOriginal=initial.filter(i=>likes.ids.includes(i))
all.ids=[...publicArt.ids,...visibleOriginal,...personal.ids]
const credit=document.createElement('div')
credit.style.cssText='font:14px Georgia;padding:10px;max-width:74vw;line-height:1.45'
$('view').querySelector('img').after(credit)
window.artLabel=i=>museumById.get(i)?.title||window.galleryRecords[i]?.description||uploads[i-originalCount]?.name||'Artwork '+(i+1)
window.artCredit=i=>{
 const x=museumById.get(i)
 credit.textContent=x?[x.title,x.artist,x.date,x.credit].filter(Boolean).join(' · '):artLabel(i)+(window.galleryRecords[i]?' · Artist unknown':'')
 if(x){
  const a=document.createElement('a');a.textContent=x.source+' · '+(x.license||'Public domain')+' ↗';a.href=x.url;a.target='_blank';a.rel='noopener';a.style.cssText='display:block;color:inherit'
  credit.append(a)
 }
 if(likes.ids.includes(i))credit.append(' · Lazi’s List')
}
const detailRoute=new URLSearchParams(location.search).get('detail')
const linkedId=detailRoute?.split('/')[1]
const deep=linkedId?Object.keys(urls).find(i=>(uploads[i-originalCount]?.key||String(i))===linkedId)??null:new URLSearchParams(location.search).get('art')

addArt.onclick=()=>collectionFiles.pick('image/jpeg,image/png,image/webp',async files=>{
 for(const file of files){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPG or WebP image.')
  const test=await createImageBitmap(file);test.close()
  const entry={key:crypto.randomUUID(),name:file.name}
  await collectionFiles.access(entry.key,file)
  const i=originalCount+uploads.length
  uploads.push(entry);localStorage.setItem(importKey,JSON.stringify(uploads))
  appendImage(file,file.name,i);all.ids.push(i);personal.ids.push(i);target()?.ids.push(i)
  state.active=state.list.indexOf(target()||personal);render()
 }
})
const browse=document.createElement('button')
let browsing=false
select.after(browse)
browse.onclick=()=>{browsing=!browsing;render()}

const selected=i=>!!target()?.ids.includes(i)
window.refreshPin=()=>{$('pin').textContent=(selected(window.inspecting)?'Remove from ':'＋ Add to ')+(target()?.name||'new gallery collection')}
$('pin').onclick=()=>toggle(window.inspecting)
const wall=document.querySelector('main'),shelf=document.createElement('div')
shelf.id='boardPage';wall.before(shelf)
function node(p,tag,title,cls){
 const el=document.createElement(tag);el.textContent=title||'';if(cls)el.className=cls;p.append(el);return el
}
const boardsTab=node(select.parentNode,'button','Collections','boardsTab')
select.before(boardsTab)
const collection=document.querySelector('.gTabs span')
const desktopMenu=location.pathname.endsWith('/Gallery.html')&&matchMedia('(min-width:761px)')
let updateMenu=()=>{},clearAtlas=()=>{}
if(desktopMenu){
 const row=select.parentElement,head=row.closest('header'),create=$('create')
 const views=node(head,'div','','galleryViews')
 const actions=node(document.body,'div','','collectionActions')
 shelf.before(actions)
 const collectionTab=node(views,'button','All works','allTab')
 collectionTab.onclick=()=>{state.active=0;switchView(false)}
 const strip=node(head,'div','','artQuick')
 strip.hidden=true
 const quick=node(strip,'input')
 quick.type='search';quick.placeholder='Quick search';quick.setAttribute('aria-label','Search art or artist')
 const count=node(strip,'output')
 const closeQuick=node(strip,'button','×')
 closeQuick.setAttribute('aria-label','Close quick search')
 clearAtlas=mountArtSearch(views,null,quick)
 const atlasButton=views.lastChild
 atlasButton.classList.add("atlasEntry")
 const lens=node(head,'button','','galleryLens')
 lens.setAttribute('aria-label','Search art')
 lens.innerHTML='<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>'
 strip.before(lens)
 head.addEventListener('click',e=>{
  if(e.target.closest('.galleryViews')&&e.target!==atlasButton){
   if(quick.deep?.open)quick.deep.close()
   if(!strip.hidden)finish(false)
  }
 },true)
 const empty=node(document.body,'div','','quickEmpty')
 node(empty,'p','0 works · No matching artwork.').setAttribute('role','status')
 node(empty,'button','Clear search').onclick=()=>{
  clearAtlas();quick.value='';atlasButton.textContent='Deep search'
  quickResults();quick.focus()
 }
 empty.hidden=true
 let previous,frame
 function quickResults(){
  if(strip.hidden)return
  const query=quick.value.trim()
  const unrestricted=!artFilter&&!query
  let n=0
  searchOrder=unrestricted?all.ids:all.ids.filter(id=>quick.matchesArt(id,query))
  n=searchOrder.length
  ensureCards(searchOrder)
  const wanted=new Set(searchOrder.slice(0,wallLimit))
  for(const id of Object.keys(marks))marks[id].parentElement.hidden=!wanted.has(+id)
  for(const id of wanted)if(marks[id])wall.append(marks[id].parentElement)
  count.textContent=n.toLocaleString()+(n===1?' work':' works')
  empty.hidden=!!n
  positionGrid()
 }
 function finish(restore){
  if(quick.deep?.open)quick.deep.close()
  searchOrder=null
  cancelAnimationFrame(frame)
  strip.hidden=empty.hidden=true
  head.classList.remove('searchingArt')
  lens.setAttribute('aria-expanded','false')
  const home=desktopMenu.matches?views:row;home.append(atlasButton)
  atlasButton.textContent=artFilter?'Deep search · '+artFilter.ids.size:'Deep search'
  atlasButton.hidden=desktopMenu.matches&&!artFilter
  if(restore){
   state.active=previous.active;boardView=previous.board;browsing=previous.browsing
   render();scrollTo(0,previous.scroll);lens.focus()
  }
 }
 quick.applied=()=>finish(false)
 quick.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(quickResults);scrollTo(0,0)}
 strip.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(true)}
  if(e.key==='Enter'&&e.target===quick)e.preventDefault()
 }
 quick.addEventListener('blur',()=>requestAnimationFrame(()=>{
  if(document.hasFocus()&&!strip.hidden&&!quick.value&&!strip.contains(document.activeElement)&&!quick.deep?.open)finish(true)
 }))
 document.addEventListener('keydown',e=>{
  if(!desktopMenu.matches||document.querySelector('dialog:modal')||e.target.closest('input,textarea,select,[contenteditable]'))return
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();lens.click()}
  if(e.key==='Escape'&&quick.deep?.open)quick.deep.close()
 })
 closeQuick.onclick=()=>finish(true)
 lens.setAttribute('aria-expanded','false')
 lens.onclick=()=>{
  if(!strip.hidden){if(quick.deep?.open)quick.deep.close();quick.focus();quick.select();return}
  previous={active:state.active,board:boardView,browsing,scroll:scrollY}
  boardView=browsing=false
  paintBoards()
  head.classList.add('searchingArt')
  strip.hidden=false;quick.value=artFilter?.q||''
  strip.insertBefore(atlasButton,closeQuick)
  atlasButton.hidden=false;atlasButton.textContent='Deep search'
  lens.setAttribute('aria-expanded','true')
  quickResults();scrollTo(0,0);quick.focus();quick.select()
 }
 function arrangeHeader(){
  const wide=desktopMenu.matches;quick.placeholder=wide&&matchMedia('(pointer:fine)').matches?'Quick search     /':'Quick search'
  views.hidden=!wide;if(wide)strip.before(lens);else head.querySelector('.gTop').append(lens)
  if(!strip.hidden)finish(true)
  if(wide){views.append(select,boardsTab,browse,atlasButton);atlasButton.hidden=!artFilter;actions.append(create,addArt)}
  else{row.append(boardsTab,select,browse,atlasButton);atlasButton.hidden=false;actions.append(create,addArt)}
 }
 updateMenu=()=>{
  atlasButton.classList.toggle("filtered",!!artFilter)
  atlasButton.hidden=strip.hidden&&desktopMenu.matches&&!artFilter;if(!strip.hidden)quickResults();collectionTab.hidden=!boardView||curatingArt
  boardsTab.onclick=()=>{if(!strip.hidden)finish(false);switchView(desktopMenu.matches?true:!boardView)}
 }
 desktopMenu.addEventListener('change',arrangeHeader)
 arrangeHeader()
}
let boardView=location.hash==='#boards',dragArt,dragRow
function switchView(on){
 if(on)clearAtlas()
 boardView=on;browsing=false
 history.replaceState(null,'',location.pathname+(on?'#boards':''))
 render();scrollTo(0,0)
}
boardsTab.onclick=()=>switchView(!boardView)
collection.onclick=()=>switchView(false)
function paintBoards(){
 const visible=boardView&&!curatingArt
 shelf.hidden=!visible;wall.hidden=visible
 select.hidden=visible;browse.hidden||=visible
 boardsTab.hidden=curatingArt
 boardsTab.setAttribute('aria-pressed',visible)
 document.body.classList.toggle('boardsOpen',visible);updateMenu()
 if(!visible){shelf.replaceChildren();return}
 const positions=new Map([...shelf.children].map(x=>[x.dataset.num,x.lastChild.scrollLeft]))
 shelf.replaceChildren()
 const own=state.list.filter(b=>b!==all&&!b.curated)
 const groups=[...own,likes,publicArt,personal].filter(b=>!b.curated||b.ids.length)
 state.order??=[]
 const rank=b=>state.order.indexOf(state.list.indexOf(b))
 groups.sort((a,b)=>(rank(a)<0?own.includes(a)?-1:999:rank(a))-(rank(b)<0?own.includes(b)?-1:999:rank(b)))
 for(const b of groups){
 const index=state.list.indexOf(b)
 const block=node(shelf,'section','','artShelf'),head=node(block,'div','','artHead')
 block.dataset.num=index
 const grip=node(head,'button','⠿','boardGrip');grip.setAttribute('aria-label','Reorder '+b.name);grip.draggable=true;grip.title='Drag to reorder collections'
 grip.ondragstart=e=>{dragRow=b;e.dataTransfer.setData('text/plain',b.name)}
 grip.ondragend=clearDrop
 const title=node(head,'button',b.name,'artTitle')
 node(head,'small',b.ids.length.toLocaleString())
 function visit(){state.active=index;switchView(false)}
 title.onclick=visit
 if(!b.curated){
 const edit=node(head,'button','•••','editBoard');edit.title='Board options'
 edit.onclick=()=>{
 const modal=node(document.body,'dialog','','boardOptions')
 modal.onclose=()=>modal.remove()
 node(modal,'h2',b.name)
 const field=node(modal,'input');field.value=b.name;field.maxLength=42;field.setAttribute('aria-label','Collection name')
 node(modal,'button','Rename collection').onclick=()=>{if(field.value.trim()){b.name=field.value.trim();modal.close();render()}}
 node(modal,'button','Delete collection').onclick=()=>{
 modal.replaceChildren();node(modal,'p','Delete “'+b.name+'”? The artworks stay in your collection.')
 node(modal,'button','Cancel').onclick=()=>modal.close()
 node(modal,'button','Delete collection').onclick=()=>{
 state.list.splice(index,1);state.active=0;state.order=groups.filter(x=>x!==b).map(x=>state.list.indexOf(x));modal.close();render()
 }
 }
 node(modal,'button','Close').onclick=()=>modal.close();modal.showModal()
 }
 }
 node(head,'button','View all','viewBoard').onclick=visit
 const strip=node(block,'div','','artRun')
 if(!b.ids.length)node(strip,'span',b.curated?'—':'Drop artwork here')
 let cursor=0
 function extend(){
 const end=b.curated?Math.min(b.ids.length,cursor+32):b.ids.length
 for(;cursor<end;cursor++){
 const i=b.ids[cursor]
 if(!urls[i])continue
 const item=node(strip,'div','','artItem');item.dataset.art=i
 const open=node(item,'button'),img=node(open,'img');img.loading='lazy';img.decoding='async';img.src=urls[i];img.alt=artLabel(i);img.draggable=false
 open.onclick=()=>{{if(!b.curated){state.active=index;localStorage.setItem(key,JSON.stringify(state))}show(i,b.ids)}}
 item.draggable=true
 item.ondragstart=e=>{dragArt={b,i};e.dataTransfer.setData('text/plain',artLabel(i));e.dataTransfer.effectAllowed='copyMove'}
 item.ondragend=clearDrop
 if(!b.curated){
 const remove=node(item,'button','×','artRemove');remove.title='Remove from '+b.name
 remove.onclick=()=>{b.ids=b.ids.filter(v=>v!==i);render()}
 }
 }
 }
 extend()
 const saved=positions.get(String(index))||0
 while(cursor<b.ids.length&&strip.scrollWidth<saved+strip.clientWidth)extend()
 strip.scrollLeft=saved
 strip.onscroll=()=>{if(strip.scrollLeft+strip.clientWidth>strip.scrollWidth-700)extend()}
 strip.onfocusin=e=>{if(e.target.closest('.artItem')===strip.lastElementChild)extend()}
 function insert(e){return [...strip.querySelectorAll('.artItem')].find(x=>{const r=x.getBoundingClientRect();return e.clientX<r.left+r.width/2})}
 block.ondragover=e=>{
 if(!dragRow&&(!dragArt||b.curated))return
 e.preventDefault();clearHints()
 if(dragRow){block.classList.add(e.clientY<block.getBoundingClientRect().top+block.offsetHeight/2?'above':'below');return}
 e.dataTransfer.dropEffect=dragArt.b.curated||e.ctrlKey||e.altKey?'copy':'move'
 block.classList.add('dropping')
 const r=strip.getBoundingClientRect()
 if(e.clientX<r.left+38||e.clientX>r.right-38)strip.scrollLeft+=e.clientX<r.left+38?-25:25
 const next=insert(e)
 if(next)next.classList.add('beforeArt');else strip.lastElementChild?.classList.add('afterArt')
 }
 block.ondrop=e=>{
 if(!dragRow&&(!dragArt||b.curated))return
 e.preventDefault()
 if(dragRow){
 const pos=groups.indexOf(b)+(e.clientY>=block.getBoundingClientRect().top+block.offsetHeight/2?1:0)
 state.order=[...groups.slice(0,pos).filter(v=>v!==dragRow),dragRow,...groups.slice(pos).filter(v=>v!==dragRow)].map(v=>state.list.indexOf(v))
 }else{
 const {b:src,i}=dragArt,next=insert(e)
 const at=next?b.ids.indexOf(+next.dataset.art):b.ids.length
 b.ids=[...b.ids.slice(0,at).filter(x=>x!==i),i,...b.ids.slice(at).filter(x=>x!==i)]
 if(!src.curated&&src!==b&&!e.ctrlKey&&!e.altKey)src.ids=src.ids.filter(x=>x!==i)
 }
 clearDrop();render()
 }
 }
}
function clearHints(){shelf.querySelectorAll('.above,.below,.dropping,.beforeArt,.afterArt').forEach(n=>n.classList.remove('above','below','dropping','beforeArt','afterArt'))}
function clearDrop(){dragRow=dragArt=null;clearHints()}
const studyArt=node($('view').querySelector('footer'),'button','Study','studyArt')
let gridLayout
function positionGrid(batch){
 if(location.pathname.endsWith('art-grid.html')||boardView)return
 wall.style.cssText='position:relative;columns:auto!important;padding:0;margin:0 max(3vw,min(48px,5vw)) 3vw'
 const width=wall.clientWidth
 if(!width)return
 const cols=width<550?2:width<880?3:4,gap=cols===2?10:18
 const append=Array.isArray(batch)&&gridLayout?.width===width
 const w=(width-(cols-1)*gap)/cols,levels=append?gridLayout.levels:Array(cols).fill(0)
 gridLayout={width,levels}
 for(const card of append?batch.map(id=>marks[id].parentElement):wall.children){
  if(card.hidden)continue
  const img=card.querySelector('img')
  const [x,y]=gridSizes[img.dataset.artSrc||img.getAttribute('src')]||[img.naturalWidth||1,img.naturalHeight||1]
  const top=Math.min(...levels),col=levels.indexOf(top)
  card.style.cssText='position:absolute;left:'+col*(w+gap)+'px;top:'+top+'px;width:'+w+'px;margin:0'
  levels[col]+=w*y/x+gap
 }
 wall.style.height=Math.max(...levels)+'px'
}
new ResizeObserver(()=>{if(wall.clientWidth!==gridLayout?.width)positionGrid()}).observe(wall)
wall.addEventListener('load',e=>{if(e.target.src.startsWith('blob:'))positionGrid()},true)
const viewerDialog=$('view')
if(parent.openPassage){
 const spaces=node(viewerDialog,'button','Spaces','viewerSpaces')
 spaces.style.cssText='position:absolute;left:50%;transform:translateX(-50%);top:8px;z-index:9;background:#191613dd;color:#fff5dc;border-radius:24px;padding:10px 17px;font:italic 16px Georgia'
 spaces.onclick=()=>parent.openPassage()
 new MutationObserver(()=>parent.document.body.classList.toggle('artViewing',viewerDialog.open)).observe(viewerDialog,{attributes:true,attributeFilter:['open']})
}
studyArt.onclick=()=>{
 const i=window.inspecting
 const modal=node(document.body,'dialog','','artDesk')
 node(modal,'button','← Gallery','deskFallback').onclick=()=>modal.close()
 const frame=node(modal,'iframe');frame.title='Artwork study';frame.style.visibility='hidden'
 const art={name:artLabel(i),src:urls[i],id:uploads[i-originalCount]?.key||String(i)}
 art.link=detailRoute
 const info=museumById.get(i)
 art.credit=info?[info.title,info.artist,info.date,info.credit].filter(Boolean).join(' · '):art.name
 const pending=node(modal,'div','','artPending')
 pending.style.cssText='position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:16px;background:#191713;color:#eee3cb;text-align:center;padding:25px;z-index:3'
 const preview=node(pending,'img');preview.alt=art.name;preview.src=art.src
 preview.style.cssText='max-width:80vw;max-height:53vh;object-fit:contain'
 const status=node(pending,'div','Opening '+art.name+'…');status.setAttribute('role','status')
 const back=modal.querySelector('.deskFallback')
 back.style.cssText='position:absolute;z-index:5;top:8px;left:8px;padding:10px;color:#fff'
 const retry=node(pending,'button','Retry');retry.hidden=true;retry.style.cssText='font:italic 18px Georgia;color:inherit;padding:12px;text-decoration:underline'
 retry.onclick=()=>{modal.close();studyArt.click()}
 function recover(){retry.hidden=false;status.textContent=frame.dataset.workspace?'The artwork is taking longer to load.':'Study is taking longer to open.'}
 const timer=setTimeout(recover,9000)
 frame.studyReady=image=>{
  frame.dataset.workspace='ready'
  const reveal=()=>{if(!modal.open)return;clearTimeout(timer);frame.dataset.image='ready';pending.remove();back.hidden=true;frame.style.visibility='visible'}
  if(image.complete&&image.naturalWidth)reveal()
  else{image.addEventListener('load',reveal,{once:true});image.addEventListener('error',recover,{once:true});if(image.complete)recover()}
 }
 frame.artwork=art
 frame.leaveStudy=()=>modal.close()
 modal.onclose=()=>{clearTimeout(timer);modal.remove()}
 frame.addEventListener('load',()=>{
  if(frame.style.visibility==='visible')modal.querySelector('.deskFallback').hidden=true
  if(parent!==window&&parent.bind)parent.bind(frame.contentWindow)
 })
 frame.src='Reader.html?artStudy=1'
 modal.showModal()
}

let curatingArt=false
window.setCuration=on=>{
 curatingArt=on
 document.body.toggleAttribute('data-picking',on)
 select.disabled=on
 render()
}
document.addEventListener('click',e=>{
 if(!curatingArt)return
 const card=e.target.closest('main article')
 if(!card)return
 e.preventDefault();e.stopImmediatePropagation()
 const i=marks.indexOf(card.querySelector('.mark'))
 if(i<0)return
 likes.ids=likes.ids.includes(i)?likes.ids.filter(n=>n!==i):[...likes.ids,i]
 localStorage.setItem('cntknw.editor.art',JSON.stringify(likes.ids))
 all.ids=[...publicArt.ids,...initial.filter(n=>likes.ids.includes(n)),...personal.ids]
 render()
},true)
function updateMark(i,m,label=artLabel(i)){
 m.style.cssText=''
 m.setAttribute('aria-label',(selected(i)?'Remove from ':'Add to ')+(target()?.name||'new gallery collection')+' · '+label)
 m.textContent=selected(i)?'✓':'+'
 m.setAttribute('aria-pressed',selected(i))
 m.title=(selected(i)?'Remove from ':'Add to ')+(target()?.name||'new gallery collection')
 }
function render(){
 localStorage.setItem(key,JSON.stringify(state))
 select.replaceChildren(...[all,likes,publicArt,personal,...state.list.filter(b=>b!==all&&!b.curated)].filter(b=>b===current()||!b.curated||b.ids.length).map(b=>new Option(b.name+' · '+b.ids.length,state.list.indexOf(b),false,b===current())))
 browse.hidden=!state.active||!!current().curated
 browse.textContent=browsing?'View collection':'＋ Curate'
 galleryOrder=(curatingArt?[...initial,...publicArt.ids,...personal.ids]:browsing&&!current().curated?all.ids:current().ids).filter(i=>urls[i]&&(!artFilter||artFilter.ids.has(i)))
 if(!boardView)ensureCards(galleryOrder)
 const shown=new Set(galleryOrder.slice(0,wallLimit))
 if(curatingArt)select.replaceChildren(new Option('Lazi’s List · '+likes.ids.length))
 for(const key of Object.keys(marks)){
 const i=Number(key),m=marks[i]
 const label=artLabel(i),img=m.parentElement.querySelector('img')
 if(window.galleryRecords[i]?.description){img.alt=label+' · Artist unknown';img.parentElement.title=img.alt}
 m.parentElement.hidden=!shown.has(i)||!!artFilter&&!artFilter.ids.has(i)
 if(curatingArt){
 const yes=likes.ids.includes(i)
 m.textContent=yes?'✓':'+'
 m.title=(yes?'Remove from ':'Add to ')+'Lazi’s List'
 m.setAttribute('aria-label',m.title+' · '+label);m.setAttribute('aria-pressed',yes)
 m.style.cssText='opacity:1;visibility:visible;background:'+(yes?'#f4daaa;color:#201c16':'#191711dd;color:white')
 continue
 }
 updateMark(i,m,label)
 }
 if(!browsing&&!curatingArt)for(const i of current().ids)if(marks[i])wall.append(marks[i].parentElement)
 positionGrid()
 paintBoards()
 refreshPin()
}
select.onchange=()=>{clearAtlas();state.active=Number(select.value);browsing=!!state.active&&!current().curated&&!current().ids.length;render()}
if(location.pathname.endsWith('/Gallery.html')){
 const viewer=$('view'),pic=viewer.querySelector('img'),original=window.show
 const desktop=matchMedia('(min-width:761px)')
 const saveMenu=node(viewer,'div','','artSaveMenu')
 saveMenu.id='artSaveMenu';saveMenu.popover='auto'
 const saveAction=node(studyArt.parentElement,'button','Save','artSave')
 studyArt.before(saveAction)
 saveAction.popoverTargetElement=saveMenu
 saveMenu.append($('pin'),$('keep'))
 saveMenu.addEventListener('beforetoggle',e=>{
  if(e.newState!=='open')return
  const rect=saveAction.getBoundingClientRect()
  saveMenu.style.bottom=(innerHeight-rect.top+8)+'px'
  saveMenu.style.right=Math.max(12,innerWidth-rect.right)+'px'
 })
 saveMenu.onclick=()=>saveMenu.hidePopover()
 viewer.addEventListener('close',()=>saveMenu.hidePopover())
 const ids=new Map(Object.keys(marks).map(i=>[marks[i].parentElement,+i]))
 const atmosphere=node(viewer,'section','','atmosphere')
 atmosphere.setAttribute('aria-hidden','true')
 const glow=node(atmosphere,'canvas')
 const grain=node(atmosphere,'canvas')
 grain.width=grain.height=160
 const ctx=grain.getContext('2d'),noise=ctx.createImageData(160,160)
 for(let i=0;i<noise.data.length;i+=4){noise.data.fill(Math.random()*255,i,i+3);noise.data[i+3]=255}
 ctx.putImageData(noise,0,0)
 atmosphere.style.setProperty('--grain','url('+grain.toDataURL()+')')
 grain.remove()
 const tools=node(viewer,'section','','artSettings')
 const count=node(tools,'output')
 const blur=node(tools,'button','Blurred background')
 blur.setAttribute('role','switch')
 const arrows=[-1,1].map(dir=>{
  const b=node(viewer,'button','','stepArt')
  b.setAttribute('aria-label',dir<0?'Previous artwork':'Next artwork')
  b.innerHTML='<svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="'+(dir<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>'
  b.onclick=()=>step(dir)
  return b
 })
 let list=[],pos=0,total=0,last=0,locked=0
 const key='cntknw.gallery.blur'
 function paint(){
  if(!desktop.matches||!viewer.open||atmosphere.hidden||!pic.complete||!pic.naturalWidth)return
  glow.width=96;glow.height=Math.max(1,Math.min(256,Math.round(96*pic.naturalHeight/pic.naturalWidth)))
  glow.getContext('2d').drawImage(pic,0,0,glow.width,glow.height)
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)glow.animate([{opacity:.2},{opacity:1}],{duration:310})
 }
 function setBlur(on){
  atmosphere.hidden=!on
  blur.setAttribute('aria-checked',String(on))
  viewer.classList.toggle('lit',on)
  paint()
 }
 blur.onclick=()=>{
  setBlur(atmosphere.hidden)
  localStorage.setItem(key,atmosphere.hidden?'off':'on')
 }
 pic.addEventListener('load',paint)
 desktop.addEventListener('change',paint)
 function display(){
  const i=list[pos]
  original(i)
  pic.alt=artLabel(i);credit.scrollTop=0
  count.textContent=(pos+1)+' / '+list.length
  arrows[0].disabled=pos===0;arrows[1].disabled=pos===list.length-1
  setBlur(localStorage.getItem(key)!=='off')
  for(const j of [pos-1,pos+1])if(list[j]!=null)new Image().src=urls[list[j]]
 }
 window.show=(i,group)=>{
  list=group?group.filter(k=>urls[k]):visibleOrder().slice()
  if(!list.includes(i))list=[i]
  pos=list.indexOf(i);last=total=locked=0;display()
 }
 function step(dir){
  if(list[pos+dir]==null)return
  pos+=dir;display()
 }
 viewer.addEventListener('wheel',e=>{
  if(!desktop.matches||e.defaultPrevented||e.ctrlKey||e.metaKey||!e.deltaY)return
  if(credit.contains(e.target)&&credit.scrollHeight>credit.clientHeight)return
  e.preventDefault()
  const now=performance.now(),dy=e.deltaY*(e.deltaMode?40:1)
  if(now-last>150||total*dy<0)total=0
  last=now
  if(now<locked)return
  total+=dy
  if(Math.abs(total)<42)return
  step(Math.sign(total));total=0;locked=now+230
 },{passive:false})
 viewer.addEventListener('keydown',e=>{
  if(!desktop.matches||e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
 })
}

render()
if(deep!==null&&urls[+deep]){show(+deep);if(detailRoute||new URLSearchParams(location.search).get('study')==='1')studyArt.click()}
window.catalogueReady=true
if(document.readyState!=="loading")window.revealSpace?.()
