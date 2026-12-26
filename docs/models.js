import {seedRandom} from './island.js'
const {sin,cos,hypot,PI,max,min}=Math
const norm=([x,y,z])=>{let m=hypot(x,y,z)||1;return [x/m,y/m,z/m]}
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const tau=PI*2, cream=0xffefce,ink=0x16213b,iron=0x526389,wood=0x945233,gold=0xffbe23
const rgb=c=>[c>>16&255,c>>8&255,c&255]
export class Shape{
 constructor(){this.v=[];this.i=[]}
 point(p,n,color,shade=1){let j=this.v.length/9;this.v.push(...p,...n,...rgb(color).map(a=>a*shade));return j}
 quad(a,b,c,d,color,N=null){
  let n=N||norm(cross(sub(b,a),sub(c,a)))
  let j=this.point(a,n,color);this.point(b,n,color);this.point(c,n,color)
  this.i.push(j,j+1,j+2)
  if(d){this.point(d,n,color);this.i.push(j,j+2,j+3)}
 }
 box(x,y,z,w,h,d,col,ang=0){
  let cs=cos(ang),sn=sin(ang),p=[]
  for(let j=0;j<8;j++){
   let a=j&1?w/2:-w/2,b=j&2?h/2:-h/2
   p.push([x+a*cs-b*sn,y+a*sn+b*cs,z+(j&4?d:-d)/2])
  }
  for(let [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])this.quad(p[a],p[b],p[c],p[d],col)
 }
 ball(x,y,z,w,h,d,col,n=10,tilt=0,rough=0){
  let rows=Math.ceil(n*.66),k=this.v.length/9,cs=cos(tilt),sn=sin(tilt)
  for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){
   let b=PI*(i/rows-.5),t=tau*j/n,a=cos(b)*cos(t),f=sin(b),e=cos(b)*sin(t)
   let r=1+rough*sin(i*74+j*211)*cos(b)
   this.point([x+(a*w*cs-f*h*sn)*r,y+(a*w*sn+f*h*cs)*r,z+e*d*r],norm([a*cs/w-f*sn/h,a*sn/w+f*cs/h,e/d]),col,.93+.09*f)
   if(i===rows)continue
   let m=k+i*n+j,l=k+i*n+(j+1)%n
   if(i>0)this.i.push(m,m+n,l)
   if(i<rows-1)this.i.push(l,m+n,l+n)
  }
 }
 tube(A,B,r,R,col,n=9){
  let axis=norm(sub(B,A)),u=norm(cross(axis,Math.abs(axis[2])>.95?[1,0,0]:[0,0,1])),v=cross(axis,u),k=this.v.length/9
  for(let j=0;j<n;j++){
   let a=j*tau/n,N=u.map((q,i)=>q*cos(a)+v[i]*sin(a))
   this.point(A.map((q,i)=>q+N[i]*r),N,col,.88)
   this.point(B.map((q,i)=>q+N[i]*R),N,col)
   let m=k+j*2,l=k+(j+1)%n*2
   this.i.push(m,m+1,l,l,m+1,l+1)
   if(j>0&&j<n-1)this.i.push(k,m,l,k+1,m+1,l+1)
  }
 }
}
function farm(type,t,far){
 let s=new Shape(),box=s.box.bind(s),ball=s.ball.bind(s),tube=s.tube.bind(s)
 const paint=[0xd53b30,0xed9125,0x3079ac,0x2d8b8e,0xc5464c][t]
 if(type==='barn'){
  box(0,2.56,0,13,7.4,11,paint)
  for(let a of [-1,1]){
   let z=a*5.51
   s.quad([-6.5,6.2,z],[6.5,6.2,z],[0,10.25,z],null,paint,[0,0,a])
   box(a*3.45,8.27,0,8.18,.36,12.45,ink,-.545*a)
   if(far)continue
   for(let i=0;i<12;i++)box(a*3.45,8.41,i-5.5,8.25,.18,.09,iron,-.545*a)
   box(0,6.17,z,13.4,.33,.32,cream)
   for(let i=-6;i<=6;i++)box(i,2.75,z,.1,6.6,.1,0x9f5b3b)
   box(0,2,z*1.02,5.65,5.1,.19,0x662836)
   for(let d of [-1,1]){
    box(d*6.34,2.83,z,.38,7,.34,cream)
    box(d*3.42,8.14,a*6.21,8.24,.29,.2,cream,-.545*d)
    box(d*1.34,1.94,z*1.045,2.55,4.88,.13,0xaa3832)
    box(d*2.74,1.9,z*1.068,.2,5.34,.15,cream)
    box(0,2.26,z*1.07,6.7,.19,.18,cream,.65*d)
   }
   box(0,4.56,z*1.07,6.15,.25,.23,cream)
   box(0,2.1,z*1.071,.15,4.7,.15,cream)
   box(0,7.83,z,2.05,2.05,.35,cream)
   box(0,7.83,z*1.04,1.68,1.68,.08,ink)
   for(let i=-1;i<=1;i++)box(0,7.83+.34*i,z*1.058,1.69,.1,.1,wood)
   for(let i of [-3,0,3]){
    box(a*6.54,3.65,i,.14,2.65,2.3,cream);box(a*6.63,3.65,i,.1,2.3,2,0x255574)
    box(a*6.7,3.65,i,.09,2.34,.13,cream);box(a*6.7,3.65,i,.09,.12,2.2,cream)
   }
  }
  box(0,10.41,0,.54,.28,12.7,iron)
  box(0,10.9,-2,1.55,1.17,1.55,cream);tube([0,11.42,-2],[0,12.55,-2],1.47,.01,ink,4)
 }else if(type==='silo'){
  tube([0,-1,0],[0,12,0],2.8,2.8,0x94b0c7,14);tube([0,12,0],[0,14,0],3,.35,0x34405c,14)
  if(!far)for(let i=0;i<=12;i+=1.5)tube([0,i-.15,0],[0,i,0],2.86,2.86,iron,14)
  if(!far){for(let a of [-1,1])box(a*.49,6,2.91,.12,13,.12,ink)
   for(let i=0;i<23;i++)box(0,.56*i,2.91,1,.09,.12,ink)}
 }else if(type==='mill'||type==='tank'){
  let tank=type==='tank',w=tank?2:.98
  for(let a of [-1,1])for(let b of [-1,1]){
   tube([w*a,-.9,w*b],[w*.56*a,10,w*.56*b],.21,.12,wood,5)
   if(!far)for(let j=0;j<3;j++){
    let f=1-j*.15
    tube([w*f*a,3*j,w*f*b],[-w*(f-.15)*a,3*j+3,w*(f-.15)*b],.082,.082,wood,4)
    tube([w*f*a,3*j,w*f*b],[w*(f-.15)*a,3*j+3,-w*(f-.15)*b],.082,.082,wood,4)
   }
  }
  if(tank){tube([0,7,0],[0,11.8,0],3,3.2,paint,14);tube([0,11.7,0],[0,13.5,0],3.6,.05,iron,14)
   for(let j of [7,10,11])tube([0,j,0],[0,j+.27,0],3.3,3.3,cream,14)
  }else box(0,10,0,1.7,1.5,2,iron)
 }else if(type==='rotor'){
  for(let i=0;i<12;i++){
   let a=i*PI/6
   box(-sin(a)*2.3,cos(a)*2.3,0,.11,4.45,.12,ink,a)
   box(-sin(a)*3.19,cos(a)*3.19,.06,.97,2.79,.14,i%2?cream:0xde3f33,a)
   box(-sin(a)*4.3,cos(a)*4.3,.15,1.03,.27,.1,i%2?0xd53831:cream,a)
  }
  ball(0,0,0,.61,.61,.61,0xca3630)
 }else if(type==='hay'||type==='wall'){
  let wall=type==='wall',n=wall?3:t?2:1,w=wall?4.6:3.5,h=wall?.85:t?1.4:1.65,d=wall?.96:2
  for(let i=0;i<n;i++){
   let y=i*h+h*.5-.045
   box(0,y,0,w,h-.05,d,0xeaaa2e)
   for(let j of [-1,1])box(w*.29*j,y,0,.125,h,d+.05,0x93592d)
   if(!far){
    for(let j=0;j<10;j++){
     let x=sin(j*17)*w*.395,b=cos(j*24)*h*.44
     box(x,y+b,0,.35+.28*cos(j*19),.054,d+.018,j%2?0xffd24d:0xcd8125,sin(j)*.16)
    }
    for(let j of [-1,1])for(let k=0;k<4;k++)box(j*w*.5,y+sin(k*14)*h*.39,cos(9*k)*d*.3,.05,.1,d*.35,0xffc545)
   }
  }
 }else if(type==='fence'){
  for(let i=-6;i<=6;i+=3)box(i,.45,0,.26,2.13,.29,wood)
  for(let i of [.4,1.07])box(0,i,0,12,.23,.18,0xcc8a4a)
 }else if(type==='truck'){
  box(0,1.13,0,3.4,1.35,6,paint);box(0,2,-.45,3.21,1.68,2.6,paint)
  box(0,2.43,-.45,3.28,.91,2.68,0x254769);box(0,3,-.45,3.46,.24,2.84,paint)
  for(let j of [-1,1]){
   box(j*1.54,2.43,.72,.15,1,.17,paint);box(j*1.38,1.89,2,.44,.65,2,paint)
   for(let k of [-1,1]){
    tube([j*1.23,.66,k*1.92],[j*1.91,.66,k*1.92],.83,.83,ink,12)
    tube([j*1.92,.66,k*1.92],[j*1.96,.66,k*1.92],.41,.41,cream)
   }
   box(j*1.15,1.35,-3,.59,.4,.22,0xffe7a2)
  }
  box(0,.72,-3,3.55,.32,.32,iron)
 }
 return s
}
function nature(type,t,far,seed){
 const s=new Shape(),r=seedRandom(seed*13+7)
 if(type==='rock'){
  s.ball(0,.25,0,1.9,1.52,1.91,0x8391a4,7,0,.2);s.ball(1,.23,.9,.95,.77,1.16,0xa7aeb5,6,0,.14);return s
 }
 const colors=[[0x479937,0x88bc28,0xb7de37],[0xce4422,0xff7624,0xffb724],[0x29884a,0x67ae39,0xaacc28],[0x155648,0x1d8853,0x45aa54],[0x489323,0x7eb82a,0xc2d42a]][t]
 s.tube([0,-.65,0],[.11,5.4,0],.64,.25,0x804527,7)
 if(t===3){
  for(let j=0;j<4;j++){
   let start=1.65+1.5*j,r=2.86-j*.42
   s.tube([0,start,0],[0,start+3.95,0],r,0,colors[min(j,2)],9)
   let cap=0xc9f1ef
   if(!far||j>=2)for(let k=0;k<9;k++){
    const edge=a=>{
     let h=.57+.51*cos(a*4.18879+j),w=r*(1.05-h/4.15)
     return [w*sin(a*tau/9),start+h,w*cos(a*tau/9)]
    }
    s.quad(edge(k),edge(k+1),[0,start+4.15,0],null,cap)
   }
  }
  return s
 }
 if(far){
  s.ball(0,5.22,0,4,2.49,4,colors[0],7,0,.12)
  s.ball(0,6.78,0,3.28,2.52,3.36,colors[2],7,0,.1);return s
 }
 for(let j=0;j<6;j++){
  let a=j*tau/6,x=cos(a)*2.3,z=sin(a)*2.3,y=4.65+r()*1.63
  s.tube([0,1.64+r()*1.2,0],[x,y,z],.28,.12,0x78452e,6)
  s.tube([0,1.38,0],[x*.5,-.38,z*.5],.43,.21,wood,5)
  s.ball(x,y,z,1.98,1.81,1.92,colors[j%2],7,0,.13)
  s.ball(x*.88,y+1.15,z*.92,1.72,1.38,1.71,colors[1+j%2],6,0,.11)
 }
 s.ball(0,6.96,0,2.52,2.32,2.5,colors[2],8,0,.13)
 for(let i=0;i<17;i++){
  let a=r()*tau,rad=3.39+r()*.48,y=4.84+r()*2.29
  if(t===4&&i%2===1)s.ball(sin(a)*rad,y-1.2,cos(a)*rad,.27,.31,.26,0xff2432,6)
  else s.ball(sin(a)*rad,y,cos(a)*rad,.59,.49,.7,colors[y>6?2:1],5)
 }
 return s
}
export function prop(o,far){
 let t=o.theme||0
 if(o.type==='tree'||o.type==='rock')return nature(o.type,t,far,o.seed%3)
 if(o.type==='hay')t=+(o.h>2)
 return farm(o.type,t,far)
}
export function pack(type,far=false){
 const s=new Shape(),box=s.box.bind(s),col=[0xf74549,0xaf4afb,0x1bcbf0,0xffb920][type]
 if(type>=4&&type<=6)return special(s,type-3,0,0,0)
 if(type===7){
  s.tube([0,-.42,0],[0,.19,0],.28,.28,cream)
  s.tube([0,.19,0],[0,.31,0],.28,.16,cream)
  s.tube([0,.31,0],[0,.42,0],.18,.18,0x217bd1)
  s.tube([0,-.24,0],[0,.06,0],.29,.29,0x32c8ff)
  return s
 }
 if(type===8){
  for(let j of [-1,1]){
   box(j*.21,0,0,.35,.59,.36,0xf53d76)
   box(j*.21,-.21,-.14,.36,.26,.66,0xf53d76)
   box(j*.21,-.36,-.14,.38,.08,.68,ink)
   box(j*.21,.21,0,.38,.1,.4,gold)
  }
  return s
 }
 box(0,0,0,.84,.62,.64,type===0?cream:col)
 if(far)return s
 for(let t of [-1,1]){
  box(t*.36,0,0,.074,.66,.67,type===0?col:ink)
  if(!type){box(0,0,.329*t,.42,.12,.03,col);box(0,0,.33*t,.12,.42,.03,col)}
  else if(type===1){box(-.03,.089,t*.34,.088,.25,.04,gold,-.55);box(.03,-.089,t*.34,.088,.25,.04,gold,-.55);box(0,0,t*.34,.28,.075,.045,gold)}
  else box(0,0,t*.34,.18,.21,.04,cream)
 }
 box(0,.34,0,.38,.08,.22,ink)
 return s
}
export function grassPatch(seed){
 let r=seedRandom(751+seed),s=new Shape()
 for(let i=0;i<126;i++){
  let x=r()*5,z=r()*5,flower=i%23===2
  for(let j=0;j<3;j++){
   let h=.055+r()*.19,w=.035+r()*.04,dx=x+j*.048
   let k=s.point([dx-w,-.15,z],[0,1,0],0x63851e)
   s.point([dx+w,-.15,z],[0,1,0],0x668e1e)
   s.point([dx+.17*(j-1),h,z+r()*.17],[0,1,0],i%3===0?0x50811f:0x739d29)
   s.i.push(k,k+1,k+2)
  }
  if(flower)s.ball(x,.221,z,.068,.045,.068,i%2?0xffd536:0xfff6d7,4)
 }
 return s
}
export function suit(k,part,low=false,power=false,gun=0,pose=0){
 let s=new Shape(),ball=(x,y,z,w,h,d,col,n=12,tilt)=>s.ball(x,y,z,w,h,d,col,low?6:n,tilt),tube=(a,b,r,R,c,n=12)=>s.tube(a,b,r,R,c,low?6:n),box=s.box.bind(s)
 let jacket=[0x283764,0x911e3a,0x35334c][k],lapel=[0x485886,0xc63548,0x565572][k],trouser=[0x1e294b,0x541327,0x26263a][k],tie=[0xe91c36,ink,gold][k]
 let fur=[0xff9383,0xfff3d7,0xfff3d7][k],hand=[0xf48a79,0xffac25,0x292539][k],black=0x0b0d20
 // Distant agents retain animated legs, head and weapon with a much simpler suit.
 if(low&&part==='body'){
  tube([0,.74,0],[0,1.32,0],.29,.36,jacket)
  for(let j of [-1,1]){
   tube([.31*j,1.24,0],[.42*j,1.04,-.22],.14,.11,jacket)
   tube([.42*j,1.04,-.22],[.36,1.23,-.61],.1,.08,jacket)
  }
  box(0,1.14,-.32,.08,.33,.042,tie)
  return s
 }
 if(part==='leg'){
  tube([0,0,0],[0,-.35,.01],.122,.093,trouser)
  ball(0,-.346,0,.095,.12,.097,trouser)
  tube([0,-.34,0],[0,-.68,.05],.092,.082,trouser)
  ball(0,-.708,-.04,.107,.091,.184,black)
  box(0,-.777,-.032,.202,.031,.274,0x261621)
 }else if(part==='body'){
  ball(0,.83,0,.265,.2,.196,trouser)
  tube([0,.741,0],[0,1.26,0],.28,.274,jacket,17)
  ball(0,1.232,0,.393,.192,.245,jacket,20)
  tube([0,1.23,0],[0,1.381,0],.198,.156,cream,18)
  for(let j of [-1,1]){
   ball(.304*j,1.258,0,.133,.143,.15,jacket)
   box(j*.092,1.151,-.269,.099,.398,.051,lapel,-j*.45)
   box(j*.18,1.249,-.24,.09,.137,.05,lapel,j*.66)
   if(!low){
    for(let y of [.868,.966,1.064])ball(.085*j,y,-.271,.019,.019,.015,gold,8)
    tube([.12*j,.78,.25],[.19*j,1.221,.202],.005,.007,lapel,6)
    box(j*.193,.94,.203,.117,.031,.046,lapel)
   }
  }
  s.quad([-.12,1.316,-.275],[0,1.015,-.294],[.12,1.316,-.275],null,cream,[0,0,-1])
  box(0,1.197,-.299,.056,.259,.018,tie);box(0,1.294,-.323,.077,.077,.025,tie,PI/4)
  box(0,1.171,-.328,.071,.017,.018,gold)
  // Tailoring, back seam and shoulder holster
  if(!low){
   for(let i=-4;i<=4;i++){
    const x=i*.05,z=Math.sqrt(.28**2-x*x)
    tube([x,.777,z],[x,1.23,z*.98],.0027,.0027,lapel,4)
   }
   for(let j of [-1,1]){
    box(j*.171,1.307,.195,.23,.073,.075,lapel,-.15*j)
    ball(j*.242,1.312,.236,.023,.023,.014,gold,7)
   }
  }
  tube([0,.76,.279],[0,1.27,.277],.005,.005,trouser,5)
  box(.015,1.085,.269,.08,.806,.039,0x4c2823,-.88)
  box(.063,1.135,.296,.089,.093,.025,gold,-.88);box(.063,1.135,.312,.051,.061,.02,0x5b3027,-.88)
  box(-.204,.914,.24,.19,.176,.158,0x80412c);box(-.204,.963,.32,.199,.086,.043,0xc36c35)
  ball(-.204,.954,.351,.023,.02,.01,gold,8)
  if(!k&&!low){
   for(let i=0;i<18;i++){
    let a=i*.46
    ball(sin(a)*.069,.728+cos(a)*.069,.249+i*.005,.022,.022,.023,0xff867c,7)
   }
  }else if(k===1)for(let j=-1;j<=1;j++)ball(.08*j,.787,.25,.09,.179,.103,j===0?0x35a189:0x156880,10,j*.56)
  else if(k===2)tube([0,.81,.22],[0,.532,.32],.028,.022,cream)
  // Raised two-handed stance
  for(let j of [-1,1]){
   let shoulder=[j*.32,1.27,0],elbow=[j*.438,1.039,-.185],wrist=j===1?[.391,1.22,-.531]:[.297,1.19,-.734]
   if(pose===2){elbow=[j*.64,1.27,.08];wrist=[j*.97,1.29,.21]}
   if(pose===3){elbow=[j*.56,1.4,.02];wrist=[j*.56,1.76,-.02]}
   if(pose===1){elbow=[j*.49,1.04,.02];wrist=[j*.43,.77,-.12]}
   tube(shoulder,elbow,.126,.104,jacket)
   ball(...elbow,.108,.115,.111,jacket);tube(elbow,wrist,.108,.082,jacket)
   let cuff=wrist.map((v,i)=>v+(elbow[i]-v)*.16)
   tube(cuff,wrist,.09,.086,cream)
   ball(...wrist,.1,.086,.104,hand)
   if(!low&&!pose)for(let i=0;i<3;i++)ball(j*.514,1.075+i*.022,-.228-i*.045,.015,.014,.015,gold,7)
  }
 }else if(part==='gun'){
  if(gun)return special(s,gun,.4,1.32,-.52)
  let green=power?0x934ae2:0x4e9122
  tube([.402,1.3,.064],[.4,1.314,-1.195],.086,.1,ink)
  box(.4,1.265,-.187,.213,.237,.47,green)
  box(.407,1.34,-.482,.233,.23,.32,gold)
  tube([.4,1.32,-.56],[.4,1.32,-1.15],.149,.126,0xf6a525)
  if(!low)for(let i=0;i<7;i++)for(let j=0;j<8;j++){
   let r=.13-.002*j
   ball(.4+cos(i*tau/7)*r,1.32+sin(i*tau/7)*r,-.62-j*.067,.056,.058,.036,0xffcf28,5)
  }
  for(let j of [-1,1])tube([.4+.093*j,1.254,-.49],[.4+.127*j,1.35,-.937],.096,.012,green)
  tube([.4,1.32,-1.12],[.4,1.32,-1.28],.13,.103,ink)
  tube([.4,1.32,-1.19],[.4,1.32,-1.24],.131,.131,gold)
  box(.4,1.487,-.49,.118,.12,.191,ink);box(.4,1.498,-.387,.084,.069,.021,0x2addff)
 }else{
  let w=k===1?.296:.359
  ball(0,0,0,w,.35,.324,fur,22)
  if(k===0){
   ball(0,-.089,-.056,.371,.259,.31,fur,20)
   for(let j of [-1,1]){
    ball(j*.286,.246,0,.121,.208,.076,0xfc8279,14,-.72*j)
    ball(j*.307,.252,-.042,.088,.158,.048,0xc53c58,14,-.72*j)
    tube([j*.348,.324,0],[j*.48,.432,.04],.078,.01,0xffa38e)
   }
  }else if(k===1){
   for(let i=0;i<5;i++)ball(0,.324+i*.018,.181-.094*i,.068,.14,.108,0xed2333,12)
   for(let j of [-1,1]){ball(.052*j,-.264,-.234,.079,.135,.064,0xd72437,10,-j*.3)
    for(let i=0;i<3;i++)ball(j*(.14+.045*i),-.206,.05+.065*i,.119,.178,.092,cream,10,.34*j)}
   tube([0,-.09,-.251],[0,-.119,-.574],.143,.003,0xffb116,8)
  }else{
   ball(-.188,.076,.176,.175,.205,.125,0x221f2c,15,-.19)
   ball(.191,-.064,.171,.138,.127,.114,0x282631)
   ball(-.173,.08,-.177,.18,.207,.132,ink)
   for(let j of [-1,1]){
    ball(.36*j,.121,0,.18,.072,.076,ink,12,j*.33)
    ball(.39*j,.125,-.045,.13,.048,.048,0xec9073,12,j*.33)
    for(let i=0;i<6;i++){
     let horn=t=>[j*(.18+.266*sin(t*.3)),.183+.292*(1-cos(.283*t)),0]
     tube(horn(i),horn(i+1),.106-i*.017,.106-(i+1)*.017,i<2?0xe49a38:0xffe1a6)
    }
   }
  }
  if(k!==1){
   ball(0,-.117,-.306,k?.256:.178,.139,.129,0xf68380,16)
   for(let j of [-1,1])ball(.076*j,-.107,-.428,.033,.043,.017,0x6a2134,10)
  }
  for(let j of [-1,1]){
   box(j*.152,.031,-.301,.282,.165,.073,black,.134*j)
   box(j*.152,.034,-.343,.241,.124,.022,0x223353,.135*j)
   box(j*.191,.054,-.356,.033,.087,.012,0x6788a9,-.42)
   tube([j*.27,.089,-.31],[j*(w+.008),.049,.103],.029,.024,black,7)
   ball(j*(w+.021),.053,.041,.018,.021,.041,gold,7)
  }
  box(0,.061,-.321,.15,.045,.045,black)
 }
 return s
}

