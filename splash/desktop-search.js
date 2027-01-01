// Shared desktop timeline. Artwork uses a wider scale after 1400 to keep recent centuries usable.
window.timeSearch=function(root,{min,max,dates,from=min,to=max,change}){
 const scale=y=>min<0?(y<1400 ? .28*(y-min)/(1400-min):.28+.72*(y-1400)/(max-1400)):(y-min)/(max-min)
 const year=t=>Math.round(min<0?(t<.28?min+t*(1400-min)/.28:1400+(t-.28)*(max-1400)/.72):min+t*(max-min))
 const fmt=String
 root.innerHTML='<label>From<input type="number" aria-label="From year"></label><div class="centuries"><div class="bars"></div><div class="span"></div><input type="range" aria-label="Start of timeline"><input type="range" aria-label="End of timeline"><div class="marks"></div></div><label>To<input type="number" aria-label="To year"></label>'
 const [a,l,h,b]=root.querySelectorAll('input')
 const bars=root.querySelector('.bars'),marks=root.querySelector('.marks')
 const bins=Array(104).fill(0)
 for(const y of dates)if(y>=min&&y<=max)bins[Math.min(103,Math.floor(scale(y)*104))]++
 const peak=Math.max(1,...bins)
 bins.forEach((n,i)=>{
  const bar=document.createElement('i');bar.style.height=(n?10+90*Math.sqrt(n/peak):4)+'%'
  bar.title=fmt(year(i/104))+' – '+fmt(year((i+1)/104))+' · '+n
  bars.append(bar)
 })
 for(const y of (min<0?[min,-1500,1400,1600,1800,max]:[min,...[1650,1750,1850,1950].filter(y=>scale(y)>.1&&scale(y)<.9),max])){
  const m=document.createElement('span');m.style.left=scale(y)*100+'%';m.textContent=fmt(y);marks.append(m)
 }
 for(const x of [a,b]){x.min=min;x.max=max}
 for(const x of [l,h]){x.min=0;x.max=10000}
 function draw(){
  a.value=from;b.value=to;l.value=Math.round(scale(from)*10000);h.value=Math.round(scale(to)*10000)
  root.style.setProperty('--lo',scale(from)*100+'%');root.style.setProperty('--hi',scale(to)*100+'%')
  bars.style.setProperty('--start',scale(from)*100+'%');bars.style.setProperty('--end',scale(to)*100+'%')
  l.style.zIndex=to===max&&from===max?3:1
  l.setAttribute('aria-valuetext',fmt(from));h.setAttribute('aria-valuetext',fmt(to))
 }
 function move(first,v){
  v=Math.max(min,Math.min(max,Math.round(v)))
  if(first)from=Math.min(to,v);else to=Math.max(from,v)
  draw();change(from,to)
 }
 for(const x of [a,b])x.onchange=()=>x.value?move(x===a,+x.value):draw()
 for(const x of [l,h])x.onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageUp:10,PageDown:-10}[e.key]
  if(step){e.preventDefault();move(x===l,(x===l?from:to)+step)}
 }
 for(const x of [l,h])x.oninput=()=>move(x===l,year(x.value/10000))
 bars.onclick=e=>{let r=bars.getBoundingClientRect(),t=(e.clientX-r.left)/r.width;move(t<(scale(from)+scale(to))/2,year(t))}
 draw()
 return ()=>{from=min;to=max;draw();change(from,to)}
}

