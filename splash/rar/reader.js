// node-unrar-js 2.0.2. Read only the requested ranges in a dedicated worker.
import Module from './unrar.js'
import {Extractor} from './Extractor.js'
class Comic extends Extractor {
 constructor(lib,file){
  super(lib)
  this._filePath='comic.rar'
  this.file=file
  this.reader=new FileReaderSync()
  lib.extractor=this
 }
 open(name){this.pos=0;return name===this._filePath?1:0}
 closeFile(fd){if(fd===1)this.pos=0}
 create(){this.parts=[];this.length=0;return 2}
 read(fd,buf,size){
  if(fd!==1)return -1
  const bytes=new Uint8Array(this.reader.readAsArrayBuffer(this.file.slice(this.pos,this.pos+size)))
  this.unrar.HEAPU8.set(bytes,buf)
  this.pos+=bytes.length
  return bytes.length
 }
 write(fd,buf,size){
  if(fd!==2||this.length+size>48000000)return false
  this.parts.push(this.unrar.HEAPU8.slice(buf,buf+size))
  this.length+=size
  return true
 }
 tell(fd){return fd===1?this.pos:this.length}
 seek(fd,n,method){
  const p=method==='SET'?n:method==='CUR'?this.pos+n:this.file.size-n
  if(fd!==1||p<0||p>this.file.size)return false
  this.pos=p
  return true
 }
}
let comic,pages=[]
self.onmessage=async({data:{id,file,index}})=>{
 try{
  if(file){
   const wasmBinary=await (await fetch(new URL('./unrar.bin',import.meta.url))).arrayBuffer()
   comic=new Comic(await Module({wasmBinary}),file)
   const {arcHeader,fileHeaders}=comic.getFileList()
   if(arcHeader.flags.volume)throw Error('Choose a single-volume comic.')
   let count=0
   for(const entry of fileHeaders){
    if(++count>10000)throw Error('Too many files in this comic.')
    if(entry.flags.directory||/(^|\/)(__MACOSX|\.)/.test(entry.name)||! /\.(png|jpe?g|gif|webp|avif)$/i.test(entry.name))continue
    if(entry.flags.encrypted||entry.unpSize>48000000)throw Error('Choose an unlocked comic with pages under 48 MB each.')
    pages.push(entry.name)
   }
   if(!pages.length)throw Error('No comic pages found.')
   pages.sort(new Intl.Collator('en',{numeric:true}).compare)
   postMessage({id,value:pages.length})
  }else{
   const name=pages[index]
   if(!name)throw Error('Page unavailable.')
   comic.parts=null
   for(const entry of comic.extract({files:[name]}).files){}
   if(!comic.parts)throw Error('Page unavailable.')
   const ext=name.split('.').pop().toLowerCase()
   postMessage({id,value:new Blob(comic.parts,{type:'image/'+(ext==='jpg'?'jpeg':ext)})})
   comic.parts=null
  }
 }catch(e){postMessage({id,error:e.message||'Cannot read this CBR.'})}
}
