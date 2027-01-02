(()=>{
if(!('serviceWorker' in navigator))return
navigator.serviceWorker.register('./sw.js').catch(()=>{})
})()
;(()=>{
const pages={
 Study:['Study','A Nodus is a study board for one idea. Forma shows all your boards together.','Create a Nodus, then drag quotes, notes or artwork details from your archive onto it.','Choose Connect and click two cards to link them. Repeat to remove the link.'],
 Reader:['Library','Select a passage to highlight it, annotate it or add it to a study board (Nodus).','Select one word and choose Define to save it with its sentence. Open Dictionary to find your saved words.','Choose Save offline in Dictionary while connected to keep the built-in books and dictionary on this device.'],
 Gallery:['Gallery','Use the plus on an artwork to save it to a collection. Open Collections to arrange your collection.','Open an artwork and choose Study to mark a detail, write a note or draw on the canvas.','Save details to a Nodus to connect them with your reading.']
}
const page=location.pathname.split('/').pop().split('.')[0],tips=pages[page]
if(!tips)return
const container=document.querySelector(({Study:'header .links',Reader:'body>header',Gallery:'.gTop'})[page])
if(!container)return
const b=document.createElement('button')
b.type='button';b.textContent='?';b.setAttribute('aria-label','Help');b.title='Help'
b.style.cssText='display:inline-grid;place-items:center;flex:none;justify-self:end;width:29px;height:29px;padding:0;border:1px solid currentColor;border-radius:50%;font:italic 17px Georgia;opacity:.78;color:inherit;background:transparent;cursor:pointer'
container.append(b)
if(parent!==window&&parent.openPassage){
 const portal=document.createElement('button')
 portal.type='button';portal.title='Switch spaces (Q)';portal.setAttribute('aria-label','Spaces')
 portal.className='spacePortal'
 portal.innerHTML='<span>Spaces</span><img alt="" width="49" height="37" src="assets/29d8a4b19d3dea1a4447.jpeg">'
 portal.onclick=()=>parent.openPassage()
 container.append(portal)
 const style=document.createElement('style')
 style.textContent='.spacePortal{display:none!important}@media(min-width:761px) and (hover:hover){body>header button[aria-label="Help"]{display:none!important}body>header button.spacePortal{display:block!important;flex:none;order:99;padding:0;border:0;background:none;cursor:pointer;margin:0;width:78px;height:44px}.spacePortal img{display:block;width:100%;height:100%;object-fit:cover;box-shadow:0 2px 5px #3214}.spacePortal:hover img{filter:brightness(1.12)}}'
 style.textContent+='.spacePortal{position:relative}.spacePortal span{display:block!important;margin:0;color:inherit;font:italic 15px Georgia}@media(min-width:761px) and (hover:hover){.spacePortal span{position:absolute;inset:0;display:grid!important;place-items:center;background:#100900a8;color:#fff;font-size:17px;text-shadow:0 1px 4px black}}@media(max-width:760px),(hover:none) and (pointer:coarse){body>header button.spacePortal{display:block!important;order:2;margin-left:auto;min-height:40px;background:none;color:inherit;border:0;padding:0}.spacePortal img,body>header button[aria-label="Help"]{display:none!important}}'
 document.head.append(style)
}
const d=document.createElement('dialog')
d.id='spaceTips'
d.style.cssText='box-sizing:border-box;inset:0;margin:auto;width:min(460px,90vw);height:fit-content;max-height:85vh;padding:30px;background:#f5eedf;color:#33281f;border:0;border-radius:9px;box-shadow:0 18px 80px #0006;font:17px/1.5 Georgia;text-align:left;overflow:auto'
d.innerHTML='<form method="dialog"><button aria-label="Close help" style="float:right;color:inherit;font:24px Georgia;padding:0 8px;background:none;border:none;cursor:pointer">×</button></form><h2 style="margin:0 0 20px;font:italic 34px Georgia">'+tips[0]+'</h2>'+tips.slice(1).map(t=>'<p style="margin:14px 0">'+t+'</p>').join('')+'<p style="margin:22px 0 0;border-top:1px solid #76583840;padding-top:15px;font-size:14px">Your work is saved in this browser on this device.</p>'
document.body.append(d)
b.onclick=()=>d.showModal()
d.onkeydown=e=>e.stopPropagation()
})()
