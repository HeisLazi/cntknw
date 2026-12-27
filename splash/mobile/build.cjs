const fs=require('node:fs')
const out='../dist/mobile/'
fs.mkdirSync(out,{recursive:true})
require('./build-study.cjs')
require('./build-grid.cjs')
for(const name of ['proto.html','proto.css','proto.js','data.json','mobile-reader.css','mobile-reader.js','art-grid.css','art-study.css','art-grid.html','art-reader.html','study-reader.html']){
 const generated=['study-reader.html','art-grid.html','art-reader.html'].includes(name)
 let source=fs.readFileSync((generated?out:'')+name,'utf8')
   .replaceAll('/dist/','/')
   .replace(/\/(art-grid\.html|art-grid\.css|art-study\.css|art-reader\.html|study-reader\.html|mobile-reader\.(?:js|css))/g,'/mobile/$1')
 if(name.endsWith('.html'))source=source.replace('<head>','<head><meta name="robots" content="noindex">')
 if(name==='proto.html')source=source.replace('<head>','<head><base href="/">').replace('href="proto.css"','href="/mobile/proto.css"').replace('src="proto.js"','src="/mobile/proto.js"')
 if(name==='proto.js')source=source.replace("fetch('data.json')","fetch('/mobile/data.json')")
 fs.writeFileSync(out+(name==='proto.html'?'index.html':name),source)
}
