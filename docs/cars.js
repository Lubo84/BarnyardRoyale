// The atlas shows permanent parking bays. It never plots a driver's position.
const {cos,sin,abs,hypot,min,max,PI}=Math
const clamp=(n,a,b)=>max(a,min(b,n))
export function fleet(m){
 const cars=[]
 function park(x,z,yaw){
  for(const shift of [0,3,-3,6,-6,9,-9]){
   const X=x+sin(yaw)*shift,Z=z-cos(yaw)*shift
   if(blocked(m,X,Z,yaw))continue
   cars.push({id:cars.length+1,x:X,z:Z,bayX:X,bayZ:Z,yaw,speed:0,spin:0,driver:-1})
   return
  }
 }
 for(let k=0;k<4;k++){
  const a=k*PI/2
  for(const d of [40,99,162,204]){
   const lane=d===99||d===204?2.6:-2.6
   park(lane*cos(a)-d*sin(a),lane*sin(a)+d*cos(a),a)
  }
  for(const side of [-1,1]){
   const b=a+PI/4+.15*side
   park(-150*sin(b),150*cos(b),b+PI/2)
  }
 }
 return cars
}
// Sweep three points along the pickup, keeping the entire cab clear of walls.
export function blocked(m,x,z,yaw){
 if(x*x+z*z>247*247)return true
 const u=sin(yaw),v=cos(yaw)
 for(const d of [-1.14,0,1.14])if(m.block(x+u*d,z-v*d,1.04))return true
 return false
}
export function nearCar(m,a){
 if(a.air||a.car||a.y>.6||!a.hp)return
 let best,range=4.6
 for(const c of m.cars){
  if(c.driver>=0||abs(c.x-a.x)>range||abs(c.z-a.z)>range)continue
  const d=hypot(c.x-a.x,c.z-a.z)
  if(d<range&&m.clear(a,{x:c.x,z:c.z,y:0})){best=c;range=d}
 }
 return best
}
export function releaseCar(m,a){
 if(!a.car)return
 const c=m.cars[a.car-1]
 c.driver=-1;c.speed=0;a.car=0
}
function exit(m,a,c){
 const u=sin(c.yaw),v=cos(c.yaw)
 for(const [x,z] of [[1.9,0],[-1.9,0],[0,2.95],[0,-2.95],[2,1.6],[-2,1.6]]){
  const X=c.x+v*x-u*z,Z=c.z+u*x+v*z
  if(hypot(X,Z)>249||m.block(X,Z,.52)||!m.clear(a,{x:X,z:Z,y:0}))continue
  if(m.cars.some(b=>b!==c&&hypot(b.x-X,b.z-Z)<2.1))continue
  releaseCar(m,a);a.x=X;a.z=Z;if(m.online)a.serial++
  m.cue(a,'select');m.say('BACK ON FOOT',.8,a);return
 }
 m.say('MOVE TO OPEN GROUND',1.3,a)
}
export function motoring(m,a,dt,input){
 if(input.ride){
  if(a.car){exit(m,a,m.cars[a.car-1]);return true}
  const c=nearCar(m,a)
  if(c){
   c.driver=a.id
   Object.assign(a,{car:c.id,yaw:c.yaw,x:c.x,z:c.z,y:0,vy:0,walk:0,until:0})
   m.cue(a,'build')
  }else m.say('GET CLOSER TO A PICKUP',1,a)
 }
 if(!a.car)return false
 const c=m.cars[a.car-1],throttle=clamp(input.forward,-1,1)
 const steering=clamp(input.right+input.turn,-1,1)
 const target=throttle*(throttle<0?10:24)
 const accel=throttle*c.speed<0?37:throttle?17:21
 c.speed+=clamp(target-c.speed,-dt*accel,dt*accel)
 const yaw=c.yaw+steering*(c.speed<-.4?-1:1)*dt*(2.32-.035*abs(c.speed))
 if(!blocked(m,c.x,c.z,yaw))c.yaw=yaw
 const d=dt*c.speed,x=c.x+d*sin(c.yaw),z=c.z-d*cos(c.yaw)
 if(d&&(blocked(m,x,z,c.yaw)||m.cars.some(b=>b!==c&&hypot(b.x-x,b.z-z)<3.45))){
  if(abs(c.speed)>5){m.cue(a,'build');m.burst(c.x,.4,c.z,'#ffd164',8)}
  c.speed=0
 }else{
  c.x=x;c.z=z;c.spin=(c.spin-d/.45)%(2*PI)
 }
 a.x=c.x;a.z=c.z;a.yaw=c.yaw
 return true
}