// Small, reversible silhouettes readable from either side of the approach.
export function gateway({id,left,right,ground}){
 const s=new Shape(),box=s.box.bind(s),tube=s.tube.bind(s),ball=s.ball.bind(s)
 const enamel=[0x195197,0xef7827,0x28a1b6,0x297cae,0xba2543,0x71255b,0x128588,0x187564,0x812d96][id]
 for(let j of [-1,1]){
  let foot=(j<0?left:right)-ground
  tube([7*j,foot-.25,0],[7*j,6.4,0],.52,.36,wood,8)
  tube([7*j,4,0],[5*j,5.6,0],.17,.17,wood,6)
  for(let h of [4,5.8,6.3])box(7*j,h,0,.85,.18,.85,gold)
 }
 box(0,5.79,0,14.6,.52,.44,ink)
 box(0,5.84,0,14.8,.35,.48,enamel)
 box(0,6.1,0,14.7,.12,.53,cream)
 for(let i=-6;i<=6;i++){
  if(!i)continue
  const y=5.52-.62*sin((Math.abs(i)-.5)*PI/6)
  tube([i-.5,5.51-.62*sin((Math.abs(i-.5)-.5)*PI/6),0],[i+.5,5.51-.62*sin((Math.abs(i+.5)-.5)*PI/6),0],.044,.044,ink,4)
  for(let side of [-1,1])s.quad([i-.41,y,side*.02],[i+.41,y,side*.02],[i,y-.82,side*.02],null,[enamel,gold,cream][Math.abs(i)%3],[0,.2,side])
 }
 // Brass ring with an enamel back.
 tube([0,6.32,-.34],[0,6.32,.34],1.92,1.92,gold,20)
 tube([0,6.32,-.37],[0,6.32,.37],1.73,1.73,ink,20)
 for(let j of [-1,1]){
  for(let n=0;n<3;n++)box(j*(2.38+.55*n),6.32,0,.57,1.18-.31*n,.29,n===1?cream:gold,-j*.31)
 }
 const white=0xfdf8d5,leaf=0x86da3e
 if(id===0){ // prize crown
  box(0,5.61,0,2.03,.36,1,gold)
  for(let j=-1;j<=1;j++){
   box(.72*j,6.28,0,.62,1.28,1,gold,-.39*j)
   ball(.99*j,j?6.91:7.22,0,.22,.22,.6,white,7)
  }
  box(0,6.17,0,.51,.51,1.18,0xdb2745,PI/4)
 }else if(id===1){ // honey bee
  for(let j of [-1,1])ball(.52*j,6.93,0,.45,.65,.58,white,8,-.65*j)
  ball(0,6.12,0,1.31,.72,.86,gold,12)
  for(let j of [-1,1])ball(.46*j,6.12,0,.27,.74,.86,ink,10)
 }else if(id===2||id===7){ // blue creek waves or a stand of pines
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
   if(id===2)box(i*.72,6+.29*(i%2)+j*.67,0,.82,.28,1,j?white:0x49cdeb,i===0?-.4:.4)
   else tube([i*.73,5.46+j*.68,0],[i*.73,6.87+j*.66-Math.abs(i)*.44,0],.69-j*.09,0,j?leaf:0x24c986,7)
  }
 }else if(id===3||id===6){
  for(let j=0;j<6;j++){
   let a=j*PI/3
   if(id===3){
    box(0,6.32,0,.21,2.75,.94,white,a)
    box(-sin(a)*1.04,6.32+cos(a)*1.04,0,.47,.47,.95,0x59eaff,a+PI/4)
   }else ball(sin(a)*.79,6.32+cos(a)*.79,0,.47,.72,.62,white,8,-a)
  }
  ball(0,6.32,0,.59,.59,.87,id===3?0x59eaff:gold,10)
 }else{
  let fruit=id===4?0xf52a3c:id===5?0xff8117:0xb031ba
  tube([0,6.63,0],[.26,7.59,0],.15,.1,wood)
  ball(-.35,7.31,0,.58,.24,.6,leaf,9,-.4)
  for(let i=-1;i<=1;i++)ball(i*.52,6.11,0,.68,.99-.17*Math.abs(i),.89-.2*Math.abs(i),fruit,10)
  for(let j of [-1,1])ball(-.57,6.5,j*.65,.14,.23,.13,white,6,-.38)
 }
 return s
}

