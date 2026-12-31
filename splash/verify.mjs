import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const get=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const {books,art,editions}=JSON.parse(get('selection.json'))
const jackets=JSON.parse(get('selection.json')).covers
for(const [id,cover] of Object.entries(jackets)){
 assert(books.includes(Number(id)))
 assert(get('dist/covers.js').includes(cover.src))
 assert(fs.existsSync(new URL('dist/'+cover.src,import.meta.url)))
}
const html=get('dist/Reader.html')
const ids=new Set(JSON.parse(get('cover-art.json')).map(x=>x[0]))
assert.equal(new Set(art).size,44)
assert(!art.includes(5))
assert(art.every(id=>ids.has(id)))
assert.deepEqual(books,[5200,2680,1497,1998,1001,36034,408,216,1656])
assert.equal(editions.length,16)
assert(!html.includes('Native Life in South Africa'))
assert(!get('dist/reading.json').includes('1452.txt'))
for(const file of JSON.parse(get('dist/reading.json')).files)assert(fs.statSync(new URL('dist/'+file,import.meta.url)).size)
for(const [id,,,,,,size] of editions)assert.equal(Buffer.byteLength(get('dist/editions/'+id+'.txt').replaceAll('\r','')),size)
const migration=html.slice(html.indexOf('if(!store.editionsV1)'),html.indexOf('function save(){try{localStorage.setItem(\'open-lib-v1'))
for(const [version,initial,expected] of [[true,[2,1366,1367,1371],[2,1366,1371]],[false,[2,1355],[2,1371]]]){
 const store={fav:initial,recent:initial,editionsV1:version}
 const context={store,sourceCount:1371,books:Array.from({length:1370},(_,i)=>[i===1366?15399:0]),additions:editions,save(){}}
 for(let i=0;i<2;i++)vm.runInNewContext(migration,context)
 for(const key of ['fav','recent'])assert.deepEqual([...store[key]],expected)
}
console.log('Release selections, files and both index migrations passed')

const handlers={},source='https://cntknw.com/'
const retired=source+'editions/1452.txt',kept=source+'editions/216.txt'
const oldCache=new Map([[retired,'retired'],[kept,'Tao']])
const newCache=new Map([[retired,'retired']])
const caches={open:async name=>{
 const map=name==='cnt-reading-2'?oldCache:newCache
 return {keys:()=>[...map.keys()],match:key=>map.get(String(key)),put:(key,v)=>map.set(String(key),v),delete:key=>map.delete(String(key))}
}}
vm.runInNewContext(get('dist/sw.js'),{URL,caches,self:{location:source,clients:{claim(){}},addEventListener:(type,fn)=>handlers[type]=fn}})
await handlers.activate({waitUntil:p=>p})
assert(!oldCache.has(retired)&&!newCache.has(retired))
assert.equal(newCache.get(kept),'Tao')
assert(get('dist/lexicon.js').includes("caches.open('cnt-reading-3')"))
for(const page of ['Copy.html','Edit.html','CoverProof.html','words.json'])assert(!fs.existsSync(new URL('dist/'+page,import.meta.url)))
console.log('Offline migration simulation and public build exclusions passed')

