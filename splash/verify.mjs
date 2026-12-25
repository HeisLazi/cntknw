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
