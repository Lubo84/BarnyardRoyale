import {releaseCar} from './cars.js'
import {Match,names,LIMIT,clamp,wrap} from './match.js?v=320'
import {fresh,guns} from './kit.js'
import {board,flight} from './flight.js'

const idle={forward:0,right:0,turn:0}
const number=v=>Number.isFinite(v)?v:0
export function controls(d){
 return {right:clamp(number(d.right),-1,1),forward:clamp(number(d.forward),-1,1),
  yaw:wrap(number(d.yaw)),turn:0,ride:d.ride===true,fire:d.fire===true,jump:d.jump===true,build:d.build===true,
  slot:Number.isInteger(d.slot)&&d.slot>=-1&&d.slot<=3?d.slot:null}
}
export class Arena extends Match{
 constructor(kinds,seat,sound){
  super(kinds[seat],sound)
  this.online=true;this.alive=kinds.length;this.zone=68;this.loot=[];this.events=[]
  this.cars=this.cars.filter(c=>Math.hypot(c.x,c.z)<60).map((c,i)=>({...c,id:i+1}))
  this.actors=this.actors.slice(0,kinds.length)
  for(let a of this.actors){
   let kind=kinds[a.id],hp=kind===2?165:130
   Object.assign(a,fresh(),{kind,max:hp,hp,cd:0,human:true,serial:0,name:names[kind]+' '+(a.id+1)})
  }
  this.me=this.actors[seat]
  for(let j of [-1,1])for(let [i,type] of [4,7,5,8,6,2,1,0].entries()){
   this.drop(0,j*(38-i*5),type);this.drop(j*(38-i*5),0,type)
  }
  for(let i=0;i<48;i++){
   let a=i*2.4,r=20+i%5*9,x=r*Math.sin(a),z=r*Math.cos(a)
   if(!this.block(x,z,1))this.drop(x,z,i%9)
  }
  board(this)
 }
 cue(a,type){
  if(a===this.me)this.sound(type)
  this.events.push([a.id,type])
 }
 hurtActor(a,n,by){
  if(!a.hp||a.air||(a.protection>0&&by))return
  this.damage(a,n,by)
  if(a.hp>0)return
  releaseCar(this,a)
  this.burst(a.x,1,a.z,'#ffd22a',18)
  if(by){
   by.kills++;this.say('KNOCKED OUT  •  '+a.name.toUpperCase(),2,by);this.cue(by,'kill')
  }
  const loc=this.freeSpot(44,23)
  Object.assign(a,loc,{serial:a.serial+1,hp:a.max,protection:3,cd:.35,vy:0,y:0,shield:0,boots:0,boost:0,
   reload:0,yaw:Math.atan2(-loc.x,loc.z),hay:Math.max(2,a.hay),hurt:0})
  a.mags[a.gun]=guns[a.gun].mag
  this.say('REBOOTED  •  3s PROTECTION',2,a)
  if(by?.kills>=7)this.complete()
 }
 complete(){
  const rank=this.actors.filter(a=>a.hp>0).sort((a,b)=>b.kills-a.kills||b.hp-a.hp||Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))
  this.winner=rank[0].id;this.place=rank.indexOf(this.me)+1;this.win=this.winner===this.me.id
  this.end=rank[0].name+' wins with '+rank[0].kills+' KOs'
 }
 step(dt,inputs){
  if(this.end)return
  this.t=Math.min(LIMIT,this.t+dt)
  if(this.t===LIMIT)return this.complete()
  for(let a of this.actors){
   if(!a.hp)continue
   let input=inputs[a.id]||idle
   if(a.air===1||input.serial===a.serial){
    if(a.air!==1&&!a.car&&input.yaw!=null)a.yaw=input.yaw
   }
   if(a.air){flight(this,a,dt,input);continue}
   a.cd-=dt;a.rest+=dt;a.flash-=dt;a.boost=Math.max(0,a.boost-dt);a.protection=Math.max(0,a.protection-dt)
   a.kick=Math.max(0,(a.kick||0)-dt)
   if(a.rest>8)a.hp=Math.min(a.max,a.hp+4*dt)
   this.drive(a,dt,input)
   if(input.build)this.build(a)
   if(input.slot!=null)this.switchGun(input.slot,a)
   this.pickup(a)
   if(!a.car&&(input.fire||input.pressed)&&a.cd<=0&&a.mags[a.gun]>0){a.protection=0;this.fire(a,this.target(a))}
   if(this.end)return
   if(Math.hypot(a.x,a.z)>this.zone&&this.t>(a.tick||0)){a.tick=this.t+1;this.hurtActor(a,12,null)}
  }
  this.lock=this.me.car?null:this.target()
  if(this.t>this.nextDrop){
   this.nextDrop+=45
   let p=this.freeSpot(42,9)
   this.drop(p.x,p.z,3);this.supply=this.loot.at(-1)
  }
  this.effects(dt)
 }
 frame(includeLoot){
  return {t:this.t,cars:this.cars.map(c=>[c.x,c.z,c.yaw,c.speed,c.spin,c.driver]),actors:this.actors,shots:this.shots,labels:this.labels,events:this.events,
   walls:this.props.filter(o=>o.type==='wall'),loot:includeLoot?this.loot:undefined,done:!!this.end}
 }
 receive(d){
  if(!Array.isArray(d.actors)||d.actors.length!==this.actors.length||!Number.isFinite(d.t))throw Error('Invalid frame')
  if(!Array.isArray(d.cars)||d.cars.length!==this.cars.length)throw Error('Invalid fleet')
  for(const [i,row] of d.cars.entries()){
   if(!Array.isArray(row)||row.length!==6||!row.every(Number.isFinite))throw Error('Invalid car')
   const [x,z,yaw,speed,spin,driver]=row
   if(!Number.isInteger(driver)||driver< -1||driver>=this.actors.length)throw Error('Invalid driver')
   Object.assign(this.cars[i],{x,z,yaw,speed,spin,driver})
  }
  this.t=d.t
  for(const a of this.actors){
   const b=d.actors[a.id]
   if(!b||!Number.isInteger(b.gun)||!guns[b.gun]||!Array.isArray(b.mags)||b.mags.length!==4||!b.mags.every(Number.isFinite))throw Error('Invalid kit')
   const car=this.cars.find(c=>c.driver===a.id)?.id||0
   const reset=car||a.car||a.serial!==b.serial||a.air===1
   a.car=car
   for(const k of ['x','y','z','yaw','hp','shield','boots','boost','hay','flash','kick','protection','until','gun','reload','hit','hurt','kills','air','walk','phase','serial']){
    if(k==='yaw'&&a===this.me&&!reset)continue
    a[k]=number(b[k])
   }
   a.from=b.from==null?null:number(b.from);a.mags=b.mags
   a.note=typeof b.note==='string'?b.note.slice(0,60):''
  }
  this.alive=this.actors.filter(a=>a.hp>0).length
  if(d.loot){
   this.loot=d.loot.slice(0,140).filter(q=>Number.isInteger(q.type)&&q.type>=0&&q.type<=8&&[q.x,q.z,q.ground].every(Number.isFinite))
   this.supply=this.loot.findLast(q=>q.type===3)
  }
  if(d.walls.length!==this.wallCount||this.wallKey!==JSON.stringify(d.walls)){
   this.wallKey=JSON.stringify(d.walls);this.wallCount=d.walls.length
   this.props=this.props.filter(o=>o.type!=='wall')
   for(let [k,list] of this.cells)this.cells.set(k,list.filter(o=>o.type!=='wall'))
   for(const w of d.walls.slice(0,60)){
    if(![w.x,w.z,w.ground,w.w,w.d].every(Number.isFinite)||Math.abs(w.x)>260||Math.abs(w.z)>260||w.w>5||w.d>5)continue
    this.addProp({x:w.x,z:w.z,w:w.w,d:w.d,h:2.55,ground:w.ground,type:'wall',seed:1})
   }
  }
  this.shots=d.shots.slice(0,24).map(s=>({...s,mine:s.owner===this.me.id}))
  this.labels=d.labels.slice(0,40).filter(q=>q.owner===this.me.id)
  for(let [id,type] of d.events.slice(0,32))if(['jump','fire','hit','hurt','kill','load','pickup','select','build'].includes(type)){
   if(id===this.me.id)this.sound(type)
   else if(type==='fire')this.sound('bot')
  }
  this.lock=this.me.car?null:this.target()
  if(this.pin&&Math.hypot(this.me.x-this.pin.x,this.me.z-this.pin.z)<3)this.pin=null
  if(d.done)this.complete()
 }
}
