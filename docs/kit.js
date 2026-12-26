// The first four supply types stay compatible with the original island.
export const guns=[
 {name:'Corn Blaster',mag:24,delay:.19,damage:22,range:60,color:'#ffcf37'},
 {name:'Pea Sprayer',mag:40,delay:.092,damage:13,range:32,color:'#99f94a'},
 {name:'Pumpkin Popper',mag:6,delay:.72,damage:29,range:23,color:'#ff9141'},
 {name:'Carrot Scout',mag:5,delay:.85,damage:69,range:86,color:'#57eaff'}
]
export const items=['Health','Super Corn','Hay','Gold supply',...guns.slice(1).map(g=>g.name),'Milk shield','Turbo boots']
export const tints=['#ff5155','#c058ff','#2be7ff','#ffdf24',...guns.slice(1).map(g=>g.color),'#48caff','#ff599a']
export const fresh=()=>({gun:0,mags:[24,-1,-1,-1],shield:0,boots:0,hay:3,reload:0,hit:0,hurt:0,until:0,note:'',from:null})
export function equip(a,slot){
 if(slot===-1){
  for(let i=1;i<=4;i++){let g=(a.gun+i)%4;if(a.mags[g]>=0){slot=g;break}}
 }
 if(!guns[slot]||a.mags[slot]<0||a.gun===slot)return false
 a.gun=slot;a.reload=a.mags[slot]===0?1.25:0
 return true
}
export function collect(a,type){
 if(type===0){
  if(a.hp>=a.max)return
  a.hp=Math.min(a.max,a.hp+45)
 }else if(type===1){
  if(a.boost>=30)return
  a.boost=30
 }else if(type===2){
  if(a.hay>=6)return
  a.hay=Math.min(6,a.hay+2)
 }else if(type===3){
  a.hay=6;a.hp=a.max;a.boost=55
 }else if(type>=4&&type<=6){
  const g=type-3,newGun=a.mags[g]<0
  if(a.mags[g]===guns[g].mag)return
  a.mags[g]=guns[g].mag
  if(g===a.gun)a.reload=0
  if(newGun)equip(a,g)
  return (newGun?'EQUIPPED  •  ':'REFILLED  •  ')+guns[g].name.toUpperCase()
 }else if(type===7){
  if(a.shield>=50)return
  a.shield=50
 }else if(type===8){
  if(a.boots>12)return
  a.boots=16
 }else return
 return ['HEALTH RESTORED','POWER UP  •  30s','HAY COLLECTED','FULL HEALTH  •  POWER  •  HAY',,,, 'MILK SHIELD  +50','TURBO BOOTS  •  16s'][type]
}
