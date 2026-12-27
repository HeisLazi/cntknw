const $=id=>document.getElementById(id), select=$('boards')
const key='cntknw.exhibition.v1'
const state=JSON.parse(localStorage.getItem(key)||'null')||{active:0,list:[{name:'All works',ids:urls.map((_,i)=>i)}]}
const current=()=>state.list[state.active], marks=[]
let pendingPin=null
const form=document.createElement('dialog')
form.innerHTML='<form method=dialog><p>Name your board</p><input required maxlength=42 placeholder="Board name"> <button>Create</button> <button formnovalidate value="cancel">Cancel</button></form>'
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
function appendImage(file,name,i){
 const img=new Image(),b=document.createElement('button')
 urls[i]=typeof file==="string"?file:URL.createObjectURL(file);img.src=urls[i];img.alt=name;img.loading='lazy';b.title=name;b.append(img)
 document.querySelector('main').append(b);attach(b,i)
}
for(const [k,entry] of uploads.entries()){
 const file=await collectionFiles.access(entry.key)
 if(file)appendImage(file,entry.name,k+originalCount)
}
personal.ids=uploads.map((_,i)=>originalCount+i).filter(i=>urls[i])
const initial=Array.from({length:originalCount},(_,i)=>i)
for(const [i,x] of museumById)appendImage(x.src,[x.title,x.artist,x.date].filter(Boolean).join(' · '),i)
const visibleOriginal=initial.filter(i=>likes.ids.includes(i))
all.ids=[...publicArt.ids,...visibleOriginal,...personal.ids]
const credit=document.createElement('div')
credit.style.cssText='font:14px Georgia;padding:10px;max-width:74vw;line-height:1.45'
$('view').querySelector('img').after(credit)
window.artLabel=i=>museumById.get(i)?.title||uploads[i-originalCount]?.name||'Artwork '+(i+1)
window.artCredit=i=>{
 const x=museumById.get(i)
 credit.textContent=x?[x.title,x.artist,x.date,x.credit].filter(Boolean).join(' · '):artLabel(i)
 if(x){
  const a=document.createElement('a');a.textContent='The Met · Public domain ↗';a.href=x.url;a.target='_blank';a.rel='noopener';a.style.cssText='display:block;color:inherit'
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
window.refreshPin=()=>{$('pin').textContent=(selected(window.inspecting)?'Remove from ':'＋ Add to ')+(target()?.name||'new board')}
$('pin').onclick=()=>toggle(window.inspecting)
const wall=document.querySelector('main'),shelf=document.createElement('div')
shelf.id='boardPage';wall.before(shelf)
function node(p,tag,title,cls){
 const el=document.createElement(tag);el.textContent=title||'';if(cls)el.className=cls;p.append(el);return el
}
const boardsTab=node(select.parentNode,'button','Boards','boardsTab')
select.before(boardsTab)
const collection=document.querySelector('.gTabs span')
let boardView=location.hash==='#boards',dragArt,dragRow
function switchView(on){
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
 document.body.classList.toggle('boardsOpen',visible)
 if(!visible)return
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
 const grip=node(head,'button','⠿','boardGrip');grip.draggable=true;grip.title='Drag to reorder boards'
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
 const field=node(modal,'input');field.value=b.name;field.maxLength=42;field.setAttribute('aria-label','Board name')
 node(modal,'button','Rename board').onclick=()=>{if(field.value.trim()){b.name=field.value.trim();modal.close();render()}}
 node(modal,'button','Delete board').onclick=()=>{
 modal.replaceChildren();node(modal,'p','Delete “'+b.name+'”? The artworks stay in your collection.')
 node(modal,'button','Cancel').onclick=()=>modal.close()
 node(modal,'button','Delete board').onclick=()=>{
 state.list.splice(index,1);state.active=0;state.order=groups.filter(x=>x!==b).map(x=>state.list.indexOf(x));modal.close();render()
 }
 }
 node(modal,'button','Close').onclick=()=>modal.close();modal.showModal()
 }
 }
 node(head,'button','View all ↗','viewBoard').onclick=visit
 const strip=node(block,'div','','artRun')
 if(!b.ids.length)node(strip,'span',b.curated?'—':'Drop artwork here')
 for(const i of b.ids){
 if(!urls[i])continue
 const item=node(strip,'div','','artItem');item.dataset.art=i
 const open=node(item,'button'),img=node(open,'img');img.src=urls[i];img.alt=artLabel(i);img.loading='lazy';img.draggable=false
 open.onclick=()=>{{if(!b.curated){state.active=index;localStorage.setItem(key,JSON.stringify(state))}show(i)}}
 item.draggable=true
 item.ondragstart=e=>{dragArt={b,i};e.dataTransfer.setData('text/plain',artLabel(i));e.dataTransfer.effectAllowed='copyMove'}
 item.ondragend=clearDrop
 if(!b.curated){
 const remove=node(item,'button','×','artRemove');remove.title='Remove from '+b.name
 remove.onclick=()=>{b.ids=b.ids.filter(v=>v!==i);render()}
 }
 }
 strip.scrollLeft=positions.get(String(index))||0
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
const studyArt=node($('view').querySelector('footer'),'button','Study ↗','studyArt')
studyArt.onclick=()=>{
 const i=window.inspecting
 const modal=node(document.body,'dialog','','artDesk')
 node(modal,'button','← Gallery','deskFallback').onclick=()=>modal.close()
 const frame=node(modal,'iframe');frame.title='Artwork study';frame.style.visibility='hidden'
 const art={name:artLabel(i),src:urls[i],id:uploads[i-originalCount]?.key||String(i)}
 art.link=detailRoute
 frame.openStudyProject=i=>{const url='Study.html?item='+i;if(parent.routeSpace)parent.routeSpace(url);else location.assign(url)}
 frame.artwork=art
 frame.leaveStudy=()=>modal.close()
 modal.onclose=()=>modal.remove()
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
function render(){
 localStorage.setItem(key,JSON.stringify(state))
 select.replaceChildren(...[all,likes,publicArt,personal,...state.list.filter(b=>b!==all&&!b.curated)].filter(b=>b===current()||!b.curated||b.ids.length).map(b=>new Option(b.name+' · '+b.ids.length,state.list.indexOf(b),false,b===current())))
 browse.hidden=!state.active||!!current().curated
 browse.textContent=browsing?'View board':'＋ Curate'
 const shown=new Set(curatingArt?[...initial,...publicArt.ids,...personal.ids]:browsing&&!current().curated?all.ids:current().ids)
 if(curatingArt)select.replaceChildren(new Option('Lazi’s List · '+likes.ids.length))
 for(const key of Object.keys(marks)){
 const i=Number(key),m=marks[i]
 m.parentElement.hidden=!shown.has(i)
 if(curatingArt){
 const yes=likes.ids.includes(i)
 m.textContent=yes?'✓':'+'
 m.title=(yes?'Remove from ':'Add to ')+'Lazi’s List'
 m.setAttribute('aria-label',m.title);m.setAttribute('aria-pressed',yes)
 m.style.cssText='opacity:1;visibility:visible;background:'+(yes?'#f4daaa;color:#201c16':'#191711dd;color:white')
 continue
 }
 m.style.cssText=''
 m.setAttribute('aria-label',(selected(i)?'Remove from ':'Add to ')+(target()?.name||'new board'))
 m.textContent=selected(i)?'✓':'+'
 m.setAttribute('aria-pressed',selected(i))
 m.title=(selected(i)?'Remove from ':'Add to ')+(target()?.name||'new board')
 }
 if(!browsing&&!curatingArt)for(const i of current().ids)if(marks[i])wall.append(marks[i].parentElement)
 paintBoards()
 refreshPin()
}
select.onchange=()=>{state.active=Number(select.value);browsing=!!state.active&&!current().curated&&!current().ids.length;render()}
render()

if(deep!==null&&urls[+deep]){show(+deep);if(detailRoute)studyArt.click()}
