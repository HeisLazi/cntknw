import {rmSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('./',import.meta.url),dir=new URL('dist/',root)
// Keep local editorial pages out of subsequent public builds.
for(const name of ['peer-test.html','phone-check.html','Copy.html','Edit.html','Identity.html','CoverProof.html','words.json','inline.js','Passage-preview.html','mark1.svg','mark2.svg','mark3.svg'])rmSync(new URL(name,dir),{force:true})
mkdirSync(new URL('assets/',dir),{recursive:true})
function asset(data,ext){
 const name='assets/'+createHash('sha256').update(data).digest('hex').slice(0,20)+'.'+ext
 writeFileSync(new URL(name,dir),data)
 return name
}
const media=s=>s.replace(/data:(image|video)\/(jpeg|webp|mp4|png);base64,([a-zA-Z0-9+/=]+)/g,(_,type,ext,data)=>asset(Buffer.from(data,'base64'),ext))
const read=name=>readFileSync(new URL(name,root),'utf8')
for(let f of ['preface.mp3','dorian1.mp3','meditations.mp3'])copyFileSync(new URL(f,root),new URL(f,dir))
let index=read('index.html').replace(/const page='([^']+)'/,(_,encoded)=>{
 const hub=media(Buffer.from(encoded,'base64').toString()).replace('<video muted loop playsinline','<video muted loop playsinline preload="auto"')
 .replace("if(busy||open)return;if(index){parent.location.href='Study-Next.html'+(index===2?'#study':'');return}", "if(open)return;if(index===1){parent.openLibrary();return}if(busy)return;if(index===2){parent.location.href='Study-Next.html#study';return}")
 .replace("window.titleTimer=setTimeout(()=>main.classList.add('quiet'),3200)","")
 .replace('#focus{position:fixed','#focus[inert]{display:none}#focus{position:fixed')
 .replace("q('h1').innerHTML=", "q('h1').onclick=()=>preview();q('h1').innerHTML=")
 return 'const page='+JSON.stringify(hub).replaceAll('<','\\u003c')
})
index=media(index)
.replace('frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(page),v=>v.charCodeAt(0)))','frame.srcdoc=page')
.replace('id=poster src','id=poster fetchpriority=high src')
.replace('id=nave-video','preload=auto id=nave-video')
.replace('map(src=>{let i=new Image;i.src=src;return i})',`map((src,k)=>{let i=new Image;i.fetchPriority='low';i.decoding='async';i.dataset.file=src;return i})
let firstArt
const warm=()=>{
 firstArt=fetch('PACKED_ART').then(r=>r.json()).then(sources=>sources.forEach((src,k)=>refs[k].src=src)).catch(()=>refs.slice(0,22).forEach(i=>i.src=i.dataset.file)).then(()=>Promise.allSettled(refs.slice(0,22).map(i=>i.decode())))
 firstArt.then(()=>{let q=refs.slice(22);async function next(){while(q.length){const i=q.shift();i.src=i.dataset.file;await i.decode().catch(()=>{})}}for(let j=0;j<4;j++)next()})
}
const entrance=()=>{warm();prepare();play()}
let started=false
function begin(){if(started)return;started=true;entrance()}
// Wait for entry before starting Passage media and the artwork montage.
let warming=false;function prefetch(){if(warming)return;warming=true
fetch('Study-Next.html',{priority:'high',credentials:'include'}).then(r=>r.arrayBuffer()).catch(()=>{})}
`)
.replace('prepare();play()\n</script>',"play();if(location.hash==='#passage')begin()\n</script>")
.replace('busy=true;nav.hidden=true;go.disabled=true',`begin();prefetch();busy=true;nav.hidden=true;go.disabled=true
go.style.cursor='progress'`)
.replace('await Promise.allSettled(refs.map(i=>i.decode()))',`await Promise.allSettled([firstArt,...Array.from(doc.querySelectorAll('video'),v=>v.readyState>=2?null:new Promise(r=>{v.addEventListener('loadeddata',r,{once:true});setTimeout(r,4500)}))]);go.style.cursor=''`)
.replace(/i\.src!==("assets[^"]+")/g,'!i.src.endsWith($1)')
.replace('const works=refs.filter','let works=refs.filter')
.replace('const rows=Array.from',`if(works.length<7)works=Array(7).fill(q('#poster'))
 const rows=Array.from`)
.replace('if(location.hash===\'#passage\')ready.then', "if(location.hash==='#passage')prefetch();if(location.hash==='#passage')ready.then")
const pack=JSON.parse(read('index.html').match(/const refs=(\[.*?\])\.map/)[1]).slice(0,22)
index=index.replace('PACKED_ART',asset(JSON.stringify(pack),'json')).replaceAll('!i.src.endsWith','!i.dataset.file.endsWith').replace('let a=i.cloneNode();',"let a=i.cloneNode();if(!a.src)a.src=i.dataset.file;")
let library=read('Study-Next.html')
const timing=library.match(/const cueTable=(.*)/)[1]
const cuePaths={}
for(const [key,value] of Object.entries(JSON.parse(timing.replace('{...{','{').replace('},"174:0"',',"174:0"')))){
 const book=key.split(':')[0];(cuePaths[book]??={})[key]=value
}
const cueFiles=Object.fromEntries(Object.entries(cuePaths).map(([k,v])=>[k,asset(JSON.stringify(v),'json')]))
library=library.replace('const cueTable='+timing,'')
const match=library.match(/const texts=(\[.*?\]),images=/)
const books=JSON.parse(match[1]),paths=books.map(t=>asset(t,'txt')),sizes=books.map(t=>Buffer.byteLength(t))
library=media(library.replace(match[0],()=>`const cueTable={},cueFiles=${JSON.stringify(cueFiles)},files=${JSON.stringify(paths)},sizes=${JSON.stringify(sizes)},texts=files.map(()=>true),pendingBooks=new Map()
async function loadText(i,button){
 if(typeof texts[i]==='string')return true
 let label=button.textContent;button.disabled=true;button.textContent='Loading…'
 try{
 if(!pendingBooks.has(i))pendingBooks.set(i,fetch(files[i]).then(r=>{if(!r.ok)throw Error();return r.text()}))
 let key=books[i][0]
 const [body,cues]=await Promise.all([pendingBooks.get(i),cueFiles[key]?fetch(cueFiles[key]).then(r=>r.json()):null])
 if(cues)Object.assign(cueTable,cues)
 texts[i]=body;button.textContent=label;return id===i
 }catch{button.textContent='Retry';return false}finally{button.disabled=false;pendingBooks.delete(i)}
}
const images=`))
.replace('new Blob([texts[id]]).size','sizes[id]')
.replace("q('#read').onclick=()=>{","q('#read').onclick=async e=>{if(!await loadText(id,e.currentTarget))return;")
.replace("q('#download').onclick=()=>{","q('#download').onclick=async e=>{if(!await loadText(id,e.currentTarget))return;")

const covers=JSON.parse(library.match(/const images=(\[.*?\])/)[1])
index=index.replace("fetch('Study-Next.html',{priority:'high',credentials:'include'}).then(r=>r.arrayBuffer()).catch(()=>{})}", "fetch('Study-Next.html',{priority:'high',credentials:'include'}).then(r=>r.arrayBuffer()).catch(()=>{});for(const url of "+JSON.stringify(covers.slice(0,12))+"){const img=new Image();img.fetchPriority='low';img.src=url}}")

index+=`<style>
#libraryFade{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:#181510;color:#f3ebd9;font:italic clamp(54px,8vw,125px) Georgia;opacity:0;visibility:hidden;transition:opacity .38s ease,visibility 0s .38s}
#libraryFade.active{opacity:1;visibility:visible;transition-delay:0s;cursor:progress}
#libraryFade span{position:relative;opacity:0;filter:blur(8px);transition:opacity .32s,filter .4s}
#libraryFade.active span{opacity:1;filter:none}
#libraryFade span:after{content:'';position:absolute;left:30%;right:30%;bottom:-14px;height:1px;background:currentColor;animation:breathe 1.3s ease-in-out infinite alternate}
@keyframes breathe{from{transform:scaleX(.2);opacity:.4}}
@media(prefers-reduced-motion:reduce){#libraryFade,#libraryFade span{transition:none}#libraryFade span:after{animation:none}}
</style><div id="libraryFade" role="status" aria-hidden="true"><span>Library</span></div>
<script>
const veilLibrary=document.getElementById('libraryFade')
function resetLibrary(){veilLibrary.classList.remove('active');veilLibrary.setAttribute('aria-hidden','true')}
function openLibrary(){
 if(veilLibrary.classList.contains('active'))return
 veilLibrary.setAttribute('aria-hidden','false');veilLibrary.classList.add('active')
 try{sessionStorage.setItem('fromPassage',String(Date.now()))}catch{}
 setTimeout(()=>location.assign('Study-Next.html'),low.matches?0:390)
}
addEventListener('pageshow',resetLibrary)
</script>`
 
library=library.replace(/(<\/title>)/i,()=>library.match(/<\/title>/i)[0]+`<style>@media(prefers-reduced-motion:no-preference){html.fromPassage:after{content:'';position:fixed;inset:0;background:#181510;z-index:99999;pointer-events:none;animation:revealDesk .42s ease-out forwards}@keyframes revealDesk{to{opacity:0;visibility:hidden}}}</style><script>try{if(Date.now()-Number(sessionStorage.fromPassage)<60000)document.documentElement.classList.add('fromPassage');sessionStorage.removeItem('fromPassage')}catch{}</script>`)
for(let [name,html] of [['index.html',index],['Study-Next.html',library]]){writeFileSync(new URL(name,dir),html);console.log(name,Buffer.byteLength(html))}



for(const name of ['404.html','Navigate.html','Study.html','Reader.html','Gallery.html','bridge.js','font-licenses.txt'])copyFileSync(new URL(name,root),new URL(name,dir))
for(const [name,data] of Object.entries(JSON.parse(read('typefaces.json'))))writeFileSync(new URL('assets/'+name,dir),Buffer.from(data,'base64'))
copyFileSync(new URL('entrance.html',root),new URL('index.html',dir))
writeFileSync(new URL('Study-Next.html',dir),'<!doctype html><title>CNTKNW</title><script>location.replace("Navigate.html"+(location.hash==="#med"?"?book=2680":"")+(location.hash==="#study"?"#study":"#library"))</script>')
for (const page of ['Gallery.html','Reader.html','Study.html']) {
 const space=page==='Reader.html'?'library':page.split('.')[0].toLowerCase()
 const early = (page==='Gallery.html'?'<link rel="preload" as="fetch" href="public-art/list.json" crossorigin>':'')+`<style>html[data-preparing] body{visibility:hidden!important;opacity:0!important}html[data-preparing]{background:#201d19}</style><script>
 document.documentElement.dataset.preparing=''
 function revealSpace(){requestAnimationFrame(()=>requestAnimationFrame(()=>delete document.documentElement.dataset.preparing))}
 addEventListener('DOMContentLoaded',()=>{if(!${page==='Gallery.html'}||window.catalogueReady)revealSpace();else setTimeout(revealSpace,2200)},{once:true})
 if(parent!==window&&parent.bind)parent.bind(window);else if(parent===window&&matchMedia('(min-width:761px) and (hover:hover)').matches){const params=new URLSearchParams(location.search);if(location.hash)params.set('_section',location.hash.slice(1));location.replace('Navigate.html'+(params.size?'?'+params:'')+'#${space}')}</script>`
 writeFileSync(new URL(page,dir),read(page).replace('</title>','</title>'+early))
}
writeFileSync(new URL('Navigate.html',dir),read('Navigate.html').replace('function bind(w){','function bind(w){if(w.document.boundSpaces)return;w.document.boundSpaces=true;'))

await import('./release.mjs')
await import('./offline-build.mjs')
// Bundle Study with the existing offline document so boards also open without a network.
const studyPage=new URL('Study.html',dir)
const menuStyle=read('dropdowns.css')
for(const file of ['Gallery.html','Reader.html','Study.html']){
 const page=new URL(file,dir)
 writeFileSync(page,readFileSync(page,'utf8')+'<style>'+menuStyle+'</style>')
}
const mobileStyle=read('mobile/study.css')+menuStyle
const galleryCount=JSON.parse(read('Gallery.html').match(/const urls=(\[[^\]]+\])/)[1]).length
const mobileLogic=read('mobile/study.js').replace('__GALLERY_COUNT__',String(galleryCount))
const mobileMarkup=read('mobile/study.html')
writeFileSync(studyPage,readFileSync(studyPage,'utf8').replace('</title>','</title><style>html:not(.studyReady) body{visibility:hidden;animation:studyFallback 0s 3s forwards}@keyframes studyFallback{to{visibility:visible}}</style>')+
 '<template id="studyTemplate"><style>'+mobileStyle+'</style>'+mobileMarkup+'</template><script>\n'+mobileLogic+'\n</script>')

