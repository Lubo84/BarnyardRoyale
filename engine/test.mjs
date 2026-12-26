import assert from 'node:assert/strict'
import {Match,COUNT,LIMIT,stormInfo,clock} from '../docs/match.js'
import {RADIUS,places} from '../docs/island.js'
const idle={jump:false,turn:0,fire:false,right:0,forward:0}
const newGame=k=>new Match(k,()=>{})
assert.equal(clock(LIMIT),'10:00')
assert.equal(places.length,9)
assert.equal(RADIUS,250)
assert.equal(COUNT,40)
for(let t=1;t<=600;t++)assert.ok(stormInfo(t).zone<=stormInfo(t-1).zone)
for(let i=0;i<16;i++){
 let m=newGame(i%3)
 assert.equal(m.actors.length,40)
 assert.ok(m.actors.every(a=>a.name&&!m.block(a.x,a.z,.44)))
 m.t=599.99
 if(i%2)m.me.kills=12
 else m.actors[4].kills=4
 m.step(.02,idle)
 assert.equal(m.t,600)
 assert.equal(m.win,!!(i%2))
 assert.equal(m.place,i%2?1:2)
}
let m=newGame(2)
m.t=419
m.hurtActor(m.me,400,null)
assert.equal(m.me.respawns,2)
assert.equal(m.alive,40)
m.t=420
m.hurtActor(m.me,400,null)
assert.equal(m.alive,39)
assert.ok(m.end)
m=newGame(1)
m.t=420
for(let a of m.actors.slice(1))m.hurtActor(a,400,m.me)
assert.ok(m.win&&m.alive===1)
console.log('Passed spawn, timer, tiebreak, storm, reboot and victory checks')

m=newGame(0)
let barn=m.props.find(o=>o.type==='barn')
m.mark(barn.x,barn.z)
assert.ok(m.pin&&!m.block(m.pin.x,m.pin.z,.44))
m.mark(m.pin.x,m.pin.z)
assert.equal(m.pin,null)
m.mark(m.me.x,m.me.z)
m.step(.02,idle)
assert.equal(m.pin,null)
assert.equal(m.note,'WAYPOINT REACHED')
m.fire(m.me,null)
const shot=m.shots.at(-1),{x,z,yaw}=m.me
const dx=shot.x-x,dz=shot.z-z
assert.ok(Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw)-.4)<1e-5)
assert.ok(Math.abs(dx*Math.sin(yaw)-dz*Math.cos(yaw)-1.28)<1e-5)
m.lock=m.actors[1]
m.hurtActor(m.lock,999,m.me)
assert.equal(m.lock,null)
assert.ok(m.actors[1].protection>0)
console.log('Passed waypoint, barrel alignment and target reset checks')

import {arches,height,rotation} from '../docs/island.js'
import {gateway} from '../docs/models.js'
assert.equal(arches.length,places.length)
for(const arch of arches){
 const mesh=gateway(arch)
 assert.ok(mesh.v.every(Number.isFinite))
 assert.ok(mesh.i.every(i=>i>=0&&i<mesh.v.length/9))
 for(const side of [-1,1]){
  const [dx,dz]=rotation(7*side,0,arch.yaw)
  assert.ok(m.props.some(o=>o.type==='tree'&&Math.hypot(o.x-arch.x-dx,o.z-arch.z-dz)<.01))
 }
 for(let i=-5;i<=5;i+=.1){
  const [dx,dz]=rotation(i,0,arch.yaw)
  const h=height(arch.x+dx,arch.z+dz)
  assert.ok(arch.ground+4.08-h>3.85)
 }
}
console.log('Passed all nine entrance mesh, support and clearance checks')

import {Arena,controls} from '../docs/arena.js'
import {board} from '../docs/flight.js'
import {guns} from '../docs/kit.js'
for(let n=0;n<4;n++){
 let solo=newGame(n%3)
 solo.me.yaw=n*Math.PI/2;board(solo)
 assert.equal(solo.me.air,1)
 solo.step(.02,{...idle,jump:true})
 assert.equal(solo.me.air,2)
 if(n%2)solo.step(.02,{...idle,jump:true})
 let glided=false
 for(let j=0;j<400&&solo.me.air;j++){
  solo.step(.033,{...idle,forward:1});glided||=solo.me.air===3
 }
 assert.ok(glided&&!solo.me.air&&!solo.block(solo.me.x,solo.me.z,.44))
}
m=newGame(1)
for(const i of [4,5,6,7,8])m.drop(m.me.x,m.me.z,i)
m.pickup(m.me)
assert.equal(m.me.gun,3)
assert.deepEqual(m.me.mags,guns.map(g=>g.mag))
assert.equal(m.me.boots,16)
m.hurtActor(m.me,37,m.actors[1])
assert.equal(m.me.shield,13)
assert.equal(m.me.hp,m.me.max)
m.switchGun(2);m.fire(m.me,null)
assert.equal(m.shots.length,3)
assert.equal(m.ammo,5)
m.switchGun(-1);assert.equal(m.ammo,5)
m.switchGun(2);assert.equal(m.ammo,5)
assert.equal(controls({right:100,slot:10}).right,1)
assert.equal(controls({right:100,slot:10}).slot,null)
for(let count=2;count<=4;count++){
 const kinds=[0,1,2,0].slice(0,count),arena=new Arena(kinds,0,()=>{}),guest=new Arena(kinds,1,()=>{})
 const inputs=kinds.map(()=>({...idle}))
 for(let n=0;n<600;n++){
  inputs.forEach((v,i)=>v.jump=n===60*i)
  arena.step(1/30,inputs)
 }
 assert.equal(arena.actors.length,count)
 assert.ok(arena.actors.every(p=>!p.air&&p.human))
 const x=arena.actors[1]
 arena.drop(x.x,x.z,6);arena.pickup(x)
 arena.build(x)
 guest.receive(JSON.parse(JSON.stringify(arena.frame(true))))
 assert.equal(guest.me.gun,3);assert.equal(guest.loot.length,arena.loot.length)
 assert.equal(guest.props.length,arena.props.length)
 for(let n=0;n<7;n++){
  arena.me.protection=0
  arena.hurtActor(arena.me,400,x)
 }
 guest.receive(JSON.parse(JSON.stringify(arena.frame(false))))
 assert.ok(guest.win&&!arena.win)
 assert.equal(guest.kills,7)
}
console.log('Passed drops, landing, weapon slots, shields and 2–4 player arena sync')

