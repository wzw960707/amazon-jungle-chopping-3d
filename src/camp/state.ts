export const fish=[
  {name:'霓虹灯鱼',price:4,color:0x1ffaff,tail:0xf53248,size:.72},
  {name:'红腹食人鱼',price:6,color:0xff7140,tail:0x475e79,size:.9},
  {name:'亚马逊鲶鱼',price:9,color:0xc2a0ee,tail:0x634486,size:1.1},
  {name:'巨骨舌鱼',price:17,color:0x5cce9a,tail:0xff452b,size:1.6},
  {name:'金龙鱼',price:26,color:0xffd540,tail:0xff7820,size:1.28}
]
export const tackle=['竹竿','铁叉','黄金鱼竿']
export const buildings=[
  ['树桩地基与栈桥','开放码头钓位与第一处养殖位'],
  ['原木屋与门廊','每棵树多收 1 原木，开放第二处养殖位'],
  ['棕榈屋顶与篝火','每棵树多收 2 原木，开放第三处养殖位'],
  ['灯笼露台与生态工坊','夜间点灯，每棵树多收 3 原木，开放第四处养殖位']
]
export const pets=['水豚','金刚鹦鹉','箭毒蛙','巨嘴鸟']
export const speciesIds=[4,0,5,1]
export interface Resident{
  kind:number
  last:number
  fed:number
  pet:number
}
export interface CampData{
  level:number
  gear:number
  basket:number[]
  caught:number[]
  slots:number
  residents:Resident[]
  petUntil:number[]
  fruit:number
  meals:number
  feathers:number
}
export const now=()=>Math.floor(Date.now()/1000)
function count(n:unknown,max=9999999){
  return typeof n==='number'&&Number.isSafeInteger(n)&&n>0?Math.min(max,n):0
}
export function readCamp(value?:Partial<CampData>|null):CampData{
  const level=count(value?.level,8)
  const slots=count(value?.slots,Math.min(level,4))
  const list=(v?:number[])=>fish.map((_,i)=>count(v?.[i]))
  const residents:Resident[]=[]
  const t=now()
  const petUntil=Array.from({length:pets.length+fish.length},(_,i)=>count(value?.petUntil?.[i],t+24))
  if(Array.isArray(value?.residents))for(const r of value.residents){
    if(residents.length>=slots)break
    if(!r||!Number.isInteger(r.kind)||r.kind<0||r.kind>=pets.length+fish.length)continue
    if(residents.some(o=>o.kind===r.kind))continue
    petUntil[r.kind]=Math.max(petUntil[r.kind],count(r.pet,t+24))
    residents.push({kind:r.kind,last:count(r.last,t)||t,fed:count(r.fed,t+240),pet:petUntil[r.kind]})
  }
  const basket=list(value?.basket),caught=list(value?.caught)
  for(let i=0;i<fish.length;i++)caught[i]=Math.max(caught[i],basket[i]+residents.filter(r=>r.kind===i+4).length)
  return {level,slots,residents,petUntil,meals:count(value?.meals,30),gear:count(value?.gear,2),basket,caught,
    fruit:value?count(value.fruit):3,feathers:count(value?.feathers)}
}
// A partner can return to the basket or the forest without resetting its gift timer.
export function petPartner(c:CampData,r:Resident,t=now()){
  if(t<c.petUntil[r.kind])return false
  c.petUntil[r.kind]=r.pet=t+24
  return true
}
export function nextBuild(level:number){
  const name=buildings[level]?.[0]??'生态工坊 '+(level-2)+' 级'
  const benefit=buildings[level]?.[1]??'每棵树再多收 1 原木，养殖周期缩短'
  return {name,benefit,wood:[8,16,28,46,62,80,105,135][level]??0,
    food:[0,0,1,2,2,3,3,4][level]??0,plume:Math.max(0,level-3)}
}
export const bonus=(c:CampData)=>Math.max(0,c.level-1)+(c.meals>0?4:0)
export const basketSize=(c:CampData)=>c.basket.reduce((a,b)=>a+b,0)
export function consume(c:CampData,n:number){
  for(let i=0;n&&i<c.basket.length;i++){
    const amount=Math.min(c.basket[i],n)
    c.basket[i]-=amount;n-=amount
  }
}
export function chooseFish(c:CampData,rain:number,night:boolean){
  const rare=1+c.gear*.75+Math.max(0,c.level-2)*.12
  const weights=[42,26+rain*9,13+(night?18:0),6*rare*(1+rain),2.5*rare*(night?1.85:1)]
  let ticket=Math.random()*weights.reduce((x,y)=>x+y)
  for(let i=0;i<weights.length-1;i++)if((ticket-=weights[i])<0)return i
  return weights.length-1
}
export function yieldFor(c:CampData,r:Resident,t=now()){
  const period=24-2*Math.max(0,c.level-4)
  const cycles=Math.min(90,Math.floor(Math.max(0,t-r.last)/period))
  const extra=Math.min(cycles,Math.floor(Math.max(0,r.fed-r.last)/period))
  const base=r.kind<4?2:2+Math.floor(fish[r.kind-4].price/8)
  return {period,cycles,wood:(cycles+extra)*base,feathers:extra,
    seconds:Math.max(0,period-(t-r.last))}
}
