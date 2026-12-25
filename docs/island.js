export const RADIUS=250
const {sin,cos,hypot,PI,abs,max,min,floor}=Math
export function height(x,z){
 return 3.75*sin(x*.029)*cos(z*.03)+2.55*sin(z*.052+x*.012)+1.32*cos(x*.065+z*.035)+1.6*sin(x*.044-z*.049)
}
export const places=[
 [0,0,"Tommy’s Ranch",2],[0,150,'Honey Hill',0],[150,0,'Copper Creek',1],[0,-150,'Frost Mill',3],[-150,0,'Apple Acres',4],
 [111,111,'Pumpkin Park',1],[-111,111,'Buttercup Bay',0],[111,-111,'Whistle Woods',3],[-111,-111,'Jam Junction',4]
]
export function nearest(x,z){let closest,d=Infinity;for(let p of places){let h=(p[0]-x)**2+(p[1]-z)**2;if(h<d){d=h;closest=p}}return closest}
export function rotation(x,z,a){return [x*cos(a)-z*sin(a),x*sin(a)+z*cos(a)]}
export const seedRandom=(seed)=>()=>((seed=seed*16807%2147483647)/2147483647)
export function makeIsland(){
 let props=[],rnd=seedRandom(3811)
 function room(x,z,r){return props.every(o=>abs(o.x-x)>o.w/2+r||abs(o.z-z)>o.d/2+r)}
 function add(type,x,z,w,d,h,theme=0){props.push({type,x,z,w,d,h,theme,seed:props.length,ground:height(x,z)})}
 for(let [cx,cz,name,t] of places){
  const a=cx===0&&cz===0?0:Math.round(Math.atan2(-cx,cz)/(PI/2))*PI/2
  function put(type,x,z,w,d,h){let [px,pz]=rotation(x,z,a);if(abs(sin(a))>.5&&type==='fence')[d,w]=[w,d];add(type,cx+px,cz+pz,w,d,h,t)}
  put('barn',-13,10,13,11,6.3);put('silo',-23,6,5.6,5.6,12)
  put('barn',15,-16,13,11,6.3);put('mill',12,7,1.8,1.8,12)
  if(t===2||t===3){put('silo',24,-13,5.6,5.6,13);put('silo',24,-21,5.6,5.6,13)}
  put('truck',-11,-9,3.7,6,3)
  put('tank',-24,-21,5,5,11)
  put('hay',7,21,3.5,2,1.65);put('hay',10,19,3.5,2,2.8);put('hay',-7,-22,3.5,2,1.65)
  put('hay',-8,26,3.5,2,1.65);put('hay',19,1,3.5,2,1.65)
  for(let s of [-1,1]){
   put('fence',s*14,17,12,.38,1.1);put('fence',s*13,-26,10,.38,1.1)
   put('tree',s*12,25,1.1,1.1,8);put('tree',s*16,30,1.3,1.3,10);put('tree',s*7,14,1,1,6)
   put('tree',s*24,21,1.2,1.2,9);put('tree',s*26,24,1,1,7)
   put('tree',s*10,-31,1.3,1.3,9)
  }
 }
 for(let i=0;i<1340;i++){
  let x=rnd()*490-245,z=rnd()*490-245,r=hypot(x,z)
  if(r>249||min(abs(x),abs(z))<5||abs(r-150)<4||!room(x,z,4))continue
  let t=nearest(x,z)[3],v=rnd()
  if(v<.63)add('tree',x,z,1,1,5+rnd()*5,t)
  else if(v<.86)add('rock',x,z,3.3,3.2,1.7+rnd()*1.9,t)
  else add('hay',x,z,3.5,2,1.65,t)
 }
 return props
}

// Festival arches span the two existing trees at each district entrance.
// Their clearance exceeds the highest normal jump, so the lanes stay open.
export const arches=places.map(([x,z,name,t],id)=>{
 const yaw=x===0&&z===0?0:Math.round(Math.atan2(-x,z)/(PI/2))*PI/2
 const [dx,dz]=rotation(0,14,yaw)
 const [rx,rz]=rotation(7,0,yaw)
 x+=dx;z+=dz
 const left=height(x-rx,z-rz),right=height(x+rx,z+rz)
 return {x,z,yaw,id,t,ground:Math.max(left,right,height(x,z)),left,right}
})
