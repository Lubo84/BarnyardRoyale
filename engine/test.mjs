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
