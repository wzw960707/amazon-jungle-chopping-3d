import {V} from '../world/geo'
import {save,type Save} from '../game/data'
import type {Game} from '../game/game'
import {Lodge} from './lodge'
import {Fishing} from './fishing'
import {Garden} from './garden'
import {basketSize,bonus,consume,fish,nextBuild,now,pets,speciesIds,tackle,yieldFor} from './state'
import './camp.css'

type View='house'|'fish'|'farm'
const $=(id:string)=>document.getElementById(id)!
const button=(key:string,text:string,cls='')=>'<button class="'+cls+'" data-do="'+key+'">'+text+'</button>'
const names=[...pets,...fish.map(f=>f.name)]
const glyph=(path:string)=>'<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const icons={
  house:glyph('M2 12 12 3l10 9M5 10v9h14v-9M9 19v-6h6v6M7 19v3m10-3v3'),
  fish:glyph('M3 12q8-10 15 0-7 10-15 0m15 0 4-5v10zm-10-1h.2M9 6l4-2 2 4'),
  farm:glyph('M11 21v-7Q2 14 2 6q9 0 9 8m0 2Q11 3 22 3q0 11-11 13M5 21h13')
}
const panelTitle={house:'高脚木屋',fish:'河畔抓鱼',farm:'生态养殖'}
export class Camp{
  view:View|null=null
  private drawer=false
  private lodge:Lodge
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
  constructor(private game:Game){
    this.data=game.data
    const scene=game.world.scene
    this.lodge=new Lodge(scene,this.c)
    this.garden=new Garden(scene,this.c)
    this.fishing=new Fishing(game.world,this.data,game.audio)
    this.ui.id='haven'
    this.ui.innerHTML=`
      <button id="visit" class="glass" data-do="visit"></button>
      <div id="retreat" hidden>
        <div class="campbar">
          ${button('leave','‹ 雨林','exit')}
          <div class="places glass">${button('house',icons.house+'木屋')}${button('fish',icons.fish+'抓鱼')}${button('farm',icons.farm+'养殖')}</div>
          <div id="resources" class="glass"></div>
        </div>
        <div id="campTip" role="status"></div>
        <div id="tension" hidden><span></span></div>
        <div id="quick"></div>
        <section id="ledger" hidden></section>
      </div>`
    document.body.append(this.ui)
    this.ui.addEventListener('pointerdown',()=>game.audio.unlock())
    this.ui.onclick=e=>{
      const target=(e.target as HTMLElement).closest('button')
      if(!target)return
      target.blur()
      game.audio.unlock()
      this.action(target.dataset.do!)
    }
    this.game.renderer.domElement.addEventListener('pointerup',e=>{
      if(!this.view||e.button!==0)return
      if(this.drawer){this.panel(false);return}
      if(this.view==='fish')this.fishing.action()
      else if(this.view==='farm'&&this.c.residents.length)this.action('pet:0')
      else this.panel(true)
    })
  }
  private get c(){return this.data.camp}
  private context(){
    const {x,z}=this.game.player
    if(Math.hypot(x+.62,z-8.85)<2.09&&this.c.level)return 'farm'
    if(this.c.level&&x<.62&&z<5.8&&z>1.9)return 'fish'
    if(this.c.level&&x<this.game.bankAtPlayer+1.88)return 'fish'
    return 'house'
  }
  key(key:string){
    if(this.game.paused)return false
    if(key==='KeyC'||key==='KeyF'||key==='KeyE'){
      this.action(key==='KeyC'?'house':key==='KeyF'?'fish':'visit')
      return true
    }
    if(!this.view)return false
    if(key==='Escape')this.drawer?this.panel(false):this.leave()
    if(key==='Space'&&!this.drawer&&this.view==='fish')this.fishing.action()
    return true
  }
  private note(s:string){
    $('campTip').textContent=s
    $('campTip').classList.add('visible')
    clearTimeout(this.message)
    this.message=window.setTimeout(()=>$('campTip').classList.remove('visible'),2300)
  }
  private leave(){
    this.view=null
    this.fishing.toggle(false)
    this.panel(false)
    document.body.classList.remove('visiting')
    $('retreat').hidden=true
    this.game.switchView(false)
  }
  private open(v:View){
    if(!this.c.level&&v!=='house'){
      this.open('house');this.note('先用 8 原木搭起栈桥')
      return
    }
    this.game.switchView(true)
    this.view=v
    document.body.classList.add('visiting')
    $('retreat').hidden=false
    $('campTip').classList.remove('visible')
    for(const b of this.ui.querySelectorAll<HTMLButtonElement>('.places button'))b.setAttribute('aria-pressed',String(b.dataset.do===v))
    this.fishing.toggle(v==='fish')
    this.panel(v!=='fish')
  }
  private panel(open:boolean){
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
    const c=this.c
    let wood=0,feathers=0
    const t=now()
    for(const r of c.residents){
      const y=yieldFor(c,r,t)
      if(!y.cycles)continue
      wood+=y.wood;feathers+=y.feathers
      r.last=t-(t-r.last)%y.period
    }
    this.data.wood+=wood;c.feathers+=feathers
    if(wood)this.game.audio.pickup()
    return wood?'收获 '+wood+' 原木 · '+feathers+' 彩羽':'伙伴还在收集，稍候再来'
  }
  private action(key:string){
    if(this.game.paused)return
    const [verb,arg]=key.split(':'),i=Number(arg)
    const c=this.c,g=this.game,a=g.audio
    switch(verb){
      case 'leave':this.leave();return
      case 'visit':this.open(this.context());return
      case 'house':case 'fish':case 'farm':this.open(verb);return
      case 'manage':this.panel(true);return
      case 'hide':this.panel(false);return
      case 'cast':this.fishing.action();return
      case 'build':{
        const recipe=nextBuild(c.level)
        if(c.level>=8)return
        if(this.clock-this.lastBuild<1.3){this.note('木料正在就位');return}
        if(basketSize(c)<recipe.food||c.feathers<recipe.plume){this.note('去抓鱼或收取养殖彩羽');return}
        if(!this.pay(recipe.wood))return
        consume(c,recipe.food);c.feathers-=recipe.plume;c.level++
        this.lastBuild=this.clock
        this.lodge.build();this.panel(false);a.hammer()
        this.note('建成 · '+recipe.name)
        break
      }
      case 'sell':
        if(!c.basket[i])return
        c.basket[i]--;this.data.wood+=fish[i].price
        this.note(fish[i].name+'　+'+fish[i].price+' 原木');a.pickup()
        break
      case 'gear':
        if(c.gear>=2||!this.pay(c.gear?42:14))return
        this.note('已装备'+tackle[++c.gear]);a.confirm()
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
        c.residents.push({kind:i,last:now(),fed:0,pet:0})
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
          if(!basketSize(c)&&!c.fruit){this.note('抓一条鱼或砍树收集果实');return}
          this.collect()
          const useFish=basketSize(c)>0
          if(useFish)consume(c,1)
          else c.fruit--
          r.fed=Math.max(t,r.fed)+60
          this.note('喂了'+(useFish?'鲜鱼':'果实')+' · 一分钟双倍产出和彩羽')
        }else{
          const reward=t>=r.pet
          if(reward){r.pet=t+24;this.data.wood++}
          this.note(names[r.kind]+(reward?' 送来 1 原木':' 很喜欢你'))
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
  private render(){
    const c=this.c,v=this.view
    if(!v)return
    let content=''
    if(v==='house'){
      const next=nextBuild(c.level)
      content='<small>木屋 '+c.level+' / 8 级　每棵树额外 +'+bonus(c)+' 原木</small>'+
        '<div class="steps">'+Array.from({length:8},(_,i)=>'<i class="'+(i<c.level?'doneStep':'')+'"></i>').join('')+'</div>'
      if(c.level<8){
        const cost=next.wood+' 原木'+(next.food?' · '+next.food+' 条鱼':'')+(next.plume?' · '+next.plume+' 彩羽':'')
        content+='<h3>'+next.name+'</h3><p>'+next.benefit+'。'+(next.food?'按低价优先使用鱼篓里的鱼。':'')+'</p>'+
          button('build','建造　'+cost,'primary')
      }else content+='<h3>生态工坊已满级</h3><p>在露台看日落，或去鱼塘看看伙伴。</p>'
      content+='<p>伐木获得果实。搭好栈桥后抓鱼，放养伙伴，喂食后收取彩羽。</p>'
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
      content+='<p>放养后持续产出，最多积累 90 轮。喂食优先使用低价鱼，没有鱼时使用果实。饱食时产出翻倍并附送彩羽，抚摸每 24 秒可获赠原木。</p>'
    }
    const el=$('ledger'),top=el.scrollTop
    el.innerHTML='<div class="ledgerTitle"><b>'+panelTitle[v]+'</b>'+button('hide','收起')+'</div>'+content
    el.scrollTop=top
    this.lastSecond=0
  }
  private status(){
    const c=this.c,t=now()
    if(this.lastSecond===t)return
    this.lastSecond=t
    let ready=0
    c.residents.forEach((r,i)=>{
      const y=yieldFor(c,r,t),el=$('produce'+i)
      ready+=y.wood
      if(el)el.textContent=(r.fed>t?'饱食 '+(r.fed-t)+' 秒　':'')+(y.wood?'可收 '+y.wood+' 原木 · '+y.feathers+' 彩羽':'下次产出 '+y.seconds+' 秒')
    })
    const harvest=this.ui.querySelector('[data-do="harvest"]')
    if(harvest)harvest.textContent=ready?'收取 '+ready+' 原木及彩羽':'等待产出'
  }
  frame(){
    const c=this.c,f=this.fishing
    if(!this.view){
      const v=this.context(),near=Math.hypot(this.game.player.x+1,this.game.player.z-4.3)<3.22
      const text=v==='farm'?'照料养殖':v==='fish'?'开始抓鱼':near?(c.level?'河畔木屋':'建造木屋'):'返回营地'
      if(this.lastEntry!==text){
        this.lastEntry=text
        $('visit').innerHTML=icons[v]+text+'<kbd>E</kbd>'
      }
      $('visit').hidden=this.game.paused
      return
    }
    const info=this.data.wood+' 原木　'+basketSize(c)+' 条鱼　'+c.feathers+' 彩羽'
    if($('resources').textContent!==info)$('resources').textContent=info
    if(this.drawer)this.status()
    const phase=this.view+f.phase
    if(this.lastPhase!==phase){
      this.lastPhase=phase
      if(f.active){
        const label={ready:'抛竿',casting:'抛竿中',wait:'等待咬钩…',bite:'咬钩了！收竿',miss:'再抛一竿',caught:'继续抓鱼'}[f.phase]
        const hint=f.phase==='caught'?'捕获 '+fish[f.index].name+'　+'+fish[f.index].price+' 原木可售':f.phase==='miss'?'鱼儿游走了，等金圈亮起再收竿':'点击水面或按空格，金圈亮起时收竿'
        $('quick').innerHTML='<small>'+hint+'</small><div>'+button('cast',label,'primary '+f.phase)+button('manage','鱼篓 · 渔具')+'</div>'
      }else $('quick').innerHTML=button('manage',this.view==='farm'?'照料伙伴':'建造与升级','primary')
    }
    $('tension').hidden=f.phase!=='bite'||this.drawer
    if(f.phase==='bite')$('tension').firstElementChild!.setAttribute('style','width:'+100*Math.max(0,1-f.elapsed/f.window)+'%')
  }
  tick(dt:number,t:number){
    this.clock+=dt
    this.lodge.tick(dt,t,this.game.world.night)
    this.fishing.tick(dt,t)
    this.garden.tick(dt,t)
  }
  camera(){
    const cam=this.game.camera,portrait=cam.aspect<.9
    const p=this.destination
    if(this.view==='fish'){
      cam.position.set(-3.79,2.07,3.45)
      p.set(-5.52,.29,.49)
    }else if(this.view==='farm'){
      cam.position.set(portrait?1.54:.74,portrait?5.57:4.61,8.87)
      p.set(-4.14,portrait?-.43:.43,9.03)
    }else{
      cam.position.set(portrait?2.94:1.37,3.18,3.68)
      p.set(-4.84,portrait?-.12:.99,4.68)
    }
    cam.lookAt(p);cam.fov=portrait?76:60
  }
}
