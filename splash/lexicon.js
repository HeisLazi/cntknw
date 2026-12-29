(()=>{
const key='cntknw.words.1',read=()=>JSON.parse(localStorage.getItem(key)||'[]')
const d=document.createElement('dialog');d.id='lex';document.body.append(d)
const el=id=>d.querySelector('#'+id),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let ticket=0,progress='',loading=false,lastLetter,dict,manifest
d.onkeydown=e=>e.stopPropagation()
d.onclose=()=>ticket++
function display(html){
 ticket++;d.innerHTML='<div><div class="lxrow"><small>Library　 /　 Dictionary</small><button id="doneLex">Close</button></div>'+html+'</div>'
 el('doneLex').onclick=()=>d.close()
 if(!d.open)d.showModal();d.scrollTop=0
}
async function downloaded(){
 if(!('serviceWorker' in navigator)||!('caches' in window))throw Error()
 const reg=await navigator.serviceWorker.getRegistration()
 if(!reg?.active)await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,12000))])
 manifest??=await (await fetch('reading.json')).json()
 const c=await caches.open('cnt-reading-3'),keys=new Set((await c.keys()).map(r=>new URL(r.url).pathname))
 return manifest.files.filter(f=>!keys.has(new URL(f,location.href).pathname))
}
async function offline(start){
 const b=el('download');if(!b)return
 b.disabled=true
 try{
 let missing=await downloaded()
 if(start&&!loading){
 loading=true;let total=missing.length,count=0
 const cache=await caches.open('cnt-reading-3')
 const worker=async()=>{while(missing.length){let f=missing.shift(),res=await fetch(f);if(!res.ok)throw Error()
 await cache.put(f,res);progress='Saving '+(++count)+' / '+total;if(el('download'))el('download').textContent=progress}}
 await Promise.all([worker(),worker(),worker()]);loading=false;missing=await downloaded()
 }
 b.textContent=loading?progress:missing.length?'Save offline · '+manifest.size+' MB total':'✓ Ready offline'
 b.disabled=loading||!missing.length
 }catch{loading=false;b.disabled=false;b.textContent='Retry offline setup';if(el('infoLex'))el('infoLex').textContent='Connect once and allow site storage, then retry.'}
}
function home(){
 display('<h2>My dictionary</h2><form id="findWord"><input id="term" type="search" placeholder="Look up a word or search saved passages" aria-label="Dictionary search"><div class="lxrow"><small id="countWords"></small><button class="active">Look up</button></div></form><section id="savedWords"></section><footer><button id="download">Checking offline access…</button><div id="infoLex">Includes the English dictionary and built-in reader editions. External books and audio require a connection.</div><details><summary>Dictionary sources</summary>Historical Webster’s Unabridged Dictionary and adapted entries from <a href="https://kaikki.org/dictionary/English/" target="_blank" rel="noopener">Kaikki.org</a> via English Wiktionary contributors, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Definitions and origins may be abridged. US pronunciation guides adapted from <a href="pronunciation-license.txt" target="_blank" rel="noopener">CMUdict</a>.</details></footer>')
 const input=el('term')
 function list(){
 const rows=read().filter(x=>[x.word,x.a?.title,x.a?.text,x.note].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))
 el('countWords').textContent=new Set(rows.map(x=>x.word)).size+ (new Set(rows.map(x=>x.word)).size===1?' saved word':' saved words')
 el('savedWords').innerHTML=rows.map((x,i)=>'<button class="entry" data-ix="'+i+'">'+esc(x.word)+'<small>'+esc(x.a?x.a.title+' · '+x.a.text.slice(0,90):x.note||x.data?.d[0]?.slice(0,85))+'</small></button>').join('')||'<p class="fine">'+(input.value?'Press Enter to look up this word.':'Select a word as you read to save it with its sentence.')+'</p>'
 d.querySelectorAll('[data-ix]').forEach(b=>b.onclick=()=>entry(rows[b.dataset.ix]))
 }
 el('findWord').onsubmit=e=>{e.preventDefault();if(input.value.trim())entry({word:input.value.trim().toLowerCase()})}
 input.oninput=list;list();input.focus();el('download').onclick=()=>offline(true);offline(false)
}
async function lookup(w){
 if(!/^[a-z]/.test(w))return
 if(lastLetter!==w[0]){
 let r=await fetch('lex/'+w[0]+'.bin');if(!r.ok)throw Error()
 const o=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 lastLetter=w[0];dict=o
 }
 for(let k of [w,w.replace(/['’]s$/,''),w.replace(/ies$/,'y'),w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/(ing|ed)$/,''),w.replace(/(ing|ed)$/,'e'),w.replace(/(.)\1(ing|ed)$/,'$1')])if(Object.hasOwn(dict,k))return {...dict[k],lemma:k}
}
async function entry(input){
 const {word,a}=input,id=input.id||JSON.stringify([word,a?.book,a?.chapter,a?.offset,a?.hit])
 let old=read().find(x=>x.id===id),data=old?.data,failed=false
 display('<h2>'+esc(word)+'</h2><p>Looking up…</p>');const current=ticket
 try{data??=await lookup(word)}catch{failed=true}
 if(ticket!==current||!d.open)return
 const src=data?.w?'<a target="_blank" rel="noopener" href="https://en.wiktionary.org/wiki/'+encodeURIComponent(data.lemma)+'#English">Wiktionary</a> via Kaikki · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>':'Webster’s Unabridged · historical'
 const historical=/\[\s*(?:obs\.?|obsolete|archaic)\s*\]/i
 const defs=[...(data?.d||[])].sort((a,b)=>Number(historical.test(a))-Number(historical.test(b))).map(x=>x.replace(/\[obs\.?\]/gi,'[Obsolete]')),at=a?.hit||0
 display('<button id="wordList">← My dictionary</button><h2>'+esc(word)+'</h2>'+
 (data?'<div class="fine">'+esc([data.lemma!==word?data.lemma:'',data.p,data.c?'US · CMUdict':''].filter(Boolean).join('　'))+'</div><div class="fine">'+src+'</div><p>'+esc(defs[0])+'</p>'+
 (defs.length>1?'<details><summary>More meanings</summary>'+defs.slice(1).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':'')+
 (data.s?.length?'<p><small>Synonyms</small>　'+esc(data.s.join(', '))+'</p>':'')+
 (data.e?'<details><summary>Word origin</summary><p>'+esc(data.e)+'</p></details>':''):
 '<p>'+(failed?'Dictionary file unavailable. Retry online or finish the offline download.':'No entry found. Try the base form or add your own meaning.')+'</p>')+
 (a?'<div class="line"><small>'+esc(a.title+' · '+a.part)+'</small><blockquote>'+esc(a.text.slice(0,at))+'<mark>'+esc(a.text.slice(at,at+word.length))+'</mark>'+esc(a.text.slice(at+word.length))+'</blockquote><button id="backWord">Return to passage ↗</button></div>':'')+
 '<div class="line"><label for="meaning"><small>My meaning</small></label><textarea rows="2" id="meaning" placeholder="What does it mean here?">'+esc(old?.note)+'</textarea><div class="lxrow"><button id="saveWord" class="active">'+(old?'Saved ✓':'Save word')+'</button><button id="toNodus">＋ Nodus</button>'+(old?'<button id="forget">Remove</button>':'')+'</div><p role="status" id="wordStatus"></p></div>')
 el('wordList').onclick=home
 if(a)el('backWord').onclick=()=>{d.close();window.reopenWord(a)}
 el('meaning').oninput=()=>el('saveWord').textContent='Save word'
 function store(){
 const x={id,word,a,data,note:el('meaning').value},rows=read().filter(y=>y.id!==id)
 try{localStorage.setItem(key,JSON.stringify([x,...rows]))}catch{el('wordStatus').textContent='Storage full. Your word has not been saved.';return}
 el('saveWord').textContent='Saved ✓';return x
 }
 el('saveWord').onclick=()=>{if(store())el('wordStatus').textContent=a?'Saved with this passage.':'Saved in My dictionary.'}
 if(old)el('forget').onclick=()=>{localStorage.setItem(key,JSON.stringify(read().filter(x=>x.id!==id)));home()}
 el('toNodus').onclick=()=>{let x=store();if(!x)return;d.close()
 window.toProject({t:'Note',n:word,tag:'word:'+id,anchor:a,d:[word,x.note||defs[0],a?.text].filter(Boolean).join('\n\n'),src:a?a.title+' · '+a.part:'My dictionary'})}
}
window.wordsDesk={home,entry}
document.getElementById('dictionaryNav').onclick=home
})()
