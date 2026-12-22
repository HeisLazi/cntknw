import {gunzipSync} from 'node:zlib'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./',import.meta.url))
const dist=root+'dist/', gallery=root+'room/'
const read=f=>readFileSync(dist+f,'utf8'),write=(f,s)=>writeFileSync(dist+f,s)
const resources=[
 'collection.css','hall.woff2','vendor/LICENSE','vendor/three.core.js','vendor/three.module.js',
 'Adaptation-depth.jpg','court-hi.json','court-hi.bin','grove.bin','court-hi-ao.bin',
 ...['fig','leaves','wall','deck','ceiling'].map(n=>n+'-light.bin'),
 'court-ridge.jpg','court-valley.jpg','bark-Rough.jpg','bark-Diffuse.jpg','bark-Displacement.jpg',
 'textures/cliff-color.webp','textures/poly_wool_herringbone_nor_gl_1k.webp',
 ...['diff','rough','nor_gl'].map(k=>'rock_moss_set_01/textures/rock_moss_set_01_'+k+'_4k.jpg'),
 ...['fern_02','anthurium_botany_01'].flatMap(n=>[n+'/alpha.png',n+'/textures/'+n+'_diff_4k.jpg'])
]
for(const f of resources){
 mkdirSync(dirname(dist+f),{recursive:true})
 if(f==='court-hi.bin'){
  const parts=["court-0.gzpart","court-1.gzpart","court-2.gzpart","court-3.gzpart","court-4.gzpart","court-5.gzpart","court-6.gzpart"]
  write(dist+f,gunzipSync(Buffer.concat(parts.map(p=>readFileSync(gallery+p)))))
 }else copyFileSync(gallery+f,dist+f)
}
for(const f of ['catalogue.js','rain-walk.js'])copyFileSync(root+f,dist+f)
const site='https://cntknw.com/'
const pages={
 'index.html':['CNTKNW — Art, Books and Study','Explore a gallery of art, read and listen to public-domain books, and connect quotes and sketches in a personal study.'],
 'Gallery.html':['Art Gallery · CNTKNW','Collect artwork on boards and curate four pieces for a walkable exhibition overlooking the Rain Court.'],
 'Reader.html':['Public Library · CNTKNW','Browse public-domain books, listen to available audiobooks and save passages to your study.'],
 'Study.html':['Study · CNTKNW','Organize your notes, artwork, quotations and drawings into projects.'],
 'Navigate.html':['Spaces · CNTKNW','Switch between your gallery, library and study.'],
 'Study-Next.html':['Study · CNTKNW','Open your study.']
}
const publicFiles=Object.keys(pages).slice(0,3)
const url=f=>site+(f==='index.html'?'':f)
write('favicon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#201e19"/><text x="16" y="49" font-family="Georgia,serif" font-weight="bold" font-size="60" fill="#f7ecd8">c</text></svg>')
for(const [f,[title,desc]] of Object.entries(pages)){
 let html=read(f).replace(/<!doctype html>/i,'<!doctype html><html lang="en"><head>').replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')
 const tags=[
 '<meta name="viewport" content="width=device-width,initial-scale=1">',
 '<meta name="theme-color" content="#201e19"><link rel="icon" href="/favicon.svg">',
 '<meta name="description" content="'+desc+'">',
 publicFiles.includes(f)?'<link rel="canonical" href="'+url(f)+'">':'<meta name="robots" content="noindex">',
 ...Object.entries({type:'website',site_name:'CNTKNW',title,description:desc,url:url(f),image:site+'Adaptation-depth.jpg','image:alt':'The Rain Court gallery with a fig tree and reflecting pool'}).map(([k,v])=>'<meta property="og:'+k+'" content="'+v+'">'),
 '<meta name="twitter:card" content="summary_large_image">'
 ]
 if(f==='index.html'){
 tags.push('<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'CNTKNW',url:site,description:desc})+'</script>')
 html=html.replace('<main id=experience>','<main id=experience><nav aria-label="Skip the introduction" class="skip"><a href="Gallery.html">Gallery</a> <a href="Reader.html">Library</a> <a href="Study.html">Study</a></nav>').replace('<style>','<style>.skip{position:fixed;top:12px;left:12px;z-index:99999;padding:12px;background:#201e19;transform:translateY(-160%)}.skip:focus-within{transform:none}.skip a{color:ivory;padding:8px}')
 }
 write(f,html.replace('</title>','</title>\n'+tags.join('\n')+'\n'))
}
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicFiles.map(f=>'<url><loc>'+url(f)+'</loc></url>').join('')+'</urlset>')
for(const path of read('Gallery.html').match(/assets\/[a-f0-9]+\.jpeg/g))if(!existsSync(dist+path))throw Error(path)

