const $=id=>document.getElementById(id), select=$('boards'), room=$('room')
const key='cntknw.exhibition.v1'
const state=JSON.parse(localStorage.getItem(key)||'null')||{active:0,list:[{name:'All works',ids:urls.map((_,i)=>i)},{name:'My board',ids:[]}]}
const current=()=>state.list[state.active], marks=[]
let changed=false,page=0,dispose,version=0
const form=document.createElement('dialog')
form.innerHTML='<form method=dialog><p>Name your board</p><input required maxlength=42 placeholder="Board name"> <button>Create</button> <button formnovalidate value="cancel">Cancel</button></form>'
document.body.append(form)
$('create').onclick=()=>{form.querySelector('input').value='';form.showModal()}
form.onclose=()=>{
 const name=form.querySelector('input').value.trim()
 if(name&&form.returnValue!=='cancel'){state.active=state.list.push({name,ids:[]})-1;render()}
}
function toggle(i){ changed=!room.hidden;
 if(!state.active)state.active=1
 const a=current().ids
 if(a.includes(i))a.splice(a.indexOf(i),1)
 else a.push(i)
 render()
}
document.querySelectorAll('main button').forEach((b,i)=>{
 b.onclick=()=>picking?pick(i):show(i)
 const wrap=document.createElement('article'),m=document.createElement('button')
 b.replaceWith(wrap);wrap.append(b,m);marks.push(m);m.className='mark';m.onclick=()=>toggle(i)
})
const selected=i=>state.list[state.active||1].ids.includes(i)
window.refreshPin=()=>{$('pin').textContent=(selected(window.inspecting)?'Remove from ':'＋ Add to ')+state.list[state.active||1].name}
$('pin').onclick=()=>toggle(window.inspecting)
function render(){
 localStorage.setItem(key,JSON.stringify(state))
 select.replaceChildren(...state.list.map((b,i)=>new Option(b.name+'   ·   '+b.ids.length,i,false,i===state.active)))
 marks.forEach((m,i)=>{
 m.textContent=selected(i)?'✓':'+'
 m.setAttribute('aria-pressed',selected(i))
 m.title=(selected(i)?'Remove from ':'Add to ')+state.list[state.active||1].name
 })
 $('enter').textContent='3D gallery ↗'
 refreshPin()
}
select.onchange=()=>{state.active=Number(select.value);render()}
render()
const storage='cntknw.gallery.four.v1',tray=$('choose')
let four=JSON.parse(localStorage.getItem(storage)||'null')||[23,9,2,36],draft,slot,picking=false,scroll=0
function leave(){
 version++;dispose?.();dispose=null;room.hidden=true;document.body.style.overflow=''
 $('swap').hidden=true
 if(location.hash==='#room')history.replaceState(null,'',location.pathname)
}
async function hang(){
 const token=++version
 room.hidden=false;document.body.style.overflow='hidden';room.focus()
 $('label').textContent='Four works'
 const mod=await import('./rain-walk.js')
 if(token===version)dispose=mod.mount(room,four,urls,i=>{$('swap').hidden=false;show(i)})
}
function choose(n){
 scroll=window.scrollY;leave();picking=true;draft=[...four];slot=n
 document.body.classList.add('picking');tray.hidden=false;window.scrollTo(0,0);paint()
}
function paint(){
 tray.innerHTML='<button>Cancel</button><span>Choose a replacement for work 0'+(slot+1)+'</span>'
 tray.firstChild.onclick=()=>finish(false)
 draft.forEach((id,i)=>{
  const b=document.createElement('button');b.className=i===slot?'current':''
  b.innerHTML='<img alt="Slot '+(i+1)+'" src="'+urls[id]+'">'
  b.onclick=()=>{slot=i;paint()};tray.append(b)
 })
 const save=document.createElement('button');save.textContent='Hang four ↗';save.onclick=()=>finish(true);tray.append(save)
}
function pick(id){
 let prev=draft.indexOf(id)
 if(prev>=0)draft[prev]=draft[slot]
 draft[slot]=id;slot=(slot+1)%4;paint()
}
function finish(save){
 if(save){four=draft;localStorage.setItem(storage,JSON.stringify(four))}
 picking=false;tray.hidden=true;document.body.classList.remove('picking');window.scrollTo(0,scroll);hang()
}
$('enter').onclick=hang;$('back').onclick=leave;$('next').onclick=()=>choose(0)
$('swap').onclick=()=>{$('view').close();choose(four.indexOf(window.inspecting))}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||document.querySelector('dialog[open]'))return
 if(picking)finish(false);else if(!room.hidden)leave()
})
if(location.hash==='#room')hang()

const qualityKey='cntknw.gallery.quality'
$('quality').value=localStorage.getItem(qualityKey)||'balanced'
$('quality').onchange=()=>localStorage.setItem(qualityKey,$('quality').value)