const coversSrc=get('dist/covers.js'),coversCss=get('dist/covers.css'),swSrc=get('dist/sw.js')
assert(!coversSrc.includes('gutenberg.org/cache/epub'),'Gutenberg cover fallback URL must be removed')
assert(coversCss.includes('.editionJacket')&&coversCss.includes('.ePrint'))
assert(swSrc.includes("shell='cnt-shell-type-38'")&&swSrc.includes("pack='cnt-reading-3'"))
assert(html.includes('data-genre='))
function makeEl(tag,ns='http://www.w3.org/1999/xhtml'){
 const classes=new Set(),attrs=new Map(),styles=new Map(),children=[]
 const el={
  tagName:tag.toUpperCase(),namespaceURI:ns,nodeType:1,dataset:{},children,parentElement:null,isConnected:true,
  textContent:'',loading:'lazy',naturalWidth:1,referrerPolicy:'',
  set className(v){classes.clear();String(v||'').split(/\s+/).filter(Boolean).forEach(c=>classes.add(c))},
  get className(){return [...classes].join(' ')},
  classList:{
   add:(...cs)=>cs.forEach(c=>classes.add(c)),
   remove:(...cs)=>cs.forEach(c=>classes.delete(c)),
   contains:c=>classes.has(c),
   toggle:(c,force)=>force===undefined?(classes.has(c)?(classes.delete(c),false):(classes.add(c),true)):(force?classes.add(c):classes.delete(c),force)
  },
  style:{
   setProperty:(k,v)=>styles.set(k,String(v)),
   getPropertyValue:k=>styles.get(k)||'',
   removeProperty:k=>styles.delete(k)
  },
  setAttribute:(k,v)=>{attrs.set(k,String(v));if(k==='class')el.className=v},
  getAttribute:k=>attrs.get(k),
  removeAttribute:k=>attrs.delete(k),
  append:(...nodes)=>{for(const n of nodes){n.parentElement=el;children.push(n)}},
  remove:()=>{if(!el.parentElement)return;const i=el.parentElement.children.indexOf(el);if(i>=0)el.parentElement.children.splice(i,1);el.parentElement=null},
  querySelector:sel=>{
   const walk=node=>{
    for(const c of node.children){
     if(sel==='span'&&c.tagName==='SPAN'||sel==='i'&&c.tagName==='I'||sel.startsWith('.')&&c.classList.contains(sel.slice(1)))return c
     const hit=walk(c);if(hit)return hit
    }
   }
   return walk(el)||null
  },
  querySelectorAll:sel=>{
   const out=[]
   const walk=node=>{for(const c of node.children){if(sel==='img[data-jacket]'&&c.tagName==='IMG'&&c.dataset.jacket!=null)out.push(c);walk(c)}}
   walk(el);return out
  },
  matches:()=>false,closest:()=>null,
  set src(v){attrs.set('src',v);if(v)el.onload?.()},
  get src(){return attrs.get('src')||''}
 }
 return el
}
const lsData=new Map()
const ls={getItem:k=>lsData.has(k)?lsData.get(k):null,setItem:(k,v)=>lsData.set(k,String(v)),removeItem:k=>lsData.delete(k)}
const mockDoc={
 documentElement:makeEl('html'),
 createElement:tag=>{
  if(tag==='canvas')return {getContext:()=>({font:'',letterSpacing:'',measureText(t){const sz=parseFloat(this.font)||12;return {width:String(t).length*sz*0.52}}})}
  return makeEl(tag)
 },
 createElementNS:(ns,tag)=>makeEl(tag,ns),
 querySelectorAll:()=>[]
}
const mockWin={addEventListener(){},bookJackets:null}
const coverCtx={
 window:mockWin,document:mockDoc,localStorage:ls,URL,Symbol,Set,Map,WeakSet,JSON,Math,Object,Array,Number,String,Promise,
 MutationObserver:class{observe(){}},
 collectionFiles:{access:async()=>null},
 fetch:async()=>({json:async()=>[]})
}
vm.runInNewContext(coversSrc,coverCtx)
const makeCard=(id,title,author,genre)=>{
 const frame=makeEl('div'),span=makeEl('span'),em=makeEl('i'),img=makeEl('img')
 span.textContent=title;em.textContent=author;img.dataset.jacket=String(id)
 if(genre)frame.dataset.genre=genre
 frame.append(img,span,em)
 return {frame,img}
}
const flush=()=>new Promise(r=>setTimeout(r,0))
// All 9 published custom jackets render by default
assert.equal(Object.keys(jackets).length,9)
for(const [id,cover] of Object.entries(jackets)){
 const card=makeCard(Number(id),'Title','Author','Literature')
 mockWin.bookJackets.paint(card.img,Number(id),false)
 await flush()
 assert(card.frame.classList.contains('artJacket'),id+' should use custom jacket')
 assert.equal(card.img.getAttribute('src'),cover.src)
}
// Pinned approved compositions match CoverProof.html as edition covers (behind Edition cover reset)
ls.setItem('cntknw.covers.personal',JSON.stringify({1001:'original',216:'original',408:'original'}))
for(const [id,title,author,genre,paper,ink,label,tag] of [
 [1001,'Inferno','Dante Alighieri','Poetry','#812516','#ffe1b5','POETRY\u3000 /\u3000 I','ELLIPSE'],
 [216,'Tao Te Ching','Laozi','Philosophy','#183d35','#f8e5b3','PHILOSOPHY\u3000 /\u3000 II','PATH'],
 [408,'The Souls of Black Folk','W. E. B. Du Bois','Essays','#e3d3ae','#302421','ESSAYS\u3000 /\u3000 III','ELLIPSE']
]){
 const {frame,img}=makeCard(id,title,author,genre)
 mockWin.bookJackets.paint(img,id,false)
 assert(frame.classList.contains('editionJacket'))
 assert.equal(frame.style.getPropertyValue('--paper'),paper)
 assert.equal(frame.style.getPropertyValue('--ink'),ink)
 assert.equal(frame.querySelector('.eLabel').textContent,label)
 assert.equal(frame.querySelector('.eTitle').textContent,title)
 assert.equal(frame.querySelector('.eAuthor').textContent,author)
 const svg=frame.querySelector('.eArt')
 assert.equal(svg.children.length,42)
 assert(svg.children.every(c=>c.tagName===tag))
 assert(!img.getAttribute('src'))
}
ls.removeItem('cntknw.covers.personal')
// Determinism across render order & long title/author fitting
const cA=makeCard(10,'The Bible','King James Version','Religion')
const cB=makeCard(45109,'The Enchiridion','Epictetus','Philosophy')
const cA2=makeCard(10,'The Bible','King James Version','Religion')
mockWin.bookJackets.paint(cA.img,10,false)
mockWin.bookJackets.paint(cB.img,45109,false)
mockWin.bookJackets.paint(cA2.img,10,false)
assert.equal(cA.frame.style.getPropertyValue('--paper'),cA2.frame.style.getPropertyValue('--paper'))
assert.equal(cA.frame.querySelector('.eArt').children.length,cA2.frame.querySelector('.eArt').children.length)
assert.equal(cA.frame.querySelector('.eLabel').textContent,'RELIGION')
assert.equal(cB.frame.querySelector('.eLabel').textContent,'PHILOSOPHY')
const longCard=makeCard(15399,'The Interesting Narrative of the Life of Olaudah Equiano','Baron Thomas Babington Macaulay Macaulay','Memoir')
mockWin.bookJackets.paint(longCard.img,15399,false)
assert(parseFloat(longCard.frame.querySelector('.eTitle').style.fontSize)<14)
assert(parseFloat(longCard.frame.querySelector('.eAuthor').style.fontSize)<6.6)
// Imported book left untouched
const imp=makeCard(-12345,'My Notes.pdf','On this device','Imported')
mockWin.bookJackets.paint(imp.img,-12345,false)
assert(!imp.frame.classList.contains('editionJacket')&&!imp.frame.classList.contains('artJacket')&&!imp.img.getAttribute('src'))
// Reset to 'original' uses local jpg for 5200, personal override wins over published jacket, edit=true reads published jacket
ls.setItem('cntknw.covers.personal',JSON.stringify({5200:'original',1001:'original',216:{src:'public-art/436105.jpg'}}))
const r5200=makeCard(5200,'Metamorphosis','Franz Kafka','Fiction')
mockWin.bookJackets.paint(r5200.img,5200,false);await flush()
assert(!r5200.frame.classList.contains('artJacket')&&!r5200.frame.classList.contains('editionJacket'))
assert.equal(r5200.img.getAttribute('src'),'covers/5200.jpg')
const r1001=makeCard(1001,'Inferno','Dante Alighieri','Poetry')
mockWin.bookJackets.paint(r1001.img,1001,false);await flush()
assert(r1001.frame.classList.contains('editionJacket')&&r1001.frame.style.getPropertyValue('--paper')==='#812516')
const p216=makeCard(216,'Tao Te Ching','Laozi','Philosophy')
mockWin.bookJackets.paint(p216.img,216,false);await flush()
assert(p216.frame.classList.contains('artJacket')&&p216.img.getAttribute('src')==='public-art/436105.jpg')
const edit216=makeCard(216,'Tao Te Ching','Laozi','Philosophy')
mockWin.bookJackets.paint(edit216.img,216,true);await flush()
assert(edit216.frame.classList.contains('artJacket')&&edit216.img.getAttribute('src')===jackets['216'].src)
console.log('Local cover renderer, pinned studies, overrides, resets and cache bump passed')

