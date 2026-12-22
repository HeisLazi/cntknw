import * as T from './vendor/three.module.js'
export function mount(root,ids,urls,show){
 const ultra=localStorage.getItem('cntknw.gallery.quality')==='ultra'
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'}),canvas=renderer.domElement
 renderer.setPixelRatio(Math.min(devicePixelRatio,ultra?1.35:1))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 let courtView=true
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.04,220),loader=new T.TextureLoader(new T.LoadingManager())
 scene.background=new T.Color(0xe2ede9)
 cam.rotation.order='YXZ'
 const resources=new Set(),own=x=>(resources.add(x),x),ctl=new AbortController()
 const on=(o,e,f)=>o.addEventListener(e,f,{signal:ctl.signal})
 let assetsLoaded=false;loader.manager.onLoad=()=>{assetsLoaded=true;renderer.shadowMap.needsUpdate=true;ready++};loader.manager.onStart=()=>{assetsLoaded=false};let dead=false,ready=0,cleanup=()=>{}
 const loading=document.createElement('div')
 loading.style.cssText='position:absolute;inset:0;background:#1b1b17 url(Adaptation-depth.jpg) center/cover;display:grid;place-items:center;color:white;text-shadow:0 1px 10px black;font:italic 26px Georgia;pointer-events:none'
 loading.textContent='Opening the Rain Court…';root.append(canvas,loading)
 let graphicsPaused=false
 on(canvas,'webglcontextlost',event=>{
  event.preventDefault()
  graphicsPaused=true;localStorage.removeItem('cntknw.gallery.quality')
  loading.textContent='Restoring the Rain Court…'
  root.append(loading)
 })
 on(canvas,'webglcontextrestored',()=>{
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  ready++
  graphicsPaused=false
 })
 function dispose(){dead=true;ctl.abort();renderer.setAnimationLoop(null);cleanup();resources.forEach(x=>x.dispose());renderer.dispose();loading.remove();canvas.remove()}
 async function start(){
 const [meta,buf,grove,baked,lightData,leafData,...lightMaps]=await Promise.all(['court-hi.json','court-hi.bin','grove.bin','court-hi-ao.bin','fig-light.bin','leaves-light.bin','wall-light.bin','deck-light.bin','ceiling-light.bin'].map(async(f,i)=>{const r=await fetch(f,{signal:ctl.signal});if(!r.ok)throw Error(f);return i?r.arrayBuffer():r.json()}))
 if(dead)return
 const texture=(url,repeat=1,linear=false)=>{
  const t=own(loader.load(url,tex=>{
   const img=tex.image
   const limit=/valley|ridge/.test(url)?4096:2048
   const scale=limit/Math.max(img.width,img.height)
   if(!ultra && scale<1){
    const mip=document.createElement('canvas')
    mip.width=Math.round(img.width*scale);mip.height=Math.round(img.height*scale)
    mip.getContext('2d').drawImage(img,0,0,mip.width,mip.height)
    tex.image=mip
   }
   ready++;renderer.shadowMap.needsUpdate=true
  }))
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=4
  if(!linear)t.colorSpace=T.SRGBColorSpace
  return t
 }
 const standard=(color,opts={})=>own(new T.MeshStandardMaterial({color,side:T.DoubleSide,...opts}))
 const mat=(color,map)=>own(new T.MeshBasicMaterial({color,map:map||null,side:T.DoubleSide}))
 const cube=own(new T.BoxGeometry()),plane=own(new T.PlaneGeometry())
 function box(parent,x,y,z,w,h,d,m){
  const o=new T.Mesh(d?cube:plane,m);o.scale.set(w,h,d||1);o.position.set(x,y,z);parent.add(o);return o
 }
 const ridge=box(scene,0,1.55,53,381.6,127.2,0,mat(0xffffff,texture('court-ridge.jpg')));ridge.rotation.y=Math.PI
 const valley=texture('court-valley.jpg')
 ridge.material.onBeforeCompile=shader=>{
  shader.uniforms.valley={value:valley}
  shader.fragmentShader='uniform sampler2D valley;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 center=(vMapUv-.5)*vec2(3.2,2.844444);
   vec3 detailed=texture2D(valley,clamp(center+.5,.001,.999)).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,detailed,1.-smoothstep(.4,.5,max(abs(center.x),abs(center.y))));
  `)
 }

 // Tileable mineral grain at several scales, with scattered casting pores.
 function cement(){
  const c=document.createElement('canvas');c.width=c.height=1024
  const g=c.getContext('2d'),data=g.createImageData(1024,1024)
  let seed=123
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pixels=new Float32Array(1024*1024).fill(202)
  for(const [size,amp] of [[4,32],[16,26],[64,25],[256,25],[1024,46]]){
   const field=Float32Array.from({length:size*size},()=>amp*(rnd()-.5))
   for(let y=0;y<1024;y++){
    const v=y*size/1024,j=v|0,fy=v-j,next=(j+1)%size
    for(let x=0;x<1024;x++){
     const u=x*size/1024,i=u|0,fx=u-i,k=(i+1)%size
     pixels[y*1024+x]+=(1-fy)*(field[j*size+i]*(1-fx)+field[j*size+k]*fx)+fy*(field[next*size+i]*(1-fx)+field[next*size+k]*fx)
    }
   }
  }
  pixels.forEach((v,i)=>{data.data.set([v,v,v,255],4*i)})
  g.putImageData(data,0,0)
  for(let i=0;i<3200;i++){g.fillStyle='rgba(42,36,30,'+(rnd()*.49)+')';g.beginPath();g.arc(rnd()*1024,rnd()*1024,.3+1.7*rnd()**6,0,Math.PI*2);g.fill()}
  const t=own(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
 }
 const mineral=cement()
 const wall=standard(0xdedbd1,{map:mineral,bumpMap:mineral,bumpScale:.01})
 // Supersample the dappled shadows on the concrete only.
 wall.onBeforeCompile=shader=>{
  const chunk=T.ShaderChunk.shadowmap_pars_fragment
  const begin=chunk.indexOf('float phi = interleavedGradientNoise',chunk.indexOf('float getShadow( sampler2DShadow'))
  const end=chunk.indexOf(') * 0.2;',begin)
  if(begin>=0&&end>begin){
   const kernel=`float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2;
    float average=0.;
    for(int tap=0;tap<32;tap++){
     vec2 delta=vogelDiskSample(tap,32,phi)*radius*1.44;
     average+=texture(shadowMap,vec3(shadowCoord.xy+delta,shadowCoord.z));
    }
    shadow=average/32.;`
   shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',chunk.slice(0,begin)+kernel+chunk.slice(end+8))
  }
 }
 const floor=standard(0xc1bcb4,{map:mineral,roughness:.66}),roof=standard(0xa5a290,{map:mineral,roughness:.94,emissive:0x141310,bumpMap:mineral,bumpScale:.026})
 const metal=standard(0x241f19),rattan=standard(0x291c16,{roughness:.58})
 const bark=standard(0x676754,{roughnessMap:texture("bark-Rough.jpg",1,true),map:texture('bark-Diffuse.jpg'),bumpMap:texture('bark-Displacement.jpg',1,true),bumpScale:.25})
 bark.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grain=texture2D(bumpMap,vMapUv*vec2(2.32,.88)).r;
    diffuseColor.rgb*=.44+1.1*grain;
    diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.18))*1.65;
   `)
 }
 for(const tex of [bark.map,bark.bumpMap,bark.roughnessMap])tex.wrapT=tex.wrapS=T.MirroredRepeatWrapping
 const figBark=standard(0x73746a,{vertexColors:true,map:bark.map,bumpMap:bark.bumpMap,bumpScale:.19,roughness:.83})
 figBark.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float cut=texture2D(bumpMap,vMapUv*vec2(2.7,1.3)).r;
    float value=dot(diffuseColor.rgb,vec3(.23,.61,.16));
    vec3 wood=mix(diffuseColor.rgb,vec3(value),.36);
    vec3 key=normalize(mat3(viewMatrix)*vec3(-.6,1.,.4));
    float side=.94+.28*dot(normal,key);
    outgoingLight=wood*side*(.58+.76*cut)+min(vec3(.24),.17*totalDiffuse+.24*totalSpecular);
    #include <opaque_fragment>`)
 }
 const rock=standard(0x8b9a60,{normalMap:texture("rock_moss_set_01/textures/rock_moss_set_01_nor_gl_4k.jpg",1,true),roughnessMap:texture("rock_moss_set_01/textures/rock_moss_set_01_rough_4k.jpg",1,true),map:texture('rock_moss_set_01/textures/rock_moss_set_01_diff_4k.jpg')})
 const bot=name=>standard(0xc5d1a6,{map:texture(name+'/textures/'+name+'_diff_4k.jpg'),alphaMap:texture(name+'/alpha.png',1,true),alphaTest:.38})
 const fern=bot('fern_02'),plant=bot('anthurium_botany_01')
 rock.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    float top=smoothstep(.1,.82,wn.y);
    float lichen=smoothstep(.23,.66,texture2D(roughnessMap,vMapUv*3.4).g);
    outgoingLight*=mix(vec3(.63,.67,.72),vec3(.56,.74,.25),top*lichen);
    #include <opaque_fragment>`)
 }
 const greens=[0x658819,0x739826,0x457719,0x213f12,0x547516,0x263624].map(c=>own(new T.MeshStandardMaterial({color:c,side:T.DoubleSide,vertexColors:true,roughness:.39,emissive:new T.Color(c).multiplyScalar(.065)})))
 const stone=standard(0xc2c1a2,{map:texture("textures/cliff-color.webp"),bumpMap:texture("textures/cliff-color.webp",1,true),bumpScale:.17,roughness:.67})
 // World-space wet stone and moss. The waterline stays dark on every block.
 stone.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 bankPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nbankPos=(modelMatrix*vec4(transformed,1.)).xyz;')
  shader.fragmentShader='varying vec3 bankPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 st=bankPos.xz+vec2(.44,.67)*bankPos.y;
   float patchiness=texture2D(map,st*.82).g;
   float grain=texture2D(map,st*3.2).r;
   float moss=smoothstep(.19,.5,patchiness*.48+grain*.36+.18*abs(normalize(cross(dFdx(bankPos),dFdy(bankPos))).y));
   float growth=smoothstep(.15,.27,bankPos.y+.046*sin(14.*st.y)+.034*sin(21.*st.x));
   diffuseColor.rgb+=vec3(.075,.064,.053);
   diffuseColor.rgb*=mix(vec3(.72,.69,.62),vec3(.48,.83,.16),growth);
   totalEmissiveRadiance+=mix(vec3(.022,.019,.014),vec3(.057,.076,.012),growth)*(.25+.75*smoothstep(.0,.27,bankPos.y));
   diffuseColor.rgb*=mix(.37,1.38,smoothstep(.0,.27,bankPos.y))*(.81+1.1*grain);
  `)
 }

 const boulders=[],rubble=[];const scanned=[];let leafOffset=0;let lightOffset=0;let aoOffset=0;let specimen=0;const axis=new T.Matrix4().makeRotationX(-Math.PI/2)
 for(const [name,m,off,count,len,instances] of meta){
  const starts=s=>name.startsWith(s)
  let material=m.includes('bark')?bark:m.includes('concrete')?m.startsWith('Soffit')?roof:wall:m==='Burnished cement'?floor:m.startsWith('Dark walnut')?rattan:m.startsWith('rock')?rock:m.startsWith('fern')?fern:m.startsWith('anthurium')?plant:m==='Wet slate'?stone:m.includes('foliage')?greens[0]:m==='Wet moss'?greens[1]:m.includes('Canopy')?greens[5]:m.includes('Living')?greens[4]:m.includes('Rain garden')?greens[2]:metal
  const geo=own(new T.BufferGeometry()),p=new Float32Array(buf,off,count*3),normal=new Float32Array(buf,off+count*12,count*3),uv=new Float32Array(buf,off+count*24,count*2)
  // The exported lower bough has fourteen roots ending on one plane.
  // Taper those upper ends into the main trunk below the first branch.
  if(starts('Arching bough')){
   for(let i=0;i<p.length;i+=3){
    const h=p[i+2]
    if(h<1.13||h>2.08)continue
    const t=T.MathUtils.smoothstep(h,1.13,1.96)
    const x=p[i]*1.22-.99
    p[i]+=(4.72-x)*t*.72
    p[i+1]+=(-3.68-p[i+1])*t*.95
    p[i+2]+=t*(.27+.134*Math.sin(15*x))
   }
  }
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setIndex(new T.BufferAttribute(new Uint32Array(buf,off+count*32,len),1))
  if(starts('Arching bough'))geo.computeVertexNormals();if([wall,roof,floor,bark,stone].includes(material)){
   const k=material===bark?1.34:material===stone?1.18:.3
   for(let j=0;j<count;j++){let i=j*3;uv[j*2]=k*(p[i]+p[i+1]*.61);uv[j*2+1]=k*(p[i+2]+p[i+1]*(material===floor||material===roof?1:.09))}
  }
  if(starts('Concrete lintel')){
   material=standard(0x686761,{map:mineral,roughness:.98,emissive:0x0f0f0e})
   for(let j=0;j<count;j++){uv[j*2]=p[j*3]*4.2;uv[j*2+1]=.17*p[j*3+2]+.13*p[j*3+1]}
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(material.vertexColors){
   const c=new Float32Array(count*3)
   for(let i=0;i<c.length;i+=3){const v=.79+.23*Math.sin(p[i]*7+p[i+1]*4)+.18*Math.sin(p[i+2]*12);c[i]=v;c[i+1]=v;c[i+2]=v}
   // Each broad leaf has a 37 x 17 blade, a 74-vertex midrib and 16 lateral veins.
   if(starts('Fern bank')){
    const blades=count-27*1055
    for(let j=blades;j<count;j++){
     const k=(j-blades)%1055,vein=k>=629,fold=Math.abs(k%17-8)/8
     const tint=vein?.91:.36+.19*fold+.052*Math.sin(2.1*k/17)
     c[j*3]=tint*(vein?1:.57);c[j*3+1]=tint;c[j*3+2]=tint*(vein?.79:1.15)
    }
   }
   if(starts('Epiphytic'))for(let i=0;i<count;i++){
    const f=i%7===3?.67:.37+.12*Math.sin(i*.38)
    c[i*3]=f*.78;c[i*3+1]=f;c[i*3+2]=f*.85
   }
   if(starts('Fern bank')||starts('Epiphytic')||starts('Waterline')){
    for(let j=0;j<count;j++){
     const height=p[j*3+2],occlusion=.45+.55*T.MathUtils.smoothstep(height,.04,.69)
     for(let k=0;k<3;k++)c[j*3+k]*=occlusion
    }
   }
   geo.setAttribute('color',new T.BufferAttribute(c,3))
  }
  if(instances.length===1&&/bark|foliage|Canopy|Living|Rain garden|Wet slate|Wet moss|fern|anthurium|rock/.test(m)){
   const ao=new Uint8Array(baked,aoOffset,count);aoOffset+=count
   const tint=geo.attributes.color?.array||new Float32Array(count*3).fill(1)
   for(let j=0;j<count*3;j++)tint[j]*=ao[Math.floor(j/3)]/255
   geo.setAttribute('color',new T.BufferAttribute(tint,3))
   if(!material.vertexColors){material=own(material.clone());material.vertexColors=true;material.onBeforeCompile=m==='Wet slate'?stone.onBeforeCompile:m.includes('bark')?bark.onBeforeCompile:material.onBeforeCompile}
  }
  if(['Fig foliage','Living frond','Rain garden | leaf'].includes(m)){
   const illumination=new Uint8Array(leafData,leafOffset,count*3);leafOffset+=count*3
   const colors=geo.attributes.color.array
   for(let j=0;j<colors.length;j++){
    const e=illumination[j]/77
    colors[j]*=.51+.47*Math.min(3.1,e)
   }
  }
  if(m.startsWith('Fig |')){
   const irradiance=new Uint8Array(lightData,lightOffset,count*3);lightOffset+=count*3
   const colors=geo.attributes.color.array
   for(let j=0;j<colors.length;j++){
    const energy=irradiance[j]/77
    colors[j]=(.24+.76*colors[j])*(.21+1.04*Math.min(energy*energy,5))
   }
   // Keep the indirect light while removing isolated hot vertices in the bake.
   const average=new Float32Array(colors.length),deg=new Uint16Array(count),indices=geo.index.array
   for(let k=0;k<indices.length;k++){
    const i=indices[k],j=indices[k%3===2?k-2:k+1];deg[i]++
    for(let c=0;c<3;c++)average[i*3+c]+=colors[j*3+c]
   }
   for(let k=0;k<colors.length;k++)colors[k]=.48*colors[k]+.52*average[k]/Math.max(1,deg[k/3|0])
   material=figBark
  }
  if(material===plant||material===fern){
   const idx=specimen++
   for(let k=0;k<5;k++){
    const pos=(idx*5+k)*2.39996,z=1.05+((idx*7+k*11)%30)*.18
    const o=new T.Mesh(geo,material)
    o.position.set(3.94-.24*z+.17*Math.sin(pos),.20+.14*Math.cos(pos),z)
    o.rotation.order='YXZ';o.rotation.set(-Math.PI/2,pos,0)
    o.scale.setScalar((material===plant?1.03:1.15)*(.9+.35*Math.sin(idx+3*k)))
    o.castShadow=o.receiveShadow=true;scene.add(o)
   }
  }
  for(const a of instances){
   const o=new T.Mesh(geo,material);o.matrix.multiplyMatrices(axis,new T.Matrix4().set(...a));o.matrixAutoUpdate=false
   if(material===rock&&!scanned.includes(geo))scanned.push(geo)
   if(starts('Bank stone')){
    rubble.push(o);o.matrix.elements[12]-=.21
    o.matrix.elements[13]+=.085+.035*Math.sin(a[7]*3)
   }
   if(starts('Basalt')&&scanned.length){
    const n=Number(name.split('.')[1]||0)
    // Round exposed corners in scan space before fitting the roots to the bank.
    const stone=own(scanned[[4,0,1,2,3][n]].clone())
    stone.computeBoundingBox()
    const center=stone.boundingBox.getCenter(new T.Vector3())
    const half=stone.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)
    const point=new T.Vector3(),pos=stone.attributes.position
    for(let j=0;j<pos.count;j++){
     point.fromBufferAttribute(pos,j).sub(center).divide(half)
     const shrink=1-(.47+.12*Math.cos(n*3))*Math.max(0,1-1/Math.max(1,point.length()))
     point.multiplyScalar(shrink).multiply(half).add(center)
     pos.setXYZ(j,point.x,point.y,point.z)
    }
    stone.computeVertexNormals()
    stone.computeBoundingBox()
    stone.computeBoundingSphere()
    const b=new T.Mesh(stone,rock)
    b.position.set(a[3]-(n===1?.42:.11),n===1?.34:.166,-a[7]+.02);b.rotation.order='YXZ';b.rotation.set(-Math.PI/2,n*2.3+.9,0)
    b.scale.set(1.17,1.22,[2.26,2.23,1.74,1.86,1.37][n])
    boulders.push(b);b.castShadow=b.receiveShadow=true;scene.add(b);continue
   }
   o.castShadow=material!==floor&&!starts('Palm')&&!starts('Emergent');o.receiveShadow=true;scene.add(o)
  }
 }

 // Secondary buttresses follow the scanned stones, tapering into the bank.
 const grip=standard(0x615e55,{map:bark.map,bumpMap:bark.bumpMap,bumpScale:.067,roughness:.84,vertexColors:true})
 const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 for(const stone of boulders)stone.updateMatrixWorld()
 const routes=[
 [[4.58,2.11,3.54],[4.45,1.38,3.19],[4.16,1.05,2.7],[3.93,.93,2.34],[3.62,.62,2.12],[3.43,.22,1.86]],
 [[4.46,1.84,3.61],[4.27,1.28,3.39],[4.02,.94,2.95],[3.73,.79,2.62],[3.47,.62,2.37],[3.36,.22,2.29]],
 [[4.54,1.97,3.61],[4.35,1.24,3.69],[4.02,.95,3.84],[3.63,.78,3.84],[3.31,.56,3.7],[3.08,.21,3.43]],
 [[4.58,1.88,3.72],[4.46,1.29,3.92],[4.15,.89,4.18],[3.84,.72,4.35],[3.48,.53,4.65],[3.18,.2,4.91]]]
 for(const [id,route] of routes.entries()){
  const path=new T.CatmullRomCurve3(route.map(p=>new T.Vector3(...p)))
  for(let j=0;j<3;j++){
   const points=path.getPoints(40).map((p,i)=>{
    p.x+=.18*(1-T.MathUtils.smoothstep(i,0,12))+.047*j+.013*Math.sin(i*.43+j)
    p.z+=.068*j+.023*Math.sin(i*.38+id)
    down.ray.origin.set(p.x,3,p.z)
    const match=down.intersectObjects(boulders,false)[0]
    if(match)p.y=Math.max(p.y,match.point.y+.014)
    return p
   })
   const curve=new T.CatmullRomCurve3(points)
   const tube=own(new T.TubeGeometry(curve,80,1,12,false))
   const {position,uv}=tube.attributes
   const tint=new Float32Array(position.count*3)
   for(let i=0;i<position.count;i++){
    const t=uv.getX(i),a=uv.getY(i),v=new T.Vector3().fromBufferAttribute(position,i)
    const c=curve.getPointAt(t),r=(.102-.029*j)*(.18+.82*T.MathUtils.smoothstep(t,0,.38))*(1-t**1.64)*(.93+.077*Math.sin(23*t+id)+.05*Math.sin(6.283*a*5+t*6))
    v.sub(c);const f=(.33+.6*Math.max(v.y,0))*(.53+.47*T.MathUtils.smoothstep(t,.02,.38))
    v.multiplyScalar(r).add(c);position.setXYZ(i,v.x,v.y,v.z)
    uv.setXY(i,a*.38+j,t*2.9);tint.fill(f,i*3,i*3+3)
   }
   tube.setAttribute('color',new T.BufferAttribute(tint,3));tube.computeVertexNormals()
   const limb=new T.Mesh(tube,grip);limb.castShadow=limb.receiveShadow=true;scene.add(limb)
  }
 }
 // Back the real formwork joints so sky cannot leak through.
 for(let x of [-7.32,7.32])box(scene,x,2.25,0,.03,4.55,14.5,metal)
 box(scene,0,2.25,-7.32,14.6,4.55,.03,metal)
 box(scene,0,-.16,-3.65,14.65,.15,6.7,metal)

 // Layer foreground tree crowns beneath the palm stems, preserving parallax.
 const crown=own(new T.BufferGeometry())
 crown.setAttribute('position',new T.BufferAttribute(new Float32Array(grove,0,81462),3))
 crown.setIndex(new T.BufferAttribute(new Uint32Array(grove,81462*4,42906),1))
 crown.rotateX(-Math.PI/2);crown.computeVertexNormals()
 const layer=own(new T.InstancedMesh(crown,own(new T.MeshLambertMaterial({color:0x34442b,side:T.DoubleSide})),60))
 const twig=new T.Object3D()
 for(let j=0;j<60;j++){
  const x=(j%15-7)*4.4, z=13+Math.floor(j/15)*4.3
  twig.position.set(x,-5.48+Math.sin(j*4.91)*1.15+(z-13)*.105,z+Math.cos(j*5.8))
  twig.rotation.y=j*2.43;twig.scale.setScalar(3.1+.47*Math.cos(j*2.13));twig.updateMatrix()
  layer.setMatrixAt(j,twig.matrix);layer.setColorAt(j,new T.Color(0xc0c5b4).multiplyScalar(.88+.38*Math.sin(j*32)))
 }
 scene.add(layer);scene.fog=new T.FogExp2(0xcdd8cc,.0102);ridge.material.fog=false
 // Cascading fronds follow the angled pool coping.
 // Tufts scattered on the sloping faces of each curb stone.
 const patches=[],shades=[]
 let pollen=778
 const noise=()=>((pollen=Math.imul(1664525,pollen)+1013904223>>>0)/4294967296)
 for(const block of rubble){
  const point=new T.Vector3(),gr=block.geometry
  const at=i=>new T.Vector3().fromBufferAttribute(gr.attributes.position,gr.index.getX(i)).applyMatrix4(block.matrix)
  for(let i=0;i<gr.index.count;i+=3){
   const a=at(i),u=at(i+1).sub(a),v=at(i+2).sub(a),cross=u.clone().cross(v)
   const samples=Math.floor(cross.length()*8200)
   const normal=cross.normalize()
   if(normal.y<-.3||normal.x>.6)continue
   for(let k=0;k<samples;k++){
    const h=Math.sqrt(noise()),m=noise()
    point.copy(a).addScaledVector(u,h*(1-m)).addScaledVector(v,h*m)
    const {x,y,z}=point
    const chance=.5+.27*Math.cos(z*21+x*11)+.23*Math.cos(z*43-y*31)
    if(y<.07+chance*.21||noise()>.88)continue
    const r=.004+.014*noise(),height=.006+noise()*.035,shade=.4+noise()*.6
    const t=6.28*noise(),dx=r*Math.sin(t),dz=r*Math.cos(t)
    patches.push(x-dx,y-.005,z-dz, x+dx,y-.005,z+dz,x-.009,y+height,z+.007)
    for(const brightness of [.24,.39,1.0])shades.push(.18*brightness*shade,.25*brightness*shade,.027*brightness*shade)
   }
  }
 }
 const velvet=own(new T.BufferGeometry())
 velvet.setAttribute('position',new T.Float32BufferAttribute(patches,3));velvet.setAttribute('color',new T.Float32BufferAttribute(shades,3));velvet.computeVertexNormals()
 const growth=new T.Mesh(velvet,standard(0xffffff,{vertexColors:true,roughness:.88}));growth.receiveShadow=true;scene.add(growth)
 const tips=[],hues=[],tri=[]
 let seed=724
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const [cx,cz,extent] of [[3.44,1.25,.41],[3.24,1.86,.39],[3.13,2.8,.48],[2.82,3.64,.35],[2.69,4.43,.4],[2.47,5.55,.46],[2.29,6.08,.28]]){
  for(let j=0;j<([37,24,35,18,32,46,24][Math.round((cz-1.25)/.8)]||40);j++){
   const a=(rand()-.5)*2.97,L=extent*(.68+rand()*.84),rise=.018+rand()*.16+Math.sin(cz*4)*.055
   const x=cx+rand()*.13,z=cz+rand()*.28-.14,base=.16+rand()*.23+.076*Math.cos(cz*3.27)
   const hue=new T.Color().setHSL(.204+rand()*.04,.44+rand()*.28,.105+rand()*.19)
   for(let k=0;k<=23;k++){
    const t=k/23,f=1-(1-t)**3,px=x-L*Math.cos(a)*f+.025*Math.sin(8*t+j),pz=z+L*Math.sin(a)*f+.024*Math.sin(6*t+j),py=base+rise*Math.sin(Math.PI*t)-base*t*t*(.36+L*1.17)
    const w=.0022
    for(const side of [-1,1]){
     const length=(.013+.05*Math.sin(Math.PI*t)**.68)*(.91+.16*Math.sin(j+k))
     const span=side*length,delta=.011+.017*t
     const n=tips.length/3
     for(const [r,bend,off] of [[0,0,0],[.52,.007,-.009],[1,-.003,.002],[.44,.003,.009]]){
      const travel=r*delta+off
      tips.push(px+span*r*Math.sin(a)-travel*Math.cos(a)*(1-t),py+bend-travel*t,pz+span*r*Math.cos(a)+travel*Math.sin(a)*(1-t))
      const f=(.32+.88*Math.sin(Math.PI*(.35+t*.61)))*(.66+.47*r)
      hues.push(hue.r*f,hue.g*f,hue.b*f)
     }
     tri.push(n,n+1,n+2,n,n+2,n+3)
    }
    const index=tips.length/3
    for(let d=-1;d<=1;d++){
     tips.push(px+w*d*Math.sin(a),py+(d===0?.007:0),pz+w*d*Math.cos(a))
     const value=(d===0?1.18:1)*(.52+.62*Math.sin(Math.PI*(.31+t*.65)))
     hues.push(hue.r*value,hue.g*value,hue.b*value)
    }
    if(k)for(let i=index;i<index+2;i++)tri.push(i-11,i,i+1,i-11,i+1,i-10)
   }
  }
 }
 const moss=own(new T.BufferGeometry())
 moss.setAttribute('position',new T.Float32BufferAttribute(tips,3));moss.setAttribute('color',new T.Float32BufferAttribute(hues,3))
 moss.setIndex(tri);moss.computeVertexNormals()
 // Glossy heart leaves with raised pinnate veins, curling down over the stones.
 const blades=[],tones=[],faces=[]
 for(const [x,y,z,size] of [[3.74,1.06,1.44,.72],[3.27,.76,2.33,.47],[3.18,.51,4.37,.37],[2.85,.67,4.46,.44],[3.11,.36,1.55,.34],[2.95,.54,2.73,.32],[3.52,.84,3.53,.47],[3.25,.45,1.23,.25],[2.59,.4,3.61,.24]]){
  for(let j=0;j<8;j++){
   const theta=j*2.4+z,L=size*(.66+.39*rand()),h=.68+.37*rand()
   const dx=Math.sin(theta),dz=Math.cos(theta),base=blades.length/3
   const v=.51+.52*rand()
   for(let i=0;i<=64;i++)for(let k=-20;k<=20;k++){
    const t=i/64,s=k/20,u=Math.abs(s)
    const width=(.013+Math.sin(Math.PI*t)**.57)*(.54-.36*t)
    const along=L*(.15+t*.78-u*width*(1-t)**3)
    const side=s*width*L
    const rib=Math.abs(Math.sin((t-.24*u**1.46)*22.))
    const vein=Math.max(k===0?1:0,Math.exp(-rib*rib*35)*(1-u*.7))
    const height=y+L*(.14*Math.sin(Math.PI*t)+.08*Math.cos(j)-h*t*t*.91-.39*u*width+.023*vein-.014*rib+.021*u*Math.sin(t*18+j))
    blades.push(x+dx*along+dz*side,height,z+dz*along-dx*side)
    const g=v*(.74+.27*t+.08*rand())
    tones.push(g*(.38+2.14*vein),g*(.71+1.55*vein),g*(.41+2.26*vein))
    const q=base+i*41+k+20
    if(i&&k>-20)faces.push(q-42,q-1,q,q-42,q,q-41)
   }
  }
 }
 const aroids=own(new T.BufferGeometry())
 aroids.setAttribute('position',new T.Float32BufferAttribute(blades,3));aroids.setAttribute('color',new T.Float32BufferAttribute(tones,3));aroids.setIndex(faces);aroids.computeVertexNormals()
 const wax=standard(0x405722,{vertexColors:true,roughness:.39})
 greens.push(wax)
 const cluster=new T.Mesh(aroids,wax);cluster.castShadow=cluster.receiveShadow=true;scene.add(cluster)
 // Large rosettes at the skylight, with fluted edges and a recessed midrib.
 const fronds=[],shadeValues=[],indices=[]
 let spur=632
 const roll=()=>((spur=Math.imul(spur,1664525)+1013904223>>>0)/4294967296)
 for(const [x,y,z,scale] of [[4.33,.73,1.43,1.14],[3.65,.69,4.93,.72]]){
  for(let j=0;j<26;j++){
   const angle=2.4*j+roll()*.19,L=scale*(.82+.43*roll()),slope=.41+.94*(j/26),width=(.066+roll()*.07)*scale
   const offset=fronds.length/3,dx=Math.sin(angle),dz=Math.cos(angle)
   for(let i=0;i<=48;i++)for(let k=-7;k<=7;k++){
    const t=i/48,u=k/7,f=Math.abs(u)
    const dist=L*(.54+.47*Math.cos(slope))*(.18*t+.82*t*t)
    const w=width*(.16+.84*Math.sin(Math.PI*t)**.64)*(1-Math.pow(t,8))
    const cross=w*u+.035*Math.sin(t*5+j)
    const arch=L*(Math.sin(slope*1.04)*t+.19*Math.sin(t*3.14)-.18*(1.28-slope)*t**4)
    const fold=w*(f*.28+f*f*.125*Math.sin(t*49+j)+.056*Math.cos(u*15))
    fronds.push(x+dx*dist+dz*cross,y+arch+fold,z+dz*dist-dx*cross)
    const v=(.16+.76*Math.sin(t*1.96))*(.93+.08*Math.cos(t*48-f*3))*(1+.18*f)*(k===0?1.65:1)
    shadeValues.push(.43*v,.7*v,.14*v)
    const a=offset+i*15+k+7
    if(i&&k>-7)indices.push(a-16,a-1,a,a-16,a,a-15)
   }
  }
 }
 const leavesGeo=own(new T.BufferGeometry())
 leavesGeo.setAttribute('position',new T.Float32BufferAttribute(fronds,3));leavesGeo.setAttribute('color',new T.Float32BufferAttribute(shadeValues,3));leavesGeo.setIndex(indices);leavesGeo.computeVertexNormals()
 const rosette=standard(0x819625,{roughness:.43,vertexColors:true})
 greens.push(rosette)
 const frondBed=new T.Mesh(leavesGeo,rosette);frondBed.castShadow=frondBed.receiveShadow=true;scene.add(frondBed)
 for(const leaf of [...greens,fern,plant]){
  leaf.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 sunDir=normalize(mat3(viewMatrix)*vec3(-.45,1.,.35));
    float through=pow(max(0.,dot(-normal,sunDir)),1.6);
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.75,1.27,.4)*(1.38*through+.55*rim);
    #include <opaque_fragment>`)
  }
 }
 const bank=new T.Mesh(moss,standard(0xe9fbbc,{vertexColors:true,roughness:.59}))
 bank.castShadow=bank.receiveShadow=true;scene.add(bank)

 const sun=new T.DirectionalLight(0xffebb4,9.9)
 sun.position.set(-4.29,9,3.18);sun.target.position.set(0,0,0);scene.add(sun,sun.target)
 Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.1,far:26})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.012;sun.shadow.radius=3.4;sun.castShadow=true
 scene.add(new T.HemisphereLight(0xfff7e3,0xa59172,.61))
 const sky=new T.PointLight(0xffe3ae,33,10);sky.position.set(3.1,4.52,3.5);scene.add(sky);const bounce=new T.PointLight(0xffefca,3.1,9);bounce.position.set(4.7,2.15,2.65);scene.add(bounce)

 const rake=new T.SpotLight(0xffe6b9,44,9,.79,.72)
 rake.position.set(1.7,4.26,3.02);rake.target.position.set(4.28,.35,3.4)
 rake.castShadow=true;rake.shadow.mapSize.set(1024,1024);rake.shadow.normalBias=.009;rake.shadow.bias=-.0003
 scene.add(rake,rake.target)
 function contact(x,z,w,d,alpha){
  const c=document.createElement('canvas');c.width=c.height=128
  const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64)
  r.addColorStop(0,'rgba(14,10,5,'+alpha+')');r.addColorStop(.64,'rgba(14,10,5,'+alpha*.62+')');r.addColorStop(1,'rgba(14,10,5,0)')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  const m=mat(0xffffff,own(new T.CanvasTexture(c)));m.transparent=true;m.depthWrite=false
  box(scene,x,.003,z,w,d,0,m).rotation.x=-Math.PI/2
 }
 contact(-2.93,.74,1.65,1.54,.97);contact(-3.23,1.99,2.14,1.74,.55)
 // Diffuse bounce from the skylight and a grazing shaft through the fig.
 function shaft(x,y,z,tx,ty,tz,power,cone){
  const light=new T.SpotLight(0xffe7a7,power*1.18,10,cone,.83)
  light.position.set(x,y,z);light.target.position.set(tx,ty,tz)
  scene.add(light,light.target)
 }
 shaft(2.6,3.56,2.7,4.24,1.32,3.7,65,.78)
 shaft(2.76,3.2,5,3.06,.33,5.13,64,.74)
 shaft(3.16,3.6,2,4.1,.5,1.68,71,.89)
 // A narrow light through leaf clusters above the bank; shadow map is static.
 shaft(2.9,3.9,2.08,3.97,.79,2.4,42,.29)
 shaft(2.35,3.61,4.36,3.45,.92,3.87,46,.31)
 const filtered=new T.SpotLight(0xffefce,204,10,.64,.65)
 filtered.position.set(3.05,4.31,3.34);filtered.target.position.set(7,2.33,2.58)
 filtered.castShadow=true;filtered.shadow.mapSize.set(768,768)
 filtered.shadow.bias=-.00018;filtered.shadow.normalBias=.008;filtered.shadow.radius=3.5
 scene.add(filtered,filtered.target)
 const caster=own(new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false}))
 const leaves=own(new T.InstancedMesh(own(new T.CircleGeometry(1,8)),caster,252))
 const leaf=new T.Object3D()
 for(let i=0;i<21;i++){
   const y=2.43+rand()*1.84,z=1.37+rand()*3.44
   for(let j=0;j<12;j++){
    const a=j*2.4,r=rand()*.53
    leaf.position.set(4.93+rand()*.17,y+Math.cos(a)*r,z+Math.sin(a)*r)
    leaf.rotation.set(a,Math.PI/2+.27*rand(),0)
    leaf.scale.set(.058+rand()*.077,.027+rand()*.049,1)
    leaf.updateMatrix();leaves.setMatrixAt(i*12+j,leaf.matrix)
   }
 }
 leaves.castShadow=true;scene.add(leaves)


 const glassLight=new T.PointLight(0xf1f9ff,11,15);glassLight.position.set(-.5,3.1,7.9);scene.add(glassLight)
 for(let x=-7;x<=7;x+=2)box(scene,x,2.23,7,.054,4.5,.118,metal)
 for(let y of [.04,3.96])box(scene,0,y,7,14,.08,.13,metal)
 for(let x of [-5.1,-1.7,1.7,5.1]){
  const l=new T.SpotLight(0xffebcc,35,8,.52,.8);l.position.set(x,4.25,-4.95);l.target.position.set(x,1.72,-7);scene.add(l,l.target)
  box(scene,x,4.4,-4.95,.125,.22,.16,metal)
 }
 box(scene,0,4.48,-4.95,12,.06,.073,metal)
 for(const [x,y,z,angle] of [[0,2.25,-7,0],[7,2.25,0,Math.PI/2],[-7,2.25,0,Math.PI/2]]){
  if(x===7)continue
  const g=new T.Group();scene.add(g);g.position.set(x,y,z);g.rotation.y=angle
  for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)for(let dx of [-1.04,1.04])for(let dy of [-.5,.5])box(g,j*2.8+dx,i*1.5+dy,.004,.023,.023,0,metal)
 }

 const chair=new T.Group();scene.add(chair);chair.position.set(-3.22,1.18,1.96);chair.rotation.y=2.11
 const cloth=standard(0x746d50,{emissive:0x0c0c08,vertexColors:true,roughness:.85,normalMap:texture('textures/poly_wool_herringbone_nor_gl_1k.webp',5,true),normalScale:new T.Vector2(.45,.45)})
 const welt=standard(0x746847)
 function cushion(w,h,d,back){
  const geo=own(new T.SphereGeometry(1,84,54)),a=geo.attributes.position
  const fabric=new Float32Array(a.count*3);const power=(x,n)=>Math.sign(x)*Math.abs(x)**n
  for(let i=0;i<a.count;i++){
   const x=power(a.getX(i),back?.76:.8),y=power(a.getY(i),back?.68:.55),z=power(a.getZ(i),back?.58:.8)
   let tuck=0
   for(const tx of [-.38,.38])for(const ty of [-.33,.33])tuck+=Math.exp(-((x-tx)**2+((back?y:z)-ty)**2)*53)
   const fold=.029*Math.sin(33*x+5*y+4*z)*Math.pow(Math.abs(x),1.35)+.006*Math.sin(48*x-3*y)*Math.abs(z)
   const light=(.93-.24*tuck+.17*Math.sin(23*x+3*y)*Math.abs(x)-.23*Math.pow(.5+.5*Math.cos(20*x+1.9*y),3))*(back?.51+.49*(1+y)*.5:.88);fabric.fill(light,3*i,3*i+3);a.setXYZ(i,x*w,back?y*h:y*h-.036*tuck*Math.max(y,0)+fold,back?z*d+.235*x*x+.019*Math.sin(x*19+y*3)*Math.pow(Math.abs(y),1.5)-.034*tuck*Math.max(z,0)+fold:z*d)
  }
  geo.setAttribute("color",new T.BufferAttribute(fabric,3));geo.computeVertexNormals()
  const o=new T.Mesh(geo,cloth);chair.add(o);o.castShadow=o.receiveShadow=true
  const path=Array.from({length:96},(_,i)=>{let t=i*Math.PI/48,x=power(Math.cos(t),.8)*w,v=Math.sin(t);return back?new T.Vector3(power(Math.cos(t),.76)*w,h*power(v,.68),.218*power(Math.cos(t),.76)**2):new T.Vector3(x,0,d*power(v,.8))})
  o.add(new T.Mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),96,.006,5,true)),welt))
  return o
 }
 cushion(.522,.111,.421,false).position.set(0,0,.008)
 const back=cushion(.49,.375,.103,true);back.position.set(0,.439,-.254);back.rotation.x=-.18

 const lamp=new T.PointLight(0xffecc5,12,4);lamp.position.set(-2.2,2.62,.41);scene.add(lamp)
 const paper=standard(0xe6dec8,{emissive:0x272219,roughness:.93})
 for(let i=0;i<2;i++){
  const book=new T.Group();scene.add(book);book.position.set(-2.92+i*.012,.574+.053*i,.76);book.rotation.y=.22+i*.39;book.scale.set(1-i*.13,1-i*.12,1-i*.09)
  const pages=box(book,0,.024,0,.276,.042,.185,paper)
  pages.castShadow=pages.receiveShadow=true

  const ao=own(new T.MeshBasicMaterial({color:0x24190e,transparent:true,opacity:i?.43:.53,depthWrite:false}))
  box(book,-.004,i?-.002:-.0025,.006,.307,.001,.205,ao)
  const cover=standard([0x352319,0x54412a,0x433022][i])
  for(let y of [.002,.048])box(book,0,y,0,.289,.006,.195,cover)
  box(book,-.142,.025,0,.009,.05,.195,cover)
 }
 const reflection=own(new T.WebGLRenderTarget(Math.min(1440,Math.max(800,innerWidth)),Math.min(810,Math.max(450,innerHeight)))),mirror=cam.clone()
 const viewport=new T.Vector2()
 floor.onBeforeCompile=shader=>{
  shader.uniforms.poolReflection={value:reflection.texture}
  shader.uniforms.viewport={value:viewport}
  shader.fragmentShader='uniform sampler2D poolReflection;uniform vec2 viewport;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 screen=gl_FragCoord.xy/viewport;screen.y=1.-screen.y;
    vec3 gloss=vec3(0.);
    for(int i=-6;i<=6;i++){
      float f=float(i);
      gloss+=texture2D(poolReflection,screen+vec2(.013*sin(f*2.),.005*f)).rgb/13.;
    }
    float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
    outgoingLight=mix(outgoingLight,gloss*1.12,(.05+edge*.64)*mix(.50,1.38,smoothstep(1.8,6.6,courtPos.z)));
    float daylight=smoothstep(5.55,5.64,courtPos.z-.078*courtPos.x);
    float pane=abs(fract((courtPos.x+.35*(7.-courtPos.z)+1.)*.5)-.5);
    outgoingLight+=vec3(1.,.83,.54)*daylight*(.06+.36*smoothstep(.0,.029,.5-pane))*diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 // Sloped coping catches a thin highlight at the pool edge.
 const coping=standard(0x454538,{map:mineral,roughness:.48})
 const lip=box(scene,-.998,-.031,3.64,.029,.022,6.72,coping);lip.rotation.z=-.41
 const nearLip=box(scene,3,-.031,.285,8,.022,.029,coping);nearLip.rotation.x=.41
 // Cycles diffuse irradiance, projected onto the original concrete surfaces.
 const probes=lightMaps.map((buffer,i)=>{
  const rgb=new Uint8Array(buffer),rgba=new Uint8Array(rgb.length/3*4)
  for(let k=0,j=0;k<rgb.length;k+=3,j+=4){rgba[j]=rgb[k];rgba[j+1]=rgb[k+1];rgba[j+2]=rgb[k+2];rgba[j+3]=255}
  const tex=new T.DataTexture(rgba,i?384:768,i?384:256)
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
 })
 probes.forEach(own)
 function applyIrradiance(material,index,coord,region,strength){
  const seams=index===2?`
   vec2 tile=(courtPos.xz+vec2(6.825,6.8))/vec2(1.65,1.68);
   vec2 grad=max(fwidth(tile),vec2(.00001));
   vec2 delta=abs(fract(tile+.5)-.5);
   vec2 lines=(1.-smoothstep(vec2(.0),grad+.003,delta))*min(vec2(.95),.005/grad);
   float joint=max(lines.x,lines.y);
   outgoingLight*=1.-.48*joint*smoothstep(4.47,4.5,courtPos.y);
   `:index===0?`
    vec2 form=vec2(courtPos.z+7.,courtPos.y);
    vec2 panel=vec2(2.8,1.5);
    vec2 local=abs(mod(form,panel)-panel*.5);
    vec2 dist=panel*.5-local;
    float aa=max(.001,max(fwidth(form.x),fwidth(form.y)));
    float joint=smoothstep(.001,.006+aa,min(dist.x,dist.y));

    outgoingLight*=mix(1.,(.58+.42*joint),smoothstep(6.98,6.995,courtPos.x));`:''
  const original=material.onBeforeCompile
  material.customProgramCacheKey=()=> 'courtGI'+index
  material.onBeforeCompile=(shader,renderer)=>{
   original.call(material,shader,renderer)
   shader.uniforms.irr={value:probes[index]}
   shader.vertexShader='varying vec3 courtPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ncourtPos=(modelMatrix*vec4(transformed,1.)).xyz;')
   shader.fragmentShader='varying vec3 courtPos;uniform sampler2D irr;\n'+shader.fragmentShader.replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',`
    vec3 bakedLight=texture2D(irr,${coord}).rgb*3.493;
    bakedLight*=bakedLight;
    float zone=${region};
    vec3 projected=diffuseColor.rgb*(bakedLight*${strength}+.06);
    if(${index}==0)projected=projected/(vec3(1.)+.37*projected);
    vec3 outgoingLight=mix(totalDiffuse+totalEmissiveRadiance,projected,zone)+totalSpecular;
    ${seams}
   `)
  }
 }
 applyIrradiance(wall,0,'vec2(courtPos.z/14.+.5,courtPos.y/4.5)','smoothstep(6.8,6.99,courtPos.x)*.64',.77)
 applyIrradiance(floor,1,'vec2(courtPos.x,-courtPos.z)/14.+.5','smoothstep(-2.,1.,courtPos.z)*.68',.52)
 applyIrradiance(roof,2,'courtPos.xz/14.+.5','smoothstep(4.41,4.5,courtPos.y)*.62',.48)
 const deck=scene.children.find(o=>o.material===floor)

 
 const windCanvas=document.createElement('canvas');windCanvas.width=windCanvas.height=128
 const context=windCanvas.getContext('2d'),windData=context.createImageData(128,128)
 for(let i=0;i<windData.data.length;i+=4){windData.data[i]=rand()*255;windData.data[i+3]=255}
 context.putImageData(windData,0,0)
 const wind=own(new T.CanvasTexture(windCanvas));wind.wrapS=wind.wrapT=T.RepeatWrapping
 const waterMat=own(new T.ShaderMaterial({uniforms:{wind:{value:wind},reflection:{value:reflection.texture},clock:{value:0}},vertexShader:`
 varying vec4 clip; varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,fragmentShader:`
 uniform sampler2D wind;uniform sampler2D reflection;uniform float clock;varying vec4 clip;varying vec3 world;
 void main(){
 vec2 q=clip.xy/clip.w*.5+.5;q.y=1.-q.y;
 float t=clock*.43;
 vec2 p=world.xz;float calm=smoothstep(0.,.38,min(min(p.x+1.,p.y-.28),7.-p.y));
 vec2 warp=vec2(texture2D(wind,p*.012+vec2(t*.019,0.)).r,texture2D(wind,p*.017-vec2(.0,t*.014)).r);
 vec2 a=p*vec2(.029,.138)+warp*.006+vec2(t*.012,t*.024);
 vec2 b=p*vec2(.083,.23)-warp*.008+vec2(-t*.018,t*.031);
 float grain=texture2D(wind,p*vec2(.089,.49)+vec2(-.009,.066)*t).r-.5;float small=grain*.37+(texture2D(wind,a).r-.5)*1.16+(texture2D(wind,b).r-.5)*.65;
 float wave=0.;
 for(int j=0;j<6;j++){
  float octave=float(j);
  vec2 d=vec2(sin(octave*7.74)*.39,1.);
  float freq=56.+octave*16.3;
  float coverage=1.-smoothstep(2.1,4.6,fwidth(dot(p,d))*freq);
  wave+=sin(dot(p,d)*freq+warp.x*6.2+warp.y*1.73+t*(2.1+octave*.8))*coverage*.17;
 }
 small=.43*small+.63*wave;
 float micro=textureLod(wind,p*vec2(.032,.203)+vec2(.0,t*.013),0.).r-.5;
 q+=calm*vec2(.0035*small+.0004*(warp.x-.5),.0061*small+.0042*micro);

 q=clamp(q,.002,.998);
 vec3 c=texture2D(reflection,q).rgb*.5+.25*(texture2D(reflection,q+vec2(.0014,.002)).rgb+texture2D(reflection,q-vec2(.0014,.002)).rgb);
 vec3 lightRay=normalize(cameraPosition-world);
 vec3 n=normalize(vec3(.012*grain*calm,1.,(.11*small+.036*micro)*calm));
 float f=.021+.979*pow(1.-clamp(dot(lightRay,n),0.,1.),4.3);
 gl_FragColor=vec4(c*mix(vec3(.029,.063,.031),vec3(.95,1.,.88),f)+vec3(.003,.009,.002)*(1.-f)+vec3(1.,.93,.71)*.22*pow(max(0.,small+.1),5.)*calm,1.);
 #include <colorspace_fragment>
 }`}))
 // Broken valley mist behind the near palm layer, moving slowly across the ridge.
 const mist=own(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
 uniforms:{clock:waterMat.uniforms.clock,noiseMap:{value:wind}},
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 coord;uniform sampler2D noiseMap;uniform float clock;
 float clouds(vec2 v){return texture2D(noiseMap,v).r*.56+texture2D(noiseMap,v*2.4).r*.28+texture2D(noiseMap,v*5.2).r*.16;}
 void main(){
 vec2 p=coord*vec2(.25,.043)+vec2(clock*.00028,0.);
 float rise=clouds(p*.45);
 float n=clouds(p+vec2(0.,rise*.019));
 float h=(coord.y-.51)+.63*(rise-.5)+.10*sin(coord.x*31.);
 float density=exp(-h*h*29.)*smoothstep(.29,.78,n);
 gl_FragColor=vec4(.96,.968,.91,density*.23);
 }`}))
 box(scene,0,2.64,34,114,10,0,mist);box(scene,-8,2.48,43,124,4.6,0,mist)
 const pool=box(scene,3,-.018,3.64,8,6.72,0,waterMat);pool.rotation.x=-Math.PI/2
 function reflect(){
  mirror.copy(cam);mirror.position.y=-cam.position.y-.036;mirror.rotation.x=-cam.rotation.x
  deck.visible=pool.visible=lip.visible=nearLip.visible=false;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null);deck.visible=pool.visible=lip.visible=nearLip.visible=true
 }
 const time=waterMat.uniforms.clock
 const walls=[new T.Group()];walls[0].position.z=-7;scene.add(walls[0])
 const dark=metal,targets=[]
 function obstacle(x,z){
  return x< -6.72||x>6.72||z< -6.51||z>6.73||(x> -1.2&&z>.08)||Math.hypot(x+2.93,z-.74)<.76||Math.hypot(x+3.22,z-1.96)<1.04
 }
 function viewAt(poolside){
  courtView=poolside;cam.position.set(...(poolside?[-1.98,1.32,-3.79]:[0,1.65,-.42]))
  cam.rotation.set(poolside?.036:0,poolside?Math.PI+.345:0,0,'YXZ');resizeLens();ready++
 }
 viewAt(true)

 function shade(parent,x,y,z,w,h,draw){
  const c=document.createElement('canvas');c.width=1024;c.height=384
  draw(c.getContext('2d'))
  const map=own(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace
  const m=mat(0xffffff,map);m.transparent=true;m.depthWrite=false
  return box(parent,x,y,z,w,h,0,m)
 }
 ids.forEach((id,i)=>{
  const wall=walls[0],x=(i-1.5)*3.4
  const t=own(loader.load(urls[id],()=>{
   if(dead)return
   const ratio=t.image.width/t.image.height,h=Math.min(2.58,2.67/ratio),w=h*ratio
   shade(wall,x+.04,1.8,.018,w+.55,h+.5,g=>{g.filter='blur(24px)';g.fillStyle='#2015099c';g.fillRect(83,32,858,320)})
   box(wall,x,1.87,.069,w+.074,h+.074,.09,dark)
   box(wall,x,1.87,.113,w+.016,h+.016,.003,mat(0xa7865d))
   const o=box(wall,x,1.87,.116,w,h,0,mat(0xffffff,t));o.userData.id=id;targets.push(o)
   const tag=document.createElement('canvas');tag.width=512;tag.height=200
   const ctx=tag.getContext('2d');ctx.fillStyle='#e6e1d6';ctx.fillRect(0,0,512,200);ctx.fillStyle='#252420';ctx.font='52px Georgia';ctx.fillText('No. '+String(i+1).padStart(3,'0'),24,77);ctx.font='26px Arial';ctx.fillText('CNTKNW     /     COLLECTION',24,153)
   const tagMap=own(new T.CanvasTexture(tag));tagMap.colorSpace=T.SRGBColorSpace
   box(wall,x+w/2-.11,1.87-h/2-.16,.04,.23,.095,0,mat(0xffffff,tagMap))
  }))
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 })
 const keys=new Set()
 function resizeLens(){cam.aspect=innerWidth/innerHeight;cam.fov=T.MathUtils.clamp(T.MathUtils.radToDeg(2*Math.atan((courtView?.718:1.055)/cam.aspect)),courtView?39:52,95);cam.updateProjectionMatrix()}
 function size(){resizeLens();renderer.setSize(innerWidth,innerHeight);renderer.getDrawingBufferSize(viewport)}
 size();on(window,'resize',size)
 on(window,'keydown',e=>{if(!document.querySelector('dialog[open]'))keys.add(e.code)})
 on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',()=>keys.clear())
 const locked=()=>document.pointerLockElement===canvas
 const hint=root.querySelector('aside')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 hint.getAnimations().forEach(a=>{a.cancel();a.play()});hint.textContent='WASD to walk · Drag or use arrows to look · Click empty space for mouse-look · Esc to release'

 const versions=document.createElement('div');versions.className='forest-choice';root.append(versions)
 for(const [name,mode] of [['Art wall',false],['Rain Court',true]]){
 const b=document.createElement('button');b.textContent=name;versions.append(b);on(b,'click',()=>viewAt(mode))
 }
 renderer.shadowMap.needsUpdate=true

 const aim=document.createElement('div');aim.className='aim';root.append(aim);aim.hidden=true
 on(document,'pointerlockchange',()=>{aim.hidden=!locked();start=null;keys.clear()})
 on(document,'mousemove',e=>{
  if(!locked())return
  cam.rotation.y-=e.movementX*.0029
  cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-e.movementY*.0029,-1.5,1.55)
 })
 on(canvas,'pointercancel',()=>{start=null})
 let start=null,moved=0
 on(canvas,'pointerdown',e=>{if(locked()){moved=0;return}canvas.setPointerCapture(e.pointerId);start=e;moved=0})
 on(canvas,'pointermove',e=>{if(!start)return
  let dx=e.clientX-start.clientX,dy=e.clientY-start.clientY
  moved+=Math.hypot(dx,dy);cam.rotation.y-=dx*5.8/innerWidth;cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-dy*.004,-1.5,1.55);start=e
 })
 on(canvas,'pointerup',e=>{
  start=null;if(moved>5)return
  const ray=new T.Raycaster();ray.setFromCamera(locked()?{x:0,y:0}:{x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
  const hit=ray.intersectObjects(targets)[0];if(hit){if(locked())document.exitPointerLock();keys.clear();show(hit.object.userData.id)}
  else if(!locked()&&e.pointerType==='mouse')canvas.requestPointerLock?.()?.catch(()=>{})
 })
 // Capture the skylight aperture and canopy once per asset load.
 const lightCam=new T.OrthographicCamera(-4,4,4,-4,.05,16)
 lightCam.position.set(.41,9,5.27);lightCam.lookAt(4.52,0,4.28);lightCam.updateMatrixWorld()
 const sunVP=new T.Matrix4().multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
 const lightBuffer=own(new T.WebGLRenderTarget(1024,1024,{depthTexture:new T.DepthTexture(1024,1024)}))
 const frameBuffer=own(new T.WebGLRenderTarget(1,1,{samples:ultra?4:0,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)}))
 const postScene=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const post=own(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
  colorTex:{value:frameBuffer.texture},depthTex:{value:frameBuffer.depthTexture},canopy:{value:lightBuffer.depthTexture},
  invProj:{value:cam.projectionMatrixInverse},eye:{value:cam.matrixWorld},lightVP:{value:sunVP}},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 uniform mat4 invProj,eye,lightVP;
 uniform sampler2D colorTex,depthTex,canopy;
 void main(){
 vec3 rgb=texture2D(colorTex,st).rgb;
 vec4 v=invProj*vec4(st*2.-1.,texture2D(depthTex,st).r*2.-1.,1.);
 vec3 origin=eye[3].xyz;
 vec3 dir=mat3(eye)*(v.xyz/v.w);
 vec3 unitDir=normalize(dir);
 vec3 p0=(vec3(.5,.04,.1)-origin)/unitDir,p1=(vec3(7.,4.47,6.95)-origin)/unitDir;
 vec3 lo=min(p0,p1),hi=max(p0,p1);
 float start=max(0.,max(max(lo.x,lo.y),lo.z));
 float end=min(length(dir),min(min(hi.x,hi.y),hi.z));
 vec3 original=rgb;
 // Reconstruct the view-space surface to shade small gaps between separate meshes.
 vec3 here=v.xyz/v.w;
 vec3 norm=normalize(cross(dFdx(here),dFdy(here)));
 float gap=0.;
 if(length(dir)<17. && here.z<-.05){
  vec2 radius=.13/(-here.z*vec2(invProj[0].x,invProj[1].y));
  vec2 r=vec2(.92388,.38268);
  for(int k=0;k<18;k++){
   float i=(float(k)+.6)/18.;
   vec2 uv=clamp(st+r*radius*(.09+.91*i*i),.001,.999);
   vec4 p=invProj*vec4(uv*2.-1.,texture2D(depthTex,uv).r*2.-1.,1.);
   vec3 delta=p.xyz/p.w-here;
   float distanceToSample=length(delta);
   float geometry=max(0.,dot(norm,delta)/max(.0001,distanceToSample)-.095);
   gap+=geometry*(1.-smoothstep(.03,.35,distanceToSample));
   r=mat2(-.73737,.67549,-.67549,-.73737)*r;
  }
  rgb*=exp(-.177*gap);
 }
float light=0.;float beam=0.;
 if(end>start){
 float stride=(end-start)/40.;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 vec3 a=(lightVP*vec4(origin+unitDir*(start+jitter*stride),1.)).xyz*.5+.5;
 vec3 stepRay=mat3(lightVP)*unitDir*stride*.5;
 for(int i=0;i<40;i++){
 float d=texture2D(canopy,a.xy).r;
 float edge=1.-smoothstep(.34,.49,max(abs(a.x-.5),abs(a.y-.5)));
 light+=step(a.z+.001,d)*edge*stride;
 vec3 w=origin+unitDir*(start+(float(i)+jitter)*stride);
 vec2 uv=w.xz+vec2(.28,-.11)*(w.y-4.48);
 float strand=exp(-85.*pow(abs(uv.x-1.62),2.))+exp(-123.*pow(abs(uv.x-2.16),2.))+.45*exp(-67.*pow(abs(uv.x-1.17),2.));
 beam+=(1.-smoothstep(3.05,3.84,w.y))*exp(-8.2*(uv.y-5.15)*(uv.y-5.15))*strand*stride*smoothstep(.0,2.6,w.y);
 a+=stepRay;
 }
 }
 float glow=.072+.09*pow(max(0.,dot(unitDir,vec3(-.4,.87,.27))),2.);
 // Gentle warm diffusion around bright portions of the actual skylight.
 if(dir.z>0.&&origin.z+dir.z>0.){
  vec3 sum=vec3(0.);
  vec2 turn=vec2(.92388,.38268);
  for(int i=0;i<16;i++){
   vec2 spread=turn*vec2(.0021,.0036)*(float(i)+1.);
   vec3 c=texture2D(colorTex,st+spread).rgb;
   sum+=max(vec3(0.),min(vec3(3.),c)-.86);
   turn=mat2(-.73737,.67549,-.67549,-.73737)*turn;
  }
  rgb+=sum*vec3(.017,.012,.004)*smoothstep(1.8,4.3,origin.y+dir.y);
 }
 rgb+=vec3(1.,.86,.52)*(glow*light*.36+beam*.55);
 rgb=mix(rgb,pow(max(rgb,vec3(0.)),vec3(1.17))*1.16,.74);
 rgb=mix(rgb,vec3(.78)+.22*(1.-exp(-max(vec3(0.),rgb-.78)/.22)),step(.78,rgb));
 gl_FragColor=vec4(mix(original,rgb,smoothstep(-6.45,-4.0,origin.z+dir.z)),1.);
 #include <colorspace_fragment>
 }`}))
 postScene.add(new T.Mesh(own(new T.PlaneGeometry(2,2)),post))
 let lightReady=-1
 function compose(){
  if(lightReady!==ready){
   lightReady=ready
   renderer.setRenderTarget(lightBuffer);renderer.render(scene,lightCam)
  }
  frameBuffer.setSize(viewport.x,viewport.y)
  renderer.setRenderTarget(frameBuffer);renderer.render(scene, cam)
  renderer.setRenderTarget(null);renderer.render(postScene,postCam)
 }
 let prev=performance.now(),saved="",lastFrame=-100,lastMirror=-200
 renderer.setAnimationLoop(now=>{
  if(!assetsLoaded || graphicsPaused || document.hidden || window.frameElement?.inert)return
  const dt=Math.min(.055,(now-prev)/1000);prev=now
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  cam.rotation.x=T.MathUtils.clamp(cam.rotation.x+axis('ArrowUp','ArrowDown')*dt*1.35,-1.5,1.55);cam.rotation.y+=axis('ArrowLeft','ArrowRight')*dt*1.6
  const v=new T.Vector3(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).normalize().applyAxisAngle(new T.Vector3(0,1,0),cam.rotation.y).multiplyScalar(dt*3)
  const p=cam.position
  if(!obstacle(p.x+v.x,p.z))p.x+=v.x; if(!obstacle(p.x,p.z+v.z))p.z+=v.z
  const signature=[ready,p.x,p.z,cam.rotation.x,cam.rotation.y,targets.length,innerWidth,innerHeight].join();const moving=signature!==saved
  if(!moving&&(reduce.matches||now-lastFrame<65))return
  lastFrame=now;saved=signature
  if(!reduce.matches)time.value=now*.001
  if(moving||now-lastMirror>260){reflect();lastMirror=now}
  compose();
  if(assetsLoaded && loading.isConnected)loading.remove()
 })

 cleanup=()=>{if(locked())document.exitPointerLock();versions.remove();aim.remove()}
 }
 start().catch(e=>{if(!dead){loading.textContent='Could not load the Rain Court';console.error(e)}})
 return dispose
}



