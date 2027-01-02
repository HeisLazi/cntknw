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
 // Use the same work dates as Reader, never a Gutenberg upload date.
 if(name==='data.json'){
  const catalogue=JSON.parse(source)
  const publication=JSON.parse(fs.readFileSync('../Reader.html','utf8').match(/^const pub=(.*)$/m)[1])
  const narration=JSON.parse(fs.readFileSync('../Reader.html','utf8').match(/^const narration=(.*)$/m)[1])
  for(const book of catalogue.books){
   book.year=publication[book.id]?.year??null;book.dateLabel=publication[book.id]?.label
   book.duration=narration[book.id]?.time?.replace(/^(\d):/,'0$1:')
   book.audioUrl=narration[book.id]?.url
  }
  source=JSON.stringify(catalogue)
 }
 // Keep mobile controls monochrome even on platforms with emoji fallback.
 if(generated)source=source.replaceAll('Study ↗','Study').replaceAll('⇄ Swap','Swap')
   .replaceAll('Flip ↔','Flip horizontally').replaceAll('Flip ↕','Flip vertically')
   .replaceAll('★ Favourites','Favourites').replaceAll('★ Saved','Saved').replaceAll('☆ Save','Save')
   .replaceAll('▶','▷').replaceAll('↗','↗\uFE0E').replaceAll('↔','↔\uFE0E')
 if(name.endsWith('.html'))source=source.replace('<head>','<head><meta name="robots" content="noindex">')
 if(name==='proto.js')source=fs.readFileSync('picker.js','utf8')+'\n'+source
 if(name==='proto.css'||name==='art-grid.css')source+='\n'+fs.readFileSync('picker.css','utf8')
 if(name==='proto.html')source=source.replace('<head>','<head><base href="/">').replace('href="proto.css"','href="/mobile/proto.css"').replace('src="proto.js"','src="/mobile/proto.js"')
 if(name==='proto.js')source=source.replace("fetch('data.json')","fetch('/mobile/data.json')")
 fs.writeFileSync(out+(name==='proto.html'?'index.html':name),source)
}