for(const page of ['index.html','Navigate.html','Reader.html','Gallery.html','Study.html']){
 assert(get('dist/'+page).includes('viewport-fit=cover'),page+' missing viewport-fit=cover')
}
const entrancePage=get('dist/index.html')
assert(entrancePage.includes("location.replace('/Account.html'+location.hash)"))
assert(get('dist/account.js').includes("https://cntknw.com/Account.html"))
assert(entrancePage.includes('>Enter</span>')&&entrancePage.match(/Skip to a space/g)?.length===2)
for(const space of ['gallery','library','study'])assert(entrancePage.split('Navigate.html#'+space).length>=3)
assert(get('dist/Account.html').includes('Forgot password?')&&get('dist/account.js').includes('/auth/v1/recover?'))
assert(get('dist/Navigate.html').includes('#mobileTabs')&&get('dist/Navigate.html').includes('hashchange')&&get('dist/Navigate.html').includes('height:calc(100% - 58px'))
assert(get('dist/shelves.css').includes('repeat(2,minmax(0,1fr))')&&get('dist/shelves.css').includes('display:inline-block')&&get('dist/shelves.css').includes('max-width:100vw'))
assert(html.includes('innerWidth<=560')&&html.includes("prefs.style.left='12px'"))
assert(get('dist/collection.css').includes('.gTop')&&get('dist/collection.css').includes('#view[open]')&&get('dist/collection.css').includes('.studyArt'))
assert(get('dist/Study.html').includes('#mobileStudyTabs')&&get('dist/Study.html').includes('#emptyMobile'))
assert(get('dist/lexicon.css').includes('@media(max-width:600px)'))
console.log('Mobile navigation, safe-area and responsive layout checks passed')