// A slow frame must release movement but still process a guest's quick tap once.
const {Room,codeOK,roomCode}=await import('../docs/rooms.js')
const host=new Room(0,'',{})
assert.ok(codeOK(roomCode(host.code.toLowerCase())))
host.match=new Arena([0,1],0,()=>{})
host.links=[{seat:1,stamp:performance.now()-600,open:false}]
host.inputs[1]={...idle,forward:1,jump:true}
host.tick(.08,{...idle})
assert.equal(host.match.actors[1].air,2)
assert.equal(host.inputs[1].forward,0)
assert.equal(host.inputs[1].jump,false)
host.tick(.04,{...idle})
assert.equal(host.match.actors[1].air,2)
console.log('Passed room code and delayed guest tap checks')

import {nearCar,blocked} from '../docs/cars.js'
assert.equal(stormInfo(35).zone,RADIUS)
assert.ok(stormInfo(36).moving)
assert.equal(stormInfo(238).zone,120)
assert.equal(stormInfo(577).zone,2)
{
 const m=newGame(0),bot=m.actors[1]
 assert.equal(bot.max,118)
 m.fire(bot,m.me);assert.equal(bot.cd,.26)
 m.fire(bot,m.me);assert.ok(bot.cd>=.93)
 assert.equal(m.cars.length,24)
 for(const c of m.cars)assert.ok(!blocked(m,c.x,c.z,c.yaw))
 const p=m.me,c=m.cars[3],go={...idle,forward:1},ride={...idle,ride:true}
 Object.assign(p,{x:0,z:c.z,air:2})
 assert.equal(nearCar(m,p),undefined)
 p.air=0
 assert.equal(nearCar(m,p),c)
 m.drive(p,1/30,ride)
 assert.equal(c.driver,p.id)
 assert.equal(p.car,c.id)
 m.drop(p.x,p.z,7);m.pickup(p);m.build(p)
 assert.equal(p.shield,0);assert.equal(p.hay,3)
 for(let n=0;n<49;n++)m.drive(p,1/30,go)
 assert.equal(c.speed,24);assert.ok(c.z<c.bayZ-20)
 m.addProp({x:c.x,z:c.z-5,w:5,d:1,h:3,type:'wall'})
 for(let n=0;n<20;n++)m.drive(p,1/30,go)
 assert.equal(c.speed,0);assert.ok(!blocked(m,c.x,c.z,c.yaw))
 const z=c.z
 for(let n=0;n<16;n++)m.drive(p,1/30,{...idle,forward:-1,right:.25})
 assert.ok(c.z>z&&c.speed<0&&c.yaw<0)
 m.drive(p,1/30,ride)
 assert.ok(!p.car&&!m.block(p.x,p.z,.5));assert.equal(c.driver,-1)
 m.drive(p,1/30,ride);assert.equal(p.car,c.id)
 m.hurtActor(p,999,null);assert.ok(!p.car&&p.hp>0);assert.equal(c.driver,-1)
}
{
 const game=new Arena([0,1],0,()=>{}),peer=new Arena([0,1],1,()=>{})
 const car=game.cars[0],both={...idle,ride:true,fire:true}
 assert.equal(game.cars.length,4)
 for(const p of game.actors)Object.assign(p,{x:0,z:car.z,y:0,air:0})
 game.step(1/30,[both,both])
 assert.equal(car.driver,0);assert.ok(!game.actors[1].car)
 assert.equal(game.ammo,24)
 game.step(1/30,[{...idle,ride:true},{...idle,ride:true}])
 for(let n=0;n<25;n++)game.step(1/30,[idle,{...idle,forward:1,right:.2}])
 peer.receive(JSON.parse(JSON.stringify(game.frame(true))))
 assert.equal(peer.me.car,car.id);assert.equal(peer.me.yaw,car.yaw)
 assert.equal(peer.me.z,car.z);assert.ok(peer.cars[0].speed>10)
 game.hurtActor(game.actors[1],999,null)
 peer.receive(JSON.parse(JSON.stringify(game.frame(false))))
 assert.ok(!peer.me.car);assert.equal(peer.cars[0].driver,-1)
}
console.log('Passed faster storm, bot bursts, driving, collision, seat ownership and reboot checks')
