import {notes} from './notes.js'
import {ready,prepare} from './render.js'
import {clock} from './match.js'
import {Match,names,perks} from './match.js'
import {setup,resize,draw,atlas,mapTap} from './world.js'
const $=id=>document.getElementById(id)
let match,mode='home',agent=0,wins=0,sound=true,audio,keys={},last,fire=false,stick=null,look=null,moveX=0,moveY=0,tap=false,jump=false
let fireId=null
let touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('touch',touch)
setup($('game'));resize()
try{wins=Number(localStorage.getItem('barn-wins'))||0;sound=localStorage.getItem('barn-sound')!=='0'}catch{}
function refresh(){
 $('wins').textContent=wins+' WIN'+(wins===1?'':'S')
 $('sound').setAttribute('aria-pressed',sound)
 $('sound').querySelector('use').setAttribute('href',sound?'#volume':'#muted')
}
refresh()
function unlock(){
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}
}
function fx(type){
 if(!sound||!audio)return
 const [from,to,dur,gain,wave]=({fire:[330,49,.14,.135,'triangle'],bot:[140,43,.1,.036,'triangle'],hit:[850,520,.065,.07,'square'],hurt:[128,52,.18,.1,'sawtooth'],jump:[190,490,.19,.06],load:[440,710,.1,.09],pickup:[460,1290,.26,.08],build:[155,35,.25,.18,'triangle'],kill:[510,1500,.28,.1,'triangle'],select:[420,750,.095,.055],win:[290,1560,.7,.1,'triangle'],loss:[300,49,.65,.11,'triangle']})[type]
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type=wave||'sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur)
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+dur+.01)
}
$('sound').onclick=()=>{unlock();sound=!sound;try{localStorage.setItem('barn-sound',sound?'1':'0')}catch{}refresh();fx('select')}
$('expand').hidden=!document.fullscreenEnabled
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('expand').hidden=true}}
const cards=[...document.querySelectorAll('.cards button')]
cards.forEach((b,i)=>{
 b.insertAdjacentHTML('beforeend','<svg><use href="#check"/></svg>')
 b.title=names[i]+' • '+perks[i]
 b.onclick=()=>{agent=i;unlock();fx('select');cards.forEach((n,j)=>n.setAttribute('aria-pressed',i===j));document.querySelector('.label').textContent=names[i].toUpperCase()+'  •  '+perks[i].toUpperCase()}
})
function resetControls(){fireId=null;fire=jump=tap=false;keys={};look=stick=null;moveX=moveY=0;$('stick').firstElementChild.style.transform='';$('stick').style.cssText=''}
function state(next){
 mode=next;resetControls()
 $('home').hidden=next!=='home'&&next!=='guide'
 $('tools').hidden=next!=='home'&&next!=='paused'&&next!=='end'
 $('playfield').hidden=next!=='running'
 $('modal').hidden=['running','home','map'].includes(next);$('back').hidden=next!=='map'
 if(next!=='running'&&document.pointerLockElement)document.exitPointerLock()
}
function menu(tag,heading,content,primary,go,secondary,back){
 $('notes')?.remove()
 $('eyebrow').textContent=tag;$('heading').textContent=heading;$('info').innerHTML=content
 $('primary').textContent=primary;$('primary').onclick=go;$('secondary').textContent=secondary;$('secondary').onclick=back
 if(mode==='paused'||mode==='end'){
  const button=document.createElement('button')
  button.className='guide';button.id='notes';button.textContent='PLAYTEST NOTES'
  button.onclick=()=>{
   const before=mode
   const result=before==='end'?heading:'IN PROGRESS'
   const summary=[names[match.me.kind],result,match.kills+' KOs',clock(Math.floor(match.t))].join(' • ')
   state('notes');button.remove()
   notes(summary,()=>{state(before);menu(tag,heading,content,primary,go,secondary,back)})
  }
  $('secondary').after(button)
 }
}
function lobby(){state('home');refresh()}
function controls(){
 return (touch?'<div><b>Move</b>Left thumb</div><div><b>Aim</b>Swipe on the right</div><div><b>Fire</b>Hold the crosshair button</div><div><b>Jump / Build</b>Arrow / Hay buttons</div><div><b>Map</b>Tap the radar</div>':'<div><b>Move</b>W A S D</div><div><b>Aim</b>Mouse or ← →</div><div><b>Fire</b>Hold click or F</div><div><b>Jump / Build</b>Space / Q</div><div><b>Pause</b>P or Esc</div><div><b>Map</b>M</div>')
}
$('guide').onclick=()=>{state('guide');menu('SOLO   /   40 AGENTS','HOW TO PLAY','Outlast 39 bots in 10 minutes. Stay in the circle. Three reboots are available until the last 3 minutes.'+controls()+'<p>Gold crates refill health, super corn and hay. Select a destination on the map to set a waypoint. At time up, KOs win. Health and distance to the centre break ties.</p>','PLAY SOLO',start,'BACK',lobby)}
function lock(){
 if(!touch&&$('playfield').requestPointerLock)try{$('playfield').requestPointerLock()?.catch(()=>{})}catch{}
}
function resume(){
 unlock();state('running');last=performance.now();lock();redraw()
}
let loaded=false
ready.then(()=>{loaded=true}).catch(()=>{ $('start').textContent='RETRY LOAD';$('start').onclick=()=>location.reload() })
function start(){
 if(!loaded){$('start').textContent='LOADING…';ready.then(()=>{$('start').textContent='PLAY SOLO';start()});return}
 match=new Match(agent,fx);prepare(match);resume();last=performance.now();fx('select')
}
$('game').addEventListener('click',e=>{
 if(mode!=='map'||!mapTap(match,e.clientX,e.clientY))return
 fx('select');redraw();atlas(match)
})
function showMap(){
 if(mode!=='running')return
 state('map');redraw();atlas(match)
}
$('map').onclick=showMap;$('back').onclick=resume
function pause(){
 if(mode!=='running')return
 state('paused');menu('BARNYARD ROYALE','PAUSED',controls(),'RESUME',resume,'LEAVE MATCH',lobby)
}
function finish(){
 state('end');if(match.win){wins++;try{localStorage.setItem('barn-wins',wins)}catch{}refresh()}
 fx(match.win?'win':'loss')
 menu(match.end.toUpperCase(),match.win?'VICTORY!':'PLACED #'+(match.place||match.alive+1),'<div><b>Agent</b>'+names[agent]+'</div><div><b>Eliminations</b>'+match.kills+'</div><div><b>Time survived</b>'+clock(Math.floor(match.t))+'</div>','PLAY AGAIN',start,'CHANGE AGENT',lobby)
}
$('start').onclick=start;$('pause').onclick=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='running')pause()})
window.onkeydown=e=>{
 if(mode==='notes'){if(e.code==='Escape')$('secondary').click();return}
 if(e.repeat)return
 if(mode==='map'&&['KeyM','Escape','KeyP'].includes(e.code)){resume();return}
 if(e.code==='KeyM'){showMap();return}
 if(e.code==='Escape'||e.code==='KeyP'){
  if(mode==='running')pause();else if(mode==='paused')resume();else if(mode==='guide')lobby()
  return
 }
 if(mode!=='running')return
 e.preventDefault();keys[e.code]=true
 if(e.code==='KeyQ')match.build()
 if(e.code==='Space')jump=true
}
window.onkeyup=e=>{keys[e.code]=false}
document.oncontextmenu=e=>{if(mode!=='notes')e.preventDefault()}
document.addEventListener('mousemove',e=>{
 if(mode==='running'&&!touch&&document.pointerLockElement&&Math.abs(e.movementX)<350)match.me.yaw+=e.movementX*.00375
})
const field=$('playfield')
field.addEventListener('pointerdown',e=>{
 if(mode!=='running'||e.target.closest('#pause,#map'))return
 if(e.pointerType==='touch'&&!touch){touch=true;document.body.classList.add('touch')}
 e.preventDefault()
 if(!document.pointerLockElement)field.setPointerCapture(e.pointerId)
 if(e.target.closest('#wall')){match.build();return}
 if(e.target.closest('#leap')){jump=true;return}
 if(touch&&e.clientX<innerWidth*.43&&!stick){
  stick={x:e.clientX,y:e.clientY,id:e.pointerId}
  $('stick').style.left=e.clientX-58+'px';$('stick').style.top=e.clientY-58+'px'
 }else{
  if(!touch||e.target.closest('#blast')){fire=true;tap=true;fireId=e.pointerId}
  look={x:e.clientX,id:e.pointerId}
 }
})
field.addEventListener('pointermove',e=>{
 if(mode!=='running'||document.pointerLockElement)return
 if(e.pointerId===stick?.id){
  let x=e.clientX-stick.x,y=e.clientY-stick.y,d=Math.max(38,Math.hypot(x,y))
  moveX=x/d;moveY=-y/d
  $('stick').firstElementChild.style.transform='translate('+moveX*37+'px,'+(-moveY*37)+'px)'
 }else if(look?.id===e.pointerId){
  match.me.yaw+=(e.clientX-look.x)*(touch?.008:.005);look.x=e.clientX
 }
})
function release(e){
 if(e.pointerId===stick?.id){stick=null;moveX=moveY=0;$('stick').style.cssText='';$('stick').firstElementChild.style.transform=''}
 if(e.pointerId===look?.id)look=null
 if(e.pointerId===fireId||e.pointerType==='mouse'){fire=false;fireId=null}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
function redraw(){draw(match,mode!=='map');if($('qty').textContent!==String(match.hay))$('qty').textContent=match.hay}
window.addEventListener('resize',()=>{resize();if(match){redraw();if(mode==='map')atlas(match)}})
function frame(t){
 requestAnimationFrame(frame)
 if(mode!=='running')return
 let dt=Math.max(0,(t-last)*.001);last=Math.max(last,t)
 // Don't fast-forward through a suspended tab or lose a tap on a zero-time frame.
 if(dt>1.5){pause();return}
 if(!dt)return
 const k=name=>keys[name]?1:0
 const input={right:moveX+k('KeyD')-k('KeyA'),forward:moveY+k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown'),turn:k('ArrowRight')-k('ArrowLeft'),jump,fire:fire||tap||keys.KeyF}
 while(dt>0&&!match.end){let h=Math.min(1/30,dt);match.step(h,input);input.jump=false;dt-=h}
 jump=tap=false
 redraw();if(match.end)finish()
}
requestAnimationFrame(frame)
