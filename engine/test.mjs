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
