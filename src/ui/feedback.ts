import type { Game } from '../game/game'
import { badges } from '../game/journal'
import { basketSize } from '../camp/state'
import { icon, logIcon } from './icons'
import { crest } from './book'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const center=(el:Element)=>{
  const b=el.getBoundingClientRect()
  return [b.left+b.width/2,b.top+b.height/2]
}

// Presentation only. Rewards have already been committed before any animation begins.
export class Feedback {
  private last:number[]=[]
  private seen=new Set<string>()
  private plaque=document.createElement('div')
  private particles=document.createElement('div')
  private hide=0
  private nextFlight=0
  constructor(private game:Game){
    this.plaque.id='award'
    this.plaque.setAttribute('role','status')
    this.particles.id='particles'
    this.particles.setAttribute('aria-hidden','true')
    document.body.append(this.particles,this.plaque)
  }
  private get motion(){return !reduced.matches&&this.game.data.shake}
  private mote(markup:string,frames:Keyframe[],duration:number,delay=0){
    if(this.particles.childElementCount>=34)return
    const el=document.createElement('span')
    el.innerHTML=markup
    this.particles.append(el)
    const a=el.animate(frames,{duration,delay,fill:'both',easing:'ease-out'})
    a.onfinish=a.oncancel=()=>el.remove()
  }
  private fly(index:number){
    const g=this.game
    const target=document.querySelector(g.camp.view?'#resources':['.wallet .logs','#fishCount','#plumes'][index])!
    const [x,y]=center(target)
    if(!x||!y)return
    target.animate([{filter:'brightness(1.85)'},{filter:'none'}],310)
    if(!this.motion||performance.now()<this.nextFlight)return
    this.nextFlight=performance.now()+105
    const ox=innerWidth*.5,oy=innerHeight*.56
    const pos=(x:number,y:number,k:number)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+k+')'
    const mark=[logIcon,icon('fish'),icon('feather')][index]
    const count=g.data.quality?3:1
    for(let j=0;j<count;j++)this.mote(mark,[
      {transform:pos(ox,oy,.6),opacity:.3},
      {transform:pos(ox+(x-ox)*.23+(j-1)*34,oy-innerHeight*.16,1.18),opacity:1,offset:.38},
      {transform:pos(x,y,.46),opacity:.9}
    ],510,j*54)
  }
  sync(){
    const d=this.game.data
    const values=[d.wood,basketSize(d.camp),d.camp.feathers]
    const first=!this.last.length
    if(!first)values.forEach((n,i)=>{if(n>this.last[i])this.fly(i)})
    this.last=values
    for(const b of badges(d)){
      if(b.value<b.goal||this.seen.has(b.name))continue
      this.seen.add(b.name)
      if(!first)this.award('成就达成',b.name)
    }
  }
  award(title:string,detail:string,grand=false){
    this.game.audio.reward(grand)
    document.getElementById('campTip')?.classList.remove('visible')
    const el=this.plaque
    el.innerHTML=(grand?crest:icon('medal'))+'<div><small>'+title+'</small><b>'+detail+'</b></div>'
    el.className='lit'+(grand?' grand':'')
    clearTimeout(this.hide)
    this.hide=window.setTimeout(()=>el.className='',grand?2800:1900)
    if(!this.motion)return
    const [x,y]=center(el)
    const count=this.game.data.quality?(grand?22:10):4
    for(let i=0;i<count;i++){
      const a=i*2.4,r=(grand?125:76)*(1+.25*Math.sin(i))
      const at=(k:number)=>'translate('+(x+Math.cos(a)*r*k)+'px,'+(y+Math.sin(a)*r*k*.55+55*k*k)+'px) rotate('+i*38*k+'deg) scale('+(1.1-k)+')'
      this.mote(icon('sparkle'),[{transform:at(.15),opacity:0},{transform:at(.57),opacity:1,offset:.25},{transform:at(1),opacity:0}],950,i*7)
    }
  }
}
