import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const get=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const {books,art,editions}=JSON.parse(get('selection.json'))
const html=get('dist/Reader.html')
const ids=new Set(JSON.parse(get('cover-art.json')).map(x=>x[0]))
assert.equal(new Set(art).size,45)
assert(art.every(id=>ids.has(id)))
assert.deepEqual(books,[5200,2680,1497,1998])
assert.equal(editions.length,15)
assert(!html.includes('Native Life in South Africa'))
assert(!get('dist/reading.json').includes('1452.txt'))
for(const file of JSON.parse(get('dist/reading.json')).files)assert(fs.statSync(new URL('dist/'+file,import.meta.url)).size)
for(const [id,,,,,,size] of editions)assert.equal(Buffer.byteLength(get('dist/editions/'+id+'.txt').replaceAll('\r','')),size)
const migration=html.slice(html.indexOf('if(!store.editionsV1)'),html.indexOf('function save(){try{localStorage.setItem(\'open-lib-v1'))
for(const [version,initial,expected] of [[true,[2,1366,1367,1371],[2,1366,1370]],[false,[2,1355],[2,1370]]]){
 const store={fav:initial,recent:initial,editionsV1:version}
 const context={store,sourceCount:1370,books:Array.from({length:1370},(_,i)=>[i===1366?15399:0]),additions:editions,save(){}}
 for(let i=0;i<2;i++)vm.runInNewContext(migration,context)
 for(const key of ['fav','recent'])assert.deepEqual([...store[key]],expected)
}
console.log('Release selections, files and both index migrations passed')
