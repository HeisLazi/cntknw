import fs from 'node:fs'
const root=new URL('./',import.meta.url),out=new URL('dist/',root)
const picks=JSON.parse(fs.readFileSync(new URL('selection.json',root)))
const json=JSON.stringify
function patch(file,updates){
 const url=new URL(file,out)
 let text=fs.readFileSync(url,'utf8')
 for(const [a,b] of updates){
 if(!text.includes(a))throw Error(file+' missing '+a)
 text=text.replaceAll(a,()=>b)
 }
 fs.writeFileSync(url,text)
}
fs.rmSync(new URL('editions/1452.txt',out),{force:true})
fs.mkdirSync(new URL('editions/',out),{recursive:true})
for(const [id] of picks.editions)fs.copyFileSync(new URL('editions/'+id+'.txt',root),new URL('editions/'+id+'.txt',out))
patch('catalogue.js',[["getItem('cntknw.editor.art')||'null'","getItem('cntknw.editor.art')||'"+json(picks.art)+"'"]])
patch('covers.js',[["const publishedJackets={}","const publishedJackets="+json(picks.covers||{})],["load('cntknw.editor.art',null)","load('cntknw.editor.art',"+json(picks.art)+")"],["load('cntknw.editor.books',[])","load('cntknw.editor.books',"+json(picks.books)+")"]])
patch('Reader.html',[
 ["getItem('cntknw.editor.books')||'[]'","getItem('cntknw.editor.books')||'"+json(picks.books)+"'"],
 ['const localIds=',`const additions=${json(picks.editions)}
 Object.assign(places,{'Russia':[37.62,55.75],'Arabia':[39.83,21.42],'India':[78.96,20.59],'China':[104,35],'Greece':[23.73,37.98],'South Africa':[24,-29],Nigeria:[8,9]})
 for(const [n,title,by,type,year,location] of additions)records.push([n,title,by,type,year,[location]])
 const localIds=`],
 ['const sourceCount=books.length',`const sourceCount=books.length
 for(const [n,,,,,,size] of additions){
 const i=books.findIndex(b=>b[0]===n)
 files[i]='editions/'+n+'.txt';texts[i]=true;sizes[i]=size
 }
 const themed=new Map([[-2,new Set([10,2800,2388,2017,216,3330])],[-3,new Set([2680,1497,1998,216,3330,45109,1656,59,10615,14988])],[-4,new Set([15399,408,23])]])
 const newShelves=[[-2,'Sacred texts'],[-3,'Philosophy'],[-4,'Africa & the diaspora']]`],
 ['function save(){try{localStorage.setItem(\'open-lib-v1\'',`if(!store.editionsV1){
 const old=sourceCount-additions.length
 for(const k of ['fav','recent'])if(store[k])store[k]=store[k].map(i=>i>=old?i+additions.length:i)
 store.editionsV1=true;store.editionsV2=true;store.editionsV3=true;save()
 }else if(!store.editionsV2){
 // Previous catalogue position of the retired edition, before Equiano.
 const removed=books.findIndex(b=>b[0]===15399)
 for(const k of ['fav','recent'])if(store[k])store[k]=store[k].filter(i=>i!==removed).map(i=>i>removed?i-1:i)
 store.editionsV2=true
 }
 if(!store.editionsV3){
 for(const k of ['fav','recent'])if(store[k])store[k]=store[k].map(i=>i>=1370?i+1:i)
 store.editionsV3=true;save()
 }
 function save(){try{localStorage.setItem('open-lib-v1'`],
 ['return lib.active===0||','return themed.get(lib.active)?.has(books[i][0])||lib.active===0||'],
 ["[-1,'Project Gutenberg']", "...newShelves,[-1,'Project Gutenberg']"],
 ['const members=index===1?laziBooks:new Set','const members=index===1?laziBooks:themed.get(index)??new Set'],
 ['const topics=books.map',`for(const [n,,,type,year] of additions)pub[n]={year,tags:[type]}
 const topics=books.map`],
 ['playlist=(tracks[n]',`if(n===36034){
 const start=blocks.findIndex(t=>t==='FIRST NIGHT')
 const end=blocks.findIndex((t,i)=>i>start&&t.startsWith('NOTES FROM UNDERGROUND'))
 if(start>=0&&end>start){
 blocks=blocks.slice(start,end);parts=[]
 blocks.forEach((t,i)=>{if(["FIRST NIGHT","SECOND NIGHT","NASTENKA'S HISTORY","THIRD NIGHT","FOURTH NIGHT","MORNING"].includes(t))parts.push([t,i+1,i])})
 }
 }
 if([10,1001,2800].includes(n)){
 parts=[[books[id][1],0,0]]
 blocks.forEach((line,i)=>{
 if(n===10&&line.startsWith('1:1 '))parts.push([blocks[i-1],i-1,i-1])
 if(n===1001&&line.startsWith('Inferno: Canto ')||n===2800&&line.startsWith('SURA')&&!line.startsWith('SURA Number'))parts.push([line,i,i])
 })
 }
 playlist=(tracks[n]`]
])

