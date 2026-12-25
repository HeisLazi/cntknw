const $=id=>document.getElementById(id)
const paths={Entrance:'index.html',Passage:'Passage-preview.html',Gallery:'Gallery.html','Library & reader':'Reader.html#archive',Study:'Study.html',Navigation:'Navigate.html#gallery'}
const key='cntknw.editor.edits', read=()=>JSON.parse(localStorage.getItem(key)||'{}')
const norm=s=>s.trim().replace(/\s+/g,' ')
const {rows}=await fetch('words.json').then(r=>r.json())
const map=new Map()
for(const r of rows){
 const id=[r.section,r.kind,r.s].join('|'),k=r.section+'|'+r.s
 if(!map.has(k))map.set(k,[])
 map.get(k).push({...r,id})
}
let curating=false,editing=true,active,last,edits=read(),timer,stack=[]
const records=new WeakMap(),attached=new WeakSet(),frames=new WeakSet()
function say(t,keep=false){
 clearTimeout(timer);$('hint').textContent=t
 if(!keep)timer=setTimeout(()=>$('hint').textContent='',3800)
}
function status(){
 $('status').textContent=Object.keys(edits).length+' edits'
 $('undo').disabled=!stack.length
 $('reset').disabled=!last||!(last.id in edits)
}
function value(r){return r.id in edits?edits[r.id]??'':r.s}
function save(r,v){
 const next=read()
 if(v===undefined||v===r.s)delete next[r.id];else next[r.id]=v
 try{localStorage.setItem(key,JSON.stringify(next));edits=next;status()}catch{say('Could not save. Browser storage is full.',true)}
}
function pick(section,s,kind,elem){
 const pool=map.get(section+'|'+s)||[]
 return pool.find(r=>r.kind===kind)??(elem?pool.find(r=>r.kind==='Dynamic'||r.kind==='Text'):null)
}
const avoid='script,style,svg,textarea,option,[contenteditable],#folio article,#grid .vol,#drawing,[data-writing],.journal,.ProseMirror'
function match(node,section){
 const p=node.parentElement
 if(!p||p.closest(avoid))return
 const old=records.get(node)
 if(old&&node.data===old.rendered)return old
 const s=norm(node.data)
 if(!s||s.length>550)return
 const kind=({BUTTON:'Button',A:'Link',H1:'Heading',H2:'Heading'})[p.tagName]||'Text'
 let r=pick(p.closest('#spaceTips')?'Help':section,s,kind,true)
 if(!r&&p.closest('dialog'))r=pick('Study links',s,kind,true)
 if(!r)return
 const rec={...r,original:node.data,rendered:node.data}
 records.set(node,rec);return rec
}
function paint(node,r){
 const v=value(r)
 const text=v===r.s?r.original:r.original.replace(/\S[\s\S]*\S|\S/,()=>v)
 r.rendered=text
 if(node.data!==text)node.data=text
}
function sectionOf(d){
 if(d.URL==='about:srcdoc'||d.URL.includes('Passage-preview'))return 'Passage'
 return Object.keys(paths).find(k=>d.location.pathname.endsWith('/'+paths[k].split('#')[0]))||'Entrance'
}
function scan(root,section){
 if(!root?.isConnected)return
 const doc=root.ownerDocument
 const one=node=>{const rec=match(node,section);if(rec)paint(node,rec)}
 if(root.nodeType===3){one(root);return}
 if(root.nodeType!==1||root.closest(avoid))return
 const walker=doc.createTreeWalker(root,4)
 while(walker.nextNode())one(walker.currentNode)
 for(const f of [...root.querySelectorAll('iframe'),...(root.tagName==='IFRAME'?[root]:[])])hook(f)
}
function refresh(frame=$('site')){
 const d=frame.contentDocument
 if(!d?.body)return
 scan(d.body,sectionOf(d))
 for(const f of d.querySelectorAll('iframe'))refresh(f)
}
function finish(cancel=false){
 const a=active;if(!a)return
 active=null
 const {node,rec,span,before}=a
 if(cancel)save(rec,before)
 else if(before!==edits[rec.id])stack.push([rec,before])
 if(span.isConnected)span.replaceWith(node)
 paint(node,rec);refresh();status()
 say(cancel?'Cancelled':before===edits[rec.id]?'':'Saved on this device')
}
function start(node,rec){
 finish()
 last=rec
 const d=node.ownerDocument,span=d.createElement('copy-field')
 span.contentEditable='plaintext-only';span.setAttribute('data-writing','');span.spellcheck=true
 span.textContent=value(rec)
 active={node,rec,span,before:edits[rec.id]}
 node.replaceWith(span)
 span.addEventListener('input',()=>{const v=span.textContent;save(rec,v.trim()?v:null)})
 span.addEventListener('blur',()=>{if(active?.span===span)finish()})
 span.focus({preventScroll:true})
 const sel=d.getSelection(),range=d.createRange();range.selectNodeContents(span);sel.removeAllRanges();sel.addRange(range)
 say('Type in place · Enter to finish · Esc to cancel',true);status()
}
function hook(frame){
 if(!frames.has(frame)){frames.add(frame);frame.addEventListener('load',()=>hook(frame))}
 const d=frame.contentDocument
 if(!d?.body||attached.has(d)||d.URL==='about:blank')return
 attached.add(d)
 const w=d.defaultView,section=sectionOf(d)
 if(frame===$('site'))$('pages').value=section
 const style=d.createElement('style')
 style.textContent='[data-writing]{font:inherit!important;letter-spacing:inherit!important;color:inherit!important;text-transform:inherit!important;cursor:text!important;pointer-events:auto!important;user-select:text!important;-webkit-user-select:text!important;outline:2px solid #f4b764!important;outline-offset:4px;background:#c486322b!important;caret-color:currentColor!important;min-width:.5em}[data-hover-copy]{outline:1px dashed #edb868!important;outline-offset:3px;cursor:text!important}html[data-copy-mode] #wordmark,html[data-copy-mode] h1,html[data-copy-mode] h2{pointer-events:auto!important}html[data-copy-mode] [data-writing]::selection{background:#a44c2f;color:white}'
 d.head.append(style)
 d.documentElement.toggleAttribute('data-copy-mode',editing)
 const attrs=new Map()
 for(const e of d.querySelectorAll('[aria-label],[placeholder],[title]'))for(const k of ['aria-label','placeholder','title']){
 const original=e.getAttribute(k);if(!original)continue
 const r=pick(section,norm(original),k,false);if(r&&r.id in edits)e.setAttribute(k,value(r))
 }
 const title=pick(section,d.title,'Tab title',false);if(title)d.title=value(title)
 w.setCuration?.(curating)
 scan(d.body,section)
 const observer=new MutationObserver(mutations=>{
 for(const m of mutations){
 if(m.type==='characterData')scan(m.target,section)
 else for(const n of m.addedNodes)scan(n,section)
 }
 })
 observer.observe(d.body,{childList:true,subtree:true,characterData:true})
 let hovered
 function locate(e){
 const x=e.clientX,y=e.clientY
 for(const p of d.elementsFromPoint(x,y)){
 if(p===d.body||p===d.documentElement||p.closest(avoid))continue
 for(const n of p.childNodes){
 if(n.nodeType!==3)continue
 const r=match(n,section);if(!r)continue
 const range=d.createRange();range.selectNodeContents(n)
 if([...range.getClientRects()].some(b=>x>=b.left-3&&x<=b.right+3&&y>=b.top-3&&y<=b.bottom+3))return [n,r]
 }
 }
 }
 const stop=e=>{e.stopImmediatePropagation();e.preventDefault()}
 w.addEventListener('pointermove',e=>{
 if(!editing||active)return
 const target=locate(e)?.[0].parentElement
 if(target!==hovered){hovered?.removeAttribute('data-hover-copy');hovered=target;hovered?.setAttribute('data-hover-copy','')}
 },true)
 w.addEventListener('pointerdown',e=>{
 if(!editing||e.target.closest('[data-writing]'))return
 const found=locate(e)
 stop(e)
 hovered?.removeAttribute('data-hover-copy');hovered=null
 if(found)start(...found)
 else if(active)finish()
 else say('Choose outlined site text. Switch to Browse to use controls.')
 },true)
 for(const type of ['mousedown','mouseup','pointerup','click','dblclick','submit'])w.addEventListener(type,e=>{
 if(!editing)return
 if(e.target.closest('[data-writing]')){e.stopImmediatePropagation();return}
 stop(e)
 },true)
 for(const type of ['keydown','keyup','keypress'])w.addEventListener(type,e=>{
 if(!editing)return
 e.stopImmediatePropagation()
 if(type==='keydown'&&!e.isComposing&&active&&['Escape','Enter'].includes(e.key)){e.preventDefault();finish(e.key==='Escape')}
 },true)
 w.addEventListener('pagehide',()=>observer.disconnect(),{once:true})
}
function setMode(on,c=false){curating=c; $("curate").setAttribute("aria-pressed",String(c));
 finish();editing=on
 for(const id of ['edit','browse'])$(id).setAttribute('aria-pressed',String(!c&&(id==='edit')===on))
 function apply(f){f.contentWindow?.setCuration?.(c);const d=f.contentDocument;if(!d)return;d.documentElement.toggleAttribute('data-copy-mode',on);d.querySelectorAll('[data-hover-copy]').forEach(n=>n.removeAttribute('data-hover-copy'));d.querySelectorAll('iframe').forEach(apply)}
 apply($('site'))
 say(c?'Click a book or artwork to toggle it on Lazi’s List. Checks show your picks.':on?'Click outlined text to rewrite it':'Browse normally. Switch back to Edit anywhere.')
}
$('curate').onclick=()=>setMode(false,true);$('edit').onclick=()=>setMode(true);$('browse').onclick=()=>setMode(false)
$('undo').onclick=()=>{finish();const prev=stack.pop();if(prev){last=prev[0];save(...prev);refresh();say('Undone')}}
$('reset').onclick=()=>{finish();if(last){stack.push([last,edits[last.id]]);save(last,undefined);refresh();say('Original wording restored')}}
$('move').onclick=()=>$('bar').classList.toggle('up')
$('hide').onclick=()=>{const mini=$('bar').classList.toggle('mini');$('hide').textContent=mini?'✎':'−';if(mini)setMode(false)}
for(const name of Object.keys(paths))$('pages').add(new Option(name,name))
function go(){finish();last=null;status();location.hash=encodeURIComponent($('pages').value);$('site').src=paths[$('pages').value]}
$('pages').onchange=go
const initial=decodeURIComponent(location.hash.slice(1));$('pages').value=Object.hasOwn(paths,initial)?initial:'Gallery'
window.addEventListener('storage',e=>{if(e.key===key){edits=read();refresh();status()}})
hook($('site'));go();say('Click text to edit it. Use Browse to move around.')