assert(get('dist/Study.html').includes('id="studyTemplate"') && !get('dist/Study.html').includes('__GALLERY_COUNT__'))
assert(get('dist/Study.html').includes('cntknw.study.sidebar') && get('dist/Study.html').includes('field.ondrop') && get('dist/Navigate.html').includes('function studyLocation()'))
assert(get('dist/Study.html').includes('cntknw.study.readSize') && get('dist/Study.html').includes('Increase text size'))
assert(get('dist/Study.html').includes('chooseFace(readFace,sample') && get('dist/Study.html').includes('cntknw.study.readFace'))
assert(get('dist/Navigate.html').includes('window.openPassage') && get('dist/offline.js').includes('spacePortal') && get('dist/Navigate.html').includes('x<15||e.target.closest') && !get('dist/Navigate.html').includes('show(right)'))
assert(get('dist/catalogue.js').includes('cntknw.gallery.blur') && get('dist/catalogue.js').includes('show(i,b.ids)') && get('dist/mobile/art-grid.html').includes('show(i,b.ids)'))
for(const page of ['Gallery','Reader','Study']) assert(get('dist/'+page+'.html').includes('::picker(select)'))

for(const page of ['Navigate','Gallery','Reader','Study']) assert(get('dist/'+page+'.html').includes('cntknw.workspace.theme'))
assert(get('dist/Reader.html').includes('inkOptions'))
const accountPage=get('dist/Account.html')
assert(accountPage.includes('id="painting"') && !accountPage.includes('__FRESCO__'))
assert(accountPage.includes('id="guest"')&&!accountPage.includes('id="motion"'))

const galleryRecords=JSON.parse(get('dist/bridge.js').match(/^window.galleryRecords=(.*);$/m)[1])
const descriptions=Object.values(galleryRecords).filter(r=>r.description).map(r=>r.description)
assert.equal(new Set(descriptions).size,41)
assert(Object.values(galleryRecords).every(r=>r.description||r.title&&r.url&&r.institution))
assert(!get('dist/Reader.html').includes('build/three.min.js'))
assert(get('dist/Reader.html').includes("import('/three.module.js')"))
for(const file of ['three.module.js','three.core.js'])assert(get('dist/'+file).length>1000)
console.log('Gallery metadata and on-demand globe build passed')
