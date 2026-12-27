const fs=require('fs'),dist='../dist/'
let page=fs.readFileSync(dist+'Gallery.html','utf8').replace('<head>','<head><base href="/dist/">').replace('<script defer src="offline.js"></script>','')
page=page.replace('<script type=module src=catalogue.js></script>',()=>'<link rel="stylesheet" href="/art-grid.css"><script type=module>\n'+fs.readFileSync(dist+'catalogue.js','utf8').replace('paintBoards()\n refreshPin()', 'paintBoards()\n arrange()\n refreshPin()').replace(/\nrender\(\)\s*\nif\(deep/,()=> '\nconst sizes='+fs.readFileSync('art-sizes.json','utf8')+'\n'+fs.readFileSync('art-grid.js','utf8')+'\nrender()\nif(deep')+'</script>')
fs.writeFileSync('../dist/mobile/art-grid.html',page.replace("document.querySelector('#view img').nextElementSibling","document.querySelector('#view .artPanel>div')").replaceAll("view.querySelector('img')","view.querySelector('.artStage img')").replace('}show(i)}}','}show(i,b.ids)}}'))



pageStudy()
function pageStudy(){
 const path='../dist/mobile/art-grid.html'
 fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace('if(deep!==null',()=>`if(location.search==='?preview=study'){
   const first=wall.querySelector('article:not([hidden]):not(.filtered)')
   if(first){window.show(ids.get(first));studyArt.click()}
 }
 if(deep!==null`))
}
const reader=fs.readFileSync('../dist/mobile/study-reader.html','utf8')
 .replaceAll('crypto.randomUUID()', 'Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("")')
 .replace('tools.replaceChildren()', 'tools.dataset.shape=shape||"";tools.replaceChildren()')
 .replace("tools.append(el);return el", "tools.append(el);return el")
 .replace("button('◯  Circle',()=>selectShape('circle'))","button('Circle',()=>selectShape('circle')).className='circleTool'")
 .replace("button('▭  Rectangle',()=>selectShape('rectangle'))","button('Rectangle',()=>selectShape('rectangle')).className='rectTool'")
 .replace("toggleLinks.textContent=(showing?'Hide':'Show')+' annotations · '+targets.length", "toggleLinks.className='marksTool';toggleLinks.setAttribute('aria-label',(showing?'Hide':'Show')+' annotations · '+targets.length);toggleLinks.textContent='Marks '+targets.length")
 .replace('<script defer src="offline.js"></script>','')
 .replace('stage.onpointerdown=e=>{\n if(e.button!==0||!image.naturalWidth',()=>fs.readFileSync('art-touch.js','utf8')+'\n stage.onpointerdown=e=>{\n if(e.button!==0||!image.naturalWidth')
fs.writeFileSync('../dist/mobile/art-reader.html',reader+'<link rel="stylesheet" href="/mobile-reader.css"><link rel="stylesheet" href="/art-study.css"><script src="/mobile-reader.js"></script>')
fs.writeFileSync('../dist/mobile/art-grid.html',fs.readFileSync('../dist/mobile/art-grid.html','utf8').replace("frame.src='Reader.html?artStudy=1'","frame.src='/art-reader.html?artStudy=1'"))