// The Crop Hopper, built in wagon coordinates. The nose points down -Z.
export function hopper(){
 const s=new Shape(),box=s.box.bind(s),tube=s.tube.bind(s),ball=s.ball.bind(s)
 const red=0xdc2824
 box(0,-.33,-1,2.32,.54,6.7,ink)
 box(0,.32,-3.3,2.38,1.51,3.76,red)
 box(0,1.15,-3.3,2.52,.19,3.83,0xff5343)
 box(0,.35,-5.21,1.91,1.3,.13,ink)
 for(let i=-4;i<=4;i++)box(.19*i,.34,-5.3,.08,1,.07,cream)
 box(0,.94,-1.13,2.52,1.92,2.24,red)
 box(0,2.27,-1.13,2.46,1.51,2.14,0x317ba1)
 box(0,3.13,-1.13,2.97,.26,2.61,red)
 box(0,3.28,-1.13,2.48,.12,2.13,cream)
 tube([0,3.32,-1.1],[0,3.67,-1.1],.26,.19,gold)
 tube([.83,1,-3.13],[.83,3,-3.13],.17,.18,ink)
 box(.83,3,-3.13,.46,.15,.46,iron)
 for(let j of [-1,1]){
  for(let z of [-2.12,-.11])box(1.2*j,2.4,z,.13,1.36,.13,red)
  ball(.95*j,.85,-5.26,.22,.22,.16,cream)
  for(let z of [-3.91,-.55]){
   let r=z<-2?.85:1.41
   tube([1.07*j,-.16,z],[1.98*j,-.16,z],r,r,ink,18)
   tube([1.98*j,-.16,z],[2.08*j,-.16,z],r*.66,r*.64,red,14)
   tube([2.09*j,-.16,z],[2.21*j,-.16,z],.29,.28,gold,10)
   for(let i=0;i<12;i++){
    const a=i*PI/6
    tube([j*1.23,-.16+r*cos(a),z+r*sin(a)],[j*1.87,-.16+r*cos(a),z+r*sin(a)],.109,.109,0x344563,5)
   }
  }
  box(4.16*j,.66,-1.5,6.09,.25,2.03,red,.12*j)
  for(let x of [5.7,6.24])box(x*j,.66+(x-4.16)*.12,-1.5,.28,.27,2.05,cream,.12*j)
  box(7.09*j,1.38,-1.5,.22,1.1,2.06,gold,.12*j)
  tube([j*1.21,-.34,-1.5],[j*5,.66,-1.5],.09,.09,ink)
  tube([j*4.3,.71,-1.4],[j*4.3,.71,-2.86],.48,.29,gold)
 }
 box(0,0,3.19,3.1,.36,3.82,wood)
 for(let j of [-1,1]){
  for(let z of [1.4,3.2,4.94])box(j*1.48,.69,z,.16,1.51,.16,wood)
  for(let y of [.43,.91,1.34])box(j*1.51,y,3.19,.11,.31,3.82,0xca7332)
  box(j*.99,.59,3.19,.91,.91,3.44,gold)
  for(let z of [2.45,4.04])box(j*.99,.59,z,.93,.94,.1,wood)
  box(j*1.24,.28,5.13,.35,.31,.16,red)
 }
 for(let i=0;i<7;i++)box((i-3)*.38,-.07,5.16,.28,.22,.14,i%2?ink:gold)
 return s
}
export function propeller(){
 const s=new Shape()
 for(let i=0;i<3;i++){
  let a=i*tau/3
  s.box(-sin(a)*.86,cos(a)*.86,0,.27,1.77,.12,ink,a)
  s.box(-sin(a)*1.56,cos(a)*1.56,0,.29,.28,.13,cream,a)
 }
 s.ball(0,0,0,.29,.29,.38,0xd82b28,8)
 return s
}
export function parachute(){
 const s=new Shape()
 for(let i=-4;i<=4;i++){
  let x=i*.505,y=4.48-.061*i*i
  s.ball(x,y,0,.43,.38,1.08,i%2?cream:i===0?gold:0xdf3534,9,-i*.19)
  if(i%2===0)for(let j of [-1,1])s.tube([Math.sign(i)*.34,1.24,0],[x,y,j*.74],.016,.02,ink,4)
 }
 return s
}
function special(s,g,x,y,z){
 let color=[gold,0x59d232,0xfd6220,0x07bdda][g]
 s.box(x,y,z,.29,.29,.86,color)
 s.box(x,y-.17,z+.18,.16,.36,.18,ink)
 s.tube([x,y,z+.33],[x,y,z-.76],.113,.103,ink,8)
 if(g===1){
  for(let i=0;i<4;i++)s.ball(x,y+.16,z-.22+i*.155,.107,.107,.107,0x9df856,6)
  s.tube([x,y,z-.36],[x,y,z-.64],.167,.167,0x1c9748)
 }else if(g===2){
  for(let i=0;i<7;i++)s.ball(x+.135*sin(i*tau/7),y+.135*cos(i*tau/7),z-.39,.127,.127,.29,0xff711c,7)
  s.box(x,y+.24,z-.46,.1,.19,.13,0x44913a)
 }else{
  s.tube([x,y,z-.32],[x,y,z-.69],.17,.09,0xf96713)
  s.tube([x,y+.24,z+.21],[x,y+.24,z-.31],.113,.136,ink)
  s.tube([x,y+.24,z+.22],[x,y+.24,z+.23],.084,.084,0x52f2ff)
  s.box(x,y+.17,z,.084,.11,.26,iron)
 }
 return s
}

