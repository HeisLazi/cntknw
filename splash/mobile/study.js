;(()=>{
const phone=matchMedia('(max-width:760px),(hover:none) and (pointer:coarse)')
const host=document.createElement('div')
host.id='pocketStudy'
const root=host.attachShadow({mode:'open'})
root.append(document.getElementById('studyTemplate').content.cloneNode(true))
const get=q=>root.querySelector(q),studio=get('.studio'),field=get('#field'),plane=get('#plane'),dialog=get('dialog')
new MutationObserver(()=>document.body.toggleAttribute('data-study-dialog',dialog.open))
 .observe(dialog,{attributes:true,attributeFilter:['open']})
function reflectTheme(){studio.dataset.tone=document.documentElement.dataset.ui||'dark'}
new MutationObserver(reflectTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-ui']})
reflectTheme()
const side=document.createElement('aside')
studio.append(side)
let pinned=localStorage.getItem('cntknw.study.sidebar')!=='closed',desktop=false
const zoom=document.createElement('div')
zoom.id='zoom'
zoom.innerHTML='<button aria-label="Zoom out">−</button><output></output><button aria-label="Zoom in">+</button>'
get('#map').after(zoom)
zoom.firstChild.onclick=()=>zoomAt(z/1.2,field.clientWidth/2,field.clientHeight/2)
zoom.lastChild.onclick=()=>zoomAt(z*1.2,field.clientWidth/2,field.clientHeight/2)
const faceKey='cntknw.study.readFace',faceButton=get('#readFace')
let readFace
function applyReadingFace(name){
 readFace=typeLibrary.some(f=>f.name===name)?name:'Georgia'
 const family=readFace==='monospace'?readFace:'"'+readFace+'", Georgia, serif'
 studio.style.setProperty('--read-face',family)
 faceButton.querySelector('span').textContent=readFace==='Palatino Linotype'?'Palatino':readFace
 faceButton.title='Reading font · '+readFace
}
applyReadingFace(localStorage.getItem(faceKey))
faceButton.onclick=()=>{
 const top=field.getBoundingClientRect().top
 const anchor=[...cards.values()].find(el=>el.getBoundingClientRect().bottom>top)
 const sample=anchor?.querySelector('.prose,.excerpt,p,h2')?.textContent||get('h1').textContent
 chooseFace(readFace,sample,name=>{
 const offset=anchor?.getBoundingClientRect().top
 applyReadingFace(name)
 localStorage.setItem(faceKey,name)
 const restore=()=>{if(reading&&anchor?.isConnected&&readFace===name)field.scrollTop+=anchor.getBoundingClientRect().top-offset}
 restore()
 document.fonts.ready.then(restore)
 })
}
const sizeKey='cntknw.study.readSize'
const sizeBar=get('#readSize'),[smaller,normal,larger]=sizeBar.querySelectorAll('button')
let percent=Number(localStorage.getItem(sizeKey))||100
function scaleRead(value){
 percent=Math.max(80,Math.min(200,value))
 studio.style.setProperty('--read-scale',percent/100)
 sizeBar.querySelector('output').textContent=percent+'%'
 smaller.disabled=percent<=80
 larger.disabled=percent>=200
}
function resizeRead(value){
 const top=field.getBoundingClientRect().top
 const anchor=[...cards.values()].find(el=>el.getBoundingClientRect().bottom>top)
 const offset=anchor?.getBoundingClientRect().top
 scaleRead(value)
 if(anchor)field.scrollTop+=anchor.getBoundingClientRect().top-offset
 localStorage.setItem(sizeKey,percent)
}
smaller.onclick=()=>resizeRead(percent-10)
larger.onclick=()=>resizeRead(percent+10)
normal.onclick=()=>resizeRead(100)
scaleRead(percent)
const pref='cntknw.study.layout'
let map=localStorage.getItem(pref)==='map',reading=false,mode,x=0,y=0,z=1,drag,base,topZ=5,linking=false,from=null
const points=new Map(),views=new Map()
let current='',ids=[],cards=new Map(),positions,activeWidth
const savedScope=()=>overview?'overview':String(s.folder)
const group=()=>overview?s.folders.map((_,i)=>i):members().filter(i=>items[i])
const getImage=o=>o?.image||pics[o?.p]
const temporary=new Map()
const files=JSON.parse(localStorage.getItem('cntknw.art.files.1')||'[]')
function fileId(o){
 if(o?.gallery==null||!o.image?.startsWith('blob:'))return
 return files[o.gallery-__GALLERY_COUNT__]?.key
}
const visual=o=>o&&(o.artId||(!badge(o)&&getImage(o)))
function picture(o){
 if(o.artId)return cropTag(o)
 const file=fileId(o)
 if(file)return '<img draggable="false" alt="'+esc(o.n)+'" data-file="'+esc(file)+'">'
 const src=getImage(o)
 return '<img draggable="false" alt="'+esc(o.n)+'" src="'+esc(src)+'">'
}
function loadCrops(container){
 for(const img of container.querySelectorAll('img[data-file]')){
 const k=img.dataset.file
 if(!temporary.has(k))temporary.set(k,collectionFiles.access(k).then(blob=>URL.createObjectURL(blob)).catch(()=>null))
 temporary.get(k).then(url=>{if(url)img.src=url;else img.alt='Artwork unavailable'})
 }
 for(const img of container.querySelectorAll('img[data-crop]')){
 const k=img.dataset.crop
 if(crops.has(k))img.src=crops.get(k)
 else paintArtThumb(img).then(()=>{if(img.src)crops.set(k,img.src)})
 }
}
function card(el,i){
 if(overview){
 const f=s.folders[i],list=f.ids.map(j=>items[j]).filter(o=>o&&!o.retired)
 const img=list.find(visual)
 el.className=img?'art':'note'
 el.innerHTML=(img?picture(img):'<small class="kind">Nodus</small>')+'<h2>'+esc(f.n)+'</h2><p class="stub">'+list.length+(list.length===1?' item':' items')+'</p>'
 return
 }
 const o=items[i],art=visual(o),quote=o.t==='Quote'
 el.className=art?'art':quote?'quote':'note'
 const text=reading&&o.rich?'<div class="prose">'+cleanNote(o.rich)+'</div>':'<p class="'+(reading?'':'excerpt')+'">'+esc(o.d||'')+'</p>'
 const name='<h2>'+esc(o.n)+'</h2>',source='<cite>'+esc(o.src||o.t)+'</cite>'
 el.innerHTML=art?picture(o)+name+source+(reading&&o.d!==o.n?text:''):quote?text+source:'<small class="kind">'+esc(o.t)+'</small>'+name+text
}
function transform(){zoom.querySelector('output').textContent=Math.round(z*100)+'%';plane.style.transform=reading?'none':'translate('+x+'px,'+y+'px) scale('+z+')'}
function resetView(){x=y=0;z=1;field.scrollTop=0;transform()}
function remember(){if(current)views.set(current,{x,y,z,scroll:field.scrollTop})}
const notice=document.createElement('div')
notice.id='linkNotice';notice.setAttribute('role','status');studio.append(notice)
function related(i){
 const links=new Set()
 for(const pair of s.connections?.[savedScope()]||[])if(pair.includes(i))links.add(pair.find(j=>j!==i))
 if(!overview)for(const j of ids)if(items[i].refs?.includes(j)||items[j].refs?.includes(i))links.add(j)
 return [...links].filter(j=>cards.has(j)&&j!==i)
}
function showLinks(i){
 const links=related(i)
 sheet('Connections','<p>'+esc((overview?s.folders:items)[i].n)+'</p>')
 for(const j of links)action((overview?s.folders:items)[j].n,()=>{focusCard(j);cards.get(j).focus({preventScroll:true})},dialog,'row')
}
function counts(){
 for(const [i,el] of cards){
  el.querySelector('.linkCount')?.remove()
  const n=related(i).length
  if(!n)continue
  const b=document.createElement('span');b.className='linkCount';b.textContent=n+(n===1?' connection':' connections')
  b.onpointerdown=e=>e.stopPropagation()
  b.onclick=e=>{e.stopPropagation();showLinks(i)}
  el.append(b)
 }
}
function connect(){
 get('#threads')?.remove()
 if(reading)return
 const paths=[],seen=new Set()
 function line(a,b){
 const one=cards.get(a),two=cards.get(b),pair=[a,b].sort().join(':')
 if(!one||!two||seen.has(pair))return
 seen.add(pair)
 const l=one.offsetLeft+one.offsetWidth/2,t=one.offsetTop+one.offsetHeight/2
 const r=two.offsetLeft+two.offsetWidth/2,u=two.offsetTop+two.offsetHeight/2,m=(l+r)/2
 paths.push('<path d="M'+l+' '+t+' C'+m+' '+t+' '+m+' '+u+' '+r+' '+u+'"/>')
 }
 for(const pair of s.connections?.[savedScope()]||[])line(...pair)
 if(!overview)for(const i of ids)for(const j of items[i].refs||[])line(i,j)
 if(paths.length)plane.insertAdjacentHTML('afterbegin','<svg id="threads" aria-hidden="true" width="2000" height="2000" viewBox="-900 -900 2000 2000" fill="none" stroke="'+(map?'#dcae76':'#893e26')+'" stroke-width="3">'+paths.join('')+'</svg>')
}
function labels(){
 get('#boards').textContent=overview?'All study boards':'Forma  /  '+(folder()?'Nodus '+String(s.folder+1).padStart(2,'0'):'Materia')
 get('h1').textContent=linking?(from===null?'Choose a card':'Choose another card'):overview?'Forma':folder()?.n||'All work'
 get('h1').title=get('h1').textContent
 get('#formaHelp').hidden=!overview||linking
 get('#linkCards').textContent=linking?'Cancel':'Connect'
 get('#linkCards').hidden=reading||ids.length<2
 get('#linkCards').setAttribute('aria-pressed',String(linking))
 get('#map').setAttribute('aria-pressed',String(map))
 get('#map').hidden=reading||!ids.length
 get('#reset').hidden=reading||!ids.length
 get('#archive small').textContent=all().length
 for(const b of root.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String((b.dataset.mode==='B')===reading))
}
function layout(){
 if(!host.isConnected)return
 remember()
 mode=reading?'B':map?'A':'C'
 studio.className='studio '+mode
 desktop=!phone.matches
 if(desktop&&parent!==window)parent.studyLocation?.()
 studio.classList.toggle('desktop',desktop)
 studio.classList.toggle('pinned',desktop&&pinned)
 side.hidden=!desktop||!pinned
 sizeBar.hidden=faceButton.hidden=!reading
 get('#archive').setAttribute('aria-expanded',String(!side.hidden))
 if(!side.hidden)archive(false,true)
 current=(desktop?'desktop:':'')+savedScope()+mode
 const prior=views.get(current)
 points.clear();drag=null;linking=false;from=null;cards.clear()
 ids=group();labels()
 zoom.hidden=!desktop||reading||!ids.length
 if(reading)field.prepend(get('#heading'));else get('main').prepend(get('#heading'))
 plane.replaceChildren();resetView()
 const W=activeWidth=field.clientWidth,w=Math.min(215,(W-44)/2),mid=W/2,table=mode==='C'
 positions=s.pos['phone:'+current]||{}
 const columns=desktop?Math.min(ids.length||1,Math.max(1,Math.min(5,Math.floor(W/270)))):2
 const step=Math.min(330,(W-60)/columns)
 const bottom=desktop?Array.from({length:columns},(_,i)=>126+(table?[26,0,56,12,36][i]:0)):[100,145]
 if(!ids.length){
 plane.innerHTML='<div class="empty"><p>'+(overview?'Bring notes, quotes and art together around one idea.':'Collect your notes, quotes and art here.')+'</p><button>'+(overview?'New board':'Add an item')+'</button></div>'
 get('.empty button').onclick=()=>overview?manage(true):add()
 if(all().length){const b=document.createElement('button');b.textContent='Browse Materia';b.onclick=()=>archive(false);get('.empty').append(b)}
 }
 const order=[...ids]
 if(!reading&&table){const hero=order.findIndex(i=>overview?s.folders[i].ids.some(k=>visual(items[k])):visual(items[i]));if(hero>0)order.unshift(order.splice(hero,1)[0])}
 order.forEach((i,n)=>{
 const el=document.createElement('article');card(el,i);el.dataset.i=i;el.tabIndex=0;el.setAttribute('role','button')
 el.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(i)}
  if(e.key.toLowerCase()==='l'&&related(i).length){e.preventDefault();showLinks(i)}
 }
 el.setAttribute('aria-keyshortcuts','L')
 el.setAttribute('aria-description','Press L to list connections')
 plane.append(el);cards.set(i,el)
 if(reading){el.onclick=()=>activate(i);return}
 const wide=table&&n===0&&(el.className==='art'||order.length===1)
 const width=desktop?Math.min(step-40,wide?300:245):wide?Math.min(290,W*.71):w-(table?9:0)
 const col=desktop?n%columns:n%2
 const left=desktop?mid+(col-(columns-1)/2)*step-width/2:wide?mid-width/2-10:col?mid+(table?15:11):mid-w-(table?7:11)
 const p=positions[i]||{x:left,y:bottom[col]}
 Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:width+'px',transform:table?'rotate('+[-5,5,-4,4,-6,3][n%6]+'deg)':'',zIndex:p.layer||1})
 topZ=Math.max(topZ,p.layer||1)
 if(table&&el.querySelector('img'))el.querySelector('img').style.height=width*.66+'px'
 bottom[col]=Math.max(bottom[col],p.y+el.offsetHeight+40)
 if(!desktop&&wide)bottom[1]=bottom[0]-16
 })
 if(notice.scope!==savedScope())notice.replaceChildren();counts();loadCrops(plane);connect()
 if(prior){({x,y,z}=prior);transform();field.scrollTop=prior.scroll}
}
function activate(i){
 if(linking){
 if(from===null){from=i;cards.get(i).classList.add('selected');labels();return}
 if(from!==i){
 const pairs=(s.connections??={})[savedScope()]??=[]
 const idx=pairs.findIndex(p=>p.includes(i)&&p.includes(from))
 if(idx<0)pairs.push([from,i].sort((a,b)=>a-b));else pairs.splice(idx,1)
 save();counts();connect()
 const a=from,removed=idx>=0
 notice.scope=savedScope();notice.textContent=removed?'Connection removed ':'Connected '
 action('Undo',()=>{const k=pairs.findIndex(p=>p.includes(a)&&p.includes(i));if(removed&&k<0)pairs.push([a,i]);else if(!removed&&k>=0)pairs.splice(k,1);save();counts();connect();notice.textContent='Undone'},notice,'')
 clearTimeout(notice.timer);notice.timer=setTimeout(()=>notice.replaceChildren(),10000)
 }
 endLinks();return
 }
 if(overview)goBoard(i);else details(i)
}
function endLinks(){cards.get(from)?.classList.remove('selected');from=null;linking=false;labels()}
get('#linkCards').onclick=()=>{if(linking)endLinks();else{linking=true;labels()}}
get('#reset').onclick=()=>{
 resetView()
 if(!desktop||!cards.size)return
 const nodes=[...cards.values()],left=Math.min(...nodes.map(o=>o.offsetLeft)),right=Math.max(...nodes.map(o=>o.offsetLeft+o.offsetWidth)),high=Math.min(...nodes.map(o=>o.offsetTop)),low=Math.max(...nodes.map(o=>o.offsetTop+o.offsetHeight))
 z=Math.min(1,Math.max(.1,Math.min((field.clientWidth-85)/(right-left),(field.clientHeight-155)/(low-high))))
 x=(field.clientWidth-(left+right)*z)/2;y=(field.clientHeight+85-(high+low)*z)/2;transform()
}
get('#map').onclick=()=>{map=!map;localStorage.setItem(pref,map?'map':'table');layout()}
for(const b of root.querySelectorAll('nav button'))b.onclick=()=>{reading=b.dataset.mode==='B';layout()}
function point(e){const r=field.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function pair(){const [[a,b],[c,d]]=points.values();return [(a+c)/2,(b+d)/2,Math.max(1,Math.hypot(a-c,b-d))]}
function zoomAt(v,a,b,c=a,d=b){v=Math.max(desktop ? .1 : .35,Math.min(4,v));x=c-(a-x)*v/z;y=d-(b-y)*v/z;z=v;transform()}
field.onwheel=e=>{if(reading)return;e.preventDefault();if(e.ctrlKey||e.metaKey)zoomAt(z*Math.exp(-e.deltaY*.005),...point(e));else{x-=e.deltaX;y-=e.deltaY;transform()}}
field.onpointerdown=e=>{
 if(reading||e.button||points.size>=2||e.target.closest('button'))return
 field.setPointerCapture(e.pointerId);const [a,b]=point(e);points.set(e.pointerId,[a,b])
 if(points.size===2){finishDrag();base=pair();return}
 const el=e.target.closest('article')
 drag={a,b,el,l:el?.offsetLeft??x,t:el?.offsetTop??y}
}
field.onpointermove=e=>{
 if(!points.has(e.pointerId))return
 const [a,b]=point(e);points.set(e.pointerId,[a,b])
 if(points.size===2){const q=pair();zoomAt(z*q[2]/base[2],base[0],base[1],q[0],q[1]);base=q;return}
 if(!drag)return
 const {el,l,t}=drag,dx=a-drag.a,dy=b-drag.b
 if(!drag.moved&&Math.hypot(dx,dy)<7)return
 drag.moved=true
 if(el){Object.assign(el.style,{left:l+dx/z+'px',top:t+dy/z+'px',zIndex:++topZ});connect()}
 else{x=l+dx;y=t+dy;transform()}
}
function finishDrag(){
 if(drag?.moved&&drag.el){
 const el=drag.el
 positions[el.dataset.i]={x:el.offsetLeft,y:el.offsetTop,layer:topZ}
 s.pos['phone:'+current]=positions;save()
 }
 drag=null
}
field.onpointerup=field.onpointercancel=e=>{
 if(!points.delete(e.pointerId))return
 const tap=e.type==='pointerup'&&drag?.el&&!drag.moved?drag.el:null
 finishDrag();if(tap)activate(+tap.dataset.i)
}
function sheet(title,body){
 dialog.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+esc(title)+'</h2>'+body
 dialog.querySelector('.close').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function action(label,fn,target=dialog,cls='action'){
 const b=document.createElement('button');b.textContent=label;b.className=cls
 b.onclick=()=>{dialog.close();fn()};target.append(b);return b
}
function focusCard(i){
 const el=cards.get(i);if(!el)return
 if(reading){el.scrollIntoView({block:'center'});return}
 z=1.15;x=field.clientWidth/2-z*(el.offsetLeft+el.offsetWidth/2);y=field.clientHeight*.56-z*(el.offsetTop+el.offsetHeight/2)
 el.style.zIndex=++topZ;transform()
}
function details(i){
 const o=items[i]
 sheet(o.n,(visual(o)?picture(o):'')+'<cite>'+esc(o.src||o.t)+'</cite><p>'+esc(o.d||'')+'</p>')
 const record=o.provenance
 if(record?.url&&record.url.startsWith('https://www.metmuseum.org/')&&o.d===window.artCitation(record)){
  const text=dialog.querySelector('p')
  text.textContent=[record.artist,record.date,record.credit].filter(Boolean).join(' · ')
  const source=document.createElement('a');source.href=record.url;source.target='_blank';source.rel='noopener';source.textContent=record.institution;source.style.color='inherit'
  text.after(source)
 }
 if(record){
  const citation=window.artCitation(record)
  const tools=document.createElement('div');tools.className='options'
  const copy=document.createElement('button');copy.textContent='Copy citation'
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(citation);copy.textContent='Copied'}
   catch{const field=document.createElement('textarea');field.readOnly=true;field.value=citation;tools.after(field);field.select()}
  }
  const download=document.createElement('a');download.textContent='Export citation'
  download.href='data:text/plain;charset=utf-8,'+encodeURIComponent(citation+'\n')
  download.download='artwork-citation.txt'
  tools.append(copy,download);dialog.append(tools)
 }
 loadCrops(dialog)
 const star=document.createElement('button')
 star.className='itemStar'
 function reflect(){
  star.textContent=o.fav?'★':'☆'
  star.setAttribute('aria-pressed',String(!!o.fav))
  star.setAttribute('aria-label',o.fav?'Remove favourite':'Add favourite')
 }
 reflect()
 star.onclick=()=>{o.fav=!o.fav;save();reflect();if(!side.hidden)archive(false,true)}
 dialog.prepend(star)
 const bar=document.createElement('div')
 bar.className='itemActions';dialog.append(bar)
 action('Open in Study',()=>{
  const url=sourceURL(o)
  if(!url)return editor(i)
  const dest=o.artId?url:o.gallery!=null?url+'&study=1':url+'#study'
  if(parent.routeSpace)parent.routeSpace(dest);else location.href=dest
 },bar,'openStudy')
 action('Details',()=>{
  openItem(i)
  if(o.artId||fileId(o)){D.querySelector('article>div').innerHTML=picture(o);loadCrops(D)}
  if(!overview&&cards.has(i)){
   const find=document.createElement('button');find.textContent='Find on board'
   find.onclick=()=>{D.close();focusCard(i)}
   D.querySelector('#related').after(find)
  }
 },bar,'seeDetails')
}
function archive(focus,docked=false){
 const panel=docked?side:dialog
 const before=docked?{q:side.querySelector('input')?.value,t:side.querySelector('select')?.value,star:side.querySelector('[aria-pressed=true]'),az:side.querySelector('.tools button:last-child')?.textContent==='A–Z',scroll:side.scrollTop}:{}
 const html='<input type="search" placeholder="Search notes, quotes and art" aria-label="Search Materia"><div class="tools"><select aria-label="Type"><option value="">All types</option>'+['Note','Quote','Idea','Book','Artwork','Drawing','Annotation'].map(t=>'<option>'+t+'</option>').join('')+'</select><button aria-pressed="false">Favourites</button><button>Newest</button></div><div id="results"></div>'
 if(docked)side.innerHTML='<button class="close" aria-label="Hide Materia">×</button><h2>Materia</h2>'+html
 else sheet('Materia',html)
 const search=panel.querySelector('input'),filter=panel.querySelector('select'),[star,sort]=panel.querySelectorAll('.tools button')
 let only=!!before.star,recent=!before.az
 if(docked){
 search.value=before.q||'';filter.value=before.t||''
 star.setAttribute('aria-pressed',String(only));sort.textContent=recent?'Newest':'A–Z'
 side.querySelector('.close').onclick=()=>toggleSide(false)
 }
 function results(){
 const list=panel.querySelector('#results');list.replaceChildren()
 const found=all().filter(i=>{
 const o=items[i]
 return (!only||o.fav)&&(!filter.value||filter.value===o.t)&&[o.n,o.d,o.src].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())
 }).sort((a,b)=>recent?items[b].time-items[a].time:items[a].n.localeCompare(items[b].n))
 if(!found.length)list.textContent=all().length?'No matches':'Save a quote, note or artwork to see it here.'
 let start=0
 function more(){
 for(const i of found.slice(start,start+30)){
 const o=items[i],b=action('',()=>details(i),list,'row')
 b.innerHTML=(visual(o)?picture(o):'<b>'+esc(o.t==='Quote'?'“':o.t.slice(0,1))+'</b>')+'<span>'+esc(o.n)+'<cite>'+esc(o.t+' · '+o.src)+'</cite></span>'
 if(docked){
 b.draggable=true
 b.ondragstart=e=>{e.dataTransfer.setData('application/x-study',String(i));e.dataTransfer.effectAllowed='copy'}
 }
 loadCrops(b)
 }
 start+=30
 if(start<found.length){const next=document.createElement('button');next.textContent='Show more';next.onclick=()=>{next.remove();more()};list.append(next)}
 }
 more()
 }
 search.oninput=filter.onchange=results
 star.onclick=()=>{only=!only;star.setAttribute('aria-pressed',only);results()}
 sort.onclick=()=>{recent=!recent;sort.textContent=recent?'Newest':'A–Z';results()}
 if(type==='Annotation')filter.value='Annotation'
 results();if(docked)side.scrollTop=before.scroll;if(focus)search.focus()
}
function boards(){
 sheet('Forma','<p class="destination">'+esc(overview?'All study boards':folder()?.n||'All work')+'</p><div class="options"></div>')
 const bar=get('.options')
 action('New board',()=>manage(true),bar,'')
 if(!overview&&folder())action('Manage items',()=>manage(false),bar,'')
 if(desktop)action('Classic view',()=>{location.hash='classic'},bar,'')
 action('All boards',()=>{overview=true;history.replaceState(null,'','Study.html?overview');reset()},dialog,'row')
 action('All work',()=>goBoard(-1),dialog,'row')
 s.folders.forEach((f,i)=>action(f.n,()=>goBoard(i),dialog,'row'))
}
function add(){
 sheet('Add','<p class="destination">'+esc(overview?'Materia':folder()?.n||'Materia')+'</p><div class="options"></div>')
 const bar=get('.options')
 if(!overview&&folder())action('From Materia',()=>archive(false),bar,'')
 action('New board',()=>manage(true),bar,'')
 for(const kind of ['Note','Quote','Idea','Artwork','Book','Drawing'])action(kind,()=>{if(overview)s.folder=-1;editor(-1,kind)},dialog,'row')
}
get('#formaHelp').onclick=()=>{
 sheet('Forma','<div class="formaGuide"><p>Forma is your canvas. Connect boards here to see how your ideas fit together.</p><p><em>Nodus</em> is a board for one idea. You can bring together a passage from a book, a detail from a painting and your own notes.</p><p><em>Materia</em> is where you’ll find everything you’ve saved. You can use the same item on several boards.</p></div>')
}
get('#boards').onclick=boards
const heading=get('h1')
heading.tabIndex=0
heading.onclick=boards
heading.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();boards()}}
function toggleSide(on){pinned=on;localStorage.setItem('cntknw.study.sidebar',on?'open':'closed');layout()}
 get('#archive').onclick=()=>desktop?toggleSide(!pinned):archive(false)
 field.ondragover=e=>{if(desktop&&e.dataTransfer.types.includes('application/x-study'))e.preventDefault()}
 field.ondrop=e=>{
 const data=e.dataTransfer.getData('application/x-study')
 if(!desktop||!data||!all().includes(+data))return
 e.preventDefault()
 const i=+data
 if(overview){
 const target=e.target.closest('article')
 if(!target){boards();return}
 const f=s.folders[+target.dataset.i]
 if(!f.ids.includes(i))f.ids.unshift(i)
 save();layout();return
 }
 if(folder()&&!folder().ids.includes(i))folder().ids.unshift(i)
 if(!reading){
 const [a,b]=point(e)
 positions[i]={x:(a-x)/z-100,y:(b-y)/z-60,layer:++topZ}
 s.pos['phone:'+current]=positions
 }
 reset(i)
 if(reading)focusCard(i)
 }
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&linking)endLinks()})
get('#search').onclick=()=>{if(!desktop)return archive(true);if(!pinned)toggleSide(true);side.querySelector('input').focus()}
get('#plus').onclick=add
get('#pass').onclick=()=>{
 if(parent!==window&&parent.openPassage){parent.openPassage();return}
 sheet('Spaces','<div id="spaces"><a target="_top" href="/mobile/index.html?space=gallery">Gallery</a><a target="_top" href="/mobile/index.html?space=library">Library</a><button>Study</button></div><div class="spaceFooter"><div class="tones" role="group" aria-label="Appearance"><button type="button" data-tone="dark">Ink</button><button type="button" data-tone="cream">Ivory</button></div><div class="options"><a href="/Account.html" target="_top">Account</a><button id="studyHelp">Help</button></div></div>')
 if(parent!==window&&parent.routeSpace)for(const [i,a] of [...get('#spaces').querySelectorAll('a')].entries())a.onclick=e=>{e.preventDefault();dialog.close();parent.routeSpace(i?'Reader.html':'Gallery.html')}
 const tones=get('.tones')
 const reflect=()=>tones.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===document.documentElement.dataset.ui)))
 reflect()
 const watcher=new MutationObserver(reflect)
 watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-ui']})
 dialog.addEventListener('close',()=>watcher.disconnect(),{once:true})
 tones.onclick=e=>{if(e.target.dataset.tone){window.setWorkspaceTheme(e.target.dataset.tone);reflect()}}
 get('#studyHelp').onclick=()=>{dialog.close();document.getElementById('spaceTips').showModal()}
 get('#spaces button').onclick=()=>dialog.close()
}
const style=document.createElement('style')
style.textContent='body.phoneStudy>header,body.phoneStudy>#stage,body.phoneStudy>footer,body.phoneStudy>.addHeading{display:none!important}body.phoneStudy #detail{z-index:100}'
document.head.append(style)
function mount(){
 document.documentElement.classList.add('studyReady')
 if(!phone.matches&&['#classic','#AB','#BC'].includes(location.hash)){dialog.close();host.remove();document.body.classList.remove('phoneStudy');return}
 document.body.classList.add('phoneStudy')
 if(!host.isConnected)document.body.append(host)
 layout()
}
const classicBack=document.createElement('button')
classicBack.textContent='Board & Read'
classicBack.onclick=()=>{location.hash=''}
document.querySelector('body>header .links')?.prepend(classicBack)
window.refreshMobileStudy=mount
phone.addEventListener('change',mount)
new ResizeObserver(()=>{if(host.isConnected&&activeWidth!==field.clientWidth)layout()}).observe(field)
mount()
if(host.isConnected&&request!==null&&items[+request]&&!items[+request].retired){focusCard(+request);details(+request)}
else if(host.isConnected&&type==='Annotation')archive(false)
})()
