// PeerJS only brokers the connection. Inputs go to the host, who owns every hit,
// pickup, wall and score. No names, accounts, chat or microphone permissions.
import {releaseCar} from './cars.js'
import {Arena,controls} from './arena.js?v=320'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>alphabet[b%32]).join('')
const valid=n=>Number.isInteger(n)&&n>=0&&n<3
export const roomCode=s=>s.trim().toUpperCase().replace(/[ -]/g,'')
export const codeOK=s=>s.length===10&&[...s].every(c=>alphabet.includes(c))
const send=(c,d)=>{if(c.open)c.send(d)}
const prefix='barnyard32-'
export class Room{
 constructor(kind,code,ui){
  this.ui=ui;this.host=!code;this.code=code||randomCode(10);this.kind=kind
  this.links=[];this.inputs=[];this.last=performance.now();this.next=0
  this.seats=[kind];this.id=0;this.revision=-1
 }
 async open(){
  try{
   await import('./vendor/peerjs.min.js')
   if(this.closed)return
   // Keep PeerJS's standard ICE routes and also try TCP on its TURN relays.
   const options={secure:true},defaults=window.peerjs.util.defaultConfig
   if(!options.config){
    const iceServers=defaults.iceServers.map(s=>{
     const urls=[s.urls].flat()
     return {...s,urls:[...urls,...urls.filter(u=>u.startsWith('turn:')&&!u.includes('?')).map(u=>u+'?transport=tcp')]}
    })
    options.config={...defaults,iceServers}
   }
   const peer=this.peer=new window.Peer(this.host?prefix+this.code:prefix+randomCode(22),options)
   this.timeout=setTimeout(()=>this.fail(this.found?'Found the host, but the game connection timed out. Keep both games visible. Try switching one player between Wi-Fi and mobile data.':'Connection timed out. Check the room code and ask the host to keep the game open.'),25000)
   peer.on('error',err=>{
    if(this.closed)return
    if(this.host&&this.available&&['peer-unavailable','webrtc'].includes(err.type))return
    if(this.match&&err.type==='network')return
    this.fail(err.type==='peer-unavailable'?'Room not found. Check the code and ask the host to keep the game open.':'Room service unavailable. Try another network or play solo.')
   })
   peer.on('open',()=>{
    if(this.closed)return
    if(this.host){
     this.available=true;clearTimeout(this.timeout);this.list()
    }else{
     const c=peer.connect(prefix+this.code,{reliable:true,serialization:'json',metadata:{v:3,kind:this.kind}})
     this.links=[c]
     this.ui.progress('Looking for the host…')
     c.on('iceStateChanged',state=>{
      if(state==='checking'||state==='connected'||state==='completed'){
       this.found=true
       this.ui.progress(state==='checking'?'Found the host. Connecting the two games…':'Joining the Hayloft…')
      }
     })
     c.on('open',()=>{this.last=performance.now()})
     c.on('data',d=>{try{this.receive(d)}catch{this.fail('The game versions do not match. Refresh both games.')}})
     c.on('error',()=>this.fail('Could not reach the host. Try another network.'))
     c.on('close',()=>this.fail('The host closed the room.'))
    }
   })
   peer.on('connection',c=>{
    if(!this.host||c.metadata?.v!==3||!valid(c.metadata?.kind)){c.close();return}
    c.on('open',()=>{
     if(this.closed||this.match||this.links.length>=3){
      send(c,{type:'full'});setTimeout(()=>c.close(),300);return
     }
     c.stamp=performance.now();this.links.push(c);this.list()
    })
    c.on('data',d=>{
     if(!this.match||this.closed||!this.links.includes(c)||d?.type!=='input')return
     let input=controls(d),old=this.inputs[c.seat]
     input.serial=d.serial
     input.pressed=old?.pressed||input.fire&&!old?.fire
     if(old){input.ride||=old.ride;input.jump||=old.jump;input.build||=old.build;input.slot??=old.slot}
     this.inputs[c.seat]=input;c.stamp=performance.now()
    })
    c.on('close',()=>this.remove(c));c.on('error',()=>this.remove(c))
   })
  }catch{this.fail('Unable to load online play. Please refresh or play solo.')}
 }
 list(){
  this.seats=[this.kind,...this.links.map(c=>c.metadata.kind)]
  this.links.forEach((c,i)=>{c.seat=i+1;send(c,{type:'room',kinds:this.seats,id:c.seat})})
  this.ui.list(this.seats)
 }
 remove(c){
  if(this.closed||!this.links.includes(c))return
  this.links=this.links.filter(l=>l!==c)
  if(!this.match){this.list();return}
  const a=this.match.actors[c.seat]
  releaseCar(this.match,a);a.hp=0;this.match.alive--
  if(!this.links.length)this.fail('Your friends left the round. Create another room to play again.')
  else this.match.say(a.name.toUpperCase()+' LEFT',2)
 }
 start(){
  if(!this.host||!this.links.length||this.match)return
  this.match=new Arena(this.seats,0,this.ui.fx)
  for(let c of this.links){c.stamp=performance.now();send(c,{type:'start'})}
  this.ui.play(this.match)
 }
 receive(d){
  if(this.closed)return
  this.last=performance.now()
  if(d.type==='full')return this.fail('That room is full or already playing. Ask for a new code.')
  if(d.type==='room'&&!this.match){
   if(d.kinds.length>4||!d.kinds.every(valid)||!Number.isInteger(d.id)||d.id<1||d.id>=d.kinds.length)throw Error()
   this.seats=d.kinds;this.id=d.id;clearTimeout(this.timeout);this.ui.list(this.seats)
  }else if(d.type==='start'&&!this.match&&this.id){
   this.match=new Arena(this.seats,this.id,this.ui.fx)
   this.ui.play(this.match)
  }else if(d.type==='frame'&&this.match){
   this.match.receive(d.world)
   if(this.match.end)this.ui.finish()
  }
 }
 tick(dt,input){
  const m=this.match,now=performance.now()
  if(!m||m.end||this.closed)return
  if(!this.host){
   if(now-this.last>14000)return this.fail('Lost contact with the host. Ask them to keep the game open.')
   if(m.me.air!==1&&!m.me.car)m.me.yaw+=input.turn*dt*2.45
   if(now>=this.next||input.ride||input.jump||input.build||input.slot!=null||input.fire!==this.firing){
    send(this.links[0],{...input,right:m.me.car?input.right+input.turn:input.right,type:'input',fire:!!input.fire,yaw:m.me.yaw,serial:m.me.serial})
    this.next=now+30;this.firing=input.fire
   }
   return
  }
  this.inputs[0]=input
  for(let c of this.links){
   if(now-c.stamp>18000){this.remove(c);c.close()}
   else if(now-c.stamp>450){
    // Stop held controls when updates stall, but keep a tap until its first simulation step.
    const i=this.inputs[c.seat]
    if(i&&(i.ride||i.pressed||i.jump||i.build||i.slot!=null)&&now-c.stamp<1800){
     i.forward=i.right=0;i.fire=false
    }else this.inputs[c.seat]=null
   }
  }
  if(this.closed)return
  while(dt>0&&!m.end){
   let step=Math.min(dt,1/30);m.step(step,this.inputs);dt-=step
   for(let i of this.inputs)if(i){i.ride=i.pressed=i.jump=i.build=false;i.slot=null}
  }
  if(now>=this.next||m.end){
   const world=m.frame(this.revision!==m.revision)
   for(const c of this.links)send(c,{type:'frame',world})
   this.next=now+45;this.revision=m.revision;m.events=[]
   if(m.end)this.ui.finish()
  }
 }
 fail(reason){
  if(this.closed||this.match?.end)return
  this.close();this.ui.error(reason)
 }
 close(){
  this.closed=true;clearTimeout(this.timeout)
  for(let c of this.links)c.close()
  this.peer?.destroy()
 }
}
