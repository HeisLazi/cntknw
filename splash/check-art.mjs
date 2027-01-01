import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync('dist/'+file,'utf8')
const works=JSON.parse(read('public-art/list.json'))
const covers=new Map(JSON.parse(read('cover-art.json')))
const sizes=JSON.parse(read('catalogue.js').match(/^const gridSizes=(.+);$/m)[1])
const sources=JSON.parse(read('bridge.js').match(/^window.artSources=(.+)$/m)[1])
assert(works.length>=1000)
for(const k of ['id','url','src','image'])assert.equal(new Set(works.map(w=>w[k])).size,works.length,k)
for(const w of works){
 const id=100000+w.id
 assert.equal(covers.get(id),w.src)
 assert.equal(sources[id][0],w.src)
 assert(sizes[w.src].every(n=>n>0))
 if(w.date==='Undated'&&w.from===null)assert.equal(w.to,null)
 else assert(Number.isInteger(w.from)&&Number.isInteger(w.to)&&w.from<=w.to)
 if(w.place==='Namibia'){
  assert.equal(new URL(w.url).hostname,'commons.wikimedia.org')
  assert(w.artist&&w.credit&&w.license)
 }
 const bytes=readFileSync('dist/'+w.src)
 if(w.src.endsWith('.webp')){
  assert.equal(w.license,'CC0')
  assert.equal(new URL(w.image).hostname,'openaccess-cdn.clevelandart.org')
  assert.equal(bytes.toString('ascii',8,12),'WEBP')
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
 }else assert.equal(bytes.readUInt16BE(),0xffd8)
}
console.log(works.length,'artworks, museum links, credits, cover and Study references checked')
