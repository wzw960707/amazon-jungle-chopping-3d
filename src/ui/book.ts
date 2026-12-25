import { axes, golden, species, type Save } from '../game/data'
import { badges, chapters, guidance, mission, totals } from '../game/journal'
import { supplies } from '../game/voyage'
import { fish, nextBuild, tackle } from '../camp/state'
import { fieldGuide } from '../world/animals'
import { charm, icon, toolIcon } from './icons'

export const crest=`<svg viewBox="0 0 54 54" class="crest" aria-hidden="true">
  <circle cx="27" cy="27" r="23" fill="#183c37" stroke="#dcaa56" stroke-width="2"/>
  <circle cx="27" cy="27" r="19" fill="none" stroke="#fbda84" stroke-dasharray="1 4"/>
  <path fill="#ecbc64" d="m27 5 3 19 18 3-18 3-3 19-3-19-18-3 18-3z"/>
  <g transform="rotate(35 27 27)"><path fill="#fff5c5" d="M27 2 34 27 27 52 20 27Z"/>
  <path fill="#ffa73b" d="m27 2 7 25h-7Z"/><path fill="#38cba0" d="m20 27 7 25V27Z"/>
  <path fill="#139072" d="m27 52 7-25h-7Z"/></g><circle cx="27" cy="27" r="3" fill="#114c43" stroke="#fff0aa"/></svg>`
