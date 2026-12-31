const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/formats.js','utf8')
const element=()=>({style:{},setAttribute(){},addEventListener(){},after(){}})
const gestures=Function('document','readingScreen','ResizeObserver',src.slice(src.indexOf('function comicGestures'),src.indexOf('window.pageReader='))+';return comicGestures')({createElement:element},()=>()=>{},class{observe(){}})
const viewport={...element(),clientWidth:360,clientHeight:700,getBoundingClientRect:()=>({width:360,height:700,left:0,top:0}),setPointerCapture(){}}
const image={...element(),naturalWidth:1080,naturalHeight:2100}
let page=2
const reset=gestures({...element(),classList:{contains:()=>false}},viewport,image,element(),element(),d=>page+=d)
function pointer(action,pointerId,clientX,clientY=350){viewport['onpointer'+action]({button:0,pointerId,clientX,clientY})}
reset()
pointer('down',1,130);pointer('down',2,230)
pointer('move',1,80);pointer('move',2,280)
assert.match(image.style.transform,/scale\(2\)/)
pointer('up',2,280);pointer('move',1,190,400);pointer('up',1,190,400)
assert.match(image.style.transform,/110px,50px/)
pointer('down',1,300);pointer('move',1,30);pointer('up',1,30)
assert.equal(page,2)
reset()
pointer('down',1,300);pointer('cancel',1,200);pointer('up',1,30)
assert.equal(page,2)
pointer('down',1,300);pointer('up',1,30)
assert.equal(page,3)
console.log('Pinch, one-finger handoff, pan, cancellation and page swipe passed')
