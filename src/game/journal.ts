import type { Save } from './data'
import { basketSize, nextBuild, speciesIds, yieldFor, type CampData } from '../camp/state'

export interface Journal {
  chapter:number
  trees:number[]
  uses:number[]
  cycles:number
  cooked:number
  master:number
  start:number[]
  varied:boolean
}
const count=(n:unknown,max=Number.MAX_SAFE_INTEGER)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0?Math.min(max,n):0

export function readJournal(raw?:Partial<Journal>,gold=0):Journal{
  const array=(a:number[]|undefined,n:number)=>Array.from({length:n},(_,i)=>count(a?.[i]))
  const trees=array(raw?.trees,6)
  trees[5]=gold
  const chapter=count(raw?.chapter,chapters.length)
  return {chapter,trees,uses:array(raw?.uses,4),cycles:count(raw?.cycles),cooked:count(raw?.cooked),
    master:chapter===chapters.length?count(raw?.master):0,start:array(raw?.start,2),varied:raw?.varied===true}
}
const sum=(a:number[])=>a.reduce((s,x)=>s+x,0)
export function totals(d:Save){
  const c=d.camp,j=d.journal
  return {
    trees:d.felled,crit:d.critical,gold:d.golden,giant:j.trees[4],iron:j.trees[3],
    kinds:j.trees.filter(Boolean).length,fish:sum(c.caught),rare:c.caught[3]+c.caught[4],
    species:c.caught.filter(Boolean).length,animals:d.found.length,axes:d.owned.length,
    house:c.level,gear:c.gear,round:d.voyage.round,uses:sum(j.uses),items:j.uses.filter(Boolean).length,
    cycles:j.cycles,cooked:j.cooked,master:j.master
  }
}
type Stat=keyof ReturnType<typeof totals>
const objectives={
  trees:['砍倒树木','forest'],crit:['命中金色木纹','forest'],gold:['砍倒黄金古树','tree5'],
  giant:['砍倒巨型古树','tree4'],iron:['砍倒发光铁木','tree3'],kinds:['收集不同树种','trees'],
  fish:['钓鱼入篓','fish'],rare:['捕获稀有鱼','fish'],species:['收集不同鱼种','fish'],
  animals:['发现雨林动物','animals'],axes:['拥有不同斧具','shop'],house:['提升木屋等级','house'],
  gear:['升级渔具','gear'],round:['领取船长悬赏','captain'],uses:['使用主动道具','pouch'],
  items:['使用不同道具','pouch'],cycles:['收取养殖产出','farm'],cooked:['在篝火烤鱼','fire'],
  master:['完成大师挑战','forest']
} as const
type Goal=[Stat,number]
export interface Stage {
  name:string
  story:string
  goals:Goal[]
  wood:number
  item:number
  unlock:string
}
export const chapters:Stage[]=[
  {name:'营地初建',story:'砍倒河边的红木，用第一批原木搭起栈桥。',goals:[['trees',1],['house',1]],
    wood:16,item:1,unlock:'树木追踪 · 从图鉴寻树挥斧'},
  {name:'河畔渔夫',story:'用奖励换一把新斧。带上金饵，在栈桥等鱼咬钩。',goals:[['axes',2],['fish',2],['uses',1]],
    wood:18,item:2,unlock:'识鱼 · 金饵优先引来悬赏鱼与未收录的稀有鱼'},
  {name:'河谷牧场',story:'搭建围栏，邀请伙伴或放养一条鱼。喂饱它们再去探险。',goals:[['house',2],['cycles',1],['round',1]],
    wood:22,item:0,unlock:'共生 · 水陆混养时每位伙伴每轮多产 1 原木'},
  {name:'深林巨木',story:'追踪深处的巨木，找准木纹。旋风图腾也能助你开路。',goals:[['kinds',4],['giant',1],['house',3],['cooked',1]],
    wood:32,item:3,unlock:'破甲 · 木纹暴击再加 1 点伤害'},
  {name:'黄金航线',story:'找船长接下新委托，用养殖彩羽兑换金饵。',goals:[['gold',1],['rare',2],['round',3],['house',5]],
    wood:45,item:1,unlock:'船长伙伴 · 每单加赠 2 彩羽'},
  {name:'秘境传说',story:'集齐六种木材，建成满级工坊，开启大师航程。',goals:[['kinds',6],['species',4],['house',8],['trees',45]],
    wood:80,item:0,unlock:'大师航程 · 循环挑战与永久声望'}
]
const routes:{name:string,goals:[Goal,Goal],item:number}[]=[
  {name:'铁木船队',goals:[['iron',3],['trees',14]],item:1},
  {name:'月下鱼市',goals:[['fish',5],['cooked',2]],item:2},
  {name:'河谷丰收',goals:[['cycles',6],['round',1]],item:0},
  {name:'巨木试炼',goals:[['giant',2],['crit',4]],item:3},
  {name:'寻金航线',goals:[['rare',2],['uses',3]],item:0},
  {name:'船长之约',goals:[['round',2],['trees',10]],item:1}
]
// Each of the six destinations keeps its specialty and rotates through
// ten companion objectives. Do not change an old save's in-flight contract.
const companion:Goal[]=[['trees',10],['fish',4],['crit',4],['cycles',4],['gold',1],['uses',3],
  ['iron',2],['rare',1],['giant',1],['round',1],['cooked',2]]
