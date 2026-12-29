import {gunzipSync} from 'node:zlib'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./',import.meta.url))
const dist=root+'dist/', gallery=root+'room/'
const read=f=>readFileSync(dist+f,'utf8'),write=(f,s)=>writeFileSync(dist+f,s)
for(const f of ['collection.css','hall.woff2'])copyFileSync(gallery+f,dist+f)
copyFileSync(root+'identity/splash-share.jpg',dist+'splash-share.jpg')
for(const f of ['shelves.css','catalogue.js','imports.js'])copyFileSync(root+f,dist+f)
for(const file of ['three.module.js','three.core.js'])copyFileSync(gallery+'vendor/'+file,dist+file)
const descriptions=JSON.parse(readFileSync(root+'art-descriptions.json','utf8'))
const works=JSON.parse(readFileSync(root+'public-art/list.json','utf8'))
const records=Object.fromEntries(works.map(({id,title,artist,date,credit,source,url})=>[100000+id,{title,artist,date,credit,institution:source,url}]))
for(const [id,description] of Object.entries(descriptions))records[id]={description,artist:null}
write('bridge.js','window.galleryRecords='+JSON.stringify(records)+';\n'+read('bridge.js'))
write('catalogue.js','const gridSizes='+readFileSync(root+'mobile/art-sizes.json','utf8')+';\n'+read('catalogue.js'))
const site='https://cntknw.com/'
const pages={
 'index.html':['CNTKNW — Art, Books and Study','explore art, read great works and connect on a deeper personal level to it all.'],
 'Gallery.html':['Art Gallery · CNTKNW','Collect artwork on boards, annotate details and connect them to your study.'],
 'Reader.html':['Public Library · CNTKNW','Browse public-domain books, listen to available audiobooks and save passages to your study.'],
 'Study.html':['Study · CNTKNW','Organize your notes, artwork, quotations and drawings into projects.'],
 'Navigate.html':['Spaces · CNTKNW','Switch between your gallery, library and study.'],
 'Study-Next.html':['Study · CNTKNW','Open your study.']
}
const publicFiles=Object.keys(pages).slice(0,3)
const url=f=>site+(f==='index.html'?'':f)
write('current.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#201e19"/><text x="16" y="49" font-family="Georgia,serif" font-weight="bold" font-size="60" fill="#f7ecd8">c</text></svg>')
for(const [f,[title,desc]] of Object.entries(pages)){
 let html=read(f).replace(/<!doctype html>/i,'<!doctype html><html lang="en"><head>').replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')
 const tags=[
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
 '<meta name="theme-color" content="#201e19"><link rel="icon" href="/favicon.svg">',
 '<meta name="description" content="'+desc+'">',
 publicFiles.includes(f)?'<link rel="canonical" href="'+url(f)+'">':'<meta name="robots" content="noindex">',
 ...Object.entries({type:'website',site_name:'CNTKNW',title,description:desc,url:url(f),image:site+'splash-share.jpg','image:alt':'The fresco at the entrance to CNTKNW'}).map(([k,v])=>'<meta property="og:'+k+'" content="'+v+'">'),
 '<meta name="twitter:card" content="summary_large_image">'
 ]
 if(f==='index.html'){
 tags.push('<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'CNTKNW',url:site,description:desc})+'</script>')
 html=html.replace('<main id=experience>','<main id=experience><nav aria-label="skip allat jazz" class="skip"><a href="Gallery.html">Gallery</a> <a href="Reader.html">Library</a> <a href="Study.html">Study</a></nav>').replace('<style>','<style>.skip{position:fixed;top:12px;left:12px;z-index:99999;padding:12px;background:#201e19;transform:translateY(-160%)}.skip:focus-within{transform:none}.skip a{color:ivory;padding:8px}')
 }
 write(f,html.replace('</title>','</title>\n'+tags.join('\n')+'\n'))
}
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicFiles.map(f=>'<url><loc>'+url(f)+'</loc></url>').join('')+'</urlset>')
for(const path of read('Gallery.html').match(/assets\/[a-f0-9]+\.jpeg/g))if(!existsSync(dist+path))throw Error(path)



copyFileSync(root+'identity/mark1.svg',dist+'favicon.svg')

mkdirSync(dist+'public-art',{recursive:true})
copyFileSync(root+'public-art/list.json',dist+'public-art/list.json')
for(const x of JSON.parse(read('public-art/list.json')))copyFileSync(root+x.src,dist+x.src)

