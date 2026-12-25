import {harvest,mixed,production} from '../game/journal'
import {V} from '../world/geo'
import {save,type Save} from '../game/data'
import type {Explorer} from '../game/explorer'
import type {Game} from '../game/game'
import {offers,orderInfo,ready,redeem,supplies} from '../game/voyage'
import {Evening} from './evening'
import {Captain} from './captain'
import {Lodge} from './lodge'
import {Fishing} from './fishing'
import {Garden} from './garden'
import {basketSize,bonus,consume,fish,nextBuild,now,petPartner,pets,speciesIds,tackle} from './state'
import './camp.css'

const angles=['围炉近景','木屋全景','月下鱼塘','雨林星空']
type View='fire'|'captain'|'house'|'fish'|'farm'
const $=(id:string)=>document.getElementById(id)!
const button=(key:string,text:string,cls='')=>'<button class="'+cls+'" data-do="'+key+'">'+text+'</button>'
const names=[...pets,...fish.map(f=>f.name)]
const glyph=(path:string)=>'<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const icons={
  fire:glyph('M11 2q8 7 6 11l3-3q3 11-8 12Q0 20 6 9l2 4q5-4 3-11M8 21q-1-4 4-7 5 4 3 7'),
  captain:glyph('M12 8v13M8 12h8M3 14q1 6 9 7 8-1 9-7M2 17l1-3 3 1m12 0 3-1 1 3M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0'),
  house:glyph('M2 12 12 3l10 9M5 10v9h14v-9M9 19v-6h6v6M7 19v3m10-3v3'),
  fish:glyph('M3 12q8-10 15 0-7 10-15 0m15 0 4-5v10zm-10-1h.2M9 6l4-2 2 4'),
  farm:glyph('M11 21v-7Q2 14 2 6q9 0 9 8m0 2Q11 3 22 3q0 11-11 13M5 21h13')
}
const panelTitle={fire:'围炉休憩',captain:'老船长 · 丛林悬赏',house:'高脚木屋',fish:'河畔钓鱼',farm:'生态养殖'}
export class Camp{
  view:View|null=null
  private drawer=false
  private lodge:Lodge
  private evening:Evening
  private angle=0
  focusDistance=4
  private captain:Captain
  private garden:Garden
  fishing:Fishing
  private data:Save
  private ui=document.createElement('div')
  private message=0
  private lastPhase=''
  private lastSecond=0
  private lastEntry=''
  private lastBuild=-10
  private clock=0
  private destination=new V()
  private cue=new V()
  constructor(private game:Game){
    this.data=game.data
    const scene=game.world.scene
    this.lodge=new Lodge(scene,this.c)
    this.evening=new Evening(scene)
    this.captain=new Captain(scene)
    this.garden=new Garden(scene,this.c)
    this.fishing=new Fishing(game.world,this.data,game.audio)
    this.fishing.onLift=i=>{
      if(i>=3&&this.data.shake)this.game.director.start('fish')
    }
    this.fishing.onCatch=()=>{
      if(ready(this.data.voyage)&&this.data.voyage.order>=3)this.note('悬赏完成 · 找船长领奖')
    }
    this.ui.id='haven'
    this.ui.innerHTML=`
      <div id="entry">
        <button id="visit" class="glass" data-do="visit"></button>
        <button id="angling" class="glass" data-do="angling">${icons.fish}钓鱼<kbd>F</kbd></button>
      </div>
      <div id="retreat" hidden>
        <div class="campbar">
          ${button('leave','‹ 返回雨林','exit')}
          <div class="places glass">${button('house',icons.house+'木屋')}${button('fish',icons.fish+'钓鱼')}${button('farm',icons.farm+'养殖')}${button('captain',icons.captain+'船长')}${button('fire',icons.fire+'篝火')}</div>
          <div id="resources" class="glass"></div>
        </div>
        <button id="campQuest" data-do="journal"></button>
        <div id="campTip" role="status"></div>
        <div id="biteCue" hidden>咬钩了！</div>
        <div id="tension" hidden><span></span><i></i></div>
        <div id="quick"></div>
        <section id="ledger" hidden></section>
      </div>`
    document.body.append(this.ui)
    this.ui.addEventListener('pointerdown',()=>game.audio.unlock())
    game.input.sceneHold=()=>{
      if(this.drawer||!this.fishing.pulling)return false
      this.fishing.action()
      return true
    }
    // After a fast swipe some touch browsers omit the next compatibility
    // click. Handle the two camera controls on release and deduplicate it.
    let cameraTap:{id:number,x:number,y:number,button:HTMLButtonElement}|undefined
    let pull=-1
    this.ui.addEventListener('pointerdown',e=>{
      const target=(e.target as HTMLElement).closest('button')
      cameraTap=undefined
      if(!target||e.button!==0)return
      if(e.pointerType==='touch'&&target.matches('[data-do=center],[data-do=camera]')){
        cameraTap={id:e.pointerId,x:e.clientX,y:e.clientY,button:target}
      }
      if(target.dataset.do!=='cast')return
      pull=-1
      if(!this.fishing.pulling)return
      pull=e.pointerId
      target.setPointerCapture(pull)
      game.input.buttonHeld=true
      this.fishing.action()
    })
    this.ui.onlostpointercapture=this.ui.onpointercancel=this.ui.onpointerup=e=>{
      if(e.pointerId===pull)game.input.buttonHeld=false
      if(e.type==='pointerup'&&cameraTap?.id===e.pointerId&&
        Math.hypot(e.clientX-cameraTap.x,e.clientY-cameraTap.y)<=13){
        this.action(cameraTap.button.dataset.do!)
      }
    }
    this.ui.onclick=e=>{
      const target=(e.target as HTMLElement).closest('button')
      if(!target)return
      target.blur()
      game.audio.unlock()
      if(e.detail&&(target===cameraTap?.button||target.dataset.do==='cast'&&pull>=0))return
      this.action(target.dataset.do!)
    }
  }
  private tap=(x:number,y:number)=>{
    if(this.drawer){this.panel(false);return}
    if(this.view==='fire')this.action('angle')
    else if(this.view==='fish')this.action('cast')
    else if(this.view==='farm'&&this.c.residents.length){
      const index=this.garden.pick(x,y,this.game.camera)
      if(index>=0)this.action('pet:'+index)
      else this.panel(true)
    }
    else this.panel(true)
  }
  private get c(){return this.data.camp}
  private context(){
    const {x,z}=this.game.player
    if(this.c.level>=3&&Math.hypot(x+.61,z-4.68)<1.18)return 'fire'
    if(x<this.game.bankAtPlayer+1.65&&Math.abs(z-1.23)<1.12)return 'captain'
    if(Math.hypot(x+.62,z-8.85)<2.09&&this.c.level)return 'farm'
    if(this.c.level&&x<.62&&z<5.8&&z>1.9)return 'fish'
    if(x<this.game.bankAtPlayer+1.98)return 'fish'
    return 'house'
  }
  key(key:string){
    if(this.game.paused)return false
    if(this.view&&key==='KeyX'){this.game.centerView();return true}
    if(this.view==='fish'){
      if(['KeyW','KeyA','KeyS','KeyD','Backspace'].includes(key)){
        this.leave();return true
      }
      if(key==='Space'||key==='KeyF'||key==='KeyE'){
        if(this.drawer)this.panel(false)
        else this.action('cast')
        return true
      }
    }
    if(key==='KeyC'||key==='KeyF'||key==='KeyE'){
      this.action(key==='KeyC'?'house':key==='KeyF'?'fish':'visit')
      return true
    }
    if(key==='KeyR'){this.open('fire');return true}
    if(key==='KeyQ'){this.open('captain');return true}
    if(!this.view)return false
    if(key==='Escape')this.drawer?this.panel(false):this.leave()
    if(key==='Space'&&this.view==='fire')this.action('angle')
    return true
  }
  note(s:string){
    // A new action should never be masked by the previous celebration.
    $('award').classList.remove('lit')
    $('campTip').textContent=s
    $('campTip').classList.add('visible')
    clearTimeout(this.message)
    this.message=window.setTimeout(()=>$('campTip').classList.remove('visible'),2300)
  }
  leave(){
    const night=this.view==='fire'
    this.view=null
    this.game.input.sceneTap=undefined
    if(night)this.game.configure()
    this.fishing.toggle(false)
    this.panel(false)
    document.body.classList.remove('visiting')
    $('retreat').hidden=true
    this.game.switchView(false)
  }
  open(v:View){
    if(v==='fire'&&this.c.level<3){
      this.open('house');this.note('木屋升到三级后，可围炉休憩')
      return
    }
    if(v==='fish'&&this.view===v){this.panel(false);return}
    if(!this.c.level&&v==='farm'){
      this.open('house');this.note('先用 8 原木搭起栈桥')
      return
    }
    this.game.switchView(true)
    const night=this.view==='fire'
    this.view=v
    this.game.input.sceneTap=this.tap
    if(night||v==='fire'){
      this.game.configure()
      this.angle=0
    }
    document.body.classList.add('visiting')
    $('retreat').hidden=false
    $('campTip').classList.remove('visible')
    for(const b of this.ui.querySelectorAll<HTMLButtonElement>('.places button'))b.setAttribute('aria-pressed',String(b.dataset.do===v))
    this.fishing.toggle(v==='fish')
    this.panel(v!=='fish'&&v!=='fire')
  }
  refresh(){
    if(this.view&&this.drawer)this.render()
    this.lastPhase=''
  }
  gear(){
    this.open('fish')
    this.panel(true)
  }
  private panel(open:boolean){
    this.game.input.clear()
    if(open&&this.game.input.locked)document.exitPointerLock()
    this.drawer=open
    $('ledger').hidden=!open
    $('quick').hidden=open
    this.lastPhase=''
    if(open){
      this.render()
      $('ledger').scrollTop=0
    }
  }
  private persist(){
    save(this.data)
    this.lastPhase=''
    if(this.drawer)this.render()
  }
  private pay(wood:number){
    if(this.data.wood<wood){this.note('还差 '+(wood-this.data.wood)+' 原木');return false}
    this.data.wood-=wood
    return true
  }
  private collect(){
    const {wood,feathers}=harvest(this.data)
    if(wood)this.game.audio.pickup()
    return wood?'收获 '+wood+' 原木 · '+feathers+' 彩羽':'伙伴还在收集，稍候再来'
  }
  private action(key:string){
    if(this.game.paused)return
    const [verb,arg]=key.split(':'),i=Number(arg)
    const c=this.c,g=this.game,a=g.audio,v=this.data.voyage
    if(verb!=='cast'||!this.fishing.pulling)a.tap()
    switch(verb){
      case 'journal':g.onKey('KeyG');return
      case 'leave':this.leave();return
      case 'angling':this.open('fish');return
      case 'visit':this.open(this.context());return
      case 'accept':
        if(v.order>=0||!offers(v).includes(i))return
        v.order=i;v.progress=0
        // Accepting and returning to an existing order use the same mode switch.
        this.resumeOrder()
        return
      case 'resume':this.resumeOrder();return
      case 'claim':{
        const reward=redeem(this.data)
        if(!reward)return
        g.onReward('悬赏完成',reward.wood+' 原木 · '+supplies[reward.item].name+' × 1'+(this.data.journal.chapter>=5?' · 彩羽 +2':''))
        if(this.data.journal.chapter>=5)c.feathers+=2
        break
      }
      case 'drop':
        if(ready(v))return
        v.order=-1;v.progress=0;v.mode=false
        this.note('委托已取消')
        break
      case 'bait':
        if(v.bait)this.note('黄金鱼饵已挂好 · 下次抛竿生效')
        else if(!v.stock[1])g.onKey('Supply')
        else this.note(g.use(1))
        this.lastPhase=''
        return
      case 'cook':
        if(this.view!=='fire')return
        if(!basketSize(c)){this.note('先去钓一条鱼');return}
        if(c.meals>25){this.note('烤鱼已备足，先去砍树吧');return}
        consume(c,1);this.data.journal.cooked++;c.meals+=5;this.evening.cook();this.angle=0
        a.sizzle();this.note('烤鱼就绪 · 接下来 '+c.meals+' 棵树每棵 +4 原木')
        break
      case 'angle':
        g.centerView()
        this.angle=(this.angle+1)%angles.length
        if(this.angle===2&&!c.slots)this.angle++
        this.note(angles[this.angle])
        return
      case 'fireworks':
        if(!v.stock[3])g.onKey('Supply')
        else this.note(g.use(3))
        this.lastPhase=''
        return
      case 'center':g.centerView();return
      case 'camera':this.game.onKey('KeyV');this.lastPhase='';return
      case 'fire':case 'captain':case 'house':case 'fish':case 'farm':this.open(verb);return
      case 'manage':this.panel(true);return
      case 'hide':this.panel(false);return
      case 'cast':
        if(this.drawer||!this.fishing.active)return
        if(this.fishing.canCast)this.game.director.stop()
        this.fishing.action()
        return
      case 'build':{
        const recipe=nextBuild(c.level)
        if(c.level>=8)return
        if(this.clock-this.lastBuild<1.3){this.note('木料正在就位');return}
        if(basketSize(c)<recipe.food||c.feathers<recipe.plume){this.note(basketSize(c)<recipe.food?'还差 '+(recipe.food-basketSize(c))+' 条鱼，去钓鱼':'还差 '+(recipe.plume-c.feathers)+' 彩羽，喂饱伙伴再收取');return}
        if(!this.pay(recipe.wood))return
        if(c.level>=4)harvest(this.data)
        consume(c,recipe.food);c.feathers-=recipe.plume;c.level++
        this.lastBuild=this.clock
        this.lodge.build();this.panel(false);a.hammer()
        if(this.data.shake)g.director.start('build')
        g.onReward('木屋 '+c.level+' 级',recipe.name)
        break
      }
      case 'sell':
        if(!c.basket[i])return
        c.basket[i]--;this.data.wood+=fish[i].price
        this.note(fish[i].name+'　+'+fish[i].price+' 原木');a.pickup()
        break
      case 'gear':
        if(c.gear>=2||!this.pay(c.gear?42:14))return
        g.onReward('渔具升级',tackle[++c.gear])
        break
      case 'expand':
        if(c.slots>=Math.min(4,c.level)){this.note('先升级木屋开放栏位');return}
        if(!this.pay(6+8*c.slots))return
        c.slots++;this.garden.sync();a.hammer();this.note('新增养殖位 · 陆地和鱼塘通用')
        break
      case 'place':{
        if(c.residents.length>=c.slots){this.note('请先扩建养殖位');return}
        if(c.residents.some(r=>r.kind===i)){this.note('已经入住');return}
        if(i<4&&!this.data.found.includes(speciesIds[i])){this.note('先在雨林发现这位伙伴');return}
        if(i>=4){
          if(!c.basket[i-4]){this.note('先捕获这种鱼');return}
          c.basket[i-4]--
        }
        harvest(this.data)
        c.residents.push({kind:i,last:now(),fed:0,pet:c.petUntil[i]})
        this.garden.sync();this.garden.celebrate(i);a.chirp(1)
        this.note(names[i]+' 已入住')
        break
      }
      case 'release':{
        const r=c.residents[i]
        if(!r)return
        this.collect()
        if(r.kind>=4)c.basket[r.kind-4]++
        c.residents.splice(i,1);this.garden.sync()
        this.note(r.kind>=4?'已放回鱼篓':'伙伴回到雨林，可再次邀请')
        break
      }
      case 'feed':case 'pet':{
        const r=c.residents[i],t=now()
        if(!r)return
        if(verb==='feed'){
          if(r.fed>t+120){this.note('已经吃饱了');return}
          if(!basketSize(c)&&!c.fruit){this.note('钓一条鱼或砍树收集果实');return}
          this.collect()
          const useFish=basketSize(c)>0
          if(useFish)consume(c,1)
          else c.fruit--
          r.fed=Math.max(t,r.fed)+60
          this.note('喂了'+(useFish?'鲜鱼':'果实')+' · 一分钟基础产出翻倍并送彩羽')
        }else{
          const reward=petPartner(c,r,t)
          if(reward)this.data.wood++
          this.note(names[r.kind]+(reward?' 送来 1 原木':' 很喜欢你 · '+(r.pet-t)+' 秒后可再领原木'))
        }
        this.garden.celebrate(r.kind)
        if(r.kind>=4)a.splash()
        else if(r.kind===2)a.croak()
        else a.chirp(r.kind%2)
        this.panel(false)
        break
      }
      case 'harvest':this.note(this.collect());break
      default:return
    }
    this.persist()
  }
  private resumeOrder(){
    const v=this.data.voyage
    if(v.order<0)return
    v.mode=true
    this.data.fever=false
    this.game.configure()
    this.game.audio.confirm()
    if(v.order>=3)this.open('fish')
    else{
      this.leave()
      if(v.order===1||v.order===2)this.game.track(v.order===1?3:5)
    }
  }
  private board(){
    const v=this.data.voyage
    const card=(id:number)=>{
      const o=orderInfo(id)
      const goal=o.label+'　'+(v.order===id?v.progress+' / ':'')+o.goal
      const reward=o.wood+' 原木 · '+supplies[o.item].name+' × 1'+(this.data.journal.chapter>=5?' · 2 彩羽':'')
      const hint=id>=3&&!this.c.level?'<small>可直接在河岸钓鱼</small>':''
      return '<article><h3>'+goal+'</h3><p>“'+o.line+'”</p>'+hint+'<small>报酬　'+reward+'</small></article>'
    }
    if(v.order<0)return '<small>第 '+(v.round+1)+' 轮 · 任选一份委托，完成后回来领奖</small>'+
      offers(v).map(i=>card(i)+button('accept:'+i,'接受'+(i>=3?'垂钓':'伐木')+'委托','primary')).join('')
    return card(v.order)+(ready(v)?button('claim','领取悬赏','primary'):
      button('resume',v.mode?'继续委托':'恢复委托','primary')+
      '<p>切换模式可暂停。取消委托将清空本单进度。</p>'+button('drop','取消委托'))
  }
  private render(){
    const c=this.c,v=this.view
    if(!v)return
    let content=''
    if(v==='captain')content=this.board()
    else if(v==='house'){
      const next=nextBuild(c.level)
      content='<small>木屋 '+c.level+' / 8 级　每棵树额外 +'+bonus(c)+' 原木</small>'+
        '<div class="steps">'+Array.from({length:8},(_,i)=>'<i class="'+(i<c.level?'doneStep':'')+'"></i>').join('')+'</div>'
      if(c.level<8){
        const missing=[['原木',next.wood-this.data.wood,'leave'],['鱼',next.food-basketSize(c),'fish'],['彩羽',next.plume-c.feathers,'farm']] as const
        const cost=next.wood+' 原木'+(next.food?' · '+next.food+' 条鱼':'')+(next.plume?' · '+next.plume+' 彩羽':'')
        content+='<h3>'+next.name+'</h3><p>'+next.benefit+'。'+(next.food?'按低价优先使用鱼篓里的鱼。':'')+'</p>'+
          button('build','建造　'+cost,'primary')+
          '<div class="shortages">'+missing.map(([name,n,key])=>n>0?button(key,'缺 '+n+' '+name+' · '+(key==='leave'?'砍树':key==='fish'?'钓鱼':'养殖')+' ›'):'').join('')+'</div>'
      }else content+='<h3>生态工坊已满级</h3><p>在露台看日落，或去鱼塘看看伙伴。</p>'
      content+='<p>伐木获得果实。先在岸边钓鱼，搭好栈桥后可放养伙伴，喂食后收取彩羽。</p>'
    }else if(v==='fish'){
      content='<small>鱼篓 '+basketSize(c)+' 条　图鉴 '+c.caught.filter(Boolean).length+' / 5</small>'+
        '<h3>'+tackle[c.gear]+' · 咬钩窗口 '+this.fishing.window+' 秒</h3>'+
        (c.gear<2?button('gear','升级'+tackle[c.gear+1]+'　'+(c.gear?42:14)+' 原木','primary'):'')+
        '<p>升级可加快咬钩，增加稀有鱼机会。雨天找巨骨舌鱼，夜间找金龙鱼。</p>'+
        fish.map((f,i)=>'<div class="entry"><div><b>'+f.name+' × '+c.basket[i]+'</b><small>累计捕获 '+c.caught[i]+' 条</small></div>'+
          (c.basket[i]?button('sell:'+i,'售出 +'+f.price):'<small>'+f.price+' 原木</small>')+'</div>').join('')
    }else{
      content='<small>养殖 '+c.residents.length+' / '+c.slots+' 位　果实 '+c.fruit+'　彩羽 '+c.feathers+'</small>'
      if(c.residents.length){
        content+=button('harvest','收取产出','primary')+
          c.residents.map((r,i)=>'<div class="tenant"><b>'+names[r.kind]+'</b><small id="produce'+i+'"></small><div>'+
          button('feed:'+i,basketSize(c)?'喂鲜鱼':'喂果实')+button('pet:'+i,'抚摸')+button('release:'+i,r.kind>=4?'回鱼篓':'回雨林')+'</div></div>').join('')
      }
      if(c.slots<Math.min(4,c.level))content+=button('expand',c.slots?'扩建栏位　'+(6+8*c.slots)+' 原木':'建围栏与鱼塘　6 原木','primary')
      else if(c.slots<4)content+='<p>升级木屋可解锁更多养殖位。</p>'
      if(c.slots>c.residents.length){
        content+='<h3>邀请已发现的伙伴或放养一条鱼</h3><div class="choices">'+names.map((name,i)=>{
          if(c.residents.some(r=>r.kind===i))return ''
          const available=i<4?this.data.found.includes(speciesIds[i]):!!c.basket[i-4]
          return available?button('place:'+i,name):'<small>'+name+'</small>'
        }).join('')+'</div>'
      }
      if(this.data.journal.chapter>=3)content+='<h3>水陆共生 · '+(mixed(c)?'生效中':'待混养')+'</h3><p>同时养鱼和陆地伙伴，每位伙伴每轮额外产出 1 原木。</p>'
      content+='<p>放养后持续产出，最多积累 90 轮。喂食优先使用低价鱼，没有鱼时使用果实。饱食时基础产出翻倍并附送彩羽，抚摸每 24 秒可获赠原木。</p>'
    }
    const el=$('ledger'),top=el.scrollTop
    el.innerHTML='<div class="ledgerTitle"><b>'+panelTitle[v]+'</b>'+button('hide','收起')+'</div>'+content
    el.scrollTop=top
    this.buildButton=el.querySelector<HTMLButtonElement>('[data-do=build]')
    if(this.buildButton){
      this.buildLabel=this.buildButton.textContent
      this.updateBuildButton()
    }
    this.lastSecond=0
  }
  private buildButton:HTMLButtonElement|null=null
  private buildLabel=''
  private updateBuildButton(){
    const button=this.buildButton
    if(!button)return
    const waiting=this.clock-this.lastBuild<1.3
    if(button.disabled===waiting)return
    button.disabled=waiting
    button.textContent=waiting?'木料正在就位…':this.buildLabel
  }
  private status(){
    const c=this.c,t=now()
    if(this.lastSecond===t)return
    this.lastSecond=t
    let ready=0,plumes=0
    c.residents.forEach((r,i)=>{
      const y=production(this.data,i,t),el=$('produce'+i)
      ready+=y.wood;plumes+=y.feathers
      if(el)el.textContent=(r.fed>t?'饱食 '+(r.fed-t)+' 秒　':'')+(y.wood?'可收 '+y.wood+' 原木 · '+y.feathers+' 彩羽':'下次产出 '+y.seconds+' 秒')
    })
    const harvest=this.ui.querySelector('[data-do="harvest"]')
    if(harvest)harvest.textContent=ready?'收取 '+ready+' 原木'+(plumes?' · '+plumes+' 彩羽':''):'等待产出'
  }
  private fishControls(){
    const f=this.fishing,quick=$('quick')
    // Keep the same button under the finger when wait turns into bite.
    if(!quick.querySelector('[data-do=cast]')){
      quick.innerHTML=button('camera','')+button('center','回正')+button('bait','')+
        '<small role="status"></small><div>'+button('cast','')+button('manage','鱼篓 · 渔具')+'</div>'
    }
    const set=(key:string,text:string)=>{
      const el=quick.querySelector<HTMLButtonElement>('[data-do='+key+']')!
      el.textContent=text
      return el
    }
    const v=this.data.voyage
    set('camera',this.data.third?'第一人称':'第三人称')
    set('bait',v.bait?'黄金鱼饵已挂好':v.stock[1]?'黄金鱼饵 × '+v.stock[1]:'兑换黄金鱼饵')
    const label={
      ready:'抛竿',casting:'抛竿中…',wait:'等待咬钩…',bite:'咬钩了！收竿',miss:'再抛一竿',
      reel:'按住收线',lift:'鱼儿出水！',caught:f.canCast?'再抛一竿':'入篓中…'
    }
    const hint={
      ready:(this.c.level?'码头':'河岸')+(matchMedia('(pointer:coarse)').matches?' · 点水面或按钮抛竿':' · 点水面或按空格抛竿'),
      casting:'看浮漂，等金圈亮起',
      wait:f.nibble?'鱼儿轻啄 · 先别收线':'等金圈亮起，再按住收线',
      bite:'按住或连点收线 · 黄条为剩余时间',
      reel:f.tension>.84?'张力过高 · 松一下再拉':'黄条看张力 · 绿条看进度',
      lift:fish[f.index].name+' · 拉上来了！',
      miss:'鱼儿游走了，再试一次吧',
      caught:fish[f.index].name+' 已入篓 · 共 '+basketSize(this.c)+' 条鱼'
    }
    const cast=set('cast',label[f.phase])
    cast.className='primary '+f.phase
    cast.setAttribute('aria-disabled',String(!f.canCast&&!f.pulling))
    quick.querySelector('small')!.textContent=hint[f.phase]
  }
  frame(){
    const c=this.c,f=this.fishing
    if(!this.view){
      const v=this.context(),zNearDock=Math.abs(this.game.player.z-4)<2.1,near=Math.hypot(this.game.player.x+1,this.game.player.z-4.3)<3.22
      const text=v==='fire'?'围炉休憩':v==='captain'?'拜访船长':v==='farm'?'照料养殖':v==='fish'?(c.level&&zNearDock?'码头钓鱼':'河岸钓鱼'):near?(c.level?'河畔木屋':'建造木屋'):'返回营地'
      if(this.lastEntry!==text){
        this.lastEntry=text
        $('visit').innerHTML=icons[v]+text+'<kbd>E</kbd>'
        $('angling').hidden=v==='fish'
      }
      $('entry').hidden=this.game.paused
      return
    }
    const info=this.data.wood+' 原木　'+basketSize(c)+' 条鱼　'+c.feathers+' 彩羽'
    if($('resources').textContent!==info)$('resources').textContent=info
    if(this.drawer){
      this.updateBuildButton()
      this.status()
    }
    if(this.game.paused)return
    const phase=[this.view,f.phase,f.nibble,f.canCast,f.phase==='reel'&&f.tension>.84,this.data.voyage.bait,this.data.voyage.stock[1],this.data.voyage.stock[3],this.data.third].join()
    if(this.lastPhase!==phase){
      this.lastPhase=phase
      if(this.view==='fire'){
        $('quick').innerHTML='<small>围炉休憩 · 烤鱼优先使用低价鱼</small><div>'+
          button('cook','烤鱼 × 1','primary')+button('angle','切换机位')+button('fireworks',this.data.voyage.stock[3]?'烟花 × '+this.data.voyage.stock[3]:'兑换烟花')+'</div>'
      }else if(f.active)this.fishControls()
      else $('quick').innerHTML=button('manage',this.view==='captain'?'查看悬赏':this.view==='farm'?'照料伙伴':'建造与升级','primary')
    }
    const bite=f.phase==='bite',reel=f.phase==='reel'
    const cue=$('biteCue'),meter=$('tension')
    meter.hidden=cue.hidden=this.drawer||!(bite||reel||f.nibble)
    if(meter.hidden)return
    const p=this.cue.copy(f.hook)
    p.y+=.53
    p.project(this.game.camera)
    cue.hidden=p.z>1||p.z<0||Math.abs(p.x)>.86||p.y>.59||p.y<-.36
    cue.style.left='clamp(84px,'+(p.x+1)*50+'%,100% - 84px)'
    cue.style.top=(1-p.y)*50+'%'
    const caption=bite?'咬钩了！':reel?'收线 '+Math.floor(f.progress*100)+'%':'鱼儿轻啄 · 再等一会'
    if(cue.textContent!==caption)cue.textContent=caption
    meter.classList.toggle('reeling',reel)
    meter.classList.toggle('tight',reel&&f.tension>.84)
    meter.style.setProperty('--pull',String(bite?1-f.elapsed/f.window:f.tension))
    meter.style.setProperty('--progress',String(f.progress))
  }
  tick(dt:number,t:number){
    this.clock+=dt
    const world=this.game.world
    this.evening.tick(dt,t,this.c.level,world.night,world.weather.cover,this.game.camera,!this.data.quality)
    this.captain.tick(t,this.view==='captain',this.game.world.night)
    this.lodge.tick(dt,t,this.game.world.night,!this.data.quality)
    this.fishing.tick(dt,t,this.drawer,this.game.input.reeling)
    this.garden.tick(dt,t)
  }
  pose(actor:Explorer,t:number){
    const o=actor.root,f=this.fishing,age=this.clock-this.lastBuild
    o.visible=this.view!=='captain'
    if(!o.visible)return
    if(this.view==='fire'){
      o.position.set(-3.72,.619,2.92)
      o.rotation.y=Math.PI
      actor.pose(t,'sit')
    }else if(this.view==='fish'){
      o.visible=this.data.third
      if(!o.visible)return
      o.position.copy(f.stance)
      o.rotation.y=f.yaw
      actor.pose(t,'cast',f.raise)
      actor.handPosition(f.hand)
    }else if(this.view==='farm'){
      const target=this.destination
      const close=this.garden.petTarget(target)
      if(close)o.position.set(target.x+.61,.73,target.z-.25)
      else o.position.set(-2.91,.62,9.97)
      o.rotation.y=close?1.93:1.07
      actor.pose(t,close?'pet':'idle',t)
    }else{
      o.position.set(-.24,.04,4.53)
      o.rotation.y=1.54
      actor.pose(t,age<1.33?'build':'idle',Math.min(1,age/1.33))
    }
  }
  camera(){
    const cam=this.game.camera,portrait=cam.aspect<.9
    const p=this.destination
    if(this.view==='fire'){
      const sway=this.data.shake?.14*Math.sin(this.clock*.28):0
      if(this.angle===0){
        cam.position.set(portrait?-1.82:-2.28,2.18+sway*.42,4.96+sway)
        p.set(-3.74,1.29,3.28)
      }else if(this.angle===1){
        cam.position.set(portrait?2.93:1.12,2.91,3.44+sway)
        p.set(-4.8,1.63,4.63)
      }else if(this.angle===2){
        cam.position.set(-1.15,3.29,6.74+sway)
        p.set(-4.14,.91,8.91)
      }else{
        cam.position.set(-4.74,1.61,2.27)
        p.set(-5.68+sway,7.47,-1.78)
      }
    }else if(this.view==='captain'){
      cam.position.set(portrait?-4.12:-4.64,1.52,2.39)
      p.set(-6.71,portrait?.72:1.02,portrait?1.46:1.04)
    }else if(this.view==='fish'&&!this.c.level){
      if(this.data.third){
        cam.position.set(-1.54,2.63,3.72)
        p.set(-4.38,.64,-.18)
      }else{
        cam.position.set(-2.83,1.57,1.18)
        p.set(-5.6,.14,-1)
      }
    }else if(this.view==='fish'&&this.data.third){
      cam.position.set(portrait?-.17:-1.35,3.26,3.12)
      p.set(-4.84,1.04,1.89)
    }else if(this.view==='fish'){
      cam.position.set(-3.79,2.07,3.45)
      p.set(-5.52,.29,.49)
    }else if(this.view==='farm'){
      cam.position.set(portrait?1.54:.74,portrait?5.57:4.61,8.87)
      p.set(-4.14,portrait?-.43:.43,9.03)
    }else{
      cam.position.set(portrait?2.94:1.37,3.18,3.68)
      p.set(-4.84,portrait?-.12:.99,4.68)
    }
    this.focusDistance=cam.position.distanceTo(p)
    this.game.applyCampLook(p)
    cam.fov=portrait?76:60
  }
}
