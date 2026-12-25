const fs=require('fs'),parse=require('parse5'),acorn=require('acorn')
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const rows=[],seen=new Map(),books=[],gallery=[]
let section=''
function add(kind,s,ref){
 s=String(s).trim().replace(/\s+/g,' ')
 if(!/[A-Za-z]/.test(s)||s.length>550||/^(data:|https?:|assets\/|blob:)|[{};]|\bfunction\b|=>|\\x|^#[a-z0-9]+$/.test(s))return
 if(kind==='Dynamic'&&(/^(aria-label|active|click|chosen|prior|keydown|pointerdown|pointerup|pointermove|input|keydown|keyup|style|className|change|DOMContentLoaded|submit|mousedown|mouseup|mouseover|mouseout)$/.test(s)||section==='Rain Court'&&!/Court|WASD|wall|No\.|CNTKNW/.test(s)))return
 if(kind==='Dynamic'&&/^(infoLex|hidden|lazy|Escape|Enter|h2|p|span|div|keydown|pointerup|scroll|focus|blur|mousedown|text|url|none|undefined|flex|absolute|relative|block|transparent|button|dialog|label|input|click|change|inline|select|option)$/.test(s))return
 const id=section+'|'+kind+'|'+s
 if(!seen.has(id)){const row={section,kind,s,ref};rows.push(row);seen.set(id,row)}
}
function html(s,ref){
 function walk(n){
 const a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value]))
 if(n.tagName==='script'){if(!a.src&&a.type!=='application/ld+json')js(n.childNodes[0]?.value||'',ref);return}
 if(n.tagName==='style'){for(const m of (n.childNodes[0]?.value||'').matchAll(/content:\s*['"]([^'"]+)['"]/g))add('Label',m[1],ref);return}
 if(n.tagName==='meta'&&['description','og:title','og:description','og:site_name','og:image:alt'].includes(a.property||a.name))add(a.property||a.name,a.content,ref)
 if(n.nodeName==='#text')add(({button:'Button',title:'Tab title',a:'Link',option:'Option',h1:'Heading',h2:'Heading'})[n.parentNode?.tagName]||'Text',n.value,ref)
 for(const k of ['aria-label','alt','title','placeholder'])if(a[k])add(k,a[k],ref)
 for(const c of n.childNodes||[])walk(c)
 }
 walk(parse.parse(s))
}
function js(s,ref){
 if(s.startsWith("console.warn('Scripts"))return
 let tree
 try{tree=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch(e){console.log('parse',ref,e.message);return}
 function walk(n,parent){
 if(!n?.type)return
 if(n.type==='VariableDeclarator'){
  const key=n.id.name
  if(key==='page'&&n.init?.value?.startsWith?.('<!doctype')){const prev=section;section='Passage';html(n.init.value,'Passage');section=prev;return}
  if(key==='books'&&n.init?.type==='ArrayExpression'){for(const b of n.init.elements)books.push(b.elements.slice(0,3).map(x=>x.value));return}
  if(n.id.type==='ObjectPattern'&&n.id.properties.some(x=>x.key?.name==='records')){for(const r of JSON.parse(s.slice(n.init.start,n.init.end)).records)if(!books.some(b=>b[0]===r[0]))books.push(r.slice(0,3));return}
  if(key==='urls'&&section==='Gallery')n.init.elements.forEach((x,i)=>gallery.push([i,x.value,'#'+String(i+1).padStart(2,'0')]))
  if(['tracks','titles','narration','pub','originalPath','cueTable','pics','files','images','urls'].includes(key))return
 }
 if(n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateElement'){
  const v=typeof n.value==='string'?n.value:n.value.cooked||'',line=ref+' · '+n.loc.start.line
  if(v.length>10000||/^(data:|https?:)/.test(v))return
  if(/<\/?[a-z]/i.test(v)){
   for(const m of v.matchAll(/(?:placeholder|aria-label|title|alt)=["']([^"']+)["']/gi))add('Hint',m[1],line)
   for(const t of v.replace(/<[^>]*>|^[^<>]*>|<[^<>]*$/g,'|').split('|'))if(!/[=<>]/.test(t))add('Dynamic',t,line)
  }else{
   const ctx=s.slice(Math.max(n.start-80,0),n.start)
   if((/\.(textContent|innerText|title|placeholder|alt|ariaLabel|innerHTML)\s*=.{0,48}$|(?:prompt|alert|confirm|Error|Option|fillText)\($/.test(ctx)||/^[A-Z][a-z]|^[^a-zA-Z0-9]*[A-Z][a-z]|^[a-z]+ [a-z]+ /.test(v))&&!/^[.#\[]|[=<>]|\.(js|html|svg|txt|bin|jpg|mp3|woff2)|[A-Z][a-z]+[A-Z]|^([LMQ]\d|[a-z]+\()/.test(v))add('Dynamic',v,line)
  }
 }
 for(const [k,v] of Object.entries(n))if(k!=='loc'){if(Array.isArray(v))v.forEach(x=>walk(x,n));else if(v?.type)walk(v,n)}
 }
 walk(tree)
}
for(const [f,name] of Object.entries({'index.html':'Entrance','Navigate.html':'Navigation','Gallery.html':'Gallery','catalogue.js':'Gallery','lexicon.js':'Library & reader','covers.js':'Library & reader','Reader.html':'Library & reader','Study.html':'Study','bridge.js':'Study links','imports.js':'Imports'})){
 section=name
 if(f.endsWith('js'))js(read(f),f);else html(read(f),f)
}
for(const x of JSON.parse(read('public-art/list.json')))gallery.push([100000+x.id,x.src,x.title+' · '+x.artist])
section='Help';js(read('offline.js'),'offline.js');section='Library & reader'; for(const t of ['saved word','saved words','US · CMUdict','MB total'])add('Dynamic',t,'lexicon.js');section='Study';add('Dynamic','Nodi','Study.html');

for(const b of require('./selection.json').editions)if(!books.some(x=>x[0]===b[0]))books.push(b.slice(0,3))
console.log(books.length,gallery.length,rows.length)
fs.writeFileSync('dist/words.json',JSON.stringify({rows,books,gallery}))

