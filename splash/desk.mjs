import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('./',import.meta.url)))
await import('./build.mjs')
const selection=JSON.parse(fs.readFileSync('selection.json'))
for(const f of ['Copy.html','Edit.html','Identity.html','inline.js','mark1.svg','mark2.svg','mark3.svg','CoverProof.html']){
 let s=fs.readFileSync('identity/'+f,'utf8')
 if(f==='Copy.html')s=s.replace("load('books',[])", "load('books',"+JSON.stringify(selection.books)+")").replace("load('art',[])","load('art',"+JSON.stringify(selection.art)+")")
 fs.writeFileSync('dist/'+f,s)
}
const page=fs.readFileSync('dist/index.html','utf8').match(/const page=("(?:[^"\\]|\\.)*")/)
if(page)fs.writeFileSync('dist/Passage-preview.html',JSON.parse(page[1]).replaceAll('parent.location.href','location.href').replace('parent.openLibrary()',"location.href='Navigate.html#library'"))
await import('./inventory.cjs')