// Open-cab farm ute. Local -Z is the bonnet. Wheels rotate around local X.
export function ute(far=false){
 const s=new Shape(),box=s.box.bind(s),tube=s.tube.bind(s)
 const red=0xed3621,orange=0xff6323,chrome=0xc1d7dc,rubber=0x172039
 box(0,.58,0,1.85,.36,4,rubber)
 box(0,.87,0,2.02,.43,4.06,red)
 box(0,1.19,-1.37,1.95,.28,1.32,orange)
 box(0,1.35,-1.4,.33,.03,1.24,cream)
 box(0,.92,-2.05,1.02,.35,.08,ink)
 box(0,.63,-2.13,2.16,.19,.21,chrome)
 box(0,.61,2.1,2.16,.19,.21,chrome)
 box(0,1.25,1.98,2,.44,.13,orange)
 box(0,1.17,.63,1.94,.33,.15,red)
 box(0,1.08,1.29,1.84,.03,1.25,wood)
 box(0,1.29,.29,1.64,.57,.23,ink)
 box(0,1.95,-.68,1.96,.1,.1,cream)
 box(0,2.06,.38,2,.12,.13,ink)
 for(const j of [-1,1]){
  box(j*.94,1.22,.7,.15,.42,2.63,red)
  box(j*.95,1.435,.7,.17,.05,2.65,orange)
  box(j*.91,1.65,-.68,.09,.6,.11,cream)
  box(j*.92,1.72,.38,.13,.75,.13,ink)
  box(j*.76,1.02,-2.065,.38,.28,.09,0xfff88c)
  box(j*.79,1.13,2.055,.26,.27,.09,0x991024)
  box(j*.79,1.18,2.106,.21,.08,.03,0xffed64)
  if(far)continue
  box(j*1.025,.94,0,.03,.115,3.94,cream)
  box(j*1.086,.61,-.02,.23,.1,1.38,chrome)
  box(j*1.09,1.54,-.59,.27,.19,.13,ink)
  box(j*1.09,1.54,-.518,.2,.14,.05,0x84e1ff)
  for(const a of [-1,1])box(j*1.04,1.04,a*1.32,.38,.18,1.26,orange)
  tube([j*.92,1.98,.38],[j*.92,1.45,.99],.052,.052,ink,6)
  for(const k of [.28,.63]){
   tube([j*k,2.09,.38],[j*k,2.09,.21],.142,.142,rubber,8)
   tube([j*k,2.09,.2],[j*k,2.09,.18],.103,.103,gold,8)
  }
 }
 // Bale, straps and the number plate on the tailgate.
 box(-.25,1.34,1.31,1.19,.5,.88,0xf5b828)
 for(const x of [-.6,.1])box(x,1.34,1.31,.058,.53,.91,wood)
 box(0,.93,2.055,.65,.21,.04,gold)
 if(!far){
  for(const x of [-.18,-.09,0,.09,.18])box(x,.93,2.08,.045,.12,.02,ink)
  for(let i=-3;i<4;i++)box(i*.135,.92,-2.105,.048,.33,.05,chrome)
  for(let j of [-1,1])box(j*.22,1.265,2.06,.55,.075,.05,cream)
  box(0,1.27,2.08,.19,.18,.055,gold,.785)
 }
 return s
}
export function tyre(far){
 const s=new Shape(),n=far?7:14
 s.tube([-.185,0,0],[.185,0,0],.45,.45,0x182036,n)
 for(const j of [-1,1]){
  s.tube([j*.18,0,0],[j*.2,0,0],.28,.26,0xffbe21,n)
  if(!far)s.tube([j*.2,0,0],[j*.218,0,0],.13,.13,iron,8)
 }
 if(!far)for(let k=0;k<10;k++){
  const a=k*tau/10
  s.tube([-.18,.432*cos(a),.432*sin(a)],[.18,.432*cos(a),.432*sin(a)],.043,.043,0x354057,4)
 }
 return s
}
