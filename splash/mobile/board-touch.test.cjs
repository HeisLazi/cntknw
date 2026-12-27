const assert=require('node:assert/strict')
const fs=require('fs')
const install=Function(fs.readFileSync('board-touch.js','utf8')+';return installBoardTouch')()
let actions=[],ink=0,saves=0,v={cx:0,cy:0,z:1,w:300,h:400}
const c={onpointerdown(){ink++},onpointermove(){ink++},onpointerup(){ink++},setPointerCapture(){},getBoundingClientRect(){return {left:10,top:50}},addEventListener(){}}
install(c,{undo:()=>actions.push("undo"),redo:()=>actions.push("redo"),busy:()=>false,checkpoint:()=>({ink}),rollback:a=>ink=a.ink,view:()=>v,navigate:(cx,cy,z)=>Object.assign(v,{cx,cy,z}),save:()=>saves++})
function send(t,id,x,y=250){c['onpointer'+t]({pointerType:'touch',type:'pointer'+t,pointerId:id,clientX:x,clientY:y})}
send('down',1,110);send('move',1,120);send('up',1,120)
assert.equal(ink,3)
send('down',1,100);send('move',1,110);send('down',2,210);assert.equal(ink,3)
send('move',1,60);send('move',2,260);assert.equal(v.z,2);assert.equal(v.cx,0)
send('move',1,80,290);send('move',2,280,290);assert.equal(v.cx,-10);assert.equal(v.cy,-20)
send('up',1,80);send('move',2,300);send('up',2,300);assert.equal(ink,3);assert.equal(saves,1)
send('down',3,30);send('move',3,50);send('up',3,50);assert.equal(ink,6)
send('down',4,40);send('down',5,60);send('move',5,300);assert.equal(v.z,8);send('cancel',4,40);send('up',5,300);assert.equal(ink,6)

assert.deepEqual(actions,[])
function touch(type,id,time,dx=0){c['onpointer'+type]({pointerType:'touch',type:'pointer'+type,pointerId:id,clientX:50*id+dx,clientY:70,timeStamp:time})}
const prior={...v}
touch('down',1,0);touch('down',2,45);touch('move',1,60,3);touch('up',2,91)
assert.deepEqual(actions,[])
touch('up',1,120)
assert.deepEqual(actions,['undo'])
touch('down',1,0);touch('down',2,20);touch('down',3,55);touch('up',3,90);touch('up',1,98)
assert.deepEqual(actions,['undo'])
touch('up',2,125)
assert.deepEqual(actions,['undo','redo'])
assert.deepEqual(v,prior);assert.equal(ink,6)
for(const [delay,end,event,dx] of [[20,400,'up',0],[180,220,'up',0],[30,100,'cancel',0],[30,100,'up',18]]){
 touch('down',1,0);touch('down',2,delay);touch(event,1,end,dx);touch('up',2,end+10)
}
for(let i=1;i<=4;i++)touch('down',i,10*i)
for(let i=1;i<=4;i++)touch('up',i,60+i)
assert.deepEqual(actions,['undo','redo'])
console.log('PASS: drawing, pinch, pan, tap history, jitter, hold, cancellation and extra contacts')