const forestArt=`<svg viewBox="0 0 450 136" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="354" cy="40" r="34" fill="#ffe091" opacity=".22"/><circle cx="354" cy="40" r="25" fill="#ffe6a0"/>
  <path d="M0 64Q90 4 152 50L230 9Q300 71 327 52L390 31Q407 34 450 12V136H0" fill="#56877b"/>
  <path d="M0 34 140 58 274 39Q314 73 349 66L450 39V136H0" fill="#316c5c"/>
  <path d="M0 83Q194 59 308 81L450 65V136H0" fill="#184837"/>
  <path d="M340 78Q260 84 351 91T271 136H169Q236 118 323 108T298 92Q242 83 340 78" fill="#e6bd72"/>
  <path d="M298 21q5-2 9 3 2-6 8-6M318 32q4-2 7 2 2-4 6-4" stroke="#20423c" stroke-width="2" fill="none"/>
  <g fill="#0b322b">
  <path d="M450 52Q422 71 404 102L402 45Q401 93 388 113L450 95V136H219Q302 115 380 111L415 48Z"/>
  ${[[405,46,1],[380,75,.48],[438,28,1.32]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0Q-20-32-42-14L-24-12L-27-7L-16-9L0 0Q-35-10-42 15L-21 5L-22 10L-8 3Q-15 8-17 31L-6 16L-3 18L0 3Q1 45-12 86L0 86L4 2L19 24Q18 7 8 3L19 6L19 3L39 12Q28-12 6-3L28-16Q13-23 3-6Q5-27-11-36Z"/></g>`).join('')}
  </g></svg>`
export type BookPage='journal'|'atlas'|'medals'
export const isBook=(s:string):s is BookPage=>s==='journal'||s==='atlas'||s==='medals'
const tabs={journal:'探索',atlas:'图鉴',medals:'成就'}
const places:Record<string,string>={forest:'去砍树',house:'去木屋',fish:'去钓鱼',farm:'去养殖',shop:'去商店',
  captain:'找船长',fire:'去烤鱼',animals:'看线索',trees:'去追踪',pouch:'用道具',supplies:'去补给'}
const bar=(v:number)=>'<div class="progress"><i style="width:'+v*100+'%"></i></div>'
export function task(d:Save){
  const m=mission(d),n=m.next
  const route=n?guidance(d,n.to):{to:'forest',text:''}
  const label=n?(n.stat==='trees'&&!d.felled?'按住挥斧 · 砍倒首树':route.text||n.label+' '+n.value+'/'+n.goal):m.shortage?'出航还缺 '+m.shortage+' 原木':'达成 · 领取奖励'
  return {m,route,label,title:(m.master?'大师 '+m.number+' · ':String(m.number).padStart(2,'0')+' · ')+m.stage.name}
}
function itinerary(d:Save,preview:number){
  const {m,route}=task(d)
  const i=preview>=0?preview:d.journal.chapter
  const current=i===d.journal.chapter,stage=chapters[i]??m.stage
  const steps=chapters.map((c,k)=>`<button aria-label="${c.name}" aria-pressed="${i===k}" data-action="chapter-${k}" class="${k<d.journal.chapter?'past':''}">${k<d.journal.chapter?icon('check'):k+1}</button>`).join('')
  const hero=`<div class="postcard">${forestArt}<small>${i===chapters.length?'大师航程　'+m.number:'雨林探索　/　0'+(i+1)+'　共六章'}</small>
      <strong>${stage.name}</strong></div><div class="route">${steps}<button aria-label="大师航程" data-action="chapter-6" aria-pressed="${i===6}" ${m.master?'':'disabled'}>${icon('sparkle')}</button></div>`
  const active=m.master&&current
  const goals=current?m.goals:mission({...d,journal:{...d.journal,chapter:i}}).goals
  const list=goals.map(g=>{
    const dest=guidance(d,g.to),done=i<d.journal.chapter||g.done
    const action=places[dest.to]??'追踪'
    return `<div class="objective ${done?'met':''}"><div><b>${g.label}</b>${!done&&current&&dest.text?'<small>'+dest.text+'</small>':''}</div>
      <span>${done?g.goal:g.value} / ${g.goal}</span>${done?icon('check'):current?`<button data-action="go-${dest.to}">${action}</button>`:''}</div>`
  }).join('')
  const prize=`<div class="prize">${charm(stage.item)}<div><b>${active?'交付 '+(-stage.wood)+' 原木':'+'+stage.wood+' 原木'}　${supplies[stage.item].name} × ${active?2:1}</b><small>${stage.unlock}</small></div></div>`
  const cta=!current?'<button class="done" data-action="journal">回到当前目标</button>':
    m.ready?'<button class="done claim" data-action="claim">'+icon('sparkle')+(active?'交付并出航':'领取章节奖励')+'</button>':
    `<button class="done" data-action="go-${route.to}">${m.shortage&&!m.next?'出航还缺 '+m.shortage+' 原木 · 去砍树':(places[route.to]??'去追踪')+'　›'}</button>`
  return hero+'<p>'+stage.story+'</p>'+list+prize+cta+(current?'<p class="upcoming">下一站　'+(chapters[i+1]?.name??(active?'下一轮大师挑战':'大师航程'))+'</p>':'')
}

const groups=['树木','鱼类','动物','工具','建筑']
const emblems=['tree','fish','paw','shop','house'] as const
const treeHints=['起点正前方','河湾与林地南端','留意细长的树干','青色荧光菌环绕树干','深林中最粗壮的树干','随机生长的金色变种']
const fishHints=['在河岸抛竿','雨天更活跃','夜间常出没','雨天或用金饵','夜间或用金饵']
function collection(d:Save,category:number){
  const t=totals(d),c=d.camp
  const amounts=[t.kinds,t.species,t.animals,t.axes+1+c.gear,t.house],sizes=[6,5,7,9,8]
  const count=amounts.reduce((a,b)=>a+b,0),total=sizes.reduce((a,b)=>a+b,0)
  const group=groups.map((name,i)=>`<button data-action="group-${i}" aria-pressed="${i===category}">${icon(emblems[i])}${name}<small>${amounts[i]}/${sizes[i]}</small></button>`).join('')
  const card=(name:string,known:boolean,hint:string,stamp:string,action='',picture=icon(emblems[category]))=>
    `<div class="specimen ${known?'known':''}"><span>${picture}</span><div><b>${name}</b><small>${hint}</small></div>
      ${action?`<button data-action="go-${action}">${stamp}</button>`:`<small>${stamp}</small>`}</div>`
  let list=''
  if(!category){
    list=[...species,golden].map((s,i)=>{
      const n=d.journal.trees[i]
      return card(s.name,!!n,treeHints[i]+' · '+s.wood+' 原木'+(n?' · 已伐 '+n:''),
        d.journal.chapter?'追踪':n?'已收录':'待收录',d.journal.chapter?'tree'+i:'')
    }).join('')+'<p>'+(d.journal.chapter?'追踪会自动靠近并挥出一斧。移动或转向可以取消。找不到目标时，先砍其他树，等树桩再生。':'完成营地初建后可追踪任意树种。')+'</p>'
  }else if(category===1)list=fish.map((s,i)=>card(s.name,!!c.caught[i],fishHints[i]+' · '+s.price+' 原木',
    c.caught[i]?'捕获 '+c.caught[i]:'去钓鱼','fish',`<span style="color:#${s.color.toString(16).padStart(6,'0')}">${icon('fish')}</span>`)).join('')
  else if(category===2)list=fieldGuide.map(([name,hint],i)=>card(name,d.found.includes(i),hint,d.found.includes(i)?'已发现':'待发现')).join('')+'<button class="done" data-action="climate">调整天气与时段</button>'
  else if(category===3)list=axes.map((a,i)=>card(a.name,d.owned.includes(i),'伤害 '+a.power+' · '+a.speed+' 次/秒',
    d.owned.includes(i)?'已拥有':a.cost+' 原木','shop',toolIcon(i))).join('')+
    tackle.map((name,i)=>card(name,c.gear>=i,'收竿窗口 +'+(.7*i).toFixed(1)+' 秒',c.gear>=i?'已拥有':'去升级','gear',icon('fish'))).join('')
  else list=Array.from({length:8},(_,i)=>card(nextBuild(i).name,i<c.level,nextBuild(i).benefit,i<c.level?'已建成':'去木屋','house')).join('')
  return `<div class="summary">雨林图鉴 <b>${count} / ${total}</b>${bar(count/total)}</div><div class="categories">${group}</div>`+list
}
function trophies(d:Save){
  const all=badges(d),earned=all.filter(b=>b.value===b.goal).length,n=d.journal.master
  return `<div class="summary">${icon('medal')} 成就　${earned} / ${all.length}<b>大师声望　${n*100}</b>${bar(earned/all.length)}</div>
    <p>${d.journal.chapter<6?'完成秘境传说后，每次大师航程都能获得声望。':'大师 '+(1+Math.floor(n/6))+' 阶 · 再出航 '+(6-n%6)+' 次晋阶 · 远征 '+(Math.floor(n/60)+1)+'　'+(n%60)+'/60'}</p>
    <div class="trophies">${all.map(b=>`<article class="${b.value===b.goal?'earned':''}">${icon('medal')}<b>${b.name}</b><small>${b.label}　${b.value}/${b.goal}</small>${bar(b.value/b.goal)}</article>`).join('')}</div>`
}
export function book(d:Save,p:BookPage,category:number,preview:number){
  const nav=Object.entries(tabs).map(([key,label])=>`<button data-action="${key}" aria-pressed="${p===key}">${label}</button>`).join('')
  return '<div class="bookTabs">'+nav+'</div>'+(p==='journal'?itinerary(d,preview):p==='atlas'?collection(d,category):trophies(d))
}
