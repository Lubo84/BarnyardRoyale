import {nearCar} from './cars.js'
import {board} from './flight.js'
import {Room,roomCode,codeOK} from './rooms.js?v=320'
import {guns} from './kit.js'
import {notes} from './notes.js?v=320'
import {ready,prepare,warm,setQuality} from './render.js?v=320'
import {clock} from './match.js?v=320'
import {Match,names,perks} from './match.js?v=320'
import {setup,resize,draw,atlas,mapTap} from './world.js?v=320'
const $=id=>document.getElementById(id)
let match,mode='home',agent=0,wins=0,sound=true,audio,keys={},last,fire=false,stick=null,look=null,moveX=0,moveY=0,tap=false,jump=false
let ride=false,fireId=null,room=null,build=false,slot=null,kitKey=""
let touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('touch',touch)
let quality='auto'
try{quality=localStorage.getItem('barn-quality')||quality}catch{}
if(!['auto','fast','high'].includes(quality))quality='auto'
setQuality(quality)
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
function resetControls(){ride=build=false;slot=null;fireId=null;fire=jump=tap=false;keys={};look=stick=null;moveX=moveY=0;$('stick').firstElementChild.style.transform='';$('stick').style.cssText=''}
function state(next){
 mode=next;resetControls()
 $('boarding').hidden=next!=='boarding'
 $('home').hidden=!['home','guide','friends','waiting','error'].includes(next)
 $('tools').hidden=next!=='home'&&next!=='paused'&&next!=='end'
 $('playfield').hidden=next!=='running'
 $('modal').hidden=['running','home','map','boarding'].includes(next);$('back').hidden=next!=='map'
 if(next!=='running'&&document.pointerLockElement)document.exitPointerLock()
}
function qualityPicker(){
 const bar=document.createElement('fieldset')
 bar.id='quality';bar.innerHTML='<legend>GRAPHICS</legend>'
 for(const [id,name] of [['auto','AUTO'],['fast','FAST'],['high','HIGH']]){
  const b=document.createElement('button')
  b.textContent=name;b.setAttribute('aria-pressed',id===quality)
  b.onclick=()=>{
   quality=id;setQuality(id)
   try{localStorage.setItem('barn-quality',id)}catch{}
   for(const child of bar.querySelectorAll('button'))child.setAttribute('aria-pressed',child===b)
   fx('select')
  }
  bar.append(b)
 }
 return bar
}
function menu(tag,heading,content,primary,go,secondary,back){
 $('primary').disabled=false;$('notes')?.remove();$('modal').querySelector('article').scrollTop=0
 $('eyebrow').textContent=tag;$('heading').textContent=heading;$('info').innerHTML=content
 if(mode==='paused'||mode==='guide')$('info').prepend(qualityPicker())
 $('primary').textContent=primary;$('primary').onclick=go;$('secondary').textContent=secondary;$('secondary').onclick=back
 if((mode==='paused'&&!match.online)||mode==='end'){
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
function leave(){room?.close();room=null}
function lobby(){leave();match=null;state('home');refresh()}
function online(code=''){
 leave();match=null;state('friends')
 menu('2–4 PLAYERS  •  NO BOTS','FRIENDS','<p>First to 7 KOs at Tommy’s Ranch. Choose an agent.</p><button class="guide" id="roomAgent"></button><input id="joinCode" aria-label="Room code" autocomplete="off" autocapitalize="characters" maxlength="16" placeholder="Enter a friend’s room code"><button class="guide" id="join">JOIN ROOM</button><p id="reason" class="error" role="status"></p><small>Share only with friends you trust. Direct connections can reveal your IP address. Keep the host tab open.</small>','CREATE ROOM',()=>connect(''),'BACK',lobby)
 const showAgent=()=>{$('roomAgent').textContent='‹   '+names[agent].toUpperCase()+'   ›  CHANGE AGENT'}
 showAgent()
 $('roomAgent').onclick=()=>{cards[(agent+1)%cards.length].click();showAgent()}
 $('joinCode').value=code
 $('join').onclick=()=>{
  let v=roomCode($('joinCode').value)
  if(!codeOK(v)){$('reason').textContent='Enter the 10 characters shown by your host.';return}
  connect(v)
 }
 $('joinCode').onkeydown=e=>{if(e.code==='Enter')$('join').click()}
}
function connect(code){
 unlock();state('waiting')
 menu('FRIENDS','CONNECTING','Setting up the room…','PLEASE WAIT',()=>{},'CANCEL',lobby)
 $('primary').disabled=true
 const session=room=new Room(agent,code,{
  fx,finish,
  progress(text){
   if(room===session&&!session.id&&!session.match)$('info').textContent=text
  },
  play(m){
   match=m;prepare(match);resume();last=performance.now()
  },
  error(reason){
   if(room!==session)return
   leave();match=null;state('error')
   menu('FRIENDS','ROOM CLOSED',reason,'TRY AGAIN',()=>online(code),'BACK',lobby)
  },
  list(kinds){
   if(room!==session)return
   const list=kinds.map((kind,i)=>'<div><b>P'+(i+1)+'  '+names[kind].toUpperCase()+'</b>'+(i===session.id?'YOU ':'')+(i===0?'HOST':'READY')+'</div>').join('')
   let msg=session.host?'Share this code or send the invite link.':'Waiting for the host to start…'
   menu('FIRST TO 7 KOs','THE HAYLOFT','<small>'+msg+'</small><p class="roomCode">'+session.code.slice(0,5)+' '+session.code.slice(5)+'</p>'+(session.host?'<button class="guide" id="invite">COPY INVITE LINK</button>':'')+list+'<p>Keep this tab open. The match stays live while the menu or map is open.</p>',session.host?(kinds.length>1?'START MATCH':'WAITING FOR FRIENDS'):'READY',()=>session.start(),'LEAVE ROOM',lobby)
   $('primary').disabled=!session.host||kinds.length<2
   if(session.host)$('invite').onclick=async()=>{
    const link=location.origin+location.pathname+'?v=320#room='+session.code
    try{await navigator.clipboard.writeText(link);if($('invite'))$('invite').textContent='LINK COPIED!'}
    catch{if($('invite'))$('invite').textContent='SHARE THE CODE ABOVE'}
   }
  }
 })
 ready.then(()=>{if(room===session){prepare(new Match(agent,()=>{}));session.open()}}).catch(()=>session.fail('Game could not load. Please refresh.'))
}
$('friends').onclick=()=>online()
function invitation(){
 const code=roomCode(new URLSearchParams(location.hash.slice(1)).get('room')||'')
 if(mode==='home'&&codeOK(code)){
  history.replaceState(null,'',location.pathname+location.search)
  online(code)
 }
}
window.addEventListener('hashchange',invitation)
invitation()
function controls(){
 return (touch?'<div><b>Move</b>Left thumb</div><div><b>Aim</b>Swipe on the right</div><div><b>Fire</b>Hold the crosshair button</div><div><b>Jump / Build</b>Arrow / Hay</div><div><b>Weapons</b>Tap SWAP</div><div><b>Map</b>Tap the radar</div><div><b>Utes</b>Tap Drive or Exit</div>':'<div><b>Move</b>W A S D</div><div><b>Aim</b>Mouse or ← →</div><div><b>Fire</b>Hold click or F</div><div><b>Jump / Build</b>Space / Q</div><div><b>Weapons</b>E or 1–4</div><div><b>Menu</b>P or Esc</div><div><b>Map</b>M</div><div><b>Drive / Exit</b>V near a ute</div>')
}
$('guide').onclick=()=>{state('guide');menu('SOLO   /   40 AGENTS','HOW TO PLAY','Jump from the Crop Hopper with Space or tap SKYDIVE. Press again for your chute. Steer to loot and run over it to equip.'+controls()+'<p>Peas fire fast. Pumpkins fire a close spread. Carrots reach far. Milk adds a shield and boots boost speed.</p><p>Find utes at P on the map. The storm starts closing after 35 seconds. Stay inside the circle. Reboots end after 7 minutes. At 10 minutes, KOs win, then health and distance to centre.</p>','PLAY SOLO',start,'BACK',lobby)}
function lock(){
 if(!touch&&!document.pointerLockElement&&$('playfield').requestPointerLock)try{$('playfield').requestPointerLock()?.catch(()=>{})}catch{}
}
function resume(){
 unlock();state('running');last=performance.now();if(match.me.air!==1)lock();redraw()
}
// Prepare the deterministic island while the player picks a suit.
ready.then(()=>{requestAnimationFrame(()=>setTimeout(warm,0))}).catch(loadError)
function loadError(){
 state('home');$('start').textContent='RETRY LOAD';$('start').onclick=()=>location.reload()
}
function start(){
 if(mode==='boarding')return
 unlock();leave();match=null;state('boarding')
 // Paint the launch feedback before any cold-start work.
 ready.then(()=>requestAnimationFrame(()=>setTimeout(()=>{
  if(mode!=='boarding')return
  try{
   match=new Match(agent,fx);board(match);prepare(match);resume();last=performance.now();fx('select')
  }catch(err){console.error(err);loadError()}
 },0))).catch(loadError)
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
 state('paused');menu('TOMMY’S BARNYARD ROYALE',match.online?'MATCH LIVE':'PAUSED','<p class="tip">'+(match.me.air===1?'Jump when you spot a good landing.':match.me.air?'Steer towards glowing loot.':'Walk over a weapon to equip it.')+'</p>'+(match.online?'<p>The game continues. '+(room.host?'Leaving ends the room for everyone.':'Return to avoid getting tagged!')+'</p>':''),'RESUME',resume,match.online&&room.host?'END ROOM':'LEAVE MATCH',lobby)
}
function finish(){
 if(mode==='end')return
 state('end');if(match.win){wins++;try{localStorage.setItem('barn-wins',wins)}catch{}refresh()}
 fx(match.win?'win':'loss')
 menu(match.end.toUpperCase(),match.win?'VICTORY!':'PLACED #'+(match.place||match.alive+1),'<div><b>Agent</b>'+names[agent]+'</div><div><b>Eliminations</b>'+match.kills+'</div><div><b>Time survived</b>'+clock(Math.floor(match.t))+'</div>',match.online?'NEW ROOM':'PLAY AGAIN',match.online?()=>online():start,'CHANGE AGENT',lobby)
}
$('start').onclick=start;$('pause').onclick=pause
// Focus changes are common with mobile browser chrome, notifications and
// embedded views. Release held input, but only a deliberate action opens Pause.
function interrupt(){
 if(!match)return
 resetControls();last=performance.now()
}
document.addEventListener('visibilitychange',interrupt)
window.addEventListener('blur',interrupt)
window.addEventListener('pageshow',interrupt)
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&mode==='running')interrupt()
})
window.onkeydown=e=>{
 if(mode==='boarding')return
 if(mode==='paused'&&e.code==='Space'&&!e.repeat&&!e.target.closest?.('button')){e.preventDefault();resume();return}
 if(mode==='notes'){if(e.code==='Escape')$('secondary').click();return}
 if(mode==='friends'||mode==='waiting'||mode==='error'){if(e.code==='Escape')lobby();return}
 if(e.repeat)return
 if(mode==='map'&&['KeyM','Escape','KeyP'].includes(e.code)){resume();return}
 if(e.code==='KeyM'){showMap();return}
 if(e.code==='Escape'||e.code==='KeyP'){
  if(mode==='running')pause();else if(mode==='paused')resume();else if(mode==='guide')lobby()
  return
 }
 if(mode!=='running')return
 e.preventDefault();keys[e.code]=true
 if(e.code==='KeyV')ride=true
 if(e.code==='KeyQ')build=true
 if(e.code==='KeyE')slot=-1
 if(/^Digit[1-4]$/.test(e.code))slot=Number(e.code[5])-1
 if(e.code==='Space'){jump=true;if(match.me.air===1)lock()}
}
window.onkeyup=e=>{keys[e.code]=false}
document.oncontextmenu=e=>{if(mode!=='notes')e.preventDefault()}
document.addEventListener('mousemove',e=>{
 if(mode==='running'&&!touch&&!match.me.car&&document.pointerLockElement&&Math.abs(e.movementX)<350)match.me.yaw+=e.movementX*.00375
})
const field=$('playfield')
field.addEventListener('pointerdown',e=>{
 if(mode!=='running'||e.target.closest('#pause,#map'))return
 if(e.pointerType==='touch'&&!touch){touch=true;document.body.classList.add('touch')}
 e.preventDefault()
 if(!document.pointerLockElement&&e.pointerType==='touch')field.setPointerCapture(e.pointerId)
 if(e.target.closest('#vehicle')){ride=true;return}
 if(e.target.closest('#drop')){jump=true;lock();return}
 if(!touch&&!document.pointerLockElement)lock()
 if(e.target.closest('#switch')){slot=-1;return}
 if(e.target.closest('#wall')){build=true;return}
 if(e.target.closest('#leap')){jump=true;return}
 if(touch&&e.clientX<innerWidth*.43&&!stick){
  stick={x:e.clientX,y:e.clientY,id:e.pointerId}
  $('stick').style.left=e.clientX-58+'px';$('stick').style.top=e.clientY-58+'px'
 }else{
  if(!touch||e.target.closest('#blast')){fire=true;tap=true;fireId=e.pointerId}
  if(match.me.air===1&&!touch){jump=true;return}
  look={x:e.clientX,id:e.pointerId}
 }
})
field.addEventListener('pointermove',e=>{
 if(mode!=='running'||document.pointerLockElement)return
 if(e.pointerId===stick?.id){
  let x=e.clientX-stick.x,y=e.clientY-stick.y,d=Math.max(38,Math.hypot(x,y))
  moveX=x/d;moveY=-y/d
  $('stick').firstElementChild.style.transform='translate('+moveX*37+'px,'+(-moveY*37)+'px)'
 }else if(!match.me.car&&look?.id===e.pointerId){
  match.me.yaw+=(e.clientX-look.x)*(touch?.008:.005);look.x=e.clientX
 }
})
function release(e){
 if(e.pointerId===stick?.id){stick=null;moveX=moveY=0;$('stick').style.cssText='';$('stick').firstElementChild.style.transform=''}
 if(e.pointerId===look?.id)look=null
 if(e.pointerId===fireId||e.pointerType==='mouse'){fire=false;fireId=null}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
function redraw(){
 draw(match,mode!=='map')
 const a=match.me,key=[a.gun,...a.mags.map(n=>n>=0),a.air,a.car,touch].join(',')
 $('vehicle').hidden=!a.car&&!nearCar(match,a)
 if(key!==kitKey){
  kitKey=key
  field.classList.toggle('driving',!!a.car)
  $('vehicle').textContent=(touch?'':'V  •  ')+(a.car?'EXIT UTE':'DRIVE UTE')
  field.classList.toggle('air',!!a.air);field.classList.toggle('ride',a.air===1)
  $('drop').setAttribute('aria-label',a.air===1?'Skydive':'Open chute')
  $('drop').hidden=a.air===3
  $('drop').innerHTML=(touch?'':'<kbd>SPACE</kbd>')+(a.air===1?'SKYDIVE':'OPEN CHUTE')
  if(!a.air&&match.landedAt==null)match.landedAt=match.t
  $('switch').innerHTML='<span>'+(touch?'SWAP':'E  SWAP')+'</span>'+guns.map((g,i)=>'<b class="'+(i===a.gun?'on':'')+'" style="'+(a.mags[i]<0?'':i===a.gun?'background:'+g.color:'color:'+g.color)+'" title="'+g.name+'">'+(a.mags[i]<0?'–':(touch?'':(i+1)+' ')+g.name.split(' ')[0].toUpperCase())+'</b>').join('')
 }
 if($('qty').textContent!==String(match.hay))$('qty').textContent=match.hay}
window.addEventListener('resize',()=>{resize();if(match){redraw();if(mode==='map')atlas(match)}})
// Use monotonic time for the match, independent of when the display repaints.
// Slow displays get extra simulation ticks without drawing additional frames.
function advance(t,paint){
 if(mode!=='running'&&!(match?.online&&['paused','map'].includes(mode)))return
 if(document.hidden&&!match.online)return
 const elapsed=t-last
 if(elapsed<=0||(!paint&&elapsed<45))return
 last=t
 // Never replay a suspended browser's entire backlog of inputs and attacks.
 let dt=elapsed>1200 ? .05 : Math.min(elapsed/1000,.9)
 const k=name=>keys[name]?1:0
 const input={ride,right:moveX+k('KeyD')-k('KeyA'),forward:moveY+k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown'),turn:k('ArrowRight')-k('ArrowLeft'),jump,build,slot,fire:!!(fire||tap||keys.KeyF)}
 ride=build=false;slot=null;jump=tap=false
 if(match.online){
  room.tick(dt,input)
  if(!paint)return
  if(mode==='running')redraw()
  else if(mode==='map'&&t-(room.mapTime||0)>200){redraw();atlas(match);room.mapTime=t}
  return
 }
 if(!match.me.air){
  if(input.build)match.build()
  if(input.slot!=null)match.switchGun(input.slot)
 }
 while(dt>0&&!match.end){let h=Math.min(1/30,dt);match.step(h,input);input.ride=input.jump=false;dt-=h}
 jump=tap=false
 if(paint||match.end)redraw()
 if(match.end)finish()
}
function frame(){
 requestAnimationFrame(frame)
 advance(performance.now(),true)
}
setInterval(()=>{if(mode==='running'||match?.online)advance(performance.now(),false)},40)
requestAnimationFrame(frame)
