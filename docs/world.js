import {guns,tints,items} from './kit.js'
import {route} from './flight.js'
import {render,mapImage,mount} from './render.js?v=320'
import {height,places,nearest} from './island.js'
import {clock,LIMIT} from './match.js?v=320'
import {bind,rect,poly,line,oval,shade} from './art.js'
import {angle,wrap,clamp,ray} from './match.js?v=320'
const {sin,cos,abs,min,max,hypot,PI}=Math
let W,H,F,hor,cx,cz,cy,u,v,c,screen,game,side,dist
const project=(x,y,z)=>{let dx=x-cx,dz=z-cz,d=dx*u-dz*v,s=F/max(.05,d);return {x:W/2+(dx*v+dz*u)*s,y:hor+(cy-y-height(x,z))*s,s,d}}
const sky='#acebff',dark='#101d34',gold='#ffda25'
export function setup(canvas){
 screen=canvas;mount(screen);c=canvas.getContext('2d');bind(c)
}
export function resize(){
 W=innerWidth;H=innerHeight;let ratio=min(1.65,devicePixelRatio,Math.sqrt(2400000/(W*H)))
 screen.width=Math.floor(W*ratio);screen.height=Math.floor(H*ratio);c.setTransform(ratio,0,0,ratio,0,0)
}
function face(color,points){
 let pts=[]
 for(let i=0;i<points.length;i++){
  let a=points[i],b=points[(i+1)%points.length],da=(a[0]-cx)*u-(a[2]-cz)*v,db=(b[0]-cx)*u-(b[2]-cz)*v
  if(da>=.16)pts.push(a)
  if((da<.16)!=(db<.16)){let k=(.16-da)/(db-da);pts.push(a.map((n,j)=>n+(b[j]-n)*k))}
 }
 if(pts.length<3)return
 c.beginPath();for(let p of pts){let s=project(...p);c.lineTo(s.x,s.y)}c.closePath();c.fillStyle=color;c.fill()
}
function storm(){
 let R=game.zone;if(R-hypot(cx,cz)>77)return
 for(let i=0;i<100;i++){
  let a=i*PI/50,b=a+PI/50,x=R*cos(a),z=R*sin(a),X=R*cos(b),Z=R*sin(b)
  if((x-cx)*u-(z-cz)*v<-5||hypot(x-cx,z-cz)>85)continue
  let f=(l,h,color)=>face(color,[[x,l,z],[X,l,Z],[X,h,Z],[x,h,z]])
  f(0,24,i%2?'#802bd832':'#9b32eb3a');f(0,.16,'#f8ddff')
  for(let j=0;j<3;j++){let y=(game.t*1.4+j*3.5)%10.5;f(y,y+.065,'#f8d4ff9e')}
 }
}
export function draw(m,showHud=true){
 game=m;c.clearRect(0,0,W,H)
 const a=m.me
 let cameraYaw=a.yaw+(a.air===1?.82:0)
 u=sin(cameraYaw);v=cos(cameraYaw)
 F=min(.88*H,1.19*W);hor=H*.35+clamp((height(a.x+u*12,a.z-v*12)-height(a.x,a.z))*.031,-.092,.083)*H
 dist=4.05;side=min(1.04,1.08*W/H);cy=2.62+a.y*.68+height(a.x,a.z)
 if(a.car){
  dist=8.45;side=0;hor=H*.295;F=min(.78*H,1.12*W)
  cy=height(a.x,a.z)+4.9
 }
 if(a.air){
  const ride=a.air===1
  F=min(.82*H,ride?.92*W:1.23*W)
  dist=ride?16:8;side=0;hor=H*.19
  cy=a.y+height(a.x,a.z)+(ride?6.9:5.25)
 }
 cx=a.x-u*dist+v*side;cz=a.z+v*dist+u*side
 render(m,W,H,F,hor,cx,cy,cz,u,v)
 storm()
 if(!a.car)for(const car of m.cars){
  if(car.driver>=0)continue
  const p=project(car.x,2.95,car.z)
  if(p.d<3||p.d>52||p.x<0||p.x>W||p.y<0||p.y>H*.81)continue
  if(!a.air&&!m.clear(a,{x:car.x,z:car.z,y:0}))continue
  const dist=Math.round(hypot(car.x-a.x,car.z-a.z))
  if(!a.air&&dist<5)continue
  rect(p.x-37,p.y-10,74,20,dark,6)
  label('UTE  '+dist+' m',p.x,p.y,14,gold)
 }
 if(!a.air&&!a.car)for(let q of m.loot){
  if(abs(q.x-cx)>95||abs(q.z-cz)>95)continue
  let p=project(q.x,.75,q.z)
  if(p.d<2||p.d>66||p.x<0||p.x>W)continue
  if((q.type===3||p.d<24)&&!m.clear(a,{x:q.x,z:q.z,y:-.52}))continue
  let col=tints[q.type]
  if(q.type===3){let g=shade(0,p.y-12*p.s,0,p.y,'#ffff5500','#ffcc2077');rect(p.x-.38*p.s,p.y-12*p.s,.76*p.s,12*p.s,g)}
  if(p.d>24)continue
  if(m.until<=m.t&&p.d<15&&p.y>H*.43&&abs(p.x-W*.5)<W*.26){
   label(items[q.type].toUpperCase(),p.x,p.y+min(p.s*.54,58),14,'white','center',3)
  }
  let size=p.s*.81,g=c.createRadialGradient(p.x,p.y,.33*size,p.x,p.y,size);g.addColorStop(0,col+'58');g.addColorStop(1,col+'00');oval(p.x,p.y,size,size,g)
 }
 for(let shot of m.shots){
  let b=project(shot.x,shot.y,shot.z),e=project(shot.tx,shot.ty,shot.tz)
  if(b.d<.25||e.d<.25)continue
  c.globalAlpha=clamp(shot.life*10,0,1)
  let col=shot.mine?shot.boost?'#e978fb':guns[shot.gun||0]?.color||gold:'#ff5f26'
  let t=clamp(shot.life/.095,0,1),x=e.x+(b.x-e.x)*t,y=e.y+(b.y-e.y)*t
  line(x,y,e.x,e.y,shot.mine?4:3,col);line(x,y,e.x,e.y,1.5,'#ffffce')
  if(t<.48)continue
  oval(b.x,b.y,7,7,col);oval(b.x,b.y,4,4,'#ffffd3')
 }
 c.globalAlpha=1
 for(let q of m.fx){let p=project(q.x,q.y,q.z);if(p.d>1&&q.y>0){let s=min(12,p.s*.11);rect(p.x,p.y,s,s,q.col)}}
 if(showHud)hud(m,a)
}
function label(str,x,y,size=18,col='white',align='center',outline=0,font='Bold'){
 c.textAlign=align;c.textBaseline='middle';c.font=size+'px '+font
 if(outline){c.lineWidth=outline;c.strokeStyle=dark;c.lineJoin='round';c.strokeText(str,x,y)}
 c.fillStyle=col;c.fillText(str,x,y)
}
function hud(m,a){
 let touch=document.body.classList.contains('touch'),small=H<530||W<630
 let unit=clamp(min(W/1000,H/650),.79,1.23),R=small?46:81*unit,X=W-R-19,Y=R+18,ink='#0a1935e8'
 let outside=hypot(a.x,a.z)>m.zone
 if(outside)rect(0,0,W,H,'#9a16ed42')
 if(m.hurt>0){
  let g=c.createRadialGradient(W/2,H/2,H*.26,W/2,H/2,W*.58);g.addColorStop(0,'#ff120000');g.addColorStop(1,'#ff1700ab');c.globalAlpha=min(1,m.hurt*3);rect(0,0,W,H,g);c.globalAlpha=1
  if(m.from!=null){
   c.save();c.translate(W/2,H*.47);c.rotate(m.from-a.yaw);poly('#ff4334',0,-86,-18,-61,0,-67,18,-61);c.restore()
  }
 }
 for(let b of m.actors){
  if(b===a||!b.hp||b.air||a.air)continue
  let p=project(b.x,(b.car?3.08:2.23)+b.y,b.z)
  if(p.d<2||p.d>max(59,guns[a.gun].range)||p.x<0||p.x>W||!m.clear(a,b))continue
  let w=clamp(p.s*1.17,28,64)
  rect(p.x-w/2-2,p.y-2,w+4,8,dark,2);rect(p.x-w/2,p.y,w*b.hp/b.max,4,b===m.lock?gold:'#ff5351')
  if(b===m.lock||p.d<16)label(b.name,p.x,p.y-12,15,'white','center',3)
 }
 for(let q of m.labels){if(q.owner!==a.id)continue;let p=project(q.x,q.y,q.z);if(p.d>0)label(q.text,p.x+27,p.y-24,25,gold,'center',4)}
 if(!a.air&&!a.car){
 let lock=m.lock?.hp>0&&!m.lock.protection?m.lock:null
 let aim=lock?project(lock.x,lock.y+1.32,lock.z):project(a.x+u*18,1.25,a.z-v*18)
 c.save();c.translate(aim.x,aim.y)
 if(m.hit>0)c.rotate(PI/4)
 let spread=(a.kick||0)*43
 for(let i=0;i<4;i++){c.rotate(PI/2);line(6+spread,0,14+spread,0,5,dark);line(6+spread,0,14+spread,0,3,m.hit>0?'#ff484b':lock?gold:'white')}
 if(m.reload>0){
  c.beginPath();c.arc(0,0,23,-PI/2,PI*(1.5-2*m.reload/1.25));c.lineWidth=6;c.strokeStyle=dark;c.stroke();c.lineWidth=3;c.strokeStyle=gold;c.stroke()
 }
 oval(0,0,2.5,2.5,lock?gold:'white');c.restore()
 }
 c.save();c.translate(X,Y)
 oval(0,0,R+4,R+4,ink);oval(0,0,R+1,R+1,'#fff')
 c.beginPath();c.arc(0,0,R,0,PI*2);c.clip();rect(-R,-R,R*2,R*2,'#6c4293')
 let k=R/(m.online?93:257)
 c.drawImage(mapImage(),-256*k,-256*k,512*k,512*k)
 c.fillStyle='#5a178b94';c.beginPath();c.rect(-R,-R,2*R,2*R);c.arc(0,0,m.zone*k,0,PI*2);c.fill('evenodd')
 c.strokeStyle='#fff7dc';c.lineWidth=1.5;c.beginPath();c.arc(0,0,m.zone*k,0,PI*2);c.stroke()
 for(let p of places){oval(p[0]*k,p[1]*k,2,2,'#46302b')}
 if(m.supply){let p=m.supply;rect(p.x*k-4,p.z*k-4,8,8,ink);rect(p.x*k-3,p.z*k-3,6,6,gold)}

 if(m.pin)marker(m.pin.x*k,m.pin.z*k,5)
 c.translate(a.x*k,a.z*k);c.rotate(a.yaw);poly('#ffffff5e',-19,-29,19,-29,0,0);poly(ink,0,-11,-8,7,0,4,8,7);poly('white',0,-8,-5,5,0,2,5,5);c.restore()
 let left=document.getElementById('pause').offsetLeft,top=document.getElementById('pause').offsetTop
 c.save();c.translate(left+52,top);c.scale(unit,unit)
 rect(0,0,150,38,ink,8);label(m.alive+(m.online?' IN':' LEFT'),37,19,19);rect(74,8,2,22,'#ffffff55');label(m.kills+(m.kills===1?' KO':' KOs'),112,19,19,gold)
 c.restore()
 let bw=min(W*.3,240*unit),by=H-55*unit,bx=left+4
 if(touch){by=top+(small?45:55);bw=min(175,W*.42)}
 let bh=touch?22:32
 rect(bx,by,bw,bh,ink,6);rect(bx+4,by+4,(bw-8)*a.hp/a.max,bh-8,a.hp<35?'#ff4839':'#2edc83',3)
 label('+  '+Math.ceil(a.hp)+' / '+a.max,bx+10,by+bh/2,touch?15:20,'white','left',3)
 let gun=guns[a.gun],msg=gun.name.toUpperCase(),ammo=m.ammo+' / '+gun.mag
 if(a.shield)label('◆ '+a.shield,bx+bw-9,by+bh/2,15,cyan,'right',3)
 if(a.car){
  const car=m.cars[a.car-1],speed=Math.round(abs(car.speed)*3.6)
  const txt=(car.speed<-.1?'R  ':'')+speed+' KM/H'
  const x=touch?bx:W-156,t=touch?by+38:H-44
  rect(x,t-13,132,28,ink,7);label('UTE   '+txt,x+66,t,17,gold)
 }else if(touch){
  label((m.reload>0?'RELOADING':ammo)+'   '+msg,bx,by+36,15,gold,'left',3)
 }else{
  label(namesCaps(a.kind),bx,by-18,23,'white','left',4)
  c.save();c.translate(W-22,H-20);c.scale(unit,unit);rect(-242,-67,242,67,ink,10)
  label('Q    HAY  ×'+m.hay,-229,-34,20,'white','left');rect(-140,-54,2,42,'#fff5')
  label(msg,-69,-47,17,a.boost>0?'#e08bff':gold);label(m.reload>0?'RELOADING':ammo,-69,-20,22);c.restore()
 }
 if(!small){
  let t=H-32,txt='WASD  Move     •     Mouse  Aim     •     Click  Fire     •     Space  Jump     •     Q  Build     •     M  Map     •     P  Pause'
  if(!touch&&W>1200&&!a.air&&!a.car)label(txt,W/2,t,16,'white','center',3)
 }
 let lives=m.t<420?a.respawns:0
 let place=nearest(a.x,a.z)[2].toUpperCase()
 let status=outside?(a.car?'DRIVE TO SAFETY':'RUN TO SAFETY'):m.online?'FIRST TO 7 KOs':m.storm.moving?'STORM CLOSING':'STORM IN '+clock(m.storm.wait)
 let y=touch?by+55:top+52
 if(a.boots>0||a.boost>0||a.protection>0){
  let text=[a.boots>0?'SPEED '+Math.ceil(a.boots)+'s':'',a.boost>0?'POWER '+Math.ceil(a.boost)+'s':'',a.protection>0?'SAFE '+Math.ceil(a.protection)+'s':''].filter(Boolean).join('  ')
  label(text,bx,y+19,14,cyan,'left',3)
 }
 if(m.online)label(m.actors.filter(q=>q.hp>0).map(q=>'P'+(q.id+1)+'  '+q.kills).join('   '),bx,y,15,cyan,'left',3)
 else label(lives?lives+' REBOOTS   •   '+clock(420-m.t):'FINAL LIFE',bx,y,small?14:17,lives?'#88edff':'#ffdf44','left',3)
 let ty=W>630?top+18:max(150,top+140)
 if(W>630){
  rect(W/2-117,ty-17,234,36,outside?'#c92641':ink,8)
  label(clock(LIMIT-m.t),W/2-76,ty,21,gold);label(status,W/2+32,ty,17,'white')
  label(place,W/2,ty+38,small?16:20,'white','center',4)
 }else{
  label(clock(LIMIT-m.t)+'    '+status,W/2,ty,16,outside?'#ffdf42':'white','center',4)
  label(place,W/2,ty+23,16,'white','center',4)
 }
 if(a.air){
  const riding=a.air===1
  const hint=riding?'CROP HOPPER   •   '+Math.ceil(route(m).remaining)+'s':(a.air===2?'FREEFALL':'GLIDING')+'   •   '+Math.ceil(a.y)+' m'
  const gliding=a.air===3,py=H*(gliding?.74:.67)
  const text=gliding?(touch?'LEFT THUMB TO STEER':'WASD  TO STEER'):hint
  const w=gliding?176:168
  rect(W/2-w/2,py-14,w,28,ink,9)
  label(text,W/2,py+1,16,cyan)
 }else if(a.car){
  const hint=touch?'STEER WITH LEFT THUMB':'W / S  DRIVE  •  A / D  STEER'
  const py=W<530?H*.76:H*.925
  rect(W/2-99,py-13,198,27,ink,7)
  label(m.until>m.t?m.note:hint,W/2,py,15,cyan)
 }else if(m.until>m.t)label(m.note,W*.5,H*.65,small?min(16,W/24):23,gold,'center',4)
 else if(m.landedAt!=null&&m.t-m.landedAt<7){
  const t=touch?'Swipe right side to aim  •  Hold FIRE':document.pointerLockElement?'Move with WASD  •  Click to fire  •  P to pause':'Drag to aim  •  Click or F to fire  •  P to pause'
  label(t,W*.5,H*.61,small?14:17,'white','center',3)
 }
 if(m.pin&&!outside){
  let dir=wrap(angle(a,m.pin)-a.yaw)
  let edge=max(0,min(W*.32,W/2-R*2-68,W/2-(touch?245:80))),px=W/2+clamp(dir*1.45,-1,1)*edge
  let py=ty+(W>630?67:51),range=Math.round(hypot(m.pin.x-a.x,m.pin.z-a.z))
  rect(px-37,py-12,74,25,ink,8)
  c.save();c.translate(px-22,py);c.rotate(dir)
  poly(cyan,0,-9,-7,6,0,3,7,6);c.restore()
  label(range+' m',px+9,py,15,cyan)
 }
 if(outside&&!a.air){
  let dir=angle(a,{x:0,z:0})-a.yaw
  c.save();c.translate(W/2,H*.56);c.rotate(dir);poly(gold,0,-34,-13,-12,0,-16,13,-12);c.restore()
 }
}
function namesCaps(i){return ['HAMISH','ROCCO','ANGUS'][i]}
const cyan='#56f7ff'
function marker(x,y,r){
 for(let color of [dark,cyan]){
  poly(color,x,y-r,x+r,y,x,y+r,x-r,y);r-=2
 }
}
function mapSize(){return min(W-16,H-132,680)}
function mapCentre(){return H*.5-36}
export function mapTap(m,x,y){
 let k=mapSize()/512
 x=(x-W/2)/k;y=(y-mapCentre())/k
 if(hypot(x,y)>256)return false
 m.mark(x,y,16/k)
 return true
}
export function atlas(m){
 let size=mapSize(),k=size/512
 c.save()
 rect(0,0,W,H,'#04142ad9')
 c.translate(W/2,mapCentre())
 c.beginPath();c.arc(0,0,size/2,0,PI*2);c.clip()
 c.drawImage(mapImage(),-size/2,-size/2,size,size)
 c.fillStyle='#53218bad';c.beginPath();c.rect(-size/2,-size/2,size,size);c.arc(0,0,m.zone*k,0,PI*2);c.fill('evenodd')
 c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(0,0,m.zone*k,0,PI*2);c.stroke()
 if(m.me.air===1){
  const d=route(m).span*k
  c.save();c.rotate(m.course);c.setLineDash([8,5]);line(0,d,0,-d,3,'white');poly(gold,0,-d,-8,-d+15,8,-d+15);c.restore()
 }
 for(let o of m.props)if(o.type==='barn')rect((o.x-6.5)*k,(o.z-5.5)*k,13*k,11*k,'#9c4729')
 // These markers are fixed parking bays, even when the ute is being driven.
 for(const bay of m.cars){
  const x=bay.bayX*k,z=bay.bayZ*k,r=size<300?5:7
  rect(x-r,z-r,2*r,2*r,'#163357',3)
  label('P',x,z+1,2*r,'#7af5ff')
 }
 for(let l of m.loot)if(l.type===3){rect(l.x*k-5,l.z*k-5,10,10,dark,2);rect(l.x*k-3,l.z*k-3,6,6,gold,1)}
 if(m.pin){
  c.save();c.setLineDash([6,5]);line(m.me.x*k,m.me.z*k,m.pin.x*k,m.pin.z*k,3,cyan);c.restore()
 }
 for(let [x,z,n] of places){
  const row=z===0?(x===0?-19:-26):Math.sign(z)*(x===0?129:69)
  label(n.toUpperCase(),x*k,row*k,clamp(size/32,9,19),'white','center',3)
 }
 if(m.pin)marker(m.pin.x*k,m.pin.z*k,10)
 c.translate(m.me.x*k,m.me.z*k);c.rotate(m.me.yaw);poly(dark,0,-17,-11,10,0,6,11,10);poly('#fff',0,-12,-7,6,0,2,7,6)
 c.restore()
 label('P  •  PARKING       GOLD  •  SUPPLIES',W/2,mapCentre()+size/2+15,min(W/25,15),'white','center',3)
 let action=document.body.classList.contains('touch')?'TAP':'CLICK'
 label(m.pin?action+' THE BLUE PIN TO CLEAR':action+' TO MARK A DESTINATION',W/2,mapCentre()+size/2+15+18,min(W/22,17),cyan,'center',3)
}
