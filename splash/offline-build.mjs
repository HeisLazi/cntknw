import fs from 'node:fs'
const root=new URL('./',import.meta.url),out=new URL('dist/',root)
for(let f of ['rar','pdf','formats.js','book-import.js','device-reader.js','covers','cover-art.json','covers.js','covers.css','pronunciation-license.txt','offline.js','lexicon.js','lexicon.css','lex','sw.js'])fs.cpSync(new URL(f,root),new URL(f,out),{recursive:true})
await import('./selections.mjs')
const files=['editions','lex','assets','covers'].flatMap(dir=>fs.readdirSync(new URL(dir+'/',out)).filter(x=>dir==='lex'||/\.(woff2|txt|json|jpeg|jpg|png|webp)$/.test(x)).map(x=>dir+'/'+x))
let size=Math.ceil(files.reduce((v,f)=>v+fs.statSync(new URL(f,out)).size,0)/1000000)
fs.writeFileSync(new URL('reading.json',out),JSON.stringify({files,size}))
console.log(files.length,size)
