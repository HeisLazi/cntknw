const fs=require('fs')
let s=fs.readFileSync('../dist/Reader.html','utf8')
function patch(a,b){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
patch('<head>','<head><base href="/dist/">')
patch('function mode(value){',`let pinnedLine, restoring=false
function pinLine(){
 if(!document.getElementById('studyGrip'))return
 if(pinnedLine&&article.contains(pinnedLine.startContainer))return
 if(!article.clientWidth)return
 const box=article.getBoundingClientRect()
 for(const block of article.children){
 if(!Array.from(block.getClientRects()).some(r=>r.right>box.left+2&&r.left<box.right-2))continue
 const walk=document.createTreeWalker(block,NodeFilter.SHOW_TEXT)
 for(let node;node=walk.nextNode();){
 const range=document.createRange();range.selectNodeContents(node)
 const line=Array.from(range.getClientRects()).find(r=>r.left>=box.left-2&&r.left<box.right&&r.width>1&&r.bottom>(R("textPane")?.getBoundingClientRect().top??box.top)+3)
 if(!line)continue
 let l=0,h=node.length
 while(l<h){
 const mid=(l+h)>>1
 range.setStart(node,mid);range.setEnd(node,mid+1)
 const rect=range.getBoundingClientRect()
 if(rect.right<box.left-1||(rect.left<box.right&&rect.top<line.top-2))l=mid+1
 else h=mid
 }
 if(l>=node.length)continue
 range.setStart(node,l);range.setEnd(node,Math.min(node.length,l+32))
 pinnedLine=range;return
 }
 }
}
function reflowStudy(){
 if(!pinnedLine||!article.contains(pinnedLine.startContainer)||!article.clientWidth){layout();return}
 restoring=true
 try{layout([pinnedLine.startContainer,pinnedLine.startOffset])}finally{restoring=false}
 if(window.Highlight&&CSS.highlights){
 const mark=new Highlight(pinnedLine)
 CSS.highlights.set('resume-line',mark)
 setTimeout(()=>{if(CSS.highlights.get('resume-line')===mark)CSS.highlights.delete('resume-line')},2400)
 }
}
function mode(value){
 if(!state)return
 pinLine()`)
patch("if(value!=='focus')layout();journal()","if(value!=='focus')reflowStudy();journal()")
patch('function turn(to){',`function turn(to){
 if(!restoring&&to!==page){pinnedLine=null;CSS.highlights?.delete('resume-line')}`)
patch('function chapterView(k,to=0,sound=false){','function chapterView(k,to=0,sound=false){pinnedLine=null;')
patch("let m=marker();spread.classList.toggle('study',on)","pinLine();spread.classList.toggle('study',on)")
patch("'Study this book';layout(m);paint()","'Study this book';reflowStudy();paint()")
patch('if(viewer.open){layout();paint()}','if(viewer.open){reflowStudy();paint()}')
patch('function turn(to){',`let mobileReady=false
 function rememberLine(){
 if(!mobileReady||!state)return
 pinLine()
 if(!pinnedLine)return
 const prefix=document.createRange()
 prefix.selectNodeContents(article)
 prefix.setEnd(pinnedLine.startContainer,pinnedLine.startOffset)
 state.mobileLine={chapter,offset:prefix.toString().length,text:pinnedLine.toString()}
 }
 viewer.addEventListener('mobile-ready',()=>{
 mobileReady=true
 const pane=R('textPane')
 viewer.setFlow=on=>{
 if(on===flowing())return
 pinLine()
 pane.classList.toggle('flow',on)
 refreshChapters()
 reflowStudy()
 }
 let saveScroll,expected=0
 pane.addEventListener('scroll',()=>{
 if(!article.clientWidth||Math.abs(expected-pane.scrollTop)<1)return
 expected=pane.scrollTop
 if(flowing()){
 const top=pane.getBoundingClientRect().top
 const bottom=expected+pane.clientHeight>=pane.scrollHeight-1
 let target=article
 while(target.nextElementSibling&&(bottom||target.nextElementSibling.getBoundingClientRect().top<=top+1))target=target.nextElementSibling
 while(target.previousElementSibling&&target.getBoundingClientRect().top>top+1&&!bottom)target=target.previousElementSibling
 if(target!==article)activateChapter(target)
 const current=bottom?pages-1:Math.max(0,Math.min(pages-1,Math.floor((top-article.getBoundingClientRect().top+1)/stride)))
 if(current!==page){page=current;updateTurnLabels()}
 }
 pinnedLine=null
 clearTimeout(saveScroll)
 saveScroll=setTimeout(()=>{if(article.clientWidth){rememberLine();persist()}},120)
 },{passive:true})
 viewer.placeLine=()=>{
 const line=restoring&&pinnedLine?.getClientRects()[0]
 const y=line?line.top-article.getBoundingClientRect().top-4:0
 const offset=article.getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop
 pane.scrollTop=flowing()?offset+(line?y:page*stride):y
 expected=pane.scrollTop
 }
 viewer.refreshChapters=refreshChapters
 viewer.paintPreparedPage=(k,text)=>{
  if(!flowing()||k<=chapter)return
  const neighbour=pane.querySelector('article[data-chapter="'+k+'"]')
  if(neighbour&&neighbour!==article)fillChapter(neighbour,k)
 }
 function refreshChapters(){
   for(const child of [...pane.children])if(child!==article)child.remove()
   article.dataset.chapter=chapter
   if(flowing()&&parts?.length&&blocks?.length)extend()
 }
 function extend(){
   for(const direction of [-1,1]){
     let edge=direction<0?pane.firstElementChild:pane.lastElementChild
     let k=Number(edge.dataset.chapter)
     const frag=document.createDocumentFragment()
     while(!(state.pdfCount&&k+direction===0)&&Math.abs(k+direction-chapter)<=5&&parts[k+direction]){
       k+=direction
       const neighbour=document.createElement('article')
       neighbour.dataset.chapter=k
       neighbour.style.fontFamily=article.style.fontFamily
       fillChapter(neighbour,k)
       if(direction<0)frag.prepend(neighbour);else frag.append(neighbour)
     }
     if(direction<0)pane.prepend(frag);else pane.append(frag)
   }
 }
 function activateChapter(target){
   voiceRange=null;lastLine=null;R("lit").hidden=true
   const y=target.getBoundingClientRect().top
   const k=Number(target.dataset.chapter)
   const old=document.createElement('article')
   old.style.fontFamily=article.style.fontFamily
   old.dataset.chapter=chapter
   old.append(...Array.from(article.childNodes))
   article.replaceWith(old)
   article.replaceChildren(...Array.from(target.childNodes))
   target.replaceWith(article)
   article.dataset.chapter=chapter=k
   if(state.pdfCount&&k){localStorage.setItem('cntknw.page.'+n,k-1);if(!state.pdfText?.[k])fillChapter(article,k)}
   pinnedLine=null
   R('partLabel').textContent=parts[k][0]
   extend()
   for(const child of [...pane.children])if(Math.abs(Number(child.dataset.chapter)-chapter)>7)child.remove()
   const shift=article.getBoundingClientRect().top-y
   if(Math.abs(shift)>0.5)pane.scrollTop+=shift
   expected=pane.scrollTop
   pages=Math.max(1,Math.ceil(article.scrollHeight/stride))
   page=0
   updateTurnLabels()
   paintLights()
   if(!playing&&!audio.currentTime)choose(playlist.findIndex(t=>t[3]===chapter))
   makeLines()
 }
 refreshChapters()
 const a=state.mobileLine
 if(a&&a.chapter===chapter&&article.textContent.slice(a.offset,a.offset+a.text.length)===a.text){
 let walk=document.createTreeWalker(article,NodeFilter.SHOW_TEXT),at=a.offset
 for(let node;node=walk.nextNode();){
 if(at>=node.length){at-=node.length;continue}
 pinnedLine=document.createRange()
 pinnedLine.setStart(node,at);pinnedLine.setEnd(node,Math.min(node.length,at+a.text.length));break
 }
 }
 reflowStudy()
 })
 function turn(to){`)
patch("R('mark').setAttribute('aria-pressed',!!visibleMark())","R('mark').setAttribute('aria-pressed',!!visibleMark());rememberLine()")
patch('mobileReady=true',`mobileReady=true
 let timer
 const fit=(sync=false)=>{
 if(!viewer.open||!article.clientWidth)return
 const style=getComputedStyle(article)
 const line=parseFloat(style.lineHeight)
 R('textPane').style.setProperty('--line-step',line+'px')
 const room=spread.classList.contains('study')?Math.max(R('textPane').clientHeight,innerHeight-150):R('paper').clientHeight-R('turns').offsetHeight-R('paper').querySelector('.running').offsetHeight
 const height=Math.floor(Math.max(1,Math.floor((room-8)/line))*line+1)
 article.style.setProperty('--fit-lines',height+'px')
 if(sync===true)return;clearTimeout(timer);timer=setTimeout(()=>{if(viewer.open&&article.clientWidth)reflowStudy()},60)
 }
 viewer.fitMobile=fit;new ResizeObserver(fit).observe(R('paper'))
 document.fonts.ready.then(fit)
 fit()`)
patch('article.scrollLeft=Math.round(stride*page)',`article.scrollTop=0;article.scrollLeft=Math.round(stride*page);viewer.placeLine?.()`)
patch("article.classList.remove('padEnd')","viewer.fitMobile?.(true);article.classList.remove('padEnd')")
patch("const lp=R('stackPanel')",fs.readFileSync('board-touch.js','utf8')+`
installBoardTouch(canvas,{
 busy:()=>!!gesture,
 checkpoint:()=>({undo:past.slice(),redo:future,selection:[...sel],from,pending,origin:symOrigin}),
 rollback(c){
  if(gesture&&past.length&&past.at(-1)!==c.undo.at(-1)){
   ;[B.items,B.edges]=JSON.parse(past.at(-1))
   past=c.undo;future=c.redo
  }
  gesture=null;sel=new Set(c.selection);from=c.from;pending=c.pending;symOrigin=c.origin
  paint()
 },
 view:()=>({cx:B.x,cy:B.y,z:B.z,w:W,h:H}),
 navigate(x,y,z){B.x=x;B.y=y;B.z=z;paint()},
 undo(){historyMove(past,future)},
 redo(){historyMove(future,past)},
 save(){clearTimeout(saveTimer);persist()}
})
const lp=R('stackPanel')`)
patch("canvas.setPointerCapture(e.pointerId)\n if(tool==='Pan'", "if(e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId)\n if(tool==='Pan'")
patch("tool='Select';inkToggle(state.drawing!==false)", "tool=matchMedia('(pointer: coarse)').matches&&!B.items.length?'Pen':'Select';inkToggle(state.drawing!==false)")
patch("R('brushToggle').onclick=()=>inkToggle(!inkVisible)", "R('brushToggle').onclick=()=>{if(!inkVisible&&['Select','Pan','Text','Connect','Eraser'].includes(tool))setTool('Pen');else inkToggle(!inkVisible)}")
patch("if(g.path.length===1&&e.type==='pointerup')", "if(e.type==='pointerup')viewer.dispatchEvent(new CustomEvent('ink-used',{detail:g.item.color}));if(g.path.length===1&&e.type==='pointerup')")
patch(" name.focus()\n}\nR('newBrush')", " if(!matchMedia('(max-width:900px)').matches)name.focus()\n}\nR('newBrush')")
patch("row.append(btn,edit);menu.append(row)",`const preview=document.createElement('canvas')
 preview.width=360;preview.height=68
 const g=preview.getContext('2d');g.scale(2,2)
 const sample={...b,type:'Pen',stamp:{...b,width:Math.min(21,b.width)},color:store.theme==='dark'?'#f4ebd5':'#483222'}
 setPts(sample,Array.from({length:75},(_,i)=>[10+i*2.15,17+Math.sin(i*.15)*6,.65+.35*Math.sin(i*.075)]))
 stampPath(g,sample);btn.append(preview);row.append(btn,edit);menu.append(row)`)
patch("let b={...defaults,color:style.color,...old}", "let b={...defaults,color:style.color,...old};box.dataset.brushType=b.brushType||'Custom'")
patch('b.name=name.value.trim();if(old)', 'b.name=name.value.trim();b.brushType=box.dataset.brushType;if(old)')
patch("row.style.display='flex';btn.textContent=b.name", "row.dataset.brushType=b.brushType||'Custom';row.style.display='flex';btn.textContent=b.name")
patch("drawItem(g,o,false);b.append(c);b.onclick=()=>chooseNib(name)", "drawItem(g,o,false);b.dataset.brushType=name;b.append(c);b.onclick=()=>chooseNib(name)")
const startPad=s.indexOf(' function preview(){let g=box.querySelector',s.indexOf('function designer(old)'))
const endPad=s.indexOf(" for(let key of ['width','opacity'",startPad)
if(startPad<0||endPad<0)throw Error('Brush preview missing')
s=s.slice(0,startPad)+fs.readFileSync('practice-part.js','utf8')+'\n'+s.slice(endPad)
patch('function marker(){', "function flowing(){return R('textPane')?.classList.contains('flow')}\nfunction marker(){")
patch('cols=Number(getComputedStyle(article).columnCount)', "if(flowing()){cols=1;stride=Math.max(1,R('textPane').clientHeight);pages=Math.max(1,Math.ceil(article.scrollHeight/stride));turn(m?locate(m):page);makeLines();return}\n cols=Number(getComputedStyle(article).columnCount)")
s=s.replaceAll('Math.floor((r.getBoundingClientRect().left-article.getBoundingClientRect().left+article.scrollLeft+1)/stride)', 'Math.floor((flowing()?r.getBoundingClientRect().top-article.getBoundingClientRect().top:r.getBoundingClientRect().left-article.getBoundingClientRect().left+article.scrollLeft+1)/stride)')
patch('col=Math.floor((left+1)/stride)','col=Math.floor((flowing()?y:left+1)/stride)')
patch("R('pageLabel').textContent='Page '", "updateTurnLabels();rememberLine();persist()\n}\nfunction updateTurnLabels(){\n R('pageLabel').textContent='Page '")
patch('());rememberLine()\n persist()', '())')
const startChapter=s.indexOf('let [label,start]=parts[k]')
const endChapter=s.indexOf("R('partLabel').textContent=label",startChapter)
if(startChapter<0||endChapter<0)throw Error('chapter renderer missing')
const render=s.slice(startChapter,endChapter)
s=s.slice(0,startChapter)+"fillChapter(article,k,to,sound);viewer.refreshChapters?.();const label=parts[k][0];"+s.slice(endChapter)
patch('function chapterView(k,to=0,sound=false){','function fillChapter(article,k,to=0,sound=false){'+render+'}\nfunction chapterView(k,to=0,sound=false){')
patch('article.style.fontFamily=name',"article.style.fontFamily=name;R('textPane')?.querySelectorAll('article').forEach(el=>el.style.fontFamily=name)")
// Keep the audio marker aligned while the mobile reading pane moves.
const voice=fs.readFileSync('../dist/device-reader.js','utf8')
 .replace('const page=locatePage(r);follow(page)', 'if(viewer.trackVoice?.(r))return;const page=locatePage(r);follow(page)')
 .replace('const left=article.getBoundingClientRect().left', "const pane=article.closest('#textPane.flow'),left=article.getBoundingClientRect().left;const before=rect=>pane?rect.bottom<=pane.getBoundingClientRect().top+2:rect.right<left")
 .replace('p.getBoundingClientRect().right<left','before(p.getBoundingClientRect())')
 .replace('r.getBoundingClientRect().right<left','before(r.getBoundingClientRect())')
 .replace('api.cancel();lit.hidden=true','api.cancel();viewer.trackVoice?.(null);lit.hidden=true')
patch('<script src="device-reader.js"></script>','<script>'+voice+'</script>')
patch('function followNow(){',fs.readFileSync('audio-scroll.js','utf8')+'\nfunction followNow(){')
patch('if(line.col<page||line.col>=page+cols)turn(line.col)',"if(flowing()){voiceRange=null;lastLine=line;positionNarration(!audio.paused);return}if(line.col<page||line.col>=page+cols)turn(line.col)")
patch("audio.addEventListener('playing',syncLoop)", "audio.addEventListener('playing',()=>{lastLine=null;syncLoop()})")
patch("if(!article.clientWidth||Math.abs(expected-pane.scrollTop)<1)return","if(!article.clientWidth)return;positionNarration();if(Math.abs(expected-pane.scrollTop)<1)return")

fs.writeFileSync('../dist/mobile/study-reader.html',s)
