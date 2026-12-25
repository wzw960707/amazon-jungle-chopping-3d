import {Camp} from '../camp/camp'
import {bonus} from '../camp/state'
import * as T from 'three'
import { ForestAudio } from '../audio/forest'
import { V, cos, sin } from '../world/geo'
import { bank } from '../world/land'
import { World } from '../world/world'
import type { Tree } from '../world/tree'
import { axes, load, rankIndex, save } from './data'
import { Animals } from '../world/animals'
import { Aim } from './aim'
import { AxeView } from './axe'
import { Effects } from './effects'
import { ForestCache } from './cache'
import { Input } from './input'

const clamp=T.MathUtils.clamp
const angle=(x:number)=>Math.atan2(sin(x),cos(x))

export class Game {
  data=load()
  world=new World()
  aim=new Aim(this.world.scene)
  effects=new Effects(this.world.scene)
  renderer=new T.WebGLRenderer({antialias:navigator.hardwareConcurrency>2,powerPreference:'high-performance'})
  private cache=navigator.hardwareConcurrency<=2?new ForestCache():undefined
  camera=new T.PerspectiveCamera(innerWidth<innerHeight?69:62,1,.045,69)
  player=new V(0,0,innerWidth<innerHeight?4.05:3.55)
  audio=new ForestAudio(this.data)
  animals=new Animals(this.world,this.data,this.audio)
  private slow=0
  get cinematic(){return this.slow>0}
  hands=new AxeView()
  input:Input
  camp:Camp
  target?:Tree
  combo=0
  heat=0
  feverTime=0
  paused=false
  onKey=(_key:string)=>{}
  onFrame=()=>{}
  onEvent=(_kind:'hit'|'collect'|'fever'|'fall'|'critical'|'rank'|'rare',_value:number)=>{}
  private yaw=0
  private pitch=-.13
  private step=0
  private swing=-1
  private struck=false
  private freeze=0
  private shake=0
  private idle=0
  private wait=0
  private time=0
  private auto?:Tree
  private requested?:Tree
  private queued=false
  private precise?:Tree
  private critical=false
  private lock?:Tree
  private glanceX=0
  private glanceY=0
  private stride=0
  private contact=new V()
  private velocity=new V()
  private delta=new V()
  private axis=new V(0,1,0)
  private last=0
  private activeShadow=false
  private shadowFrame=0
  private climate=''
  private quality=-1
  private density=1
  constructor(){
    const canvas=this.renderer.domElement
    document.body.prepend(canvas)
    this.camera.layers.enable(1)
    this.input=new Input(canvas,()=>this.audio.unlock(),k=>{if(!this.camp.key(k))this.onKey(k)})
    this.camp=new Camp(this)
    document.body.classList.toggle('lite',!!this.cache)
    this.world.weather.onThunder=s=>this.audio.thunder(s)
    this.renderer.autoClear=false
    this.configure()
    window.addEventListener('resize',()=>this.resize())
    window.addEventListener('blur',()=>this.cancel())
    document.addEventListener('visibilitychange',()=>{
      this.cancel()
      this.audio.pause(document.hidden)
      this.last=performance.now()
    })
  }
  get bankAtPlayer(){return bank(this.player.z)}
  switchView(active:boolean){
    this.cancel()
    this.swing=-1
    this.target=this.lock=undefined
    this.struck=false
    this.slow=0
    this.hands.scene.visible=!active
    this.dirty=true
  }
  get tool(){return axes[this.data.axe]}
  get frenzy(){return this.feverTime>0}
  private resize(){
    this.dirty=true
    this.camera.aspect=innerWidth/innerHeight
    this.camera.updateProjectionMatrix()
    this.hands.resize(this.camera.aspect)
    const pixels=this.cache?[250000,530000,1050000][this.quality]:[1000000,2200000,4000000][this.quality]
    this.renderer.setPixelRatio(Math.min(this.density,Math.sqrt(pixels/(innerWidth*innerHeight))))
    this.renderer.setSize(innerWidth,innerHeight)
  }
  configure(){
    this.audio.configure()
    this.world.weather.flashes=this.data.flashes
    if(!this.data.fever)this.combo=this.heat=this.feverTime=0
    if(this.quality!==this.data.quality){
      this.quality=this.data.quality
      this.density=Math.min(devicePixelRatio,[.72,1,1.55][this.quality])
      this.resize()
    }
    const climate=[this.data.time,this.data.weather,this.data.quality].join()
    if(this.climate!==climate){
      this.dirty=true
      this.climate=climate
      this.world.configure(this.data,this.renderer)
    }
    this.hands.equip(this.data.axe)
    save(this.data)
  }
  pause(v:boolean){
    this.paused=this.input.active=v
    this.cancel()
  }
  private cancel(){
    this.input.clear()
    this.queued=false
    this.requested=this.precise=this.auto=undefined
  }
  private focus(){
    let best:Tree|undefined,score=Infinity
    for(const tree of this.world.trees){
      if(tree.state!=='alive')continue
      const dx=tree.pos.x-this.player.x,dz=tree.pos.z-this.player.z
      const dist=Math.hypot(dx,dz),diff=Math.abs(angle(Math.atan2(dx,-dz)-this.yaw))
      const pitch=Math.atan2(.4,Math.max(.55,dist-tree.r))
      const field=Math.atan(Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect)
      if(dist-tree.r>this.tool.range||diff>Math.min(field*.67,.50,Math.atan2(tree.r,dist)+.13)
        ||Math.abs(this.pitch+pitch)>.19)continue
      const weight=dist*.23+diff*5
      if(weight<score){score=weight;best=tree}
    }
    return best
  }
  private nearest(){
    let best:Tree|undefined,score=Infinity
    for(const tree of this.world.trees){
      if(tree.state!=='alive')continue
      const dx=tree.pos.x-this.player.x,dz=tree.pos.z-this.player.z
      const dist=Math.hypot(dx,dz),diff=Math.abs(angle(Math.atan2(dx,-dz)-this.yaw))
      const weight=dist+diff*1.85-(tree.gold&&dist<9&&diff<1.24?2.8:0)
      if(weight<score){score=weight;best=tree}
    }
    return best
  }
  private move(dt:number){
    const input=this.input,pressed=(a:string,b:string)=>+(input.keys.has(a)||input.keys.has(b))
    this.yaw+=input.dx
    this.pitch=clamp(this.pitch-input.dy,-.83,.88)
    const right=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+input.stickX
    const forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-input.stickY
    const manual=right||forward||input.dx||input.dy
    input.dx=input.dy=0
    this.wait=Math.max(0,this.wait-dt)
    const walking=this.velocity.set(right,0,-forward).clampLength(0,1).applyAxisAngle(this.axis,-this.yaw)
    if(input.press){
      const press=input.press
      const onMark=press!=='key'&&Math.hypot(press.x-this.aim.x,press.y-this.aim.y)<31
      this.requested=press==='key'||onMark?this.target:
        this.aim.pick(press.x,press.y,this.camera,this.world.trees)
      this.precise=(onMark||this.aim.ready)&&this.target?.spot!==undefined?this.target:undefined
      input.press=undefined
      this.queued=true
    }
    if(manual)this.requested=undefined
    if(this.requested?.state!=='alive')this.requested=undefined
    const attack=this.queued||input.held
    if(!attack||manual||this.wait>0)this.auto=undefined
    else{
      if(this.requested)this.auto=this.requested
      if(!this.auto||this.auto.state!=='alive')this.auto=this.focus()||this.nearest()
      if(this.auto){
        const delta=this.delta.subVectors(this.auto.pos,this.player)
        const dir=Math.atan2(delta.x,-delta.z)
        this.yaw+=clamp(angle(dir-this.yaw)*7,-3.85,3.85)*dt
        this.pitch+=(-Math.atan2(.4,Math.max(.55,delta.length()-this.auto.r))-this.pitch)*Math.min(1,dt*9)
        if(delta.length()-this.auto.r>Math.min(innerWidth<innerHeight?3.41:2.96,this.tool.range-.17)){
          walking.copy(delta).normalize()
          // Steer around intervening stumps.
          for(const t of this.world.trees){
            if(t===this.auto)continue
            const d=this.delta.subVectors(t.pos,this.player)
            if(d.lengthSq()<(t.r+1.38)**2 && d.dot(walking)>0){
              const s=d.x*walking.z-d.z*walking.x
              walking.applyAxisAngle(this.axis,s>0?-1.16:1.16)
            }
          }
        }
      }
    }
    this.player.addScaledVector(walking,dt*3.34)
    this.step+=dt*9*walking.length()
    for(const t of this.world.trees){
      const d=this.delta.subVectors(this.player,t.pos),limit=t.r+(t.state==='alive'?1.02:.43)
      if(d.lengthSq()<limit*limit)this.player.copy(t.pos).add(d.setLength(limit))
    }
    this.player.z=clamp(this.player.z,-15,11.5)
    this.player.x=clamp(this.player.x,bank(this.player.z)+.52,12)
    this.target=this.focus()
    if(this.auto&&this.auto!==this.target){
      const v=this.delta.subVectors(this.auto.pos,this.player)
      if(v.length()-this.auto.r<=this.tool.range&&Math.abs(angle(Math.atan2(v.x,-v.z)-this.yaw))<.09
        &&Math.abs(this.pitch+Math.atan2(.4,v.length()-this.auto.r))<.19)
        this.target=this.auto
    }
    if(attack&&!this.wait&&this.swing<0&&(!this.auto||this.target===this.auto)){
      this.swing=0
      this.struck=false
      this.lock=this.target
      this.critical=!!this.lock&&this.lock.spot!==undefined&&
        (this.precise===this.lock||this.lock.pulse>.84)
      this.queued=false
      this.precise=this.requested=undefined
      this.hands.begin()
      this.audio.windup(this.frenzy||this.tool.speed>2.5)
    }
    this.stride+=(walking.length()-this.stride)*Math.min(1,dt*12)
    return this.stride
  }
  private impact(tree:Tree){
    if(this.data.fever){
      this.combo++
      if(!this.frenzy){
        this.heat=Math.min(1,this.heat+.126)
        if(this.heat>=1){
          this.feverTime=6
          this.onEvent('fever',0)
          this.audio.fever()
        }
      }
    }
    this.animals.disturb(tree,this.time)
    this.idle=0
    const power=this.tool.power*(this.critical?2:1)
    this.contact.copy(this.aim.screen)
    if(this.critical)this.data.critical++
    this.audio.hit(this.combo,this.critical,this.frenzy)
    this.onEvent(this.critical?'critical':'hit',power)
    this.freeze=this.frenzy?.022:.046
    this.shake=this.critical?.054:this.frenzy?.042:.031
    const chop=(t:Tree,power:number)=>{
      const crit=t===tree&&this.critical
      const spot=t.spot
      t.damage(power,this.player,crit)
      this.effects.hit(t,this.frenzy,crit,spot)
      if(t.hp===0){
        this.audio.crack()
        this.data.felled++
        t.reward=t.info.wood+bonus(this.data.camp)
        this.data.camp.fruit=Math.min(9999,this.data.camp.fruit+1)
        this.data.pending+=t.reward
        if(t.gold){
          this.data.golden++
          this.onEvent('rare',t.reward)
        }
        const rank=rankIndex(this.data.felled)
        if(rank!==rankIndex(this.data.felled-1))this.onEvent('rank',rank)
        if(t===tree){
          this.wait=this.frenzy?.48:1.14
          this.target=this.auto=undefined
          this.onEvent('fall',t.reward)
        }
      }
    }
    chop(tree,power)
    if(this.tool.splash>0)for(const t of this.world.trees){
      if(t!==tree&&t.state==='alive'&&tree.pos.distanceTo(t.pos)<=this.tool.splash)chop(t,Math.ceil(this.tool.power/2))
    }
    if(this.critical||!tree.hp||this.tool.splash)save(this.data)
  }
  private collect=(value:number)=>{
    this.data.pending-=value
    this.data.wood+=value
    save(this.data)
    this.audio.pickup()
    this.onEvent('collect',value)
  }
  private update(dt:number){
    this.time+=dt
    this.idle+=dt
    if(this.frenzy){
      this.feverTime=Math.max(0,this.feverTime-dt)
      this.heat=this.feverTime/6
    }else if(this.idle>3){
      this.combo=0
      this.heat=Math.max(0,this.heat-dt*.32)
    }
    if(this.freeze>0){
      this.freeze-=dt
      return
    }
    // The shrinking ring peaks once every two swings. A tap on the knot
    // always wins, and uninterrupted chopping lands inside this window too.
    if(this.target?.spot!==undefined){
      const cycle=1/(this.tool.speed*(this.frenzy?2:1))+(this.frenzy?.022:.046)
      this.target.pulse=(this.target.pulse+dt/(cycle*2))%1
    }
    if(this.camp.view)this.input.clear()
    const speed=this.camp.view?0:this.move(dt)
    if(this.swing>=0){
      this.swing+=dt*this.tool.speed*(this.frenzy?2:1)
      if(!this.struck&&this.swing>=.49){
        this.swing=.49
        this.struck=true
        if(this.target&&this.target===this.lock)this.impact(this.target)
      }
      if(this.swing>=1)this.swing=-1
    }
    let changing=false
    for(const tree of this.world.trees){
      const epic=tree.gold||tree.kind===4
      const before=tree.timer
      if(tree.tick(dt)){
        this.animals.disturb(tree,this.time,true)
        this.effects.land(tree)
        this.audio.crash()
        this.shake=.093
      }
      const beat=(.69+tree.h*.043)*.83
      if(epic&&tree.state==='falling'&&before<beat&&tree.timer>=beat&&this.data.shake)this.slow=.63
      if(tree.state==='falling'||tree.state==='growing'||(tree.state==='stump'&&tree.timer<.5))changing=true
    }
    if((changing&&!this.cache&&this.time-this.shadowFrame>.075)||(this.activeShadow&&!changing)){
      this.dirty=true
      this.world.sun.shadow.needsUpdate=true
      this.shadowFrame=this.time
    }
    this.activeShadow=changing
    this.effects.tick(dt,this.player,this.collect)
    this.shake=Math.max(0,this.shake-dt*.22)
    const tremor=this.data.shake?this.shake:0
    const bob=sin(this.step)*speed
    this.camera.position.copy(this.player)
    this.camera.position.y=1.66+sin(this.time*1.68)*.009+bob*.039+sin(this.time*109)*tremor
    this.glanceX+=(this.input.lookX-this.glanceX)*dt*7
    this.glanceY+=(this.input.lookY-this.glanceY)*dt*7
    this.camera.rotation.set(this.pitch-this.glanceY+cos(this.time*72)*tremor*.23,
      -this.yaw-this.glanceX+sin(this.time*88)*tremor*.16,sin(this.time*97)*tremor*.2+bob*.009,'YXZ')
    const fov=62+this.input.zoom-(this.cinematic?5:0)+(this.frenzy?5:0)+(innerWidth<innerHeight?7:0)
    if(this.camp.view)this.camp.camera()
    else this.camera.fov+=(fov-this.camera.fov)*Math.min(1,dt*9)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.aim.update(this.target,this.player,this.camera,this.time)
    this.world.tick(dt,this.time,this.camera)
    this.animals.tick(dt,this.time,this.camera)
    this.camp.tick(dt,this.time)
    this.hands.tick(this.time,Math.max(0,this.swing),bob,this.frenzy,this.struck?this.contact:this.aim.screen)
  }
  // Bound the number of frames in flight on slower GPUs. Simulation and
  // input remain independent from the rendering queue.
  private fence:WebGLSync|null=null
  private dirty=true
  private draw(){
    const gl=this.renderer.getContext() as WebGL2RenderingContext
    if(this.fence){
      if(gl.clientWaitSync(this.fence,0,0)===gl.TIMEOUT_EXPIRED)return
      gl.deleteSync(this.fence)
    }
    this.renderer.clear()
    if(this.cache)this.cache.weather(this.world.weather.cover,this.world.weather.clear,this.world.weather.flash)
    if(this.cache)this.cache.draw(this.renderer,this.world.scene,this.camera,this.target,
      this.dirty,this.world.trees)
    else this.renderer.render(this.world.scene,this.camera)
    this.renderer.clearDepth()
    this.renderer.render(this.hands.scene,this.hands.camera)
    this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
    this.dirty=false
  }
  frame=(ms:number)=>{
    requestAnimationFrame(this.frame)
    let dt=this.last?Math.min((ms-this.last)/1000,.24):1/60
    this.last=ms
    this.audio.tick(this.world.weather.rain,this.world.weather.wind)
    if(document.hidden)return
    if(!this.paused){
      while(dt>.00001){
        const step=Math.min(dt,1/60)
        this.slow=Math.max(0,this.slow-step)
        this.update(this.cinematic?step*.48:step)
        dt-=step
      }
    }
    if(!this.paused||this.dirty)this.draw()
    this.onFrame()
    this.camp.frame()
  }
}
