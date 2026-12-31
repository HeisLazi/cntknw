// Mounted in the catalogue module so search and the viewer share the same wall.
let artFilter=null
function mountArtSearch(host,before,quick){
 const open=node(host,'button','Deep search')
 if(before)before.before(open)
 const dialog=node(document.body,'dialog','','artAtlas')
 dialog.innerHTML=`<form><div><strong>Deep search</strong><button type="button" aria-label="Close search">Close</button></div>
 <input type="search" placeholder="Artwork, artist, culture or material" aria-label="Search art">
 <div><select aria-label="Place or culture"></select><select aria-label="Art form"></select></div>
 <svg viewBox="0 0 360 180" aria-label="Map of recorded origins"></svg>
 <div><label>From <input type="number" required aria-label="From year"></label><label>To <input type="number" required aria-label="To year"></label></div>
 <input type="range" aria-label="Start of timeline"><input type="range" aria-label="End of timeline">
 <small>Negative years are BCE. Dates include estimated ranges.</small>
 <section></section><div><button type="button">Reset</button><button type="submit"></button></div></form>`
 const style=node(dialog,'style')
 style.textContent=`
 dialog.artAtlas{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(94vw,550px);height:fit-content;max-height:94dvh;overflow:auto;padding:clamp(14px,4vw,26px);border:1px solid #514638;border-radius:14px;background:#1c1814;color:#f4e8d3;font:16px Georgia;text-align:left;overscroll-behavior:contain}
 dialog.artAtlas:not([open]){display:none}dialog.artAtlas[open]{display:block}
 .artAtlas::backdrop{background:#080503bd;backdrop-filter:blur(8px)}
 .artAtlas form{display:grid;gap:10px;margin:0}
 .artAtlas form>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
 .artAtlas strong{font:italic 25px Georgia}
 .artAtlas :is(input,select,button){box-sizing:border-box;font:16px Georgia;color:inherit;min-width:0;min-height:36px;border:0;background:transparent;padding:0;accent-color:#d2a970}
 .artAtlas :is(input[type=search],select,input[type=number]){background:#28221d;border-radius:6px;padding:7px;width:100%;color-scheme:dark}
 dialog.artAtlas form select{width:48%;max-width:48%}.artAtlas input[type=number]{width:84px}
 .artAtlas input[type=range]{width:100%;min-height:21px;margin:0}
 .artAtlas input::placeholder{color:#bbaa95}.artAtlas small{color:#bbaa95;font-size:13px}
 .artAtlas svg{width:100%;max-height:28dvh;fill:#574a3d}
 .artAtlas circle{fill:#ebc58e;cursor:pointer;stroke:#17130f;stroke-width:.6}
 .artAtlas circle:hover,.artAtlas circle.active{fill:white;stroke:#cf8154;stroke-width:2}
 .artAtlas section{display:flex;gap:6px;overflow:hidden}
 .artAtlas section img{width:calc((100% - 30px)/6);height:clamp(44px,9vh,84px);object-fit:cover}
 .artAtlas button[type=submit]{padding:0 14px;border-radius:20px;background:#eddbbf;color:#181510}
 .artAtlas button:disabled{opacity:.55}
 #artFind{gap:10px}#artFind button{white-space:nowrap;font-size:14px}
 `
 const [q,start,end,lo,hi]=dialog.querySelectorAll('input')
 const [place,type]=dialog.querySelectorAll('select')
 const [close,reset,apply]=dialog.querySelectorAll('button')
 const svg=dialog.querySelector('svg'),preview=dialog.querySelector('section')
 const coords={Egypt:[30,26],Japan:[138,36],Germany:[10,51],France:[2,46],Italy:[12,42],Nigeria:[8,9],Netherlands:[5,52],Iran:[53,32],Spain:[-4,40],England:[-2,53],China:[104,35],Flanders:[3,51],'United States':[-98,39],Greece:[22,39],Guatemala:[-90,15],Mexico:[-102,23],Turkey:[35,39],Ethiopia:[40,9],Mali:[-4,17],India:[79,21],Korea:[127,38],Ireland:[-8,53]}
 const min=Math.min(...museum.map(x=>x.from)),max=new Date().getFullYear()
 for(const el of [start,end,lo,hi]){el.min=min;el.max=max}
 for(const [el,key,title] of [[place,'place','All places'],[type,'type','All forms']]){
  el.add(new Option(title,''))
  for(const v of [...new Set(museum.map(x=>x[key]).filter(Boolean))].sort())el.add(new Option(v,v))
 }
 const readFilters=()=>({q:q.value.trim(),place:place.value,type:type.value,from:+start.value,to:+end.value})
 const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 function match(id,f){
  const x=museumById.get(id)
  if(f.type&&x?.type!==f.type||f.place&&x?.place!==f.place)return false
  if((f.from!==min||f.to!==max)&&(!x||x.to<f.from||x.from>f.to))return false
  return !f.q||clean([artLabel(id),x?.title,x?.artist,x?.culture,x?.medium,x?.date,x?.type,x?.source,x?.place].join(' ')).includes(clean(f.q))
 }
 function update(e){
  if(e?.target===lo){start.value=lo.value;if(+lo.value>+end.value)end.value=lo.value}
  if(e?.target===hi){end.value=hi.value;if(+hi.value<+start.value)start.value=hi.value}
  lo.value=start.value;hi.value=end.value
  const f=readFilters(),pool=all.ids.filter(i=>match(i,{...f,place:''}))
  const hits=pool.filter(i=>!f.place||museumById.get(i)?.place===f.place)
  svg.querySelectorAll('circle').forEach(c=>c.remove())
  for(const p of new Set(pool.map(i=>museumById.get(i)?.place))){
   if(!coords[p])continue
   const [x,y]=coords[p],dot=document.createElementNS(svg.namespaceURI,'circle')
   dot.setAttribute('cx',180+x);dot.setAttribute('cy',90-y);dot.setAttribute('r',p===f.place?4:2.6)
   dot.classList.toggle('active',p===f.place)
   dot.onclick=()=>{place.value=f.place===p?'':p;update()}
   const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=p;dot.append(title);svg.append(dot)
  }
  preview.replaceChildren(...hits.slice(0,6).map(i=>{const img=new Image();img.src=urls[i];img.alt=artLabel(i);return img}))
  apply.disabled=!hits.length||f.from>f.to
  apply.textContent=f.from>f.to?'Check years':hits.length?'Show '+hits.length+(hits.length===1?' work':' works'):'No matches'
 }
 function fill(f){
  q.value=f?.q||'';place.value=f?.place||'';type.value=f?.type||''
  start.value=f?.from??min;end.value=f?.to??max;update()
 }
 open.onclick=()=>{
  fill(artFilter||{q:quick?.value})
  dialog.showModal()
  if(!svg.querySelector('path'))fetch('/art-map.json').then(r=>r.json()).then(path=>{
   const land=document.createElementNS(svg.namespaceURI,'path');land.setAttribute('d',path);svg.prepend(land)
  }).catch(()=>{})
 }
 close.onclick=()=>dialog.close()
 reset.onclick=()=>fill()
 dialog.oninput=update
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const f=readFilters()
  if(quick){quick.value='';quick.oninput()}
  artFilter=f.q||f.place||f.type||f.from!==min||f.to!==max?{...f,ids:new Set(all.ids.filter(i=>match(i,f)))}:null
  open.textContent=artFilter?'Deep search · '+artFilter.ids.size:'Deep search'
  dialog.close();state.active=0;switchView(false)
 }
 return ()=>{artFilter=null;open.textContent='Deep search'}
}
