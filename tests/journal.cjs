// Run with node tests/journal.cjs. Exercise the actual save decoder and economy.
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const source=buildSync({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/game/data'
  export * from './src/camp/state'
  export * from './src/game/journal'
  export * from './src/game/voyage'
`},write:false,bundle:true,platform:'node',format:'cjs'}).outputFiles[0].text
const mod={exports:{}}
new Function('module',source)(mod)
const {claim,mission,harvest,save,load,baitCatch,readJournal,totals,badges,petPartner,guidance,readCamp}=mod.exports
let file='{}'
global.innerWidth=1120
global.matchMedia=()=>({matches:false})
global.localStorage={getItem:()=>file,setItem:(k,v)=>file=v}
assert.deepEqual(readJournal({chapter:-1,cycles:2.1,master:40,trees:[-1,3]}).trees,[0,3,0,0,0,0])
file=JSON.stringify({wood:11,pending:4,golden:2,camp:{level:2,slots:2,basket:[1],residents:[{kind:0},{kind:5}]}})
const legacy=file
file=JSON.stringify({wood:5,pending:11,pendingFeather:true,camp:{feathers:4}})
const picked=load()
assert.equal(picked.wood,16)
assert.equal(picked.camp.feathers,5)
save(picked)
assert.equal(load().camp.feathers,5)
const stamp=Math.floor(Date.now()/1000)
const testCamp=readCamp({level:2,slots:2,residents:[{kind:2,pet:stamp+12},{kind:2},{kind:8}]})
assert.deepEqual(testCamp.residents.map(r=>r.kind),[2,8])
const frog=testCamp.residents.shift()
assert.equal(petPartner(testCamp,frog,stamp+11),false)
assert.equal(petPartner(testCamp,frog,stamp+12),true)
assert.equal(petPartner(readCamp(testCamp),{kind:2,pet:0},stamp+13),false)
assert.equal(petPartner(testCamp,frog,stamp+36),true)
file=legacy
let d=load()
assert.equal(d.wood,15)
save(d)
assert.equal(load().wood,15)
assert.deepEqual(d.journal.trees,[0,0,0,0,0,2])
assert.equal(totals(d).species,2)
assert.equal(claim(d),undefined)
d.felled=4
claim(d)
assert.equal(d.wood,31)
assert.equal(claim(d),undefined)
d.owned.push(1)
d.journal.uses[1]++
claim(d)
assert.equal(d.journal.chapter,2)
d.camp.caught[3]=1
assert.equal(baitCatch(d,false),4)
Object.assign(d.voyage,{mode:true,order:4,progress:0,round:1})
assert.equal(baitCatch(d,false),3)
const t=Math.floor(Date.now()/1000)
for(const r of d.camp.residents)Object.assign(r,{last:t-3600,fed:t-3540})
assert.deepEqual(harvest(d,t),{wood:368,feathers:4})
assert.deepEqual(harvest(d,t),{wood:0,feathers:0})
claim(d)
assert.equal(harvest(d,t+24).wood,6)
assert.equal(harvest(d,t+25).wood,0)
Object.assign(d,{felled:50,golden:3})
Object.assign(d.journal,{trees:[12,9,10,10,6,3],cooked:1})
Object.assign(d.camp,{level:8,caught:[3,3,1,1,1]})
d.voyage.round=3
for(let i=3;i<6;i++)assert.ok(claim(d))
assert.equal(mission(d).master,true)
d.camp.meals=30
assert.equal(guidance(d,'fire').to,'forest')
d.camp.meals=0
const prior=readJournal({chapter:6,master:7,start:[9,4]})
assert.deepEqual(mission({...d,journal:prior}).goals.map(g=>g.stat),['fish','cooked'])
const raise={gold:n=>d.golden+=n,iron:n=>d.journal.trees[3]+=n,trees:n=>d.felled+=n,fish:n=>d.camp.caught[0]+=n,
  cooked:n=>d.journal.cooked+=n,cycles:n=>d.journal.cycles+=n,round:n=>d.voyage.round+=n,
  giant:n=>d.journal.trees[4]+=n,crit:n=>d.critical+=n,rare:n=>d.camp.caught[4]+=n,uses:n=>d.journal.uses[0]+=n}
const variants=new Set()
for(let i=0;i<121;i++){
  save(d)
  d=load()
  assert.equal(d.journal.master,i)
  assert.equal(mission(d).progress,0)
  const {goals,stage}=mission(d)
  variants.add(goals.map(g=>g.stat).join('/'))
  assert.notEqual(goals[0].stat,goals[1].stat)
  assert.ok(-stage.wood>=80&&-stage.wood<=180)
  for(const g of goals)raise[g.stat](g.goal)
  d.wood=-stage.wood-1
  assert.equal(claim(d),undefined)
  d.wood++
  assert.equal(claim(d).name,stage.name)
  assert.equal(d.wood,0)
  assert.equal(claim(d),undefined)
}
assert.equal(variants.size,60)
assert.equal(badges(d).at(-1).value,30)
console.log('PASS legacy, pending, chapters 1-6, rare bait, capped offline and mixed yields, pet cooldown, pending feather, 121 master voyages across 60 goal pairs with reloads and double-claim protection')

const {record,orderInfo,readVoyage,ready,redeem,exchange}=mod.exports
for(const order of [0,1,2,3,4,5]){
  const v=d.voyage=readVoyage({order})
  const o=orderInfo(order)
  const action=()=>record(v,order<3?'tree':'fish',order===1?3:order-1,order===2)
  action()
  assert.equal(v.progress,0)
  v.mode=true
  record(v,order<3?'fish':'tree',0)
  assert.equal(v.progress,0)
  for(let i=0;i<o.goal;i++)action()
  assert.ok(ready(v))
  const prev=d.wood
  assert.equal(redeem(d),o)
  assert.equal(d.wood,prev+o.wood)
  assert.equal(redeem(d),undefined)
  assert.equal(v.stock[o.item],2)
}
d.wood=d.camp.feathers=0
d.camp.basket.fill(0)
for(const currency of ['wood','plume','fish']){
  assert.doesNotMatch(exchange(d,1,currency),/已兑换/)
  assert.equal(d.voyage.stock[1],1)
}
Object.assign(d,{felled:1000,critical:25,golden:10,found:[0,1,2,3,4,5,6],owned:[0,1,2,3,4,5]})
d.camp.gear=2;d.voyage.round=12;d.journal.uses=[1,2,3,4]
save(d)
d=load()
assert.equal(badges(d).filter(b=>b.value===b.goal).length,12)
const t2=totals(d)
assert.equal(t2.kinds+t2.species+t2.animals+t2.axes+1+t2.gear+t2.house,35)
file=JSON.stringify({felled:40,journal:{chapter:6,trees:[1,2,0,7],start:[500]}})
d=load()
assert.deepEqual(d.journal.start,[7,40])
d.journal.trees[3]++
d.felled++
assert.deepEqual(mission(d).goals.map(g=>g.value),[1,1])
let recovery
file='{broken'
global.localStorage.setItem=(k,v)=>{
  if(k.endsWith('-recovery'))throw new Error('quota')
  file=v
}
d=load()
save(d)
assert.equal(file,'{broken')
global.localStorage.setItem=(k,v)=>{if(k.endsWith('-recovery'))recovery=v;else file=v}
save(d)
assert.equal(recovery,'{broken')
assert.equal(load().wood,0)
console.log('PASS all six orders, insufficient funds, 35/35 collection and 12/12 badges, malformed baselines and damaged-file backup under quota pressure')
