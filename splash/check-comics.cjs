// Simulate a stored RAR with a large skipped record. No uploads or large allocations.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('fs'),z=require('zlib'),b=Buffer.from,c=Buffer.concat
function u(n){const a=Buffer.alloc(2);a.writeUInt16LE(n&65535);return a}
function l(n){const a=Buffer.alloc(4);a.writeUInt32LE(n);return a}
const be=n=>l(n).reverse()
function png(w,h){
 function chunk(t,d){let v=c([b(t),d]);return c([be(d.length),v,be(z.crc32(v))])}
 const pixels=Buffer.alloc(h*(w+1))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels[y*(w+1)+1+x]=Math.min(x,y,w-x,h-y)<30?240:Math.abs(y-h*.45)<15||Math.abs(x-w*.6)<15?22:(y<h*.45?100:145)+(x>w*.6?40:0)
 return c([b('89504e470d0a1a0a','hex'),chunk('IHDR',c([be(w),be(h),b([8,0,0,0,0])])),chunk('IDAT',z.deflateSync(pixels)),chunk('IEND',b([]))])
}
function header(type,flags,body=Buffer.alloc(0)){let v=c([b([type]),u(flags),u(7+body.length),body]);return c([u(z.crc32(v)),v])}
function record(name,d,length=d.length){return c([header(116,32768,c([l(length),l(length),b([2]),l(z.crc32(d)),l(0),b([20,48]),u(name.length),l(32),b(name)])),d])}
const start=c([b('526172211a0700','hex'),header(115,0,Buffer.alloc(6))])
const end=c([record('10.png',png(2200,1250)),record('2.png',png(1350,3000)),record('1.png',png(1650,2520)),header(123,16384)])
const gap=900*1024*1024
const head=Buffer.concat([start,record('padding.dat',Buffer.alloc(0),gap)])
let total=0
const offset=head.length+gap
const file={size:offset+end.length,slice(i,j){
 j=Math.min(j,this.size);total+=j-i
 if(j-i>1048576)throw Error('large read')
 const v=Buffer.alloc(j-i)
 if(i<head.length)head.copy(v,0,i)
 if(j>offset)end.copy(v,Math.max(0,offset-i),Math.max(0,i-offset))
 return v
}}
global.self=global
global.FileReaderSync=class{readAsArrayBuffer(v){return v}}
global.fetch=async url=>new Response(fs.readFileSync(url))
let result
global.postMessage=({value,error})=>{if(error)throw Error(error);result=value}
;(async()=>{
 await import(pathToFileURL(__dirname+'/rar/reader.js'))
 await onmessage({data:{file,id:1}})
 assert.equal(result,3)
 for(const [index,width] of [1650,1350,2200].entries()){
  await onmessage({data:{index,id:index+2}})
  assert.equal(result.type,'image/png')
  assert.equal(Buffer.from(await result.arrayBuffer()).readUInt32BE(16),width)
 }
 assert.ok(total<1024*1024)
 console.log('CBR page order and 900 MiB range read passed:',total,'bytes read')
})()
