import {hardware} from './gpu.js?v=310'
let gpu=null
if(typeof WebGL2RenderingContext!=='undefined')try{gpu=hardware()}catch{}
import {height,places,seedRandom,arches,makeIsland} from './island.js'
import {Shape,ute,tyre,suit,pack,prop,grassPatch,gateway,hopper,propeller,parachute} from './models.js?v=320'
import {ray} from './match.js?v=320'
let quality='auto',budget=gpu?1120000:365000,previous=0,samples=[],adjustAt=0
export function setQuality(mode){
 quality=mode;budget=gpu?1120000:365000;previous=0;adjustAt=0;samples.length=0
}
function tune(now,pixels){
 const dt=now-previous;previous=now
 if(quality!=='auto'||dt<3||dt>1500||now<adjustAt)return
 samples.push(dt)
 if(samples.length<18)return
 samples.sort((a,b)=>a-b)
 const mid=samples[9]
 if(mid>31)budget=max(gpu?285000:196000,Math.floor(min(pixels,budget)*(mid>52?.57:.79)))
 else if(mid<19)budget=min(gpu?1800000:800000,Math.ceil(budget*1.15))
 adjustAt=now+500;samples.length=0
}
let wasm,at,world=null,frame,meshCache=new Map(),chunks=[],plane=document.createElement('canvas'),ctx=plane.getContext('2d'),sky=new Image(),land
sky.src='sky.webp'
const backdrop=document.createElement('canvas'),skyCtx=backdrop.getContext('2d',{alpha:false})
let lastSky=''
export function mount(hud){
 for(const surface of [backdrop,gpu?gpu.canvas:plane]){
  surface.setAttribute('aria-hidden','true');surface.style.pointerEvents='none';hud.before(surface)
 }
}
let {cos,sin,hypot,min,max,abs,PI,floor}=Math
export const ready=gpu?Promise.resolve():fetch('./pasture.wasm?v=31').then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.instantiate(bytes)).then(({instance})=>{
 wasm=instance.exports;at=wasm.base()
 wasm.memory.grow(230)
})
function push(key,s){
 if(gpu){let info=gpu.upload(s);meshCache.set(key,info);return info}
 let index=at+s.v.length*4
 if(index+s.i.length*4>wasm.memory.buffer.byteLength)throw Error('Geometry budget exceeded')
 new Float32Array(wasm.memory.buffer,at,s.v.length).set(s.v)
 new Uint32Array(wasm.memory.buffer,index,s.i.length).set(s.i)
 let info=[at,s.v.length/9,index,s.i.length];at=index+s.i.length*4
 meshCache.set(key,info);return info
}
function model(info,x,y,z,yaw=0,scale=1,pitch=0,mode=0,flash=0,roll=0){
 if(gpu)return gpu.model(info,x,y,z,yaw,scale,pitch,mode,flash,roll)
 wasm.mesh(info[0],info[1],info[2],info[3],x,y,z,cos(yaw),sin(yaw),cos(pitch),sin(pitch),scale,mode,flash,cos(roll),sin(roll))
}
function get(key,generate){return meshCache.get(key)||push(key,generate())}
function* colourMap(m){
 let canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 let c=canvas.getContext('2d',{willReadFrequently:true}),r=seedRandom(7911)
 c.translate(1024,1024);c.scale(4,4)
 c.fillStyle='#7bbd48';c.fillRect(-256,-256,512,512)
 for(let [x,z,_,t] of places){
  let g=c.createRadialGradient(x,z,8,x,z,106)
  g.addColorStop(0,['#c3cc48','#d59843','#86bd47','#62b3a1','#7dbd32'][t]);g.addColorStop(1,'#93cf3800')
  c.fillStyle=g;c.fillRect(x-107,z-107,214,214)
 }
 for(let i=0;i<13500;i++){
  if(i%1400===0)yield
  let x=r()*510-255,z=r()*510-255
  c.beginPath();c.ellipse(x,z,r()*6+.6,r()*2+.5,r()*2,0,PI*2)
  c.fillStyle=i%2?'#2b80171a':'#efff7c22';c.fill()
 }
 for(let [w,color] of [[6,'#b7a639'],[5.5,'#d6a344'],[5,'#e4b15a'],[4.3,'#e4b96b'],[2.9,'#d8a352'],[2.24,'#e8bc6a']]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath()
  c.moveTo(150,0);c.arc(0,0,150,0,2*PI)
  for(let a=0;a<4;a++){c.moveTo(0,-225);c.lineTo(0,0);c.rotate(PI/2)}
  c.stroke()
 }
 // Bake irregular shoulders, wheel tracks, field furrows and contact shade once.
 for(let a of arches){
  c.save();c.translate(a.x,a.z);c.rotate(a.yaw)
  for(let j of [-1,1]){
   c.fillStyle=['#f3ba4470','#ba631d60','#49711a66','#d6f7fd88','#31632566'][a.t]
   for(let n=0;n<12;n++)c.fillRect(j*(5+n*.71)-.25,7,.52,8+r()*5)
  }
  c.restore()
  c.strokeStyle='#28214255';c.lineWidth=.55;c.beginPath()
  for(let j of [-1,1])c.lineTo(a.x+j*7*cos(a.yaw)+4,a.z+j*7*sin(a.yaw)-2.8)
  c.stroke()
 }
 for(let i=0;i<6600;i++){
  let a=r()*tau,d=r()*456-228,k=(r()-.5)*1.1,b=(i%2?1:-1)*(2.88+k)
  let x=i%3===0?sin(a)*(150+b):i%3===1?d:b,z=i%3===0?cos(a)*(150+b):i%3===1?b:d
  c.fillStyle=k>0?'#59823158':'#e7b55e70'
  c.fillRect(x,z,r()*.56+.06,r()*.55+.11)
 }
 for(let i=0;i<29000;i++){
  if(i%7000===0)yield
  let x=r()*512-256,z=r()*512-256
  if(i<15000){let a=r()*tau,y=r()*420-210,b=(r()-.5)*6.7
   if(i%3===0){x=sin(a)*(150+b);z=cos(a)*(150+b)}
   else if(i%3===1){x=y;z=b}else{x=b;z=y}
  }
  c.fillStyle=i%2?'#ffffae40':'#61380f30'
  c.fillRect(x,z,r()*.48+.05,r()*.24+.08)
 }
 yield
 for(let o of m.props){
  let {x,z,h,w,d,type}=o
  c.save();c.translate(x,z)
  if(type==='tree'||type==='rock'||type==='mill'){
   c.fillStyle='#20343850'
   c.beginPath();c.ellipse(.39*h,-.27*h,.58*h,.39*h,-.56,0,tau);c.fill()
   let g=c.createRadialGradient(0,0,0,0,0,2.16)
   g.addColorStop(0,'#14272ead');g.addColorStop(1,'#40513700');c.fillStyle=g;c.fillRect(-2.2,-2.2,4.4,4.4)
  }else{
   c.fillStyle='#26214366';c.beginPath();c.moveTo(-w/2,d/2);c.lineTo(w/2,d/2);c.lineTo(w/2+h*.69,d/2-h*.48);c.lineTo(w/2+h*.69,-d/2-h*.48);c.lineTo(-w/2+h*.69,-d/2-h*.48);c.lineTo(-w/2,-d/2);c.fill()
   c.fillStyle='#442b3630';c.fillRect(-w/2-.21,-d/2-.18,w+.52,d+.52)
  }
  c.restore()
 }
 yield
 land=document.createElement('canvas');land.width=land.height=512;land.getContext('2d').drawImage(canvas,0,0,512,512)
 if(gpu){
  gpu.texture(0,canvas)
  canvas.width=canvas.height=512
  let pix=c.createImageData(512,512)
  for(let i=0;i<pix.data.length;i+=4){pix.data[i]=r()*255;pix.data[i+3]=255}
  c.putImageData(pix,0,0);gpu.texture(1,canvas);canvas.width=canvas.height=1
  return
 }
 new Uint8Array(wasm.memory.buffer,wasm.texture(),2048**2*4).set(c.getImageData(0,0,2048,2048).data)
 canvas.width=canvas.height=1
 let grain=new Uint32Array(wasm.memory.buffer,wasm.grain(),512*512)
 for(let i=0;i<grain.length;i++)grain[i]=r()*160+70*sin(i*.15)*sin((i>>9)*.43)+55
}
const tau=PI*2
const clippedKick=t=>max(0,t||0)*.62
// A coarse interior with exactly the same boundary vertices as a near patch.
// Edge fans keep neighbouring levels connected without skirts or T-junctions.
function distantGround(src){
 const mesh=new Shape(),index=new Map()
 function point(i,j){
  const key=i*17+j
  if(!index.has(key)){
   index.set(key,mesh.v.length/9)
   for(let n=0;n<9;n++)mesh.v.push(src.v[key*9+n])
  }
  return index.get(key)
 }
 for(let i=0;i<16;i+=4)for(let j=0;j<16;j+=4){
  const mid=point(i+2,j+2)
  function side(x,z,dx,dz,edge){
   const step=edge?1:4
   for(let a=0;a<4;a+=step)mesh.i.push(mid,point(x+a*dx,z+a*dz),point(x+(a+step)*dx,z+(a+step)*dz))
  }
  side(i,j,0,1,i===0);side(i,j+4,1,0,j===12)
  side(i+4,j+4,0,-1,i===12);side(i+4,j,-1,0,j===0)
 }
 return mesh
}
function* build(m){
 yield* colourMap(m)
 yield
 // Precompute slope and elevation once. WebGL instances just two tile meshes.
 const grid=new Float32Array(289*289*2)
 for(let j=0;j<=288;j++){
  if(j%64===0)yield
  for(let i=0;i<=288;i++){
   const a=2*(j*289+i),x=2*i-288,z=2*j-288
   grid[a]=height(x,z)-max(0,hypot(x,z)-250)*.35
   grid[a+1]=1+(height(x+1,z)-height(x-1,z))*.31-(height(x,z+1)-height(x,z-1))*.22
  }
 }
 if(gpu)gpu.heights(grid)
 let tile
 for(let x=-288;x<288;x+=32)for(let z=-288;z<288;z+=32){
  if(hypot(x+16,z+16)>293)continue
  if(!gpu||!tile){
   if(chunks.length%25===0)yield
   const shape=new Shape()
   for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
    const a=2*((144+z/2+j)*289+144+x/2+i)
    shape.v.push(i*2,gpu?0:grid[a],j*2,0,0,0,grid[a+1],0,0)
    if(i<16&&j<16){let k=i*17+j;shape.i.push(k,k+1,k+17,k+1,k+17,k+18)}
   }
   const key='ground'+x+','+z
   tile={ptr:push(key,shape),far:push(key+'far',distantGround(shape))}
  }
  chunks.push({x:x+16,z:z+16,...tile})
 }
 yield
 for(let i=0;i<5;i++)push('grass'+i,grassPatch(i))
 let s=new Shape();s.ball(0,.02,0,.49,.055,.36,0x455039,8);push('shadow',s)
 world=true
}
export function mapImage(){return land}
let builder=null
export function warm(){
 if(world)return
 builder??=build({props:makeIsland()})
 const stop=performance.now()+7
 while(!world&&performance.now()<stop)builder.next()
 if(!world)setTimeout(warm,12)
 else builder=null
}
export function prepare(m){
 if(world)return
 builder??=build(m)
 while(!world)builder.next()
 builder=null
}
export function render(m,W,H,F,hor,cx,cy,cz,u,v){
 if(!world)prepare(m)
 const full=quality==='high',fast=quality==='fast'
 const cap=fast?(gpu?285000:196000):full?(gpu?2210000:890000):budget
 const scale=min(gpu?1.65:1.15,devicePixelRatio,Math.sqrt(cap/(W*H)))
 let w=max(1,floor(W*scale)),h=max(1,floor(H*scale))
 tune(performance.now(),w*h)
 const light=fast||(!full&&budget<(gpu?620000:330000))
 if(!gpu&&(plane.width!==w||plane.height!==h||!frame)){
  plane.width=w;plane.height=h;frame=new ImageData(new Uint8ClampedArray(wasm.memory.buffer,wasm.pixels(),w*h*4),w,h)
 }
 if(gpu)gpu.begin(w,h,F*scale,hor*scale,cx,cy,cz,u,v,m)
 else {wasm.begin(w,h,F*scale,hor*scale,cx,cy,cz,u,v);wasm.actor(m.me.x,m.me.z)}
 let half=W*.5/F,limit=hypot(1,half)
 function visible(x,z,r,far){
  let dx=x-cx,dz=z-cz,d=dx*u-dz*v
  return d>-r&&d<far&&abs(dx*v+dz*u)<half*d+r*limit
 }
 
 const hero=m.me
 for(let o of m.props){
  if(!visible(o.x,o.z,o.type==='hay'?3:10,light?123:gpu?164:142))continue
  let {x,z,type,h,ground,seed}=o,d2=(cx-x)**2+(cz-z)**2,far=d2>(type==='tree'?29:type==='hay'||type==='wall'?29:44)**2
  if((hero.air&&hero.y>20)||(light&&d2>24*24))far=true
  if(d2>175**2||o.gone)continue
  if(d2<144&&h>1.2&&ray(o,cx,cz,hero.x-cx,hero.z-cz,1)<1)continue
  let yaw=0,sc=1
  if(type==='tree'){sc=h/8.8;yaw=seed}
  if(type==='rock'){sc=h/2;yaw=seed}
  if(type==='fence'||type==='wall')yaw=o.w<o.d?PI/2:0
  let key=type+'-'+(o.theme||0)+'-'+(type==='hay'?+(o.h>2):type==='tree'?o.seed%3:0)+'-'+far
  let data=meshCache.get(key)||push(key,prop(o,far))
  model(data,x,ground,z,yaw,sc)
  if(type==='mill')model(get('rotor',()=>prop({type:'rotor'})),x,ground+10,z+1.11,0,1,0,0,0,m.t*.55)
 }
 for(let a of arches){
  if(visible(a.x,a.z,8,120))model(get('gate'+a.id,()=>gateway(a)),a.x,a.ground,a.z,a.yaw)
 }
 let sx=floor(cx/5),sz=floor(cz/5)
 if(!hero.air)for(let i=sx-5;i<=sx+5;i++)for(let j=sz-5;j<=sz+5;j++){
  let x=i*5+2.5,z=j*5+2.5
  if(!visible(x,z,4,light?9:gpu?19:14)||abs(x)<3||abs(z)<3||abs(hypot(x,z)-150)<3||hypot(x-cx,z-cz)>21)continue
  let k=abs(i*17+j*23)%5
  if(!gpu)wasm.slope((height(x+1,z)-height(x-1,z))*.5,(height(x,z+1)-height(x,z-1))*.5)
  model(meshCache.get('grass'+k),x-2.5,height(x,z),z-2.5,0,1,0,3)
 }
 for(let q of m.loot){
  if(!visible(q.x,q.z,1,66))continue
  let far=(cx-q.x)**2+(cz-q.z)**2>28**2
  let info=get('pack'+q.type+far,()=>pack(q.type,far))
  model(info,q.x,q.ground+.73+.12*sin(m.t*2.5+q.x),q.z,m.t*1.6,q.type===3?1.5:1)
 }
 for(const car of m.cars){
  const {x,z,yaw}=car
  if(!visible(x,z,3,106))continue
  const d=hypot(x-cx,z-cz),far=d>32,sn=sin(yaw),cs=cos(yaw)
  const front=height(x+sn*1.32,z-cs*1.32),back=height(x-sn*1.32,z+cs*1.32)
  const y=(front+back)*.5,pitch=Math.atan2(front-back,2.64)
  const tilt=Math.atan2(height(x+cs,z+sn)-height(x-cs,z-sn),2)
  model(get('ute'+far,()=>ute(far)),x,y,z,yaw,1,pitch,0,0,tilt)
  const wheel=get('tyre'+far,()=>tyre(far))
  for(const j of [-1,1])for(const k of [-1,1]){
   const xx=x+j*cs*1.03-k*sn*1.32,zz=z+j*sn*1.03+k*cs*1.32
   model(wheel,xx,height(xx,zz)+.44,zz,yaw,1,car.spin)
  }
  if(car.driver>=0){
   const driver=m.actors[car.driver]
   if(!driver)continue
   const key='actor'+driver.kind+far
   model(get(key+'bodyfalse00',()=>suit(driver.kind,'body',far)),x,y+.24,z,yaw,1,pitch)
   model(get(key+'headfalse00',()=>suit(driver.kind,'head',far)),x,y+1.91,z,yaw,1,pitch,0,driver.flash>0?72:0)
  }
 }
 const rider=m.actors.find(a=>a.air===1&&a.hp)
 if(rider){
  const {x,z,yaw}=rider,y=height(x,z)+rider.y-.2
  model(get('hopper',hopper),x,y,z,yaw)
  for(let j of [-1,1])model(get('propeller',propeller),x+cos(yaw)*j*4.3+sin(yaw)*3,y+.71,z+sin(yaw)*j*4.3-cos(yaw)*3,yaw,1,0,0,0,m.t*16*j)
 }
 for(let b of m.actors){
  if(b.car||(b.air===1&&b!==hero))continue
  if(!b.hp||(!visible(b.x,b.z,1.6,95)&&b!==hero))continue
  let y=height(b.x,b.z),k=b.kind,low=hypot(cx-b.x,cz-b.z)>13
  let stride=b.y>.35?.47:sin(b.phase)*b.walk*.56,bob=abs(stride)*.09
  let recoil=clippedKick(b.kick)
  let key='actor'+k+low
  if(b.air===3)model(get('parachute',parachute),b.x,y+b.y,b.z,b.yaw,1,0,0,0,.035*sin(m.t*3))
  if(b!==hero&&!b.air)model(meshCache.get('shadow'),b.x,y,b.z,b.yaw,1,0,2)
  function part(name,x,h,z,pitch=0,yaw=b.yaw,power=false){
   let gun=name==='gun'?b.gun||0:0,pose=name==='body'?b.air||0:0
   const id=key+name+power+gun+pose,info=meshCache.get(id)||push(id,suit(k,name,low,power,gun,pose))
   if(b.air===1)z+=3.15
   if(b.air===2){
    const relative=h-1
    h=1+relative*cos(-1.05)-z*sin(-1.05)
    z=relative*sin(-1.05)+z*cos(-1.05);pitch-=1.05
   }
   let sway=name==='leg'?0:.021*stride
   model(info,b.x+cos(b.yaw)*(x+sway)-sin(b.yaw)*z,y+b.y+h+bob,b.z+cos(b.yaw)*z+sin(b.yaw)*(x+sway),yaw,1,pitch,0,b.flash>0?72:b.protection>0?28:0)
  }
  for(let j of [-1,1])part('leg',j*.132,.79,0,j*stride)
  part('body',0,0,0,0,b.yaw+.045*stride)
  if(!b.air)part('gun',0,0,recoil*.55,recoil*.55,b.yaw,b.boost>0)
  part('head',0,1.663+.009*sin(m.t*4),-.019,-.046,b.yaw+.11*sin(m.t*1.9)+.089*stride)
 }
 for(let a of chunks)if(visible(a.x,a.z,23,196)){
  let far=(a.x-cx)**2+(a.z-cz)**2>(light?56:86)**2
  model(far?a.far:a.ptr,a.x-16,0,a.z-16,0,1,0,1)
 }
 if(gpu)gpu.flush()
 else ctx.putImageData(frame,0,0)
 // Sky is stationary when aim and horizon are unchanged. The browser composites
 // these layers without reading the depth-tested scene back through Canvas2D.
 const c=skyCtx,skyKey=[W,H,Math.round(hor+F*max(.055,(cy+4)/176)),Math.round(hero.yaw*F),sky.naturalWidth,hero.air].join(',')
 if(lastSky===skyKey)return
 lastSky=skyKey
 if(backdrop.width!==W||backdrop.height!==H){backdrop.width=W;backdrop.height=H}
 c.fillStyle='#8bdfff';c.fillRect(0,0,W,H)
 if(sky.naturalWidth){
  const edge=hor+F*max(.055,(cy+4)/176)
  let width=max(1.9*F,(edge+1)*sky.width/sky.height,edge*2.25),h=width*sky.height/sky.width
  let x=W/2-width*.66-((hero.yaw/PI)%2)*width
  x-=Math.ceil(x/(2*width))*2*width
  for(;x<W;x+=width*2){
   c.drawImage(sky,x,edge-h,width+1,h)
   c.save();c.translate(x+width*2,0);c.scale(-1,1);c.drawImage(sky,0,edge-h,width+1,h);c.restore()
  }
 }
 if(hero.air){
  const edge=hor+F*max(.055,(cy+4)/176)
  const fog=c.createLinearGradient(0,edge-F*.078,0,edge+F*.02)
  fog.addColorStop(0,'#92cafa00');fog.addColorStop(.83,'#94d1f8');fog.addColorStop(1,'#8bdfff')
  c.fillStyle=fog;c.fillRect(0,edge-F*.078,W,F*.11)
 }
}
