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
 <small>Dates include estimated ranges.</small>
 <section></section><div><button type="button">Reset</button><button type="submit"></button></div></form>`
 const style=node(dialog,'style')
 style.textContent=`
 dialog.artAtlas{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(94vw,550px);height:fit-content;max-height:94dvh;overflow:auto;padding:clamp(14px,4vw,26px);border:1px solid #514638;border-radius:14px;background:#1c1814;color:#f4e8d3;font:16px Georgia;text-align:left;overscroll-behavior:contain}
 dialog.artAtlas:not([open]){display:none}dialog.artAtlas[open]{display:block}
 .artAtlas::backdrop{background:#080503bd;backdrop-filter:blur(8px)}
 .artAtlas form{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:0}
 .artAtlas form>*{min-width:0;box-sizing:border-box}
 .artAtlas form>div:has(.choiceTrigger){display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 .artAtlas form>div .choiceTrigger{width:100%}
 .artAtlas form label{min-width:0}
 .artAtlas form label input[type=number]{max-width:65%}
 .artAtlas form section img{min-width:0}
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
 const coords={Namibia:[17,-22.5],Lesotho:[28,-29],Tajikistan:[71,39],"Afghanistan":[66,34],"Armenia":[45,40],"Austria":[14,47],"Belgium":[4,50],"Bolivia":[-65,-17],"Brazil":[-52,-11],"Burkina Faso":[-2,12],"Cambodia":[105,12],"Cameroon":[12,5],"Canada":[-105,57],"Colombia":[-74,4],"Costa Rica":[-84,10],"Cyprus":[33,35],"Denmark":[10,56],"Ecuador":[-78,-2],"Gabon":[11,-1],"Ghana":[-1,7],"Honduras":[-86,15],"Indonesia":[116,-4],"Iraq":[44,33],"Morocco":[-6,32],"Nepal":[84,28],"Norway":[10,63],"Pakistan":[69,30],"Panama":[-80,8],"Papua New Guinea":[145,-6],"Peru":[-75,-10],"Poland":[19,52],"Russia":[90,60],"South Africa":[25,-30],"Sudan":[30,16],"Sweden":[16,61],"Switzerland":[8,47],"Syria":[38,35],"Tanzania":[35,-6],"Thailand":[101,15],"Tibet":[88,31],"Tunisia":[9,34],"Uzbekistan":[64,41],"Vietnam":[107,16],"Côte d’Ivoire":[-5,8],"Democratic Republic of the Congo":[23,-3],"Republic of the Congo":[15,-1],"Angola":[18,-12],"Liberia":[-10,6],"Sierra Leone":[-12,8],"Senegal":[-15,14],"Madagascar":[46,-20],"Mozambique":[35,-18],"Kenya":[37,0],"Uganda":[32,1],"New Zealand":[174,-40],"Philippines":[122,13],"Sri Lanka":[81,7],"Australia":[134,-25],"Venezuela":[-66,7],"Finland":[26,64],"Portugal":[-8,39],"Algeria":[2,28],"Romania":[25,46],"Hungary":[19,47],"Bangladesh":[90,24],"Yemen":[47,15],"Bhutan":[90,27],"Myanmar":[96,20],"Malaysia":[102,4],"Zimbabwe":[30,-19],"Benin":[2,9],Egypt:[30,26],Japan:[138,36],Germany:[10,51],France:[2,46],Italy:[12,42],Nigeria:[8,9],Netherlands:[5,52],Iran:[53,32],Spain:[-4,40],England:[-2,53],China:[104,35],Flanders:[3,51],'United States':[-98,39],Greece:[22,39],Guatemala:[-90,15],Mexico:[-102,23],Turkey:[35,39],Ethiopia:[40,9],Mali:[-4,17],India:[79,21],Korea:[127,38],Ireland:[-8,53]}
 const min=Math.min(...museum.map(x=>x.from).filter(Number.isInteger)),max=new Date().getFullYear()
 for(const el of [start,end,lo,hi]){el.min=min;el.max=max}
 for(const [el,key,title] of [[place,'place','All places'],[type,'type','All forms']]){
  el.add(new Option(title,''))
  for(const v of [...new Set(museum.map(x=>x[key]).filter(Boolean))].sort())el.add(new Option(v,v))
 }
 const readFilters=()=>({q:q.value.trim(),place:place.value,type:type.value,from:+start.value,to:+end.value})
 const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const terms=new Map()
 function match(id,f){
  const x=museumById.get(id)
  if(f.type&&x?.type!==f.type||f.place&&x?.place!==f.place)return false
  if((f.from!==min||f.to!==max)&&(!x||x.from==null||x.to<f.from||x.from>f.to))return false
  if(!f.q)return true
  if(!terms.has(id))terms.set(id,clean([artLabel(id),x?.title,x?.artist,x?.culture,x?.medium,x?.date,x?.type,x?.source,x?.place].join(' ')))
  return clean(f.q).split(/\s+/).every(word=>terms.get(id).includes(word))
 }
 if(quick&&window.desktopArtSearch)quick.matchesArt=(id,text)=>match(id,{from:min,to:max,...artFilter,q:text})
 let mobileWorld
 function update(e){
  if(e?.target.closest('.phoneAtlas'))return
  if(e?.target===lo){start.value=lo.value;if(+lo.value>+end.value)end.value=lo.value}
  if(e?.target===hi){end.value=hi.value;if(+hi.value<+start.value)start.value=hi.value}
  lo.value=start.value;hi.value=end.value
  const f=readFilters(),pool=all.ids.filter(i=>match(i,{...f,place:''}))
  const hits=pool.filter(i=>!f.place||museumById.get(i)?.place===f.place)
  if(window.phoneGlobe){
   mobileWorld??=phoneGlobe(svg,coords,place,update,min,max,museum.map(x=>x.from).filter(Number.isInteger),start,end,preview)
   const counts={}
   for(const i of pool){const k=museumById.get(i)?.place;if(coords[k])counts[k]=(counts[k]||0)+1}
   mobileWorld.update(counts)
   preview.replaceChildren()
   let n=0
   function more(){
    for(const id of hits.slice(n,n+18)){
     const b=document.createElement('button'),img=new Image()
     b.type='button';img.loading='lazy';img.src=urls[id];img.alt=artLabel(id)
     b.append(img);b.onclick=()=>{dialog.close();show(id,hits)};preview.append(b)
    }
    n+=18
    if(n<hits.length){
     const b=document.createElement('button');b.type='button';b.textContent='Show more'
     b.onclick=()=>{b.remove();more()};preview.append(b)
    }
   }
   more()
  }else{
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
  }
  apply.disabled=!hits.length||f.from>f.to
  apply.textContent=f.from>f.to?'Check years':hits.length?(window.phoneGlobe?hits.length.toLocaleString()+(hits.length===1?' work':' works')+' →':'Show '+hits.length+(hits.length===1?' work':' works')):'No matches'
 }
 function fill(f){
  q.value=f?.q||'';place.value=f?.place||'';type.value=f?.type||''
  start.value=f?.from??min;end.value=f?.to??max;update()
 }
 let desktop
 open.onclick=()=>{
  if(window.desktopArtSearch&&innerWidth>=761){
   desktop??=window.desktopArtSearch({open,placeList:place,forms:type,coords,min,max,all,museumById,urls,match,artLabel,show,apply(f,hits){
    artFilter=f.q||f.place||f.type||f.from!==min||f.to!==max?{...f,ids:new Set(hits)}:null
    open.textContent=artFilter?'Deep search · '+hits.length:'Deep search'
    quick?.applied?.();state.active=0;switchView(false)
   }})
   return desktop(quick&&!quick.parentElement.hidden?{...artFilter,q:quick.value}:artFilter)
  }
  fill({...artFilter,q:quick?.value||artFilter?.q})
  dialog.showModal()
  if(mobileWorld){dialog.scrollTop=0;dialog.focus({preventScroll:true})}
  if(!window.phoneGlobe&&!svg.querySelector('path'))fetch('/art-map.json').then(r=>r.json()).then(path=>{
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