function masterStage(n:number,varied:boolean):Stage{
  const route=routes[n%routes.length],tier=Math.min(5,Math.floor(n/routes.length))
  const [main,original]=route.goals
  const choices=[original,...companion.filter(([stat])=>stat!==main[0]&&stat!==original[0])]
  const leg=varied?Math.floor(n/routes.length)%choices.length:0
  const goals=[main,choices[leg]].map(([stat,goal]):Goal=>[stat,goal+Math.floor(goal*tier/4)])
  return {...route,goals,story:'只统计本轮新增进度。每六次出航升一阶，难度在六阶封顶。',wood:-(80+tier*20),
    unlock:'声望 +100 · 每六十次出航完成一轮远征'}
}
// A partially restored profile may have lost counts but kept a later
// baseline. Repair it once on load so the next action advances the goal.
export function restoreStart(d:Save,raw:unknown){
  const j=d.journal
  if(j.chapter!==chapters.length)return
  const stats=totals(d)
  j.start=masterStage(j.master,j.varied).goals.map(([key],i)=>{
    const value=Array.isArray(raw)?raw[i]:undefined
    return Number.isSafeInteger(value)&&value>=0?Math.min(value,stats[key]):stats[key]
  })
}
export function mission(d:Save){
  const j=d.journal,stats=totals(d),master=j.chapter===chapters.length
  const stage=chapters[j.chapter]??masterStage(j.master,j.varied)
  const goals=stage.goals.map(([stat,goal],i)=>{
    const value=Math.min(goal,stats[stat]-(master?Math.min(j.start[i],stats[stat]):0))
    const [label,to]=objectives[stat]
    return {stat,label,to,value,goal,done:value>=goal}
  })
  const next=goals.find(g=>!g.done)
  const shortage=Math.max(0,-stage.wood-d.wood)
  return {stage,goals,next,master,shortage,ready:!next&&!shortage,
    number:master?j.master+1:j.chapter+1,progress:goals.reduce((s,g)=>s+g.value/g.goal,0)/goals.length}
}
export function claim(d:Save){
  const {ready,stage,master}=mission(d)
  if(!ready)return
  const j=d.journal
  if(j.chapter===2)harvest(d) // Settle before the mixed-farm rate changes.
  d.wood+=stage.wood
  d.voyage.stock[stage.item]+=master?2:1
  if(master)j.master++
  else j.chapter++
  if(j.chapter===chapters.length){
    const stats=totals(d)
    j.varied=true
    j.start=masterStage(j.master,j.varied).goals.map(([key])=>stats[key])
  }
  return stage
}
export function badges(d:Save){
  const stats=totals(d)
  const entries:[string,Stat,number][]=[
    ['百步穿杨','crit',25],['万木成林','trees',150],['金枝收藏家','gold',10],
    ['全能旅人','items',4],['河神眷顾','species',5],['雨林密友','animals',7],
    ['斧具大师','axes',6],['灯火通明','house',8],['丰饶之地','cycles',100],
    ['远洋船长','round',12],['千木传说','trees',1000],['星海航家','master',30]
  ]
  return entries.map(([name,key,goal])=>({name,label:objectives[key][0],goal,value:Math.min(goal,stats[key])}))
}

