import {Feedback} from './feedback'
import {book,crest,isBook,task,type BookPage} from './book'
import {claim,production} from '../game/journal'
import {now} from '../camp/state'
import {revision,storageIssue} from '../game/data'
import {exchange,orderInfo,ready,supplies} from '../game/voyage'
import {basketSize,bonus} from '../camp/state'
import { fieldGuide } from '../world/animals'
import { axes, quality, ranks, rankIndex, save, times, weathers } from '../game/data'
import type { Game } from '../game/game'
import { charm, icon, logIcon, toolIcon, type Icon } from './icons'
import './style.css'

const $=(id:string)=>document.getElementById(id)!
const timeIcons:Icon[]=['sunrise','sun','sunset','moon']
const weatherIcons:Icon[]=['sun','mist','rain','storm','rainbow','cycle']
type Panel=BookPage|'supplies'|'shop'|'settings'|'help'|'climate'|''
type Flag='cinema'|'third'|'sound'|'ambient'|'shake'|'hints'|'flashes'
export class Hud{
  private feedback:Feedback
  private panel:Panel=''
  private category=0
  private preview=-1
  private version=-1
  private warning=''
  private second=0
  private priorFocus?:HTMLElement
  private noticeTimer=0
  private inventory=''
  private lastTarget=''
  private lastWood=-1
  private lastCombo=''
  private lastHeat=-1
  private hint=''
  private refreshShop=true
  constructor(private game:Game){
    this.feedback=new Feedback(game)
    $('app').innerHTML=`
      <div id="shade"></div><div id="feverLight"></div>
      <header>
        <div class="glass wallet">${logIcon}<strong id="wood">0</strong><small>原木</small><span class="purse">${icon('fish')}<b id="fishCount"></b>${icon('feather')}<b id="plumes"></b></span></div>
        <div id="modes" class="glass">
          <button data-action="zen" id="zen">${icon('lotus')}禅意模式</button>
          <button data-action="frenzy" id="frenzy">${icon('fire')}连击狂热</button>
          <button data-action="captain" id="bounty">${icon('leaf')}丛林悬赏</button>
        </div>
        <nav>
          <button class="glass circle" id="view" data-action="third" aria-label="切换视角" title="切换视角 (V)">${icon('view')}</button>
          <button data-action="climate" class="glass" id="sky"></button>
          <button class="glass circle" id="speaker" data-action="sound"></button>
          <button class="glass circle" aria-label="设置" data-action="settings">${icon('settings')}</button>
        </nav>
      </header>
      <button id="journey" data-action="journal" class="glass" title="探索手册 (G)">
        ${crest}<span><b id="stage"></b><small id="objective"></small></span><em>›</em><i></i>
      </button>
      <button id="yield" data-action="go-farm" class="glass" hidden>${icon('paw')}<b></b></button>
      <button data-action="captain" id="order" class="glass" hidden></button>
      <div id="pouch" class="glass">${supplies.map((s,i)=>`<button data-action="use-${i}" aria-label="${s.name}" title="${i+1} · ${s.name}　${s.tip}"><em>${i+1}</em>${charm(i)}<b></b></button>`).join('')}
        <button data-action="supplies" aria-label="兑换道具" title="兑换道具">+</button></div>
      <div id="meter" class="glass"><b id="combo"></b><div><i id="heat"></i></div></div>
      <div id="tree" class="glass"></div>
      <div id="sight"><span></span><svg class="knot" viewBox="0 0 64 64" fill="none">
        <circle class="pulse" cx="32" cy="32" r="23" stroke="currentColor" stroke-width="2"/>
        <circle cx="32" cy="32" r="20" fill="#a94306b3" stroke="#ffb321" stroke-width="3"/>
        <path d="M16 31Q18 15 32 16T48 31Q49 46 32 48T16 31Z" stroke="#fff4b5" stroke-width="2"/>
        <path fill="#fffcc9" d="M32 18Q33 31 44 32Q33 33 32 46Q31 33 20 32Q31 31 32 18"/>
      </svg></div>
      <div id="wild" role="status"></div>
      <div id="achievement" role="status"></div>
      <div id="notice" role="status"></div>
      <div id="guide" class="glass"></div>
      <div id="stick" aria-label="移动摇杆"><i></i></div>
      <button id="strike" aria-label="挥斧，按住连砍" data-action="strike">${toolIcon(0)}</button>
      <footer>
        <button class="glass" id="gear" data-action="shop"></button>
        <div id="tips"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动</span><span class="look-tip">${icon('mouse')} 拖动环顾 · 右键锁定</span><span><kbd>空格</kbd> 挥斧</span></div>
        <div class="actions">
          <button class="circle glass" aria-label="操作指引" data-action="help">${icon('help')}</button>
          <button data-action="shop" id="shop">${icon('shop')}工具商店<kbd>B</kbd><i></i></button>
        </div>
      </footer>
      <div id="overlay" hidden><section id="drawer" role="dialog" aria-modal="true"></section></div>`
    const lockHint=document.createElement('div')
    lockHint.id='lockHint'
    lockHint.textContent='视角已锁定 · Esc 释放'
    document.body.append(lockHint)
    $('app').addEventListener('pointerdown',()=>game.audio.unlock())
    $('app').addEventListener('click',e=>{
      const target=e.target as HTMLElement
      const btn=target.closest('button')
      if(btn){
        if(btn.id==='strike'){
          if(e.detail===0)game.input.press='key'
          btn.blur()
          return
        }
        if(e.detail!==0)btn.blur()
        game.audio.unlock()
        this.action(btn.dataset.action!)
      }else if(target===$('overlay'))this.open('')
    })
    game.onFrame=()=>this.update()
    document.addEventListener('keydown',e=>{
      if(!this.panel||e.key!=='Tab')return
      const buttons=$('drawer').querySelectorAll<HTMLButtonElement>('button:enabled')
      const a=buttons[0],b=buttons[buttons.length-1]
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
      else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
    })
    game.onKey=key=>{
      if(!game.paused&&/^Digit[1-4]$/.test(key))this.action('use-'+(Number(key[5])-1))
      if(key==='Supply')this.open('supplies')
      if(key==='KeyG')this.open(isBook(this.panel)?'':'journal')
      if(key==='KeyL')this.action('cinema')
      if(key==='KeyV')this.action('third')
      if(key==='Escape')this.open('')
      if(key==='KeyB')this.open(this.panel==='shop'?'':'shop')
      if(key==='KeyH')this.open(this.panel==='help'?'':'help')
      if(key==='KeyM')this.action('sound')
    }
    const queue:string[]=[]
    let busy=false
    const show=()=>{
      const message=queue.shift()
      if(!message){busy=false;return}
      busy=true
      const badge=$('wild')
      badge.innerHTML=icon('leaf')+message
      badge.animate([{opacity:0,transform:'translateY(-7px)'},{opacity:1,transform:'none',offset:.12},
        {opacity:1,offset:.8},{opacity:0}],2350).onfinish=show
    }
    game.animals.onFind=(id,bonus)=>{
      if(bonus)queue.unshift('幸运彩羽 +1　原木 +3')
      else queue.push('生态发现　'+fieldGuide[id][0])
      if(!busy)show()
    }
    game.onReward=(title,detail)=>this.feedback.award(title,detail)
    game.onEvent=(type,value)=>{
      if(type==='hit'||type==='critical'){
        if(game.data.shake)$('sight').animate([{transform:'translate(-50%,-50%) scale(1.58)',filter:'drop-shadow(0 0 6px #fffdb2)'},{transform:'translate(-50%,-50%) scale(1)'}],180)
        if(type==='critical')this.float('暴击! −'+value,'critical')
        else this.float('−'+value,'damage')
      }
      if(type==='rank'){
        const el=$('achievement')
        el.innerHTML=icon('leaf')+'称号解锁　'+ranks[value].name
        el.classList.add('current')
        el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none',offset:.12},
          {opacity:1,transform:'none',offset:.84},{opacity:0,transform:'translateY(-8px)'}],2500).onfinish=()=>el.classList.remove('current')
      }
      if(type==='rare')this.notice('黄金古树　+'+value+' 原木')
      if(type==='fall')this.float(logIcon+' +'+value,'gain')
      if(type==='collect'&&game.data.shake)$('wood').animate([{color:'#ffdc69',transform:'scale(1.25)'},{color:'white',transform:'scale(1)'}],200)
      if(type==='fever')this.notice('狂热爆发  ·  双倍挥速')
    }
    const strike=$('strike')
    strike.onpointerdown=e=>{
      if(game.paused||e.button!==0)return
      strike.setPointerCapture(e.pointerId)
      game.input.buttonHeld=true
      game.input.press='key'
    }
    strike.onlostpointercapture=strike.onpointercancel=strike.onpointerup=()=>{
      game.input.buttonHeld=false
    }
    this.stick()
    this.sync()
    this.update()
  }
  private stick(){
    const stick=$('stick'),knob=stick.firstElementChild as HTMLElement
    const input=this.game.input
    const move=(e:PointerEvent)=>{
      const box=stick.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
      const l=Math.max(28,Math.hypot(x,y))
      input.stickX=x/l;input.stickY=y/l
      knob.style.transform='translate('+x/l*28+'px,'+y/l*28+'px)'
    }
    stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
    stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
    stick.onlostpointercapture=()=>{input.stickX=input.stickY=0;knob.style.transform=''}
  }
  private float(text:string,cls:string){
    const el=document.createElement('div')
    el.className=cls
    el.innerHTML=text
    const {x,y}=this.game.aim
    el.style.left=Math.min(innerWidth-118,Math.max(18,x+(cls==='gain'?-46:22)))+'px'
    el.style.top=(y+(cls==='gain'?49:-26))+'px'
    $('app').append(el)
    if(!this.game.data.shake){setTimeout(()=>el.remove(),450);return}
    el.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-65px)'}],{duration:cls==='gain'?1400:720,easing:'ease-out'}).onfinish=()=>el.remove()
  }
  private notice(s:string,duration=1720){
    if(this.game.camp.view&&!this.panel){this.game.camp.note(s);return}
    const el=$('notice')
    el.textContent=s
    el.classList.add('show')
    clearTimeout(this.noticeTimer)
    this.noticeTimer=window.setTimeout(()=>el.classList.remove('show'),duration)
  }
  private update(){
    const g=this.game,d=g.data,t=g.target
    document.body.classList.toggle('wide',g.movie)
    document.body.classList.toggle('calm',!d.shake)
    document.body.classList.toggle('sequence',g.director.active)
    if(this.version!==revision){
      this.version=revision
      if(this.warning!==storageIssue){
        this.warning=storageIssue
        if(this.warning)this.notice(this.warning,6000)
      }
      this.feedback.sync()
      this.second=0
      const {m,label,title}=task(d)
      $('stage').textContent=title
      $('objective').textContent=!d.felled&&this.hint==='weak'?'点金色木纹 · 双倍伤害':label
      const journey=$('journey')
      journey.classList.toggle('payday',m.ready)
      journey.setAttribute('aria-label','探索手册 · '+title+' · '+label)
      journey.style.setProperty('--progress',String(m.progress))
      $('campQuest').textContent=m.ready?title+' · 领奖 ›':'探索 · '+label+' ›'
      $('campQuest').classList.toggle('payday',m.ready)
      const short=(n:number)=>n<10000?String(n):Math.floor(n/10000)+'万'
      $('fishCount').textContent=short(basketSize(d.camp))
      $('plumes').textContent=short(d.camp.feathers)
      document.querySelector('.wallet')!.setAttribute('aria-label',d.wood+' 原木，'+basketSize(d.camp)+' 条鱼，'+d.camp.feathers+' 彩羽')
    }
    if(this.second!==now()){
      this.second=now()
      const amount=d.camp.residents.reduce((v,_,i)=>v+production(d,i,this.second).wood,0)
      $('yield').hidden=!amount
      if(amount)$('yield').querySelector('b')!.textContent='收取 +'+amount
    }
    const v=d.voyage
    const inventory=[...v.stock,v.mode,v.round,v.order,v.progress,d.fever,Math.ceil(g.horn),Math.ceil(g.spin),v.bait,g.show.firing].join()
    if(this.inventory!==inventory){
      this.inventory=inventory
      $('zen').setAttribute('aria-pressed',String(!d.fever&&!v.mode))
      $('frenzy').setAttribute('aria-pressed',String(d.fever))
      $('bounty').setAttribute('aria-pressed',String(v.mode))
      $('meter').hidden=!d.fever
      const order=$('order')
      order.hidden=!v.mode
      if(v.mode){
        const o=orderInfo(v.order)
        order.textContent=ready(v)?'悬赏完成 · 找船长领奖':o.label+'　'+v.progress+' / '+o.goal
        order.classList.toggle('complete',ready(v))
      }
      const active=[Math.ceil(g.spin),Number(v.bait),Math.ceil(g.horn),Number(g.show.firing)]
      $('pouch').querySelectorAll('b').forEach((badge,i)=>{
        badge.textContent=active[i]?(i%2?'✓':active[i]+'s'):String(v.stock[i])
        badge.parentElement!.classList.toggle('used',!!active[i])
        badge.parentElement!.classList.toggle('empty',!active[i]&&!v.stock[i])
      })
    }
    if(d.wood!==this.lastWood){
      this.lastWood=d.wood
      this.refreshShop=true
      $('wood').textContent=d.wood<10000?d.wood.toLocaleString('en-US'):Math.floor(d.wood/10000)+'万'
      $('wood').classList.toggle('compact',d.wood>=1000)
    }
    if(this.refreshShop){
      this.refreshShop=false
      const affordable=axes.some((a,i)=>!d.owned.includes(i)&&a.cost<=d.wood)
      $('shop').classList.toggle('upgrade',affordable)
      $('shop').setAttribute('aria-label',affordable?'工具商店，有新工具可解锁':'工具商店')
    }
    const {aim}=g, sight=$('sight')
    sight.style.left=aim.x+'px'
    sight.style.top=aim.y+'px'
    sight.classList.toggle('locked',!!t)
    sight.classList.toggle('weak',t?.spot!==undefined)
    sight.classList.toggle('ready',aim.ready)
    if(t?.spot!==undefined)sight.style.setProperty('--pulse',String(1.68-.8*aim.pulse))
    const guide=!d.hints||!t||d.felled>0?'':t.spot===undefined?'start':'weak'
    if(guide!==this.hint){
      this.hint=guide
      if(!d.felled&&guide==='weak')$('objective').textContent='点金色木纹 · 双倍伤害'
      else if(!d.felled)$('objective').textContent=task(d).label
      $('guide').innerHTML=guide==='start'?icon('hand')+(matchMedia('(pointer:coarse)').matches?'右侧滑动环顾 · 按住斧头连砍':'按住鼠标或空格，连续挥斧'):
        guide==='weak'?icon('sparkle')+'点击金色木纹，伤害翻倍':''
      $('guide').className='glass '+guide
    }
    if(t){
      $('tree').style.setProperty('--aim',aim.center/innerWidth*100+'%')
    }
    const k=t?t.info.name+bonus(d.camp):''
    if(this.lastTarget!==k){
      this.lastTarget=k
      $('tree').classList.toggle('gold',!!t?.gold)
      if(!t)$('tree').replaceChildren()
      else{
        const max=t.info.hp
        $('tree').innerHTML=`<div><b>${t.info.name}</b><span>${logIcon}+${t.info.wood+bonus(d.camp)}</span></div>
          <div class="hp" role="meter" aria-label="树木耐久" aria-valuenow="${t.hp}" aria-valuemin="0" aria-valuemax="${max}">
          <i></i><em style="background-size:${100/Math.min(max,12)}% 100%"></em></div>`
      }
    }
    if(t){
      const hp=$('tree').lastElementChild!
      if(hp.getAttribute('aria-valuenow')!==String(t.hp)||!hp.firstElementChild?.getAttribute('style')){
        hp.setAttribute('aria-valuenow',String(t.hp))
        ;(hp.firstElementChild as HTMLElement).style.width=(100*t.hp/t.info.hp)+'%'
      }
    }
    if(d.fever){
      const combo=(g.frenzy?'狂热 '+g.feverTime.toFixed(1)+'s':'连击 × '+g.combo)
      if(combo!==this.lastCombo)$('combo').textContent=this.lastCombo=combo
      const p=Math.round(g.heat*100)
      if(p!==this.lastHeat){
        this.lastHeat=p
        $('heat').style.width=p+'%'
      }
    }
    const sky=$('sky').querySelector('span')!
    const label=(d.weather===5?'自动 · ':'')+weathers[g.world.weather.current]
    if(sky.textContent!==label)sky.textContent=label
    $('app').classList.toggle('burning' ,g.frenzy)
    $('app').classList.toggle('epic',g.cinematic)
    $('app').classList.toggle('steady',!d.shake)
  }
  private sync(){
    const {data:d,tool}=this.game
    this.refreshShop=true
    $('view').setAttribute('aria-pressed',String(d.third))
    $('speaker').innerHTML=icon(d.sound?'sound':'muted')
    $('speaker').title=(d.sound?'静音':'开启声音')+' (M)'
    $('speaker').setAttribute('aria-label',d.sound?'静音':'开启声音')
    $('sky').innerHTML=icon(d.weather?weatherIcons[d.weather]:timeIcons[d.time])+'<span>'+times[d.time]+'</span>'+icon('down')
    $('sky').setAttribute('aria-label',times[d.time]+' · '+weathers[d.weather]+'，切换时段和天气')
    $('gear').innerHTML='<span>'+toolIcon(d.axe)+'</span><div><small>当前工具</small><b>'+tool.name+'</b></div>'
    $('strike').innerHTML=toolIcon(d.axe)
    $('meter').hidden=!d.fever
    $('tips').hidden=!d.hints
  }
  private go(to:string){
    const g=this.game
    if(to==='trees'||to==='animals'){
      this.category=to==='trees'?0:2
      this.open('atlas')
      return
    }
    if(to==='shop'||to==='supplies'){this.open(to);return}
    this.open('')
    if(to==='house'||to==='fish'||to==='farm'||to==='captain'||to==='fire'){g.camp.open(to);return}
    if(to==='gear'){g.camp.gear();return}
    if(g.camp.view)g.camp.leave()
    if(to.startsWith('tree')){
      this.notice(g.track(Number(to.slice(4)))?'正在寻树 · 移动可取消':'暂未找到 · 砍树后等待再生')
    }else this.notice(to==='pouch'?'点击道具图标，或按数字键 1 至 4':'按住挥斧，自动靠近下一棵树')
  }
  private action(action:string){
    const g=this.game,d=g.data
    if(!action.startsWith('use-'))g.audio.tap()
    const [key,arg]=action.split('-')
    const value=Number(arg)
    switch(key){
      case 'journal':case 'medals':case 'atlas':this.open(key);return
      case 'chapter':this.preview=value;$('drawer').scrollTop=0;this.renderPanel();return
      case 'group':this.category=value;this.renderPanel();return
      case 'go':this.go(arg);return
      case 'claim':{
        const stage=claim(d)
        if(!stage)return
        save(d)
        this.open('')
        this.update()
        this.feedback.award(stage.name+' · 达成',stage.wood>0?'解锁 '+stage.unlock.split(' · ')[0]+'　+'+stage.wood+' 原木':'声望 +100　'+supplies[stage.item].name+' × 2',true)
        return
      }
      case 'close':this.open('');return
      case 'captain':g.camp.open('captain');return
      case 'use':{
        if(g.paused)return
        if(!d.voyage.stock[value]&&!(value===1&&d.voyage.bait||value===0&&g.spin||value===2&&g.horn||value===3&&g.show.firing)){
          this.open('supplies');return
        }
        const text=g.use(value)
        if(g.camp.view)g.camp.note(text)
        else this.notice(text)
        return
      }
      case 'exchange':{
        const text=exchange(d,value,action.split('-')[2])
        if(text.startsWith('已兑换'))g.audio.pickup()
        this.notice(text)
        break
      }
      case 'supplies':case 'shop':case 'help':case 'climate':case 'settings':this.open(key);return
      case 'zen':case 'frenzy':
        d.voyage.mode=false
        d.fever=key==='frenzy'
        this.notice(d.fever?'连续命中 8 次，触发双倍挥速':'禅意模式  ·  自在挥斧')
        break
      case 'cinema':
        d.cinema=!d.cinema
        this.notice(d.cinema?'宽银幕电影已开启':'已关闭宽银幕电影')
        break
      case 'third':
        d.third=!d.third
        this.notice(d.third?'第三人称 · 跟随探险家':'第一人称 · 沉浸视角')
        break
      case 'sound':case 'ambient':case 'shake':case 'hints':case 'flashes':
        d[key]=!d[key]
        if(key==='ambient'&&d.ambient)d.sound=true
        break
      case 'time':case 'weather':case 'quality':d[key]=value;break
      case 'buy':{
        const item=axes[value]
        if(!d.owned.includes(value)){
          if(d.wood<item.cost){this.notice('还差 '+(item.cost-d.wood)+' 原木');return}
          d.wood-=item.cost
          d.owned.push(value)
          this.feedback.award('新工具',item.name)
        }
        d.axe=value
        this.notice('已装备'+item.name)
        break
      }
    }
    g.configure()
    if(key==='sound'||key==='ambient'||key==='frenzy'||key==='zen')g.audio.confirm()
    this.sync();this.update()
    if(this.panel)this.renderPanel()
  }
  private open(panel:Panel){
    if(this.panel!==panel)this.game.audio.tap()
    if(panel&&!this.panel)this.priorFocus=document.activeElement as HTMLElement
    if(this.panel!==panel||panel==='journal')$('drawer').scrollTop=0
    this.preview=-1
    this.panel=panel
    document.body.classList.toggle('reading',!!panel)
    $('haven').inert=!!panel
    this.game.pause(!!panel)
    $('overlay').hidden=!panel
    for(const element of document.querySelectorAll<HTMLElement>('header,footer,#strike,#stick,#pouch,#order,#journey,#yield'))element.inert=!!panel
    if(panel){
      this.renderPanel()
      $('drawer').querySelector('button')?.focus({preventScroll:true})
    }else{
      if(this.game.camp.view)this.game.camp.refresh()
      save(this.game.data)
      this.priorFocus?.focus({preventScroll:true})
      this.priorFocus=undefined
    }
  }
  private options(title:string,key:'time'|'weather'|'quality',items:string[],icons?:Icon[]){
    return '<h3>'+title+'</h3><div class="options '+key+'">'+items.map((item,i)=>
      `<button data-action="${key}-${i}" aria-pressed="${this.game.data[key]===i}">${icons?icon(icons[i]):''}${item}</button>`).join('')+'</div>'
  }
  private renderPanel(){
    const d=this.game.data,p=this.panel
    if(!p)return
    const title={journal:'探索手册',atlas:'探索手册',medals:'探索手册',supplies:'道具补给',shop:'工具商店',climate:'雨林环境',settings:'游戏设置',help:'操作指引'}[p]
    let content=isBook(p)?book(d,p,this.category,this.preview):''
    const climate=this.options('时段','time',times,timeIcons)+this.options('天气','weather',weathers,weatherIcons)
    if(p==='climate')content=climate+
      '<p>动态天气每两分钟流转一轮。雨后向河流上游寻找彩虹。</p>'+
      '<h3>雨林图鉴　'+d.found.length+' / '+fieldGuide.length+'</h3><div class="species">'+
      fieldGuide.map(([name,tip],i)=>'<div class="'+(d.found.includes(i)?'found':'')+'"><b>'+name+'</b><small>'+tip+'</small></div>').join('')+'</div>'
    if(p==='settings'){
      const toggle=(text:string,key:Flag)=>`<button class="line" data-action="${key}" role="switch" aria-checked="${d[key]}">${text}<i></i></button>`
      content='<p class="saveStatus">'+(storageIssue||'进度自动保存在当前浏览器')+'</p>'+toggle('第三人称视角 · V','third')+toggle('宽银幕电影 · L','cinema')+this.options('画质','quality',quality)+climate+'<h3>声音与操作</h3>'+
        toggle('全部声音','sound')+toggle('雨林环境音','ambient')+toggle('震动与慢镜','shake')+toggle('闪电亮光','flashes')+toggle('操作提示','hints')+
        '<button data-action="help" class="line">操作指引 '+icon('help')+'</button>'
    }
    if(p==='supplies'){
      content='<button class="line" data-action="shop">工具商店 '+icon('shop')+'</button>'+
        '<p>'+d.wood+' 原木　'+d.camp.feathers+' 彩羽　'+basketSize(d.camp)+' 条鱼</p>'+
        supplies.map((s,i)=>{
          const buy=(type:string,label:string)=>'<button data-action="exchange-'+i+'-'+type+'">'+label+'</button>'
          return '<div class="supply"><b>'+charm(i)+s.name+' × '+d.voyage.stock[i]+'</b><p>'+s.tip+'</p><div>'+
            buy('wood',s.cost+' 原木')+buy('plume',s.feathers+' 彩羽')+(i===1?buy('fish','1 条鱼'):'')+'</div></div>'
        }).join('')+'<p>任选一种材料兑换。鱼篓优先使用低价鱼。回到雨林点击道具图标或按数字键使用。</p>'
    }
    if(p==='shop'){
      const i=rankIndex(d.felled),next=ranks[i+1]
      content=`<button class="line refill" data-action="supplies">${charm(0)}道具补给 · 兑换消耗品 ›</button><div class="rank"><b>${icon('leaf')}${ranks[i].name}</b>
        <span>${next?'再砍 '+(next.count-d.felled)+' 棵升级':'最高称号'}</span>
        <div class="progress"><i style="width:${next?(d.felled-ranks[i].count)/(next.count-ranks[i].count)*100:100}%"></i></div>
        <small>累计暴击 ${d.critical} 次　黄金古树 ${d.golden} 棵</small></div><div class="balance">${logIcon} ${d.wood} 原木 <span>已砍伐 ${d.felled} 棵</span></div><div class="inventory">`+
        axes.map((axe,i)=>{
          const owned=d.owned.includes(i),equipped=d.axe===i
          return `<div class="item ${equipped?'equipped':''}">
            <span>${toolIcon(i)}</span><div><b>${axe.name}</b>
            <small>伤害 ${axe.power}　${axe.speed} 次/秒</small>
            <small>${axe.splash?'范围伤害 '+axe.splash+' 米':'单体'}　距离 ${axe.range} 米</small></div>
            <button data-action="buy-${i}" ${equipped?'disabled':''} aria-label="${owned?'装备':'解锁'}${axe.name}">${equipped?'已装备':owned?'装备':logIcon+axe.cost}</button></div>`
        }).join('')+'</div><p>点击价格解锁并装备。范围内的其他树木受到一半伤害，向上取整。</p>'
    }
    if(p==='help')content=`<h3>砍伐与收集</h3>
       <p>点左上方的指南针或按 G 打开探索手册。完成章节后回来领奖，解锁追踪、共生和大师挑战。</p>
       <p>点树干选树，点击或按空格挥斧。按住屏幕、空格或右侧斧头可连续砍伐并自动靠近下一棵树。树倒下后，原木会自动飞入背包。树桩会重新生长。</p>
       <h3>双倍暴击</h3>
       <p>第一斧会露出金色木纹。点中木纹，或等光圈收拢发亮时挥斧，伤害翻倍。按住连砍也能触发暴击。寻找金色树干的黄金古树，可获得 42 原木。</p>
       <h3>雨林图鉴</h3><p>在右上角雨林环境中查看已发现的动物。惊起鸟群有机会掉落幸运彩羽，自动拾取可得 3 原木。</p>
       <h3>河畔营地</h3><p>按 E 与附近场地互动，C 打开木屋。按 F 或点钓鱼，未建栈桥也能在河岸垂钓。点水面、抛竿按钮或按空格抛竿，看到金圈再按住或连点收线。张力过高时松一下，松得太久鱼儿会逃走。按 WASD、Esc 或点返回雨林可离开钓位。渔获可售出、放养、喂食或建造。收起面板后点伙伴可抚摸，也可在养殖面板逐个照料。</p>
       <h3>围炉休憩</h3><p>木屋升到三级，靠近栈桥按 E 或在营地选择篝火。烤鱼后每棵树多得 4 原木，持续 5 棵。休憩期间可切换机位，离开时恢复原时段。</p>
       <h3>探索雨林</h3>
       <p>按 V 切换第一或第三人称。按 L 开关宽银幕电影，设置中可关闭震动与慢镜。W A S D 移动，方向键环顾，J 和 K 左右转身。鼠标左右键拖动可转向，轻点右键或按 P 锁定鼠标，Esc 释放。滚轮缩放。手机左手用摇杆移动，右手滑动环顾。营地按 X 回正视角。</p>
       <h3>丛林悬赏与道具</h3>
       <p>按 Q 找船长选择委托，达标后找他领奖。切换模式时保留本单进度。数字键 1 至 4 依次使用旋风图腾、黄金鱼饵、森林号角和星夜烟花。点击加号可兑换道具。</p>
       <h3>自由砍伐</h3>
       <p>禅意模式可自由砍伐。连击狂热模式下，3 秒内再次命中可保持连击。蓄满能量后，挥速翻倍，持续 6 秒。</p>
       <h3>快捷键</h3><p>B 工具商店　M 静音　H 帮助　Esc 关闭面板</p>
       <button class="done" data-action="close">继续砍伐</button>`
    const active=(document.activeElement as HTMLElement)?.dataset.action
    const scroll=$('drawer').scrollTop
    $('drawer').className=p+(isBook(p)?' book':'')
    $('drawer').setAttribute('aria-label',title)
    $('drawer').innerHTML=`<div class="heading"><h2>${title}</h2><button data-action="close" aria-label="关闭">${icon('close')}</button></div>${content}`
    $('drawer').scrollTop=scroll
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('drawer').animate([{opacity:.65,translate:'0 5px'},{opacity:1,translate:'none'}],150)
    if(active)$('drawer').querySelector<HTMLButtonElement>('[data-action="'+active+'"]')?.focus({preventScroll:true})
  }
}