// Keep the experimental phone layouts on a separate route.
const {execFileSync}=await import('node:child_process')
execFileSync(process.execPath,['build.cjs'],{cwd:new URL('mobile/',root),stdio:'inherit'})

const globeSource=read('Reader.html').match(/function makeWorld\(THREE\)[\s\S]*?return \{mount,render,zoomBy\}\s*\}/)[0]
const desktopSearch=read('desktop-search.js').replace('// LIBRARY_GLOBE',()=>globeSource)
const phoneAtlas=desktopSearch.split('// Gallery shares')[0]+read('mobile/atlas.js').replace('// LIBRARY_GLOBE',()=>globeSource.replace('Drag to rotate · Scroll to zoom','').replace('Scroll to zoom','Pinch to zoom'))
const phoneStyles=read('desktop-search.css').split('#extra .rail select')[0].replace('@media(min-width:761px){','')+read('mobile/atlas.css')
for(const file of ['mobile/index.html','mobile/art-grid.html']){
 const path=new URL(file,dir)
 writeFileSync(path,readFileSync(path,'utf8')+'<style>'+phoneStyles+'</style><script>'+phoneAtlas+'</script>')
}
const sliderStyles=read('mobile/mobile-reader.css').match(/body #folio #spread #sketch input\[type=range\]\{[\s\S]*?input\[type=range\]:focus-visible\{[^}]+\}/)[0]
for(const file of ['Navigate.html','Gallery.html','Reader.html','Study.html']){
 const page=new URL(file,dir)
 const search=file==='Gallery.html'||file==='Reader.html'?'<style>@media(min-width:761px){html{scrollbar-gutter:stable}}'+read('desktop-search.css')+'</style><script>'+(file==='Gallery.html'?desktopSearch:desktopSearch.split('// Gallery shares')[0])+'</script>':''
 writeFileSync(page,readFileSync(page,'utf8')+search+'<style>'+read('workspace.css')+(file==='Reader.html'?read('compact-study.css'):'')+(file==='Reader.html'?'@media(min-width:761px){'+sliderStyles+'}':'')+'</style><script>'+read('workspace.js')+'\n'+(file==='Reader.html'?read('compact-study.js'):'')+'</script>')
}

copyFileSync(new URL('accounts/account.js',root),new URL('account.js',dir))
const frescoSrc=readFileSync(new URL('index.html',dir),'utf8').match(/id=nave-video[^>]*src="([^"]+)"/)[1]
writeFileSync(new URL('Account.html',dir),read('accounts/Account.html').replace('__FRESCO__',frescoSrc))
copyFileSync(new URL('accounts/direct.js',root),new URL('direct.js',dir))
copyFileSync(new URL('accounts/sync.js',root),new URL('sync.js',dir))
for(const name of ['Navigate.html','Reader.html','Gallery.html','Study.html','mobile/index.html','index.html']){
 const path=new URL(name,dir)
 writeFileSync(path,readFileSync(path,'utf8')+'<script type="module" src="/sync.js"></script>')
}
copyFileSync(new URL('watercolour.jpg',root),new URL('watercolour.jpg',dir))