// Resolve missing ingredients before directing the player to a locked action.
export function guidance(d:Save,to:string):{to:string,text:string}{
  const c=d.camp,basket=basketSize(c),recipe=nextBuild(c.level)
  if(to==='house'&&c.level<8){
    if(recipe.food>basket)return {to:'fish',text:'建造还缺 '+(recipe.food-basket)+' 条鱼'}
    if(recipe.plume>c.feathers)return c.residents.length?{to:'farm',text:'喂食后收取彩羽'}:guidance(d,'farm')
    if(d.wood<recipe.wood)return {to:'forest',text:'建造还缺 '+(recipe.wood-d.wood)+' 原木'}
    return {to,text:'建造'+recipe.name}
  }
  if(to==='farm'&&!c.residents.length){
    if(!c.level)return guidance(d,'house')
    if(!c.slots&&d.wood<6)return {to:'forest',text:'围栏需要 6 原木'}
    if(!basket&&!speciesIds.some(i=>d.found.includes(i)))return {to:'fish',text:'钓一条鱼去放养'}
    return {to,text:c.slots?'邀请伙伴入住':'建围栏与鱼塘'}
  }
  if(to==='fire'){
    if(c.level<3)return guidance(d,'house')
    if(c.meals>25)return {to:'forest',text:'先砍 '+(c.meals-25)+' 棵再烤鱼'}
    if(!basket)return {to:'fish',text:'先钓一条鱼来烤'}
  }
  if(to==='pouch'&&d.voyage.bait&&d.voyage.stock.every((n,i)=>i===1||!n))
    return {to:'fish',text:'金饵已挂好，先去钓鱼'}
  if(to==='pouch'&&d.voyage.stock.every(n=>!n))return {to:'supplies',text:'兑换主动道具'}
  if(to==='shop'&&d.wood<16&&!d.owned.includes(1))return {to:'forest',text:'精钢手斧需 16 原木'}
  return {to,text:''}
}
export function baitCatch(d:Save,night:boolean){
  const v=d.voyage
  if(d.journal.chapter>=2){
    if(v.mode&&v.progress===0&&v.order>=4)return v.order-1
    const caught=d.camp.caught
    if(!caught[3]!==!caught[4])return caught[3]?4:3
  }
  return Math.random()<(night?.46:.31)?4:3
}
export function mixed(c:CampData){
  return c.residents.some(r=>r.kind<4)&&c.residents.some(r=>r.kind>=4)
}
export function production(d:Save,i:number,t?:number){
  const c=d.camp,y=yieldFor(c,c.residents[i],t)
  if(d.journal.chapter>=3&&mixed(c))y.wood+=y.cycles
  return y
}
export function harvest(d:Save,t=Math.floor(Date.now()/1000)){
  let wood=0,feathers=0
  d.camp.residents.forEach((r,i)=>{
    const y=production(d,i,t)
    if(!y.cycles)return
    wood+=y.wood
    feathers+=y.feathers
    d.journal.cycles+=y.cycles
    r.last=t-(t-r.last)%y.period
  })
  d.wood+=wood
  d.camp.feathers+=feathers
  return {wood,feathers}
}
