import {Camp} from '../camp/camp'
import {bonus} from '../camp/state'
import * as T from 'three'
import { ForestAudio } from '../audio/forest'
import { V, cos, sin } from '../world/geo'
import { bank } from '../world/land'
import { releaseSurfaceTextures } from '../world/materials'
import { World } from '../world/world'
import type { Tree } from '../world/tree'
import { axes, load, rankIndex, save } from './data'
import { Animals } from '../world/animals'
import { Aim } from './aim'
import { AxeView } from './axe'
import { Flourish } from './flourish'
import { record, supplies } from './voyage'
import { Effects } from './effects'
import { ForestCache } from './cache'
import { Director, Lens } from './cinema'
import { Chase, Explorer } from './explorer'
import { approach, reachable, walk } from './navigation'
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
  show=new Flourish(this.world.scene,this.audio)
  spin=0
  horn=0
  animals=new Animals(this.world,this.data,this.audio)
  director=new Director()
  private lens?:Lens
  private baseFov=this.camera.fov
  private slow=0
  get cinematic(){return this.slow>0||this.director.slow}
  get movie(){return this.data.cinema||this.camp.view==='fire'}
  hands=new AxeView()
  explorer=new Explorer(this.world.scene)
  private chase=new Chase()
  input:Input
  camp:Camp
  target?:Tree
  combo=0
  heat=0
  feverTime=0
  paused=false
  onKey=(_key:string)=>{}
  onFrame=()=>{}
  onReward=(_title:string,_detail:string)=>{}
  onEvent=(_kind:'hit'|'collect'|'fever'|'fall'|'critical'|'rank'|'rare',_value:number)=>{}
  private yaw=0
  private pitch=-.13
  private campYaw=0
  private campPitch=0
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
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      this.lost=true
      // Release the old renderer's disposal listeners before Three builds
      // a fresh GL context. The CPU geometry and decoded images survive.
      this.fence=null
      this.lens?.release()
      this.lens=undefined
      this.cache?.invalidate()
      this.world.sky.invalidate()
      this.world.scene.environment=this.hands.scene.environment=null
      this.world.sun.shadow.map?.dispose()
      this.world.sun.shadow.map=null
      releaseSurfaceTextures()
      const geometries=new Set<T.BufferGeometry>()
      for(const scene of [this.world.scene,this.hands.scene]){
        scene.traverse(o=>{
          if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points)geometries.add(o.geometry)
        })
      }
      for(const geometry of geometries)geometry.dispose()
      this.cancel()
      if(this.input.locked)document.exitPointerLock()
      this.audio.pause(true)
      document.body.classList.add('recovering')
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      this.cancel()
      this.world.sun.shadow.needsUpdate=true
      this.dirty=true
      this.lost=false
      this.last=performance.now()
      document.body.classList.remove('recovering')
      this.audio.pause(document.hidden)
    })
    this.camera.layers.enable(1)
    this.input=new Input(canvas,()=>this.audio.unlock(),k=>{
      if(this.lost)return
      if(k==='KeyG'||k==='KeyM'||k==='KeyV'||k==='KeyL'||/^Digit[1-4]$/.test(k)||!this.camp.key(k))this.onKey(k)
    })
    this.camp=new Camp(this)
    document.body.classList.toggle('lite',!!this.cache)
    this.world.weather.onThunder=s=>this.audio.thunder(s)
    this.renderer.autoClear=false
    this.configure()
    window.addEventListener('resize',()=>this.resize())
    window.addEventListener('blur',()=>this.cancel())
    document.addEventListener('visibilitychange',()=>{
      this.cancel()
      this.audio.pause(document.hidden||this.lost)
      this.last=performance.now()
    })
  }
  get bankAtPlayer(){return bank(this.player.z)}
  switchView(active:boolean){
    this.cancel()
    this.swing=-1
    this.target=this.lock=undefined
    this.struck=false
    this.wait=this.freeze=0
    this.director.stop()
    this.slow=0
    this.hands.scene.visible=!active
    this.centerView()
    this.dirty=true
  }
  centerView(){
    this.campYaw=this.campPitch=0
    this.director.stop()
  }
  applyCampLook(target:T.Vector3){
    const cam=this.camera
    cam.lookAt(target)
    // Rotate from the chosen eye position, without orbiting under the bank
    // or changing the player's heading back in the forest.
    const base=cam.rotation.x
    this.campPitch=clamp(this.campPitch,-1.42-base,1.42-base)
    cam.rotation.set(base+this.campPitch,cam.rotation.y-this.campYaw,0,'YXZ')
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
    if(!this.data.shake)this.director.stop()
    if(!this.quality&&this.lens){
      this.lens.release()
      this.lens=undefined
    }
    const time=this.camp.view==='fire'?3:this.data.time
    const climate=[time,this.data.weather,this.data.quality].join()
    if(this.climate!==climate){
      this.dirty=true
      this.climate=climate
      this.world.configure({...this.data,time},this.renderer)
    }
    this.hands.equip(this.data.axe)
    this.explorer.equip(this.hands,this.data.axe)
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
    const trees=this.world.trees
    const center=this.aim.pick(innerWidth/2,innerHeight/2,this.camera,trees)
    let best:Tree|undefined,score=Infinity
    for(const tree of trees){
      if(!reachable(this.player,tree,this.tool.range,trees))continue
      const dx=tree.pos.x-this.player.x,dz=tree.pos.z-this.player.z
      const dist=Math.hypot(dx,dz),diff=Math.abs(angle(Math.atan2(dx,-dz)-this.yaw))
      // The shoulder camera and the player's facing direction diverge close
      // to the trunk. Prefer the actual crosshair, then nearby visible bark.
      if(diff>.85||!this.aim.inView(tree,this.player,this.camera))continue
      if(tree===center)return tree
      if(diff>Math.min(.57,Math.atan2(tree.r,dist)+.17))continue
      const weight=dist*.23+diff*5
      if(weight<score){score=weight;best=tree}
    }
    return best
  }
  track(kind:number){
    if(!this.data.journal.chapter||this.camp.view||this.paused)return false
    const tree=this.world.trees.filter(t=>t.state==='alive'&&(t.gold?5:t.kind)===kind)
      .sort((a,b)=>this.player.distanceToSquared(a.pos)-this.player.distanceToSquared(b.pos))[0]
    if(!tree)return false
    this.requested=tree
    this.queued=true
    return true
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
  private route:T.Vector3[]=[]
  private navigate(tree:Tree,walking:T.Vector3,dt:number){
    const delta=this.delta.subVectors(tree.pos,this.player)
    const distance=delta.length()-tree.r
    const turn=angle(Math.atan2(delta.x,-delta.z)-this.yaw)
    this.yaw+=clamp(turn*10,-4.8,4.8)*dt
    const tilt=-Math.atan2(.4,Math.max(.65,distance))-this.pitch
    this.pitch+=tilt*Math.min(1,dt*11)
    const trees=this.world.trees
    if(reachable(this.player,tree,this.tool.range,trees)){
      this.route.length=0
      return Math.abs(turn)<.16&&Math.abs(tilt)<.19
    }
    if(!this.route.length)this.route=approach(this.player,tree,this.tool.range-.25,trees)
    const next=this.route[0]
    if(next){
      walking.subVectors(next,this.player).divideScalar(3.34*dt).clampLength(0,1)
      if(walking.lengthSq()<1)this.route.shift()
    }else{
      // A regrowing trunk may close the last approach. Release the request
      // and retarget from this position on the next held swing.
      this.auto=this.requested=this.precise=undefined
      this.queued=false
    }
    return false
  }
  private move(dt:number){
    const input=this.input,trees=this.world.trees
    const look=input.lookDelta(dt)
    const turning=look.x||look.y
    if(turning){
      this.dirty=true
      this.director.stop()
    }
    if(this.camp.view){
      this.campYaw=angle(this.campYaw+look.x)
      this.campPitch-=look.y
      return 0
    }
    this.yaw=angle(this.yaw+look.x)
    this.pitch=clamp(this.pitch-look.y,-1.18,1.32)
    const right=+input.keys.has('KeyD')-Number(input.keys.has('KeyA'))+input.stickX
    const forward=+input.keys.has('KeyW')-Number(input.keys.has('KeyS'))-input.stickY
    const manual=right||forward||turning
    this.wait=Math.max(0,this.wait-dt)
    const walking=this.velocity.set(right,0,-forward).clampLength(0,1).applyAxisAngle(this.axis,-this.yaw)
    const press=input.press
    if(press){
      const onMark=press!=='key'&&this.target&&Math.hypot(press.x-this.aim.x,press.y-this.aim.y)<34
      const pick=(x:number,y:number)=>this.aim.pick(x,y,this.camera,trees)||this.aim.pick(x,y,this.camera,trees,12)
      this.requested=press==='key'?this.target??pick(innerWidth/2,innerHeight/2):
        onMark?this.target:pick(press.x,press.y)??this.target
      this.precise=(onMark||this.aim.ready)&&this.target?.spot!==undefined?this.target:undefined
      input.press=undefined
      this.queued=!!this.requested||press==='key'
    }
    if(this.requested&&(this.requested.state!=='alive'||turning||manual&&!reachable(this.player,this.requested,this.tool.range,trees))){
      this.requested=this.precise=undefined
      this.queued=false
    }
    if(right||forward||press)this.director.stop()
    const attack=this.queued||input.held
    const winding=this.swing>=0&&!this.struck
    const previous=this.auto
    if(!attack||manual||this.wait>0)this.auto=undefined
    else if(!winding)this.auto=this.requested??(this.auto?.state==='alive'?this.auto:this.focus()??this.nearest())
    if(this.auto!==previous)this.route.length=0
    const aligned=this.auto&&!winding&&this.navigate(this.auto,walking,dt)
    const speed=walk(this.player,walking,3.34*dt,trees)
    if(this.auto&&speed<walking.length()*.95)this.route.length=0
    this.step+=dt*9*speed
    if(winding)this.target=this.lock?.state==='alive'?this.lock:undefined
    else if(aligned)this.target=this.auto
    else if(manual&&this.requested)this.target=this.requested
    else this.target=this.focus()
    if(attack&&!this.wait&&this.swing<0&&this.target&&(!this.auto||aligned)){
      this.swing=0
      this.struck=false
      this.lock=this.target
      this.critical=this.lock.spot!==undefined&&(this.precise===this.lock||this.lock.pulse>.84)
      this.queued=false
      this.precise=this.requested=undefined
      this.hands.begin()
      this.audio.windup(this.frenzy||this.tool.speed>2.5)
    }else if(!this.target&&!this.auto&&!this.requested&&!this.wait)this.queued=false
    this.stride+=(speed-this.stride)*Math.min(1,dt*12)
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
    const power=this.critical?this.tool.power*2+Number(this.data.journal.chapter>=4):this.tool.power
    this.contact.copy(this.aim.screen)
    if(this.critical)this.data.critical++
    this.audio.hit(this.combo,this.critical,this.frenzy)
    this.onEvent(this.critical?'critical':'hit',power)
    this.freeze=this.frenzy?.022:.046
    this.shake=this.critical?.054:this.frenzy?.042:.031
    if(this.spin>0)this.sweep(tree)
    else{
      this.chop(tree,power,this.critical,true)
      if(this.tool.splash>0)for(const t of this.world.trees){
        if(t!==tree&&t.state==='alive'&&tree.pos.distanceTo(t.pos)<=this.tool.splash)this.chop(t,Math.ceil(this.tool.power/2))
      }
    }
    if(this.critical||!tree.hp||this.tool.splash)save(this.data)
  }
  private chop(t:Tree,power:number,crit=false,main=false){
    t.damage(power,this.player,crit)
    this.effects.hit(t,this.frenzy,crit,main?this.aim.point:undefined)
    if(t.hp===0){
      this.audio.crack()
      record(this.data.voyage,'tree',t.kind,t.gold)
      this.data.felled++
      this.data.journal.trees[t.gold?5:t.kind]++
      t.reward=t.info.wood+bonus(this.data.camp)
      if(this.data.camp.meals)this.data.camp.meals--
      this.data.camp.fruit=Math.min(9999,this.data.camp.fruit+1)
      this.data.pending+=t.reward
      if(t.gold){
        this.data.golden++
        this.onEvent('rare',t.reward)
      }
      const rank=rankIndex(this.data.felled)
      if(rank!==rankIndex(this.data.felled-1))this.onEvent('rank',rank)
      if(main){
        this.wait=this.frenzy?.48:1.14
        this.target=this.auto=undefined
        this.onEvent('fall',t.reward)
      }
    }
  }
  private sweep(main?:Tree){
    let count=0
    for(const tree of this.world.trees){
      if(tree.state!=='alive'||tree.pos.distanceTo(this.player)-tree.r>this.tool.range*2)continue
      this.chop(tree,tree.hp,tree===main&&this.critical,tree===(main??this.target))
      count++
    }
    return count
  }
  use(i:number){
    const v=this.data.voyage
    if(this.paused||!supplies[i])return ''
    if(i===0&&this.camp.view)return '回到雨林后使用旋风图腾'
    if(i===1&&v.bait)return '黄金鱼饵已挂好'
    if(i===0&&this.spin>0||i===2&&this.horn>0||i===3&&this.show.firing)return '道具正在生效'
    if(!v.stock[i])return '道具用完了，去商店补给'
    v.stock[i]--
    this.data.journal.uses[i]++
    let text=supplies[i].name
    if(i===0){
      this.spin=6
      this.audio.fever()
      text+=' · 横扫 '+this.sweep()+' 棵 · 持续 6 秒'
    }else if(i===1){
      v.bait=true
      text+=' · 下次抛竿生效'
      this.audio.confirm()
    }else if(i===2){
      this.horn=5
      this.animals.summon()
      // Falling rewards are already pending. Keep their visual logs but pay just once.
      let n=this.effects.magnet()
      for(const tree of this.world.trees)if(tree.state==='falling'){
        n+=tree.reward
        tree.reward=0
      }
      if(n)this.collect(n)
      text+=' · 磁吸 5 秒'
    }else{
      if(this.data.shake&&!this.camp.fishing.active){
        this.show.launch(new V(-5.36,2.47,2.01),new V(0,0,-1))
        this.director.start('sky')
      }else{
        this.show.launch(this.camera.position,this.camera.getWorldDirection(this.delta))
        this.show.center.y=this.camera.position.y+1.54
      }
    }
    save(this.data)
    return text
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
    this.spin=Math.max(0,this.spin-dt)
    this.horn=Math.max(0,this.horn-dt)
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
    const speed=this.move(dt)
    if(this.swing>=0){
      this.swing+=dt*this.tool.speed*(this.frenzy?2:1)
      if(!this.struck&&this.swing>=.49){
        this.swing=.49
        this.struck=true
        // Commit to the tree chosen at wind-up. Allow one step of lateral drift.
        if(this.lock&&reachable(this.player,this.lock,this.tool.range+.5,this.world.trees))this.impact(this.lock)
      }
      if(this.swing>=1)this.swing=-1
    }
    let changing=false
    for(const tree of this.world.trees){
      const epic=tree.gold||tree.kind===4
      const before=tree.timer
      const wasStump=tree.state==='stump'
      if(tree.tick(dt,this.player,this.world.trees)){
        this.animals.disturb(tree,this.time,true)
        this.effects.land(tree)
        if(this.horn>0){
          const n=this.effects.magnet()
          if(n)this.collect(n)
        }
        this.audio.crash()
        this.shake=.093
      }
      if(wasStump&&tree.state==='growing')this.route.length=0
      const beat=(.69+tree.h*.043)*.83
      if(tree.gold&&tree.state==='falling'&&before<.46&&tree.timer>=.46&&this.data.shake&&!this.camp.view){
        this.director.start('gold',tree)
      }
      if(!this.camp.view&&epic&&tree.state==='falling'&&before<beat&&tree.timer>=beat&&this.data.shake)this.slow=.63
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
    this.camera.rotation.set(this.pitch+cos(this.time*72)*tremor*.23,
      -this.yaw+sin(this.time*88)*tremor*.16,sin(this.time*97)*tremor*.2+bob*.009,'YXZ')
    const fov=62+this.input.zoom-(this.cinematic?5:0)+(this.frenzy?5:0)+(innerWidth<innerHeight?7:0)
    const actor=this.explorer
    if(this.camp.view){
      this.camp.camera()
      this.camp.pose(actor,this.time)
    }else{
      this.baseFov+=(fov-this.baseFov)*Math.min(1,dt*9)
      this.camera.fov=this.baseFov
      actor.root.visible=this.data.third&&this.chase.follow(this.camera,this.player,this.yaw,this.world.trees,dt,this.target)
      if(actor.root.visible){
        actor.root.position.copy(this.player)
        actor.root.rotation.y=-this.yaw
        actor.pose(this.time,'trail',Math.max(0,this.swing),speed,this.step,this.hands.activeSide)
      }
    }
    this.hands.scene.visible=!this.camp.view&&!actor.root.visible&&!this.director.active
    this.director.focus=this.camp.view?this.camp.focusDistance:
      this.target?Math.max(1,this.camera.position.distanceTo(this.target.pos)-this.target.r):5
    this.director.frame(this.camera,this.time,this.movie&&this.data.shake,this.camp.fishing.hook,
      this.show.center,this.data.camp.level)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.aim.update(this.target,this.player,this.camera,this.time)
    this.world.tick(dt,this.time,this.camera)
    this.animals.tick(dt,this.time,this.camera,this.horn,this.camp.view?this.explorer.root.position:this.player)
    this.show.cut(this.player,this.aim.point,actor.root.visible&&this.lock&&!this.camp.view?this.swing:0)
    this.show.tick(dt,this.time,this.player,this.spin,this.tool.range*2,!this.quality||!!this.cache)
    this.camp.tick(dt,this.time)
    this.hands.tick(this.time,Math.max(0,this.swing),bob,this.frenzy,this.struck?this.contact:this.aim.screen)
  }
  // Bound the number of frames in flight on slower GPUs. Simulation and
  // input remain independent from the rendering queue.
  private fence:WebGLSync|null=null
  private dirty=true
  private lost=false
  private draw(){
    const gl=this.renderer.getContext() as WebGL2RenderingContext
    if(this.fence){
      if(gl.clientWaitSync(this.fence,0,0)===gl.TIMEOUT_EXPIRED)return
      gl.deleteSync(this.fence)
    }
    const r=this.renderer,w=this.world
    // Compensate for lost moonlight as clouds roll in. Keep clear nights
    // and daytime unchanged and let the weather blend drive the transition.
    r.toneMappingExposure=w.night?1.14+1.00*w.weather.cover*(.5+.5*w.weather.storm):1.02
    if(w.sky.reflect(r,w.scene,this.quality,w.time)||w.surfacesChanged)this.dirty=true
    w.surfacesChanged=false
    this.hands.scene.environment=w.scene.environment
    this.hands.scene.environmentIntensity=w.scene.environmentIntensity
    r.clear()
    if(this.quality){
      this.lens??=new Lens(r)
      this.lens.begin(r)
    }
    if(this.cache){
      this.cache.weather(w.weather.cover,w.weather.clear,w.weather.flash)
      this.cache.draw(r,w.scene,this.camera,this.target,this.dirty,w.trees)
    }else r.render(w.scene,this.camera)
    this.lens?.finish(r,this.camera,this.movie?this.director.focus:0,this.camp.view==='fire'?this.time:0)
    if(this.hands.scene.visible){
      this.hands.illuminate(w.sun,this.camera)
      this.renderer.clearDepth()
      this.renderer.render(this.hands.scene,this.hands.camera)
    }
    this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
    this.dirty=false
  }
  frame=(ms:number)=>{
    requestAnimationFrame(this.frame)
    let dt=this.last?Math.min((ms-this.last)/1000,.24):1/60
    this.last=ms
    if(this.lost||document.hidden)return
    this.audio.tick(this.world.weather.rain,this.world.weather.wind,this.camp.view==='fire')
    if(!this.paused){
      while(dt>.00001){
        const step=Math.min(dt,1/60)
        this.slow=Math.max(0,this.slow-step)
        this.director.advance(step)
        this.update(this.director.slow?step*.58:this.slow>0?step*.48:step)
        dt-=step
      }
    }
    if(!this.paused||this.dirty||this.world.surfacesChanged)this.draw()
    this.onFrame()
    this.camp.frame()
  }
}
