import { basketSize, consume } from '../camp/state'
import type { Save } from './data'

export const supplies=[
  {name:'旋风图腾',cost:26,feathers:3,tip:'立即扫倒两倍斧距内的树，接下来 6 秒每次挥斧都能横扫。'},
  {name:'黄金鱼饵',cost:12,feathers:2,tip:'挂上鱼饵，下次抛竿必遇巨骨舌鱼或金龙鱼。记得及时收竿。'},
  {name:'森林号角',cost:8,feathers:1,tip:'召唤鸟群，立刻收取散落的原木和彩羽，持续磁吸 5 秒。'},
  {name:'星夜烟花',cost:6,feathers:1,tip:'在前方升起三束彩色烟花。夜晚和篝火旁看得更清楚。'}
]
const orders=[
  {label:'砍倒任意树木',goal:3,wood:24,item:1,line:'栈桥被上游的漂木撞坏了，帮我备些木料吧。'},
  {label:'砍倒发光铁木',goal:3,wood:72,item:0,line:'铁木泛着青光，用它做船首，雾里也认得路。'},
  {label:'砍倒黄金古树',goal:1,wood:56,item:3,line:'听说这片林子里有金色的树。我想用它刻一只船舵。'},
  {label:'捕获任意鱼',goal:2,wood:24,item:2,line:'河里的鱼又回来了，帮我记下今天的鱼情。'},
  {label:'捕获巨骨舌鱼',goal:1,wood:48,item:0,line:'雨季的大家伙回来了吗？用黄金鱼饵试试。'},
  {label:'捕获金龙鱼',goal:1,wood:65,item:3,line:'夜航时我见过一道金光，看看是不是金龙鱼。'}
]
export interface Voyage{
  stock:number[]
  bait:boolean
  mode:boolean
  round:number
  order:number
  progress:number
}
export function readVoyage(v?:Partial<Voyage>|null):Voyage{
  const count=(n:unknown,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0?Math.min(max,n):0
  const order=typeof v?.order==='number'&&Number.isInteger(v.order)&&orders[v.order]?v.order:-1
  return {
    stock:supplies.map((_,i)=>Array.isArray(v?.stock)?count(v.stock[i],99999):1),
    bait:v?.bait===true,mode:v?.mode===true&&order!==-1,
    round:count(v?.round,9999999),order,progress:count(v?.progress,orders[order]?.goal??0)
  }
}
export function offers(v:Voyage){
  return [v.round%3,3+v.round%3]
}
export function orderInfo(id:number){return orders[id]}
export function ready(v:Voyage){return v.order>=0&&v.progress>=orders[v.order].goal}
export function record(v:Voyage,event:'fish'|'tree',kind:number,gold=false){
  if(!v.mode||ready(v))return
  if(event==='tree'?(v.order===0||v.order===1&&kind===3&&!gold||v.order===2&&gold)
    :(v.order===3||v.order===4&&kind===3||v.order===5&&kind===4))v.progress++
}
export function redeem(d:Save){
  const v=d.voyage,o=orders[v.order]
  if(!ready(v))return
  d.wood+=o.wood
  v.stock[o.item]++
  v.round++
  v.mode=false;v.order=-1;v.progress=0
  return o
}
export function exchange(d:Save,index:number,payment:string){
  const item=supplies[index],c=d.camp
  if(d.voyage.stock[index]>=9999)return '背包已满'
  if(payment==='wood'){
    if(d.wood<item.cost)return '原木不足'
    d.wood-=item.cost
  }else if(payment==='plume'){
    if(c.feathers<item.feathers)return '彩羽不足'
    c.feathers-=item.feathers
  }else if(payment==='fish'){
    if(!basketSize(c)||index!==1)return '鱼篓里没有鱼'
    consume(c,1)
  }else return '请选择兑换方式'
  d.voyage.stock[index]++
  return '已兑换 · '+item.name
}
