import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('./',import.meta.url),dir=new URL('dist/',root)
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
movie.addEventListener('playing',begin,{once:true})
movie.addEventListener('error',begin,{once:true})
let warming=false;function prefetch(){if(warming)return;warming=true
const l=document.createElement('script')
if(HTMLScriptElement.supports?.('speculationrules')){
 l.type='speculationrules';l.textContent=JSON.stringify({prerender:[{source:'list',urls:['Study-Next.html'],eagerness:'immediate'}]})
}else fetch('Study-Next.html').then(r=>r.arrayBuffer()).catch(()=>{})
document.head.append(l)}
`)
.replace('prepare();play()\n</script>',"play();if(low.matches||location.hash==='#passage')begin()\n</script>")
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
index=index.replace("document.head.append(l)}", "document.head.append(l);for(const url of "+JSON.stringify(covers.slice(0,12))+"){const img=new Image();img.fetchPriority='low';img.src=url}}")

for(let [name,html] of [['index.html',index],['Study-Next.html',library]]){writeFileSync(new URL(name,dir),html);console.log(name,Buffer.byteLength(html))}


