import * as T from 'three'
import { ForestAudio } from '../audio/forest'
import { V, cos, sin } from '../world/geo'
import { bank } from '../world/land'
import { World } from '../world/world'
import type { Tree } from '../world/tree'
import { axes, load, save } from './data'
import { AxeView } from './axe'
import { Effects } from './effects'
import { ForestCache } from './cache'
import { Input } from './input'

const clamp=T.MathUtils.clamp
const angle=(x:number)=>Math.atan2(sin(x),cos(x))

export class Game {
  data=load()
  world=new World()
  effects=new Effects(this.world.scene)
  renderer=new T.WebGLRenderer({antialias:navigator.hardwareConcurrency>2,powerPreference:'high-performance'})
  private cache=navigator.hardwareConcurrency<=2?new ForestCache():undefined
  camera=new T.PerspectiveCamera(62,1,.045,69)
  player=new V(0,0,3.55)
  audio=new ForestAudio(this.data)
  hands=new AxeView()
  input:Input
  target?:Tree
  combo=0
  heat=0
  feverTime=0
  paused=false
  onKey=(_key:string)=>{}
  onFrame=()=>{}
  onEvent=(_kind:'hit'|'collect'|'fever'|'fall',_value:number)=>{}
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
    this.input=new Input(canvas,()=>this.audio.unlock(),k=>this.onKey(k))
    this.renderer.autoClear=false
    this.configure()
    window.addEventListener('resize',()=>this.resize())
    document.addEventListener('visibilitychange',()=>{
      this.input.clear()
      this.audio.pause(document.hidden)
      this.last=performance.now()
    })
  }
  get tool(){return axes[this.data.axe]}
  get frenzy(){return this.feverTime>0}
  private resize(){
    this.dirty=true
    this.camera.aspect=innerWidth/innerHeight
    this.camera.updateProjectionMatrix()
    this.hands.resize(this.camera.aspect)
    this.renderer.setPixelRatio(this.density)
    this.renderer.setSize(innerWidth,innerHeight)
  }
  configure(){
    this.audio.configure()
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
    this.input.clear()
    this.auto=undefined
  }
  private focus(){
    let best:Tree|undefined,score=Infinity
    for(const tree of this.world.trees){
      if(tree.state!=='alive')continue
      const dx=tree.pos.x-this.player.x,dz=tree.pos.z-this.player.z
      const dist=Math.hypot(dx,dz),diff=Math.abs(angle(Math.atan2(dx,-dz)-this.yaw))
      if(dist-tree.r>this.tool.range||diff>Math.min(.52,Math.atan2(tree.r,dist)+.17))continue
      const weight=dist*.23+diff*5
      if(weight<score){score=weight;best=tree}
    }
    return best
  }
  private nearest(){
    const score=(tree:Tree)=>{
      const v=tree.pos.clone().sub(this.player)
      return v.length()+Math.abs(angle(Math.atan2(v.x,-v.z)-this.yaw))*1.85
    }
    return this.world.trees.filter(t=>t.state==='alive').sort((a,b)=>score(a)-score(b))[0]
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
    const walking=new V(right,0,-forward).clampLength(0,1).applyAxisAngle(new V(0,1,0),-this.yaw)
    const attack=input.queued||input.held
    if(!attack||manual||this.wait>0)this.auto=undefined
    else{
      if(!this.auto||this.auto.state!=='alive')this.auto=this.focus()||this.nearest()
      if(this.auto){
        const delta=this.auto.pos.clone().sub(this.player)
        const dir=Math.atan2(delta.x,-delta.z)
        this.yaw+=angle(dir-this.yaw)*Math.min(1,dt*8)
        this.pitch+=(-Math.atan2(.4,Math.max(.55,delta.length()-this.auto.r))-this.pitch)*Math.min(1,dt*9)
        if(delta.length()-this.auto.r>Math.min(2.96,this.tool.range-.23)){
          walking.copy(delta).normalize()
          // Steer around intervening stumps.
          for(const t of this.world.trees){
            if(t===this.auto)continue
            const d=t.pos.clone().sub(this.player)
            if(d.length()<t.r+1.38 && d.dot(walking)>0){
              const s=d.x*walking.z-d.z*walking.x
              walking.applyAxisAngle(new V(0,1,0),s>0?-1.16:1.16)
            }
          }
        }
      }
    }
    this.player.addScaledVector(walking,dt*3.34)
    this.step+=dt*9*walking.length()
    for(const t of this.world.trees){
      const d=this.player.clone().sub(t.pos),limit=t.r+(t.state==='alive'?1.02:.43)
      if(d.length()<limit)this.player.copy(t.pos).add(d.setLength(limit))
    }
    this.player.z=clamp(this.player.z,-15,11.5)
    this.player.x=clamp(this.player.x,bank(this.player.z)+.52,12)
    this.target=this.focus()
    if(attack&&!this.wait&&this.swing<0&&(!this.auto||this.target===this.auto)){
      this.swing=0
      this.struck=false
      input.queued=false
      this.hands.begin()
      this.audio.windup()
    }
    return walking.length()
  }
  private impact(tree:Tree){
    if(this.data.fever){
      this.combo++
      if(!this.frenzy){
        this.heat=Math.min(1,this.heat+.126)
        if(this.heat>=1){
          this.feverTime=6
          this.onEvent('fever',0)
          this.audio.rustle()
        }
      }
    }
    this.idle=0
    this.audio.hit(this.combo)
    this.onEvent('hit',this.tool.power)
    this.freeze=this.frenzy?.022:.046
    this.shake=this.frenzy?.042:.031
    const chop=(t:Tree,power:number)=>{
      t.damage(power,this.player)
      this.effects.hit(t,this.frenzy)
      if(t.hp===0){
        this.audio.crack()
        this.data.felled++
        save(this.data)
        if(t===tree){
          this.wait=this.frenzy?.48:1.14
          this.target=this.auto=undefined
          this.onEvent('fall',t.info.wood)
        }
      }
    }
    chop(tree,this.tool.power)
    if(this.tool.splash>0)for(const t of this.world.trees){
      if(t!==tree&&t.state==='alive'&&tree.pos.distanceTo(t.pos)<=this.tool.splash)chop(t,Math.ceil(this.tool.power/2))
    }
  }
  private collect=(value:number)=>{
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
    const speed=this.move(dt)
    if(this.swing>=0){
      this.swing+=dt*this.tool.speed*(this.frenzy?2:1)
      if(!this.struck&&this.swing>=.49){
        this.swing=.49
        this.struck=true
        if(this.target)this.impact(this.target)
      }
      if(this.swing>=1)this.swing=-1
    }
    let changing=false
    for(const tree of this.world.trees){
      if(tree.tick(dt)){
        this.effects.land(tree)
        this.audio.crash()
        this.shake=.093
      }
      if(tree.state==='falling'||tree.state==='growing'||(tree.state==='stump'&&tree.timer<.42))changing=true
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
    this.camera.rotation.set(this.pitch-this.input.lookY+cos(this.time*72)*tremor*.23,-this.yaw-this.input.lookX+sin(this.time*88)*tremor*.16,sin(this.time*97)*tremor*.2,'YXZ')
    const fov=62+this.input.zoom+(this.frenzy?5:0)+(innerWidth<innerHeight?7:0)
    this.camera.fov+=(fov-this.camera.fov)*Math.min(1,dt*9)
    this.camera.updateProjectionMatrix()
    this.world.tick(dt,this.time,this.camera)
    this.hands.tick(this.time,Math.max(0,this.swing),bob,this.frenzy)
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
    this.audio.tick()
    if(document.hidden)return
    if(!this.paused){
      while(dt>.00001){
        const step=Math.min(dt,1/60)
        this.update(step)
        dt-=step
      }
    }
    if(!this.paused||this.dirty)this.draw()
    this.onFrame()
  }
}
