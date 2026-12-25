import { axes, quality, save, times, weathers } from '../game/data'
import type { Game } from '../game/game'
import { icon, logIcon, toolIcon, type Icon } from './icons'
import './style.css'

const $=(id:string)=>document.getElementById(id)!
const timeIcons:Icon[]=['sunrise','sun','sunset','moon']
const weatherIcons:Icon[]=['sun','mist','rain']
type Panel='shop'|'settings'|'help'|'climate'|''
type Flag='sound'|'ambient'|'shake'|'hints'
export class Hud{
  private panel:Panel=''
  private noticeTimer=0
  private lastTarget=''
  private lastWood=-1
  private lastCombo=''
  private lastHeat=-1
  constructor(private game:Game){
    $('app').innerHTML=`
      <div id="shade"></div><div id="feverLight"></div>
      <header>
        <div class="glass wallet">${logIcon}<strong id="wood">0</strong><small>原木</small></div>
        <div id="modes" class="glass">
          <button data-action="zen" id="zen">${icon('lotus')}禅意模式</button>
          <button data-action="frenzy" id="frenzy">${icon('fire')}连击狂热</button>
        </div>
        <nav>
          <button data-action="climate" class="glass" id="sky"></button>
          <button class="glass circle" id="speaker" data-action="sound"></button>
          <button class="glass circle" aria-label="设置" data-action="settings">${icon('settings')}</button>
        </nav>
      </header>
      <div id="meter" class="glass"><b id="combo"></b><div><i id="heat"></i></div></div>
      <div id="tree" class="glass"></div>
      <div id="sight"><span></span></div>
      <div id="notice" role="status"></div>
      <div id="stick"><i></i></div>
      <footer>
        <button class="glass" id="gear" data-action="shop"></button>
        <div id="tips"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动</span><span>${icon('mouse')} 按住连砍</span><span><kbd>空格</kbd> 挥斧</span></div>
        <div class="actions">
          <button class="circle glass" aria-label="操作指引" data-action="help">${icon('help')}</button>
          <button data-action="shop" id="shop">${icon('shop')}工具商店<kbd>B</kbd></button>
        </div>
      </footer>
      <div id="overlay" hidden><section id="drawer" role="dialog" aria-modal="true"></section></div>`
    $('app').addEventListener('pointerdown',()=>game.audio.unlock())
    $('app').addEventListener('click',e=>{
      const target=e.target as HTMLElement
      const btn=target.closest('button')
      if(btn){
        btn.blur()
        game.audio.unlock()
        this.action(btn.dataset.action!)
      }else if(target===$('overlay'))this.open('')
    })
    game.onFrame=()=>this.update()
    game.onKey=key=>{
      if(key==='Escape')this.open('')
      if(key==='KeyB')this.open(this.panel==='shop'?'':'shop')
      if(key==='KeyH')this.open(this.panel==='help'?'':'help')
      if(key==='KeyM')this.action('sound')
    }
    game.onEvent=(type,value)=>{
      if(type==='hit'){
        $('sight').animate([{transform:'translate(-50%,-50%) scale(1.58)',filter:'drop-shadow(0 0 6px #fffdb2)'},{transform:'translate(-50%,-50%) scale(1)'}],180)
        this.float('−'+value,'damage')
      }
      if(type==='fall')this.float(logIcon+' +'+value,'gain')
      if(type==='collect')$('wood').animate([{color:'#ffdc69',transform:'scale(1.25)'},{color:'white',transform:'scale(1)'}],200)
      if(type==='fever')this.notice('狂热爆发  ·  双倍挥速')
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
    $('app').append(el)
    el.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-65px)'}],{duration:cls==='gain'?1400:720,easing:'ease-out'}).onfinish=()=>el.remove()
  }
  private notice(s:string){
    const el=$('notice')
    el.textContent=s
    el.classList.add('show')
    clearTimeout(this.noticeTimer)
    this.noticeTimer=window.setTimeout(()=>el.classList.remove('show'),1720)
  }
  private update(){
    const g=this.game,d=g.data,t=g.target
    if(d.wood!==this.lastWood){
      this.lastWood=d.wood
      $('wood').textContent=d.wood.toLocaleString()
    }
    const k=t?t.kind+'-'+t.hp:''
    if(this.lastTarget!==k){
      this.lastTarget=k
      if(!t)$('tree').replaceChildren()
      else{
        const max=t.info.hp
        $('tree').innerHTML=`<div><b>${t.info.name}</b><span>${logIcon}+${t.info.wood}</span></div>
          <div class="hp" role="meter" aria-label="树木耐久" aria-valuenow="${t.hp}" aria-valuemin="0" aria-valuemax="${max}">
          <i style="width:${100*t.hp/max}%"></i><em style="background-size:${100/Math.min(max,12)}% 100%"></em></div>`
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
    $('app').classList.toggle('burning',g.frenzy)
  }
  private sync(){
    const {data:d,tool}=this.game
    $('zen').setAttribute('aria-pressed',String(!d.fever))
    $('frenzy').setAttribute('aria-pressed',String(d.fever))
    $('speaker').innerHTML=icon(d.sound?'sound':'muted')
    $('speaker').setAttribute('aria-label',d.sound?'静音':'开启声音')
    $('sky').innerHTML=icon(d.weather?weatherIcons[d.weather]:timeIcons[d.time])+'<span>'+times[d.time]+'</span>'+icon('down')
    $('sky').setAttribute('aria-label',times[d.time]+' · '+weathers[d.weather]+'，切换时段和天气')
    $('gear').innerHTML='<span>'+toolIcon(d.axe)+'</span><div><small>当前工具</small><b>'+tool.name+'</b></div>'
    $('meter').hidden=!d.fever
    $('tips').hidden=!d.hints
  }
  private action(action:string){
    const g=this.game,d=g.data
    const [key,arg]=action.split('-')
    const value=Number(arg)
    switch(key){
      case 'close':this.open('');return
      case 'shop':case 'help':case 'climate':case 'settings':this.open(key);return
      case 'zen':case 'frenzy':
        d.fever=key==='frenzy'
        this.notice(d.fever?'连续命中 8 次，触发双倍挥速':'禅意模式  ·  自在挥斧')
        break
      case 'sound':case 'ambient':case 'shake':case 'hints':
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
          g.audio.pickup()
        }
        d.axe=value
        this.notice('已装备'+item.name)
        break
      }
    }
    g.configure()
    this.sync();this.update()
    if(this.panel)this.renderPanel()
  }
  private open(panel:Panel){
    this.panel=panel
    this.game.pause(!!panel)
    $('overlay').hidden=!panel
    if(panel)this.renderPanel()
    else save(this.game.data)
  }
  private options(title:string,key:'time'|'weather'|'quality',items:string[],icons?:Icon[]){
    return '<h3>'+title+'</h3><div class="options">'+items.map((item,i)=>
      `<button data-action="${key}-${i}" aria-pressed="${this.game.data[key]===i}">${icons?icon(icons[i]):''}${item}</button>`).join('')+'</div>'
  }
  private renderPanel(){
    const d=this.game.data,p=this.panel
    if(!p)return
    const title={shop:'工具商店',climate:'雨林环境',settings:'游戏设置',help:'操作指引'}[p]
    let content=''
    const climate=this.options('时段','time',times,timeIcons)+this.options('天气','weather',weathers,weatherIcons)
    if(p==='climate')content=climate
    if(p==='settings'){
      const toggle=(text:string,key:Flag)=>`<button class="line" data-action="${key}" role="switch" aria-checked="${d[key]}">${text}<i></i></button>`
      content=this.options('画质','quality',quality)+climate+'<h3>声音与操作</h3>'+
        toggle('游戏声音','sound')+toggle('雨林环境音','ambient')+toggle('镜头震动','shake')+toggle('操作提示','hints')+
        '<button data-action="help" class="line">操作指引 '+icon('help')+'</button>'
    }
    if(p==='shop'){
      content=`<div class="balance">${logIcon} ${d.wood} 原木 <span>已砍伐 ${d.felled} 棵</span></div><div class="inventory">`+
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
       <p>点击或按空格挥斧，按住可连续砍伐并自动靠近下一棵树。树倒下后，原木会自动飞入背包。树桩会重新生长。</p>
       <h3>探索雨林</h3>
       <p>W A S D 或方向键移动。移动鼠标微调视角，拖动转身，滚轮缩放。触屏可用左侧摇杆移动，滑动转身。</p>
       <h3>两种玩法</h3>
       <p>禅意模式可自由砍伐。连击狂热模式下，3 秒内再次命中可保持连击。蓄满能量后，挥速翻倍，持续 6 秒。</p>
       <h3>快捷键</h3><p>B 工具商店　M 静音　H 帮助　Esc 关闭面板</p>
       <button class="done" data-action="close">继续砍伐</button>`
    const scroll=$('drawer').scrollTop
    $('drawer').className=p
    $('drawer').setAttribute('aria-label',title)
    $('drawer').innerHTML=`<div class="heading"><h2>${title}</h2><button data-action="close" aria-label="关闭">${icon('close')}</button></div>${content}`
    $('drawer').scrollTop=scroll
  }
}
