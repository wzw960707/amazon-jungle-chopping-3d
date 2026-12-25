import {readJournal,restoreStart,type Journal} from './journal'
import {readVoyage,type Voyage} from './voyage'
import {readCamp,type CampData} from '../camp/state'
export const species = [
  {name:'普通红木', hp:6, wood:8, r:0.64, h:8, bark:0xa87150, crown:0x6c963d},
  {name:'高大木棉', hp:10, wood:15, r:0.78, h:11, bark:0x95816a, crown:0x95ab4f},
  {name:'热带棕榈', hp:4, wood:5, r:0.35, h:5.5, bark:0xac8758, crown:0x6ac933},
  {name:'发光铁木', hp:16, wood:28, r:0.68, h:8.2, bark:0x756b70, crown:0x3a9369},
  {name:'巨型古树', hp:24, wood:45, r:1.12, h:12, bark:0x795a43, crown:0x57823d},
]
export const golden={name:'黄金古树',hp:12,wood:42}
export const ranks=[
  {count:0,name:'雨林新手'}, {count:1,name:'初试锋芒'}, {count:5,name:'林间好手'},
  {count:15,name:'逐光猎手'}, {count:35,name:'伐木大师'}, {count:80,name:'雨林守望者'},
  {count:150,name:'古树传说'}
]
export function rankIndex(felled:number){
  let index=0
  while(index+1<ranks.length&&felled>=ranks[index+1].count)index++
  return index
}
export const axes = [
  {name:'石斧', power:1, speed:1.75, range:3.6, splash:0, cost:0, trail:'#f5fff8'},
  {name:'精钢手斧', power:2, speed:2.1, range:3.9, splash:0, cost:16, trail:'#91daff'},
  {name:'重型伐木斧', power:4, speed:1.65, range:4.1, splash:2.8, cost:45, trail:'#ff9651'},
  {name:'双持战斧', power:3, speed:3.2, range:4.3, splash:3.8, cost:80, trail:'#dba4ff'},
  {name:'黄金砍刀', power:5, speed:2.6, range:4.6, splash:4.8, cost:150, trail:'#ffe55a'},
  {name:'灵魂激光锯', power:6, speed:3.5, range:5, splash:5.5, cost:250, trail:'#50fff1'},
]
export const times = ['晨曦微光','热带正午','雨林日落','荧光之夜']
export const weathers = ['热带晴空','林间薄雾','热带阵雨','雷暴暴雨','雨后初霁','动态天气']
export const AUTO=5
export const quality = ['流畅','均衡','高清']
export const CUT = 1.26
export interface Save {
  journal:Journal
  voyage:Voyage
  camp:CampData
  wood: number
  pending: number
  pendingFeather:boolean
  felled: number
  critical: number
  golden: number
  found: number[]
  owned: number[]
  axe: number
  cinema: boolean
  third: boolean
  fever: boolean
  sound: boolean
  ambient: boolean
  shake: boolean
  hints: boolean
  time: number
  weather: number
  flashes: boolean
  quality: number
}
const key = 'amazon-forest-save-1'
let snapshot:string|null=null
let recoveryNeeded=false
export let storageIssue=''
export function load(): Save {
  storageIssue=''
  recoveryNeeded=false
  const initial: Save = {journal:readJournal(),voyage:readVoyage(),camp:readCamp(),wood:0,pending:0,pendingFeather:false,found:[],felled:0,critical:0,golden:0,owned:[0],axe:0,cinema:false,third:false,fever:false,sound:true,ambient:true,
    shake:!matchMedia('(prefers-reduced-motion: reduce)').matches,hints:true,time:0,weather:AUTO,flashes:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:innerWidth < 700 || navigator.hardwareConcurrency<=2 ? 1 : 2}
  try {
    snapshot=localStorage.getItem(key)
    let data
    try{
      data=JSON.parse(snapshot??'{}')
      if(!data||typeof data!=='object'||Array.isArray(data))throw new Error()
    }catch{
      // Keep the unreadable file for recovery before initializing a fresh game.
      recoveryNeeded=true
      localStorage.setItem(key+'-recovery',snapshot!)
      recoveryNeeded=false
      storageIssue='旧存档无法读取，已备份原始记录'
      return initial
    }
    for (const k of Object.keys(initial) as (keyof Save)[]) {
      if (typeof initial[k]==='boolean' && typeof data[k]==='boolean') Object.assign(initial,{[k]:data[k]})
    }
    for (const k of ['wood','felled','critical','golden'] as const) if (Number.isSafeInteger(data[k]) && data[k]>=0) initial[k]=data[k]
    // A reload between the fall and the final pickup must not lose a reward.
    if(Number.isSafeInteger(data.pending)&&data.pending>0&&Number.isSafeInteger(initial.wood+data.pending))
      initial.wood+=data.pending
    if(Array.isArray(data.found))initial.found=[0,1,2,3,4,5,6].filter(i=>data.found.includes(i))
    initial.journal=readJournal(data.journal,initial.golden)
    initial.camp=readCamp(data.camp)
    if(initial.pendingFeather&&Number.isSafeInteger(data.pending)&&data.pending>=3)initial.camp.feathers++
    initial.pendingFeather=false
    initial.voyage=readVoyage(data.voyage)
    if(initial.voyage.mode)initial.fever=false
    if (Array.isArray(data.owned)) initial.owned=axes.map((_,i)=>i).filter(i=>!i || data.owned.includes(i))
    restoreStart(initial,data.journal?.start)
    if (initial.owned.includes(data.axe)) initial.axe=data.axe
    for (const [k,choices] of [['time',times],['weather',weathers],['quality',quality]] as const)
      if (Number.isInteger(data[k]) && choices[data[k]]) initial[k]=data[k]
  } catch { storageIssue='存储不可用，进度仅保留到本页关闭' }
  return initial
}
export let revision=0
export function save(data:Save){
  revision++
  try {
    // A background tab must not overwrite a newer save when it regains focus.
    if(localStorage.getItem(key)!==snapshot){
      storageIssue='其他页面已更新进度，请刷新载入最新存档'
      return
    }
    if(recoveryNeeded){
      localStorage.setItem(key+'-recovery',snapshot!)
      recoveryNeeded=false
      storageIssue='旧存档无法读取，已备份原始记录'
    }
    const next=JSON.stringify(data)
    if(next!==snapshot)localStorage.setItem(key,next)
    snapshot=next
    if(storageIssue.startsWith('存储'))storageIssue=''
  } catch { storageIssue='存储不可用，进度仅保留到本页关闭' }
}
