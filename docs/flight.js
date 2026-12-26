import {height,rotation} from './island.js'

export function route(m){
 const span=m.online?42:209,speed=m.online?10:20
 return {span,speed,remaining:Math.max(0,span*2/speed-m.t)}
}
export function board(m){
 const {span}=route(m)
 m.course=m.online?0:m.me.yaw
 for(const a of m.actors){
  if(!a.human){
   // Rivals descend over their own landing sites.
   a.air=3;a.y=22+Math.random()*24;continue
  }
  const [x,z]=rotation(0,span,m.course)
  Object.assign(a,{x,z,y:46-height(x,z),yaw:m.course,air:1,vy:0})
 }
}
export function flight(m,a,dt,input){
 const path=route(m)
 if(a.air===1){
  const [x,z]=rotation(0,path.span-m.t*path.speed,m.course)
  Object.assign(a,{x,z,y:46-height(x,z)+.32*Math.sin(m.t*2),yaw:m.course})
  if(!input.jump&&path.remaining>0)return
  a.air=2;a.vy=-3;a.yaw=m.course+(m.online?(a.id-(m.actors.length-1)/2)*.55:0)
  m.cue(a,'jump');return
 }
 if(a.air===2&&(input.jump||a.y<15)){
  a.air=3;m.cue(a,'load')
 }
 const glide=a.air===3
 a.vy=glide?Math.min(-4.8,a.vy+dt*38):Math.max(-19,a.vy-dt*14)
 let altitude=height(a.x,a.z)+a.y+dt*a.vy
 if(a.human){
  a.yaw+=input.turn*dt*2.45
  const f=input.forward,r=input.right,scale=(glide?12:16)/Math.max(1,Math.hypot(f,r))
  let u=Math.sin(a.yaw),v=Math.cos(a.yaw)
  let x=a.x+(f*u+r*v)*scale*dt,z=a.z+(r*u-f*v)*scale*dt
  let k=Math.max(1,Math.hypot(x,z)/(m.online?62:246))
  a.x=x/k;a.z=z/k
 }
 a.y=altitude-height(a.x,a.z)
 if(a.y>0)return
 // Push a roof landing to the nearest open piece of ground.
 if(m.block(a.x,a.z,.53)){
  search:for(let r=.5;r<20;r+=.5)for(let i=0;i<32;i++){
   let x=a.x+r*Math.sin(i*Math.PI/16),z=a.z+r*Math.cos(i*Math.PI/16)
   if(Math.hypot(x,z)<(m.online?65:249)&&!m.block(x,z,.53)){a.x=x;a.z=z;break search}
  }
 }
 Object.assign(a,{air:0,y:0,vy:0,protection:2,walk:0})
 if(a.human){m.cue(a,'build');m.say('LANDED  •  RUN OVER LOOT',1.8,a)}
}
