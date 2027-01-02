const http=require('http'),fs=require('fs'),path=require('path')
http.createServer((req,res)=>{
 let file=path.resolve(path.resolve('dist'),'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
 if(file===path.resolve('dist'))file=path.join(path.resolve('dist'),'index.html')
 if(file===path.resolve('dist/mobile'))file=path.join(file,'index.html')
 const mime={'.ico':'image/x-icon','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain','.mp4':'video/mp4','.mp3':'audio/mpeg','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.bin':'application/octet-stream','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'}[path.extname(file)]
 if(!mime||!file.startsWith(path.resolve('dist')+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync('dist/404.html'))}
 res.setHeader('Content-Type',mime);res.setHeader('Cache-Control','no-cache')
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}).listen(Number(process.env.PORT)||8804,'127.0.0.1')
