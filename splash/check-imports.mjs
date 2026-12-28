import assert from 'node:assert/strict'
globalThis.window={}
await import('./formats.js')
const {cleanBookText:clean,decodeText,prepareArchive}=window
assert.equal(clean('First\r\nSecond\r\n\r\nThird'),'First\n\nSecond\n\nThird')
assert.equal(clean('A sentence that continues across a narrow column of printed\ntext.'),'A sentence that continues across a narrow column of printed text.')
assert.equal(clean('inter-\nnational\n\n“Here.”\n“Where?”'),'international\n\n“Here.”\n\n“Where?”')
assert.equal(clean('One\u00a0  two\u00ad three\r\rFour'),'One two three\n\nFour')
assert.equal(await decodeText(new Blob([Uint8Array.of(0x93,65,0x94)])),'“A”')
assert.equal(await decodeText(new Blob([Uint8Array.of(255,254,65,0)])),'A')
await assert.rejects(prepareArchive(Object.assign(new Blob(['broken']),{name:'test.cbz'})),/archive/)
console.log('Book spacing, text encodings and damaged archive checks passed')

await import('./book-import.js')
const pages=[]
window.readPDFText=async(id,k)=>{pages.push(k);return String(k)}
const ahead=(k,known={})=>window.prepareNextPDFPages(1,k,20,known,()=>true,()=>{})
await ahead(9)
assert.deepEqual(pages.splice(0),[10,11,12])
await ahead(18,{19:'already read'})
assert.deepEqual(pages.splice(0),[20])
const first=ahead(1)
await ahead(12)
await first
assert.deepEqual(pages,[2,13,14,15])
console.log('PDF lookahead range, cache and jump checks passed')
