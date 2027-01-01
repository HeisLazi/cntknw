const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const W=3600,H=1800,c=createCanvas(W,H),g=c.getContext('2d')
g.scale(10,10);g.fillStyle='white'
// Natural Earth 1:50m country polygons, equirectangular UVs for the sphere.
// https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
const countries=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features
function outlines(stroke){
 for(const {geometry} of countries){
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates
  for(const rings of polys){
   g.beginPath()
   for(const ring of rings){
    for(let i=0;i<ring.length;i++){
     const [lon,lat]=ring[i]
     if(!i)g.moveTo(lon+180,90-lat);else g.lineTo(lon+180,90-lat)
    }
    g.closePath()
   }
   if(stroke)g.stroke();else g.fill('evenodd')
  }
 }
}
outlines(false)
let seed=82
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const image=g.getImageData(0,0,W,H),pixels=image.data,mask=new Uint8Array(W*H)
for(let i=0;i<mask.length;i++)mask[i]=pixels[i*4+3]
function field(size){
 const n=Math.round(W/size),m=Math.ceil(n/2)+1,v=Float32Array.from({length:n*m},()=>rand()-.5)
 return (x,y)=>{
  x=x*n/W+n;y=y*n/W
  const i=Math.floor(x),j=Math.floor(y),a=i%n+j*n,b=(i+1)%n+j*n
  let u=x-i,t=y-j;u*=u*(3-2*u);t*=t*(3-2*t)
  return (v[a]*(1-u)+v[b]*u)*(1-t)+(v[a+n]*(1-u)+v[b+n]*u)*t
 }
}
const [a,b,d,e,f,h,k]=[350,145,55,19,8,4,2].map(field)
const near=(x,y)=>mask[Math.max(0,Math.min(H-1,y))*W+(x+W)%W]/255
const land=[[82,116,108],[135,169,138],[224,186,125],[245,208,167],[255,249,226]]
const sea=[[32,75,112],[57,127,164],[118,185,194],[198,224,218],[249,245,222]]
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=y*W+x,r=rand()-.5,s=e(x,y),grain=f(x,y)*.12+h(x,y)*.09+k(x,y)*.07+r*.08
 const j=x+12*s+30*d(x,y),l=y+23*s
 const wash=.61*a(j,y)+.41*b(j,y)+.24*d(j,Math.max(0,Math.min(H-1,l)))+.075*s+grain*.56
 const coast=mask[i]/255
 let around=0
 for(const offset of [2,8,22])around+=near(x-offset,y)+near(x+offset,y)+near(x,y-offset)+near(x,y+offset)
 around/=12
 const palette=coast>.5?land:sea
 const pooling=Math.exp(-Math.abs(wash-.09)*100)+Math.exp(-Math.abs(wash+.14)*120)
 const dry=coast>.5?.56+.16*Math.cos((y-685)/89):.54+.62*around
 const t=Math.min(3.999,Math.max(0,4*(dry+wash-.115*pooling))),p=Math.floor(t)
 const edge=coast>.5?1-.62*(1-around):1
 for(let ch=0;ch<3;ch++)pixels[i*4+ch]=(palette[p][ch]*(1-t+p)+palette[p+1][ch]*(t-p))*edge+r*13
 pixels[i*4+3]=255
}
g.save();g.resetTransform();g.putImageData(image,0,0);g.restore()
function line(x,y,X,Y){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
g.strokeStyle='#54332686';g.lineWidth=.14;outlines(true)
g.strokeStyle='#744b353b';g.lineWidth=.095
for(let x=0;x<360;x+=15)line(x,0,x,180)
for(let y=0;y<180;y+=15)line(0,y,360,y)
g.strokeStyle='#85572988';g.lineWidth=.16
line(0,90,360,90)
g.setLineDash([.6,.35]);for(const y of [66.56,113.44])line(0,y,360,y)
g.setLineDash([])
for(let x=0;x<360;x++)line(x,90,x,90-(x%5?.32:.75))
function rose(x,y,R){
 g.save();g.translate(x,y);g.strokeStyle='#704528bf';g.lineWidth=.12
 for(const r of [.65,.71,1]){g.beginPath();g.arc(0,0,r*R,0,Math.PI*2);g.stroke()}
 for(let i=0;i<64;i++){line(0,R*.94,0,R);g.rotate(Math.PI/32)}
 for(let i=0;i<16;i++){
  let len=R*(i%2?.47:i%4?.72:1)
  for(const sign of [-1,1]){
   g.beginPath();g.moveTo(0,0);g.lineTo(sign*.68,-1.25);g.lineTo(0,-len);g.closePath()
   g.fillStyle=sign===1?'#163544bb':'#fce4a9de';g.fill();g.stroke()
  }
  g.rotate(Math.PI/8)
 }
 g.restore()
}
rose(144,70,8);rose(255,102,7);rose(43,112,10)
for(let i=0;i<140;i++){
 const x=rand()*360,y=rand()*160+10
 if(near(Math.floor(x*10),Math.floor(y*10)))continue
 const r=.2+rand()*.45
 line(x-r,y,x+r,y);line(x,y-r,x,y+r)
}
fs.writeFileSync('watercolour.jpg',c.toBuffer('image/jpeg',91))