// Gallery shares the Library globe and timeline while keeping its own catalogue matching.
window.desktopArtSearch=function({open,placeList,forms,coords,min,max,all,museumById,urls,match,artLabel,apply,show}){
 const head=document.querySelector('body>header'),strip=head.querySelector('.artQuick'),search=strip.querySelector('input')
 const box=document.createElement('dialog')
 search.deep=box
 box.className='deepDesk'
 box.innerHTML=`<form>
 <div class="deepTop"><strong>Search by time &amp; place</strong><button type="button" class="reset">Clear filters</button></div>
 <div class="timeBand"></div>
 <div class="splitAtlas"><div id="atlas"><div class="intro"><small>Date of creation</small><h2></h2></div><div id="globe"><output></output></div><div class="spinhelp"><button type="button">−</button><button type="button">Reset</button><button type="button">+</button></div></div>
 <div class="deepHits"><div class="hitLine"><small></small><button type="submit">View in grid →</button></div><div class="deepWall"></div></div></div></form>`
 document.body.append(box)
 const q=s=>box.querySelector(s),places=coords,wall=q('.deepWall')
 const p=placeList.cloneNode(true),type=forms.cloneNode(true)
 q('.hitLine').prepend(p,type)
 let place='',lon=12,lat=28,mag=1,world,activePins={},hover='',screenPins=[],originalPath,from=min,to=max,hits=[],pool=[],limit=36
 const filters=()=>({q:search.value.trim(),place,type:type.value,from,to})
 function atlas(){
  p.value=place
  const f=filters(),counts={},totals=new Map()
  pool=all.ids.filter(i=>match(i,{...f,place:''}))
  for(const id of pool){const k=museumById.get(id)?.place;totals.set(k,(totals.get(k)||0)+1);if(coords[k])counts[k]=(counts[k]||0)+1}
  for(const option of p.options)if(option.value)option.textContent=option.value+' ('+(totals.get(option.value)||0)+')'
  hits=pool.filter(i=>!place||museumById.get(i)?.place===place)
  q('.hitLine small').textContent=hits.length+(hits.length===1?' work':' works')
  q('button[type=submit]').disabled=!hits.length
  const fmt=String
  q('h2').textContent=from===min&&to===max?'All years':fmt(from)+' – '+fmt(to)
  if(world)world.mount(counts)
  limit=36;wall.replaceChildren();wall.scrollTop=0
  if(!hits.length)wall.textContent='No matches. Try another place or period.'
  paint(0)
 }
 function paint(start){
  for(const id of hits.slice(start,limit)){
   const b=document.createElement('button'),img=new Image()
   img.loading='lazy';img.fetchPriority='low';img.alt=artLabel(id);img.src=urls[id]
   b.append(img);b.onclick=()=>{box.close();show(id,hits)}
   b.type='button';wall.append(b)
  }
  if(hits.length>limit){
   const more=document.createElement('button');more.type='button';more.textContent='Show more'
   more.onclick=()=>{more.remove();limit+=36;paint(limit-36)};wall.append(more)
  }
 }
 let reset
 function resetView(){lon=12;lat=28;mag=1;place='';reset()}
 const [minus,center,plus]=box.querySelectorAll('.spinhelp button')
 minus.onclick=()=>world?.zoomBy(.77);plus.onclick=()=>world?.zoomBy(1.3);center.onclick=resetView
 p.onchange=()=>{place=p.value;if(coords[place])[lon,lat]=coords[place];atlas()}
 type.onchange=atlas
 const dismiss=document.createElement('button')
 dismiss.type='button';dismiss.className='closeAtlas';dismiss.textContent='Close search ×'
 dismiss.onclick=()=>box.close()
 box.onclose=()=>{
  dismiss.remove();open.hidden=strip.hidden&&!open.textContent.includes("·")
  if(!strip.hidden){search.dispatchEvent(new Event('input'));search.focus()}
 }
 search.addEventListener('input',()=>{if(box.open)atlas()})
 q('.reset').onclick=()=>{search.value=type.value='';resetView()}
 q('form').onsubmit=e=>{e.preventDefault();if(hits.length){box.close();apply(filters(),hits)}}
 let pending
 return async f=>{
  search.value=f?.q||'';type.value=f?.type||'';place=f?.place||''
  if(coords[place])[lon,lat]=coords[place]
  if(strip.hidden)head.querySelector('.galleryLens').click()
  open.hidden=true;strip.append(dismiss)
  box.show()
  scrollTo(0,0);box.scrollTop=0
  reset=timeSearch(q('.timeBand'),{min,max,from:f?.from,to:f?.to,dates:[...museumById.values()].map(x=>x.from).filter(Number.isInteger),change(a,b){from=a;to=b;atlas()}})
  from=f?.from??min;to=f?.to??max
  atlas();dismiss.focus()
  if(!world){
   q('output').textContent='Loading globe…'
   try{
    if(!document.querySelector('link[data-globe-paint]')){
   const hint=document.createElement('link')
   hint.rel='preload';hint.as='image';hint.href='/watercolour.jpg';hint.dataset.globePaint=''
   document.head.append(hint)
  }
  pending??=Promise.all([import('/three.module.js'),fetch('/art-map.json').then(r=>r.json())])
    const [module,path]=await pending;originalPath=path
    world??=makeWorld(module);if(box.open)atlas()
   }catch{pending=null;q('output').textContent='Globe unavailable. Choose a place above.'}
  }
 }
 // LIBRARY_GLOBE
}
