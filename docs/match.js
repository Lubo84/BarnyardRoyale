import {fleet,motoring,releaseCar} from './cars.js'
import {flight} from './flight.js'
import {guns,fresh,equip,collect} from './kit.js'
import {height,makeIsland,rotation,RADIUS} from './island.js'
export const COUNT=40
export const LIMIT=600
export function clock(time){let s=Math.ceil(Math.max(0,time));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const phases=[[0,250],[35,250],[83,205],[110,205],[159,160],[184,160],[238,120],[263,120],[314,82],[342,82],[397,48],[423,48],[486,21],[512,21],[577,2],[600,2]]
export function stormInfo(t){
 for(let i=1;i<phases.length;i++){
  let [end,r]=phases[i],[start,s]=phases[i-1]
  if(t<=end)return {zone:s+(r-s)*(t-start)/(end-start),next:r,wait:end-t,moving:r!==s}
 }
 return {zone:2,next:2,wait:0,moving:true}
}
export const names=['Hamish','Rocco','Angus']
export const perks=['Rapid fire','Extra speed','Extra health']
const rivals=['Cluck Norris','Sir Loin','Piggy Smalls','Beak Boss','Moody','Pork Chop','Eggbert','Brisket','Snout Scout','Drumstick','Big Mac','Bacon Bits','Peckasso','Moo Diesel','The Hamfather','Moo York','Hen Solo','Porky Pie','Brie','Eggs Benedict','Pig Newton','Herd Boss','Roost Rider','Ham Slam','Milkshake','Wingman','Rashers','Buttermilk','Feathers','Truffle','Buttercup','Colonel Corn','Bristle','Maverick','Sunny Side','Pancetta','Cowboy','Yolkster','Snuffles']
const {sin,cos,hypot,abs,min,max,atan2,random,PI}=Math
export const clamp=(v,a,b)=>max(a,min(b,v))
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>atan2(b.x-a.x,a.z-b.z)
export const wrap=a=>atan2(sin(a),cos(a))
export function inside(o,x,z,p=0){return abs(x-o.x)<o.w/2+p&&abs(z-o.z)<o.d/2+p}
// First intersection of a horizontal ray and a rectangular obstacle.
export function ray(o,x,z,u,v,limit){
 let a=(o.x-o.w/2-x)/(u||1e-9),b=(o.z-o.d/2-z)/(v||1e-9),d=a+o.w/(u||1e-9),e=b+o.d/(v||1e-9)
 let start=max(0,min(a,d),min(b,e))
 return start<limit&&start<min(max(a,d),max(b,e))?start:limit
}
export class Match{
 constructor(kind,sound){
  this.sound=sound;this.t=0;this.alive=COUNT;this.zone=RADIUS;this.storm=stormInfo(0);this.nextDrop=45;this.spawnTime=0
  this.props=[];this.pin=null;this.loot=[];this.actors=[];this.shots=[];this.fx=[];this.labels=[]
  this.cells=new Map()
  for(let o of makeIsland())this.addProp(o)
  this.cars=fleet(this)
  let spawn=Math.floor(random()*4)*PI/2
  const rotate=(x,z)=>rotation(x,z,spawn)
  for(let i=0;i<COUNT;i++){
   let [x,z]=rotate(0,188)
   if(i===1)[x,z]=rotate(1.5,154)
   if(i>1)({x,z}=this.freeSpot(229,36))
   let k=i?i%3:kind,hp=i?118:k===2?165:130
   this.actors.push({x,z,y:0,vy:0,id:i,name:i?rivals[i-1]:names[k],kind:k,hp,max:hp,yaw:i?atan2(-x,z):spawn,boost:0,walk:0,phase:0,cd:3+random()*3,think:0,dir:1,flash:0,respawns:i?2:3,kills:0,protection:0,rest:0})
  }
  this.me=this.actors[0];Object.assign(this.me,fresh(),{cd:0,human:true})
  this.drop(...rotate(.35,180),4);this.drop(...rotate(-.4,173),7)
  this.drop(...rotate(.5,167),5);this.drop(...rotate(0,143),6);this.drop(...rotate(-1,136),8)
  this.drop(...rotate(-1.4,162),0);this.drop(...rotate(1.5,151),2)
  for(let i=0;i<280;i++){
   let a=random()*PI*2,r=6+Math.sqrt(random())*236,x=sin(a)*r,z=cos(a)*r
   if(!this.block(x,z,1)&&this.loot.every(l=>hypot(x-l.x,z-l.z)>4))this.drop(x,z,[0,1,2,4,5,6,7,8,0,2][i%10])
  }
 }
 get kills(){return this.me.kills}
 get hay(){return this.me.hay}
 get ammo(){return this.me.mags[this.me.gun]}
 get reload(){return this.me.reload}
 get note(){return this.me.note}
 get until(){return this.me.until}
 get hit(){return this.me.hit}
 get hurt(){return this.me.hurt}
 get from(){return this.me.from}
 cue(a,type){if(a===this.me)this.sound(type)}
 switchGun(slot,a=this.me){
  if(a.car)return
  if(equip(a,slot)){this.cue(a,'select');this.say(guns[a.gun].name.toUpperCase(),.8,a)}
  else if(slot===-1)this.say('RUN OVER A WEAPON TO COLLECT IT',1.2,a)
 }
 freeSpot(zone,separation){
  let best,score=-1
  for(let i=0;i<100;i++){
   const r=Math.sqrt(random())*zone,a=random()*PI*2,x=r*sin(a),z=r*cos(a)
   if(this.block(x,z,1.1))continue
   let d=Infinity
   for(let b of this.actors)if(b.hp>0)d=min(d,(b.x-x)**2+(b.z-z)**2)
   if(d>score){best={x,z};score=d}
   if(d>separation*separation)break
  }
  return best||{x:0,z:0}
 }
 addProp(o){
  this.props.push(o)
  for(let x=Math.floor((o.x-o.w/2-1.5)/16);x<=Math.floor((o.x+o.w/2+1.5)/16);x++)
  for(let z=Math.floor((o.z-o.d/2-1.5)/16);z<=Math.floor((o.z+o.d/2+1.5)/16);z++){
   let key=x*128+z;if(!this.cells.has(key))this.cells.set(key,[])
   this.cells.get(key).push(o)
  }
 }
 around(x,z){return this.cells.get(Math.floor(x/16)*128+Math.floor(z/16))||[]}
 drop(x,z,type){this.loot.push({x,z,type,ground:height(x,z)});this.revision=(this.revision||0)+1}
 block(x,z,p,y=0){return this.around(x,z).find(o=>!o.gone&&o.h>y&&inside(o,x,z,p))}
 trace(a,u,v,d,targetY){
  let start=height(a.x,a.z)+1.25+a.y,slope=(targetY-start)/d
  let prop=null,limit=d
  for(let s=0;s<limit+1.25;s+=1.2){
   let x=a.x+s*u,z=a.z+s*v
   if(s>0&&s<limit&&height(x,z)>start+s*slope){limit=s;prop=null;break}
   for(let o of this.around(x,z)){
    if(o.gone)continue
    let r=ray(o,a.x,a.z,u,v,limit)
    if(r<limit&&o.ground+o.h>start+r*slope){limit=r;prop=o}
   }
  }
  return {limit,prop,slope,start}
 }
 clear(a,b){
  let x=b.x-a.x,z=b.z-a.z,d=hypot(x,z)||.001
  return this.trace(a,x/d,z/d,d,height(b.x,b.z)+1.25+b.y).limit>=d
 }
 say(msg,d=1.55,a=this.me){a.note=msg;a.until=this.t+d}
 // Find a walkable destination near a tap, including taps on a roof.
 mark(x,z,threshold=5){
  if(this.pin&&hypot(this.pin.x-x,this.pin.z-z)<threshold){this.pin=null;return}
  for(let r=0;r<=14;r++){
   for(let j=0;j<(r?24:1);j++){
    let a=PI*j/12,px=x+r*sin(a),pz=z+r*cos(a)
    if(hypot(px,pz)<RADIUS-1&&!this.block(px,pz,.65)){
     this.pin={x:px,z:pz};return
    }
   }
  }
 }
 build(a=this.me){
  if(a.air||a.car)return
  if(!a.hay)return this.say('Collect a blue hay pack',1.55,a)
  let across=abs(cos(a.yaw))> .707,x=a.x+sin(a.yaw)*2.6,z=a.z-cos(a.yaw)*2.6,w=across?4.6:.95,d=across?.95:4.6
  if(this.cars.some(c=>abs(c.x-x)<w/2+2.1&&abs(c.z-z)<d/2+2.1)||this.props.some(o=>abs(o.x-x)<(o.w+w)/2&&abs(o.z-z)<(o.d+d)/2)||this.actors.some(b=>b.hp>0&&inside({x,z,w,d},b.x,b.z,.44)))return this.say('No room for a wall',.9,a)
  this.addProp({type:'wall',x,z,w,d,h:2.55,hp:150,seed:1,ground:height(x,z)});a.hay--;this.cue(a,'build');this.burst(x,1,z,'#ffbe29',12)
 }
 burst(x,y,z,col,n){
  for(let i=0;i<n;i++)this.fx.push({x,y,z,u:random()*6-3,v:random()*5,w:random()*6-3,col,life:.2+random()*.36})
 }
 hurtActor(a,n,attacker){
  if(a.hp<=0)return
  if(a.protection>0&&attacker)return
  this.damage(a,n,attacker)
  if(a.hp>0)return
  releaseCar(this,a);a.hp=0
  if(attacker)attacker.kills++
  const back=a.respawns>0&&this.t<420
  if(!back)this.alive--
  this.burst(a.x,1,a.z,'#ffffff',17);this.burst(a.x,1.2,a.z,'#ffbd25',16)
  if(this.lock===a)this.lock=null
  if(!a.id&&!back){this.end=attacker?'Eliminated by '+attacker.name:'Caught in the storm';return}
  this.drop(a.x,a.z,random()>.45?0:1)
  if(back){
   a.respawns--
   let loc=this.freeSpot(this.zone*.91,35)
   Object.assign(a,loc,{hp:a.max,protection:4,cd:a.id?2:0,foe:null,rest:0,think:0,goal:null,vy:0,y:0,boost:0,yaw:atan2(-loc.x,loc.z)})
   if(!a.id){this.lock=null;this.say('BACK IN ACTION  •  '+a.respawns+' REBOOTS LEFT',3);a.mags[a.gun]=guns[a.gun].mag;a.reload=0;a.hay=max(2,a.hay);a.hurt=0;a.boots=0}
  }
  if(attacker===this.me){
   this.sound('kill');this.say((back?'KNOCKED OUT  ':'ELIMINATED  ')+a.name.toUpperCase())
   this.me.hp=min(this.me.max,this.me.hp+15)
  }
  if(this.alive===1&&this.me.hp>0){this.end='Last animal standing';this.win=true}
 }
 damage(a,n,attacker){
  let absorbed=attacker?min(a.shield||0,n):0
  if(absorbed)a.shield-=absorbed
  a.hp-=n-absorbed;a.flash=.15;a.rest=0
  if(!a.human&&attacker){
   a.think=0;a.dir*=-1;a.avoid=0
  }
  if(a.human){a.hurt=.42;a.from=attacker?angle(a,attacker):null;this.cue(a,'hurt')}
  if(attacker?.human){
   attacker.hit=.18;this.cue(attacker,'hit')
   this.labels.push({owner:attacker.id,x:a.x,z:a.z,y:2.2+a.y,text:String(n),life:.62})
  }
 }
 target(a=this.me){
  let best=null,score=10
  for(let b of this.actors){
   if(b.air||b===a||b.hp<=0||b.protection>0)continue
   let d=gap(a,b),da=abs(wrap(angle(a,b)-a.yaw)),s=da+.002*d
   if(d<guns[a.gun].range-1&&da<.078+1.1/(d+1)&&s<score&&this.clear(a,b)){best=b;score=s}
  }
  return best
 }
 fire(a,b){
  let gun=guns[a.gun||0]
  for(let offset of a.gun===2?[0,-.058,.058]:[0])this.pellet(a,b,offset,gun)
  if(a.human){
   a.cd=gun.delay*(a.kind===0?.74:1)*(a.boost>0?.72:1)
   this.cue(a,'fire')
   if(--a.mags[a.gun]<=0)a.reload=1.25
  }else{
   // Two shots then a visible break for the player to duck or return fire.
   a.followUp=!a.followUp;a.cd=a.followUp?.26:.93+random()*.45
   if(gap(a,this.me)<26)this.sound('bot')
  }
 }
 pellet(a,b,offset,gun){
  let mine=a.human,boost=a.boost>0,d=b?gap(a,b):54
  let dir=(b?angle(a,b):a.yaw)+offset
  if(!mine)dir+=(random()-.5)*(.076+.88/max(3,d))
  let u=sin(dir),v=-cos(dir),hit=null
  let {limit,prop,start,slope}=this.trace(a,u,v,mine?gun.range:47,b?height(a.x,a.z)+1.25+a.y+(height(b.x,b.z)+b.y-height(a.x,a.z)-a.y)*(mine?gun.range:47)/max(.01,d):height(a.x,a.z)+a.y+1.25)
  for(let q of this.actors){
   if(q.air||q===a||q.hp<=0||(!mine&&q.y>1.1))continue
   const x=q.x-a.x,z=q.z-a.z,t=x*u+z*v
   if(t>0&&t<limit&&abs(x*v-z*u)<.62&&abs(start+t*slope-height(q.x,q.z)-q.y-1.2)<1.1){hit=q;limit=t;prop=null}
  }
  let x=a.x+limit*u,z=a.z+limit*v,y=start+slope*limit-height(x,z)
  // Transform the actual barrel tip using the shooter's pose, not the assisted aim angle.
  let sn=sin(a.yaw),cs=cos(a.yaw),reach=min(1.28,limit*.85)
  let mx=a.x+cs*.4+sn*reach,mz=a.z+sn*.4-cs*reach
  let my=height(a.x,a.z)+1.32+a.y-height(mx,mz)+.05*abs(sin(a.phase))*a.walk
  a.kick=.105
  this.shots.push({x:mx,z:mz,y:my,tx:x,tz:z,ty:y,life:.095,owner:a.id,mine:a===this.me,boost,gun:a.gun||0})
  if(hit||prop)this.burst(x,y,z,hit?'#fff270':'#ffb335',5)
  let damage=mine?Math.round(gun.damage*(boost?1.45:1)):(hit===this.me?11:7)
  if(hit)this.hurtActor(hit,damage,a)
  if(prop?.type==='wall'&&(prop.hp-=damage)<=0){prop.gone=true;this.props.splice(this.props.indexOf(prop),1);this.burst(x,y,z,'#fec831',24)}
 }
 move(a,u,v,dt){
  let x=a.x,z=a.z
  if(!this.block(x+u*dt,z,.44,a.y))a.x+=u*dt
  if(!this.block(a.x,z+v*dt,.44,a.y))a.z+=v*dt
  let d=hypot(a.x,a.z)
  if(d>RADIUS-1){a.x*=(RADIUS-1)/d;a.z*=(RADIUS-1)/d}
  let delta=hypot(a.x-x,a.z-z)
  a.walk=min(1,delta/(dt*2));a.phase+=delta*2.45
  return delta
 }
 bot(a,dt){
  a.think-=dt
  if(a.think<=0||a.foe?.hp===0){
   a.think=.18+random()*.23
   let nearest=44*44;a.foe=null
   for(let b of this.actors){
    if(b.air||a===b||b.hp<=0||b.protection>0)continue
    let d=(a.x-b.x)**2+(a.z-b.z)**2
    if(d<nearest&&this.clear(a,b)){a.foe=b;nearest=d}
   }
   if(random()<.25)a.dir*=-1
   if(!a.goal||a.until<this.t||gap(a,a.goal)<4||hypot(a.goal.x,a.goal.z)>this.zone-3){
    let t=random()*2*PI,r=20+random()*58,x=a.x+r*sin(t),z=a.z+r*cos(t),f=min(1,(this.zone-1)*(.69+random()*.27)/max(1,hypot(x,z)))
    a.goal={x:x*f,z:z*f};a.until=this.t+18+random()*16
   }
  }
  let b=a.foe,dist=b?gap(a,b):999,engaged=dist<45&&b.hp>0&&!b.air&&b.protection<=0
  let ang=angle(a,engaged?b:a.goal)
  a.yaw=ang
  if(engaged&&a.cd<=0&&this.t>5){
   if(this.clear(a,b))this.fire(a,b)
   else{a.think=0;a.followUp=false}
  }
  let outside=hypot(a.x,a.z)>this.zone-min(11,this.zone*.2)
  if(outside)ang=atan2(-a.x,a.z)
  else if(engaged)ang+=a.dir*(dist<8||a.hp<35?2.05:dist<22?1.3:.43)
  let speed=outside?6.5:engaged?4.15:3.15
  if(a.avoid>0){a.avoid-=dt;ang=a.detour}
  if(this.move(a,sin(ang)*speed,-cos(ang)*speed,dt)<dt*.25){
   a.detour=ang+a.dir*(1.37+random()*.37);a.avoid=.54+random()*.85
  }
 }
 step(dt,input){
  if(this.end)return
  this.t=min(LIMIT,this.t+dt);this.storm=stormInfo(this.t);this.zone=this.storm.zone
  if(this.t>=LIMIT){
   const rank=this.actors.filter(a=>a.hp>0).sort((a,b)=>b.kills-a.kills||b.hp-a.hp||hypot(a.x,a.z)-hypot(b.x,b.z))
   this.place=rank.indexOf(this.me)+1;this.win=this.place===1;this.end='Time up • KOs, health, then centre';return
  }
  if(this.t>=420&&this.t-dt<420)this.say('FINAL LIFE  •  NO MORE REBOOTS',4)
  if(this.t>=this.nextDrop){
   this.nextDrop+=45
   let point=this.freeSpot(this.zone*.8,10)
   this.drop(point.x,point.z,3);this.supply=this.loot.at(-1)
   this.say('GOLD SUPPLY DROP  •  CHECK THE MAP',3)
  }
  let p=this.me;if(!p.air)this.drive(p,dt,input)
  for(let a of this.actors){
   if(a.hp<=0)continue
   if(a.air){flight(this,a,dt,a===p?input:{});continue}
   a.protection=max(0,a.protection-dt);a.rest+=dt
   if(a.rest>8&&a.hp<a.max&&hypot(a.x,a.z)<this.zone)a.hp=min(a.max,a.hp+dt*(a.id?1.2:4))
   a.kick=max(0,(a.kick||0)-dt);a.cd-=dt;a.boost=max(0,a.boost-dt);a.flash-=dt
   if(!a.id){
    this.lock=a.car?null:this.target()
    if(!a.car&&input.fire&&a.cd<=0&&this.ammo)this.fire(a,this.lock)
   }else this.bot(a,dt)
   if(this.end)break
   if(hypot(a.x,a.z)>this.zone&&this.t>(a.tick||0)){a.tick=this.t+1;this.hurtActor(a,this.zone<20?18:this.zone<90?9:5,null)}
   if(this.end)break
  }
  if(this.end)return
  if(!p.air)this.pickup(p)
  this.effects(dt)
 }
 drive(p,dt,input){
  p.hurt-=dt;p.hit-=dt;p.boots=max(0,p.boots-dt)
  if(p.reload>0&&(p.reload-=dt)<=0){p.mags[p.gun]=guns[p.gun].mag;this.cue(p,'load')}
  if(motoring(this,p,dt,input)){
   if(this.me===p&&this.pin&&gap(p,this.pin)<3)this.pin=null
   return
  }
  p.yaw+=input.turn*dt*2.45
  if(input.jump&&p.vy===0){p.vy=8.65;this.cue(p,'jump')}
  let floor=0
  for(let o of this.around(p.x,p.z))if(!o.gone&&o.h<=p.y&&inside(o,p.x,p.z,.44))floor=max(floor,o.h)
  p.vy-=20*dt;p.y=max(floor,p.y+dt*p.vy);if(p.y===floor)p.vy=0
  let speed=(p.boots>0?1.4:1)*(p.kind===1?8.9:7.1)/max(1,hypot(input.right,input.forward)),u=sin(p.yaw),v=cos(p.yaw)
  this.move(p,(v*input.right+u*input.forward)*speed,(u*input.right-v*input.forward)*speed,dt)
  if(this.me===p&&this.pin&&gap(p,this.pin)<3){this.pin=null;this.say('WAYPOINT REACHED')}
 }
 pickup(p){
  if(p.car)return
  this.loot=this.loot.filter(l=>{
   if(gap(p,l)>1.7||!this.clear(p,{x:l.x,z:l.z,y:-.5}))return true
   const msg=collect(p,l.type)
   if(!msg)return true
   if(l===this.supply)this.supply=null
   this.revision++;this.cue(p,'pickup');this.say(msg,1.5,p)
   return false
  })
 }
 effects(dt){
  for(let f of this.fx){f.x+=dt*f.u;f.z+=dt*f.w;f.y+=dt*f.v;f.v-=dt*12}
  for(let l of this.labels)l.y+=dt*1.9
  for(let arr of ['shots','fx','labels'])this[arr]=this[arr].filter(q=>(q.life-=dt)>0)
 }
}
