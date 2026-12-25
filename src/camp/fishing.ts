import {baitCatch} from '../game/journal'
import * as T from 'three'
import {Batch,V,PI,TAU,sin,cos,unlit,polar} from '../world/geo'
import type {World} from '../world/world'
import type {ForestAudio} from '../audio/forest'
import {record} from '../game/voyage'
import {save,type Save} from '../game/data'
import {chooseFish,fish} from './state'
import {surfaceMaterial} from '../world/materials'
import {dynamic} from './lodge'

const smooth=T.MathUtils.smoothstep
export function fishModel(id:number){
  const f=fish[id],g=new Batch(),o=new T.Group()
  const h=[.084,.169,.11,.098,.128][id]
  g.ball(new V(),.307,h,.083,f.color,0,true)
  g.ball(new V(.206,.008,0),.126,h*.81,.078,f.color,0,true)
  for(const s of [-1,1]){
    g.ball(new V(.23,.035,.064*s),.032,.032,.021,0xffffd5,0,true)
    g.ball(new V(.241,.037,.078*s),.019,.02,.014,0x101935,0,true)
    g.tri(new V(.06,0,.069*s),new V(-.093,-.09,.196*s),new V(-.055,.023,.083*s),f.tail)
    if(id===2)g.rod(new V(.266,-.026,.04*s),new V(.404,-.095,.113*s),.008,.002,0xeeeab0,3)
    else g.rod(new V(-.242,0,.048*s),new V(.135,0,.081*s),.014,.009,id===0?0xffffff:f.tail,4)
  }
  g.tri(new V(.05,h*.9,0),new V(-.124,h+.095,0),new V(-.172,h*.53,0),f.tail)
  const tail=new Batch()
  for(const s of [-1,1])tail.tri(new V(0,.049*s,0),new V(-.196,.135*s,0),new V(-.154,0,0),f.tail)
  tail.tri(new V(0,.05,0),new V(0,-.05,0),new V(-.169,0,0),f.tail)
  const fin=tail.mesh(unlit,false)
  fin.position.x=-.232
  o.add(g.mesh(unlit,false),fin);o.scale.setScalar(f.size)
  return o
}
type Phase='ready'|'casting'|'wait'|'bite'|'reel'|'lift'|'caught'|'miss'
export class Fishing{
  onCatch=(_index:number)=>{}
  phase:Phase='ready'
  active=false
  elapsed=0
  index=0
  private duration=0
  private fishers:T.Group[]=[]
  private catchModels:T.Group[]=[]
  private rods:T.Mesh[]=[]
  private float:T.Mesh
  readonly stance=new V()
  readonly target=new V()
  private landing=new V()
  private rest:T.BufferAttribute[]=[]
  private basket:T.Mesh
  private liftStart=new V()
  private waveCenter=new V()
  private point=new V()
  private idle=0
  private clickAt=0
  private clock=0
  progress=0
  get yaw(){return this.data.camp.level?.59:.93}
  // A segmented curve makes slack and tension visible instead of drawing a
  // flat two-point debug line.
  private line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:17},()=>new V())),new T.LineBasicMaterial({color:0xebffdc,transparent:true,opacity:.82}))
  private ripples:T.Mesh[]=[]
  private drops=new T.InstancedMesh(new T.OctahedronGeometry(.036),new T.MeshBasicMaterial({color:0xb1fbff}),24)
  private dummy=new T.Object3D()
  private spray=3
  private origin=new V()
  private grip=new V()
  /** Current pull on the line, shared by the curve and the tension HUD. */
  tension=0
  nibble=false
  reelPulse=0
  get pulling(){return this.phase==='bite'||this.phase==='reel'}
  get raise(){
    if(this.phase==='lift')return .34+.66*smooth(this.elapsed,0,.45)
    if(this.phase==='caught')return 1-smooth(this.elapsed,0,.92)
    if(this.phase==='casting')return 1-smooth(this.elapsed,0,.56)
    return this.phase==='reel'?.21+this.reelPulse*.16:0
  }
  get hand(){return this.grip}
  private tip=new V()
  readonly hook=new V()
  constructor(private world:World,private data:Save,private audio:ForestAudio){
    const scene=world.scene
    for(let i=0;i<fish.length;i++){
      const model=fishModel(i)
      model.visible=false
      this.catchModels.push(model);dynamic(scene,model)
    }
    for(let i=0;i<15;i++){
      const swimmer=this.catchModels[[0,1,2,0,1,3,0,2,4,0,0,2,1,3,4][i]].clone()
      this.fishers.push(swimmer);dynamic(scene,swimmer)
    }
    for(let i=0;i<3;i++){
      const rod=new Batch(true),metal=new Batch(),c=[0xd7a461,0xa8bbc1,0xe9b946][i]
      // Short tapered sections share their rest profile with the tension curve.
      for(let j=0;j<16;j++){
        const t=j/16,u=(j+1)/16
        rod.rod(new V(0,1.93*t,0),new V(0,1.93*u,0),.043-.031*t,.043-.031*u,c,12,c,false)
      }
      for(let k=0;k<18;k++){
        const y=k*.016-.052
        rod.rod(new V(0,y,0),new V(0,y+.016,0),.055,.057,k%3?0x5a3524:0x71432b,14)
      }
      for(let k=1;k<=5;k++){
        const y=.34*k,r=.045-k*.005
        rod.rod(new V(0,y,0),new V(0,y+.046,0),r,r,0x482526,12)
        metal.rod(new V(0,y+.036,0),new V(0,y+.044,0),r+.002,r+.002,0xe5c68c,12)
        for(let j=0;j<12;j++){
          const q=(n:number)=>polar(n*TAU/12,r*.71,y+.015).add(new V(0,0,r*1.51))
          metal.rod(q(j),q(j+1),.004,.004,0xd4cebc,5,0xd4cebc,false)
        }
      }
      if(i===1)for(const k of [-1,0,1])metal.rod(new V(0,1.53,0),new V(.114*k,1.99,0),.038,.004,0xcefafd,12)
      const m=rod.mesh(surfaceMaterial(i?'metal':'wood'),false)
      const fittings=metal.mesh(surfaceMaterial('metal'),false)
      m.add(fittings)
      this.rest.push((fittings.geometry.getAttribute('position') as T.BufferAttribute).clone())
      m.visible=false
      const pos=m.geometry.getAttribute('position') as T.BufferAttribute
      this.rest.push(pos.clone())
      pos.setUsage(T.DynamicDrawUsage)
      this.rods.push(m);dynamic(scene,m)
    }
    const creel=new Batch(true)
    for(let i=0;i<18;i++){
      const a=i*TAU/18
      creel.rod(polar(a,.19),polar(a,.25,.39),.018,.014,0x9e5726,4)
      for(let j=0;j<=7;j++){
        const h=j*.05,r=.2+j*.008
        creel.rod(polar(a,r,h),polar(a+TAU/18,r,h),.026,.026,j%2?0xefbd63:0xbc7f3a,5)
      }
    }
    this.basket=creel.mesh(surfaceMaterial('wood'),false)
    this.basket.visible=false
    dynamic(scene,this.basket)
    const b=new Batch()
    b.rod(new V(0,-.11,0),new V(0,.41,0),.027,.019,0xffc62e)
    b.ball(new V(0,.068,0),.107,.124,.107,0xfff5c7)
    b.ball(new V(0,.153,0),.1,.09,.1,0xff4526)
    b.ball(new V(0,.42,0),.047,.047,.047,0xff6222)
    this.float=b.mesh(unlit,false)
    this.line.frustumCulled=this.drops.frustumCulled=false
    for(let i=0;i<3;i++)this.ripples.push(new T.Mesh(new T.RingGeometry(.935,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xc6ffff,transparent:true,depthWrite:false})))
    for(const o of [this.float,this.line,this.drops,...this.ripples]){o.visible=false;dynamic(scene,o)}
  }
  get window(){return [3.6,4.3,5][this.data.camp.gear]+(navigator.hardwareConcurrency<=2?1:0)}
  get canCast(){
    return this.phase==='ready'||this.phase==='miss'||this.phase==='caught'&&this.elapsed>=1.04
  }
  private set(p:Phase){this.phase=p;this.elapsed=0}
  toggle(enter:boolean){
    if(this.active===enter)return
    this.active=enter
    this.set('ready');this.spray=3;this.tension=0;this.nibble=false;this.reelPulse=0
    this.basket.visible=enter
    if(!enter)return
    // The starter spot stands on the bank. The built deck is 62 cm higher.
    if(this.data.camp.level){
      this.stance.set(-3.86,.62,2.98)
      this.origin.set(-3.94,1.5,2.76)
      this.basket.position.set(-4.58,.62,2.99)
      this.target.set(-5.66,-.09,.37)
      this.landing.set(-4.62,1.47,1.59)
    }else{
      this.stance.set(-2.91,-.02,1)
      this.origin.set(-3.28,1.03,.59)
      this.basket.position.set(-2.58,0,.52)
      this.target.set(-5.82,-.09,-1.19)
      this.landing.set(-4.33,1.09,-.12)
    }
    this.hook.copy(this.target)
  }
  action(){
    if(!this.active)return
    const c=this.data.camp
    if(this.pulling){
      if(this.phase==='bite'){
        this.set('reel')
        this.tension=.36
        this.progress=0
        this.clickAt=0
      }
      this.idle=0
      this.reelPulse=1
      this.progress+=this.tension>.84?.06:.17
      this.tension=Math.min(1,this.tension+.092)
    }else if(this.canCast){
      // Early taps during the cast, wait or lift don't consume another bait
      // or pull an empty hook out of the water.
      if(this.data.voyage.bait){
        this.index=baitCatch(this.data,this.world.night)
        this.data.voyage.bait=false
        save(this.data)
      }else this.index=chooseFish(c,this.world.weather.rain,this.world.night)
      this.duration=(1.67+Math.random()*1.27)*(1-c.gear*.18)
      this.progress=this.tension=0
      this.nibble=false
      this.reelPulse=0
      this.set('casting')
      this.audio.windup(false)
    }
  }
  private splash(){
    this.world.splash(this.hook)
    this.waveCenter.copy(this.hook).setY(-.091)
    this.spray=0
  }
  private advance(dt:number,held:boolean){
    const c=this.data.camp
    this.clock+=dt
    this.elapsed+=dt
    this.reelPulse=Math.max(0,this.reelPulse-dt*3.7)
    const t=this.clock,e=this.elapsed
    switch(this.phase){
      case 'casting':
        if(e>=.61){
          this.hook.copy(this.target)
          this.set('wait');this.splash();this.audio.splash()
        }
        break
      case 'wait':
        if(!this.nibble&&e>=this.duration*.58){
          this.nibble=true
          this.splash();this.audio.nibble()
        }
        this.tension=this.nibble?.23+.08*sin(t*15):0
        if(e>=this.duration){
          this.nibble=false
          this.set('bite');this.audio.bite();this.splash()
        }
        break
      case 'bite':
        this.tension=.72+.2*sin(t*12)
        if(e>this.window)this.set('miss')
        break
      case 'reel':{
        // Continuous pressure heats the line. Letting go cools it quickly.
        // A steady hold still lands the fish, paced taps reel it in faster.
        const pull=held||this.reelPulse>.18
        const fight=.5+.5*sin(e*6+this.index)
        this.idle=pull?0:this.idle+dt
        this.tension=T.MathUtils.clamp(this.tension+dt*(pull?.34+.25*fight:-.87),.1,1)
        if(pull){
          this.progress+=dt*(.47+c.gear*.06)*(this.tension>.84?.42:1)
          if(e>=this.clickAt){
            this.audio.reel(this.tension)
            this.clickAt=e+(this.tension>.84?.24:.13)
          }
        }else if(this.idle>1)this.progress=Math.max(0,this.progress-dt*.055)
        if(this.idle>5)this.set('miss')
        else if(this.progress>=1){
          this.progress=1
          this.liftStart.copy(this.hook)
          this.set('lift');this.splash();this.audio.splash(true)
          // Settle on the successful pull. Leaving or reloading during the
          // presentation must never lose a fish or credit the next order.
          c.basket[this.index]++;c.caught[this.index]++
          record(this.data.voyage,'fish',this.index)
          save(this.data)
          this.onLift(this.index)
          this.onCatch(this.index)
        }
        break
      }
      case 'lift':
        this.tension=1-.58*smooth(e,0,.85)
        if(e>=.88){
          this.set('caught')
          this.audio.confirm()
        }
        break
      default:this.tension=0
    }
  }
  onLift=(_index:number)=>{}
  private bend(gear:number){
    const rod=this.rods[gear],t=this.clock
    const pitch=.16+1.06*this.raise+(this.pulling?.049*sin(t*22):0)
    rod.position.copy(this.data.third?this.grip:this.origin)
    rod.rotation.set(-Math.atan2(1,pitch),this.yaw+.038*this.tension*sin(t*6),0,'YXZ')
    const bend=.29*this.tension
    for(let j=0;j<2;j++){
      const part=j?rod:rod.children[0] as T.Mesh
      const pos=part.geometry.getAttribute('position'),rest=this.rest[gear*2+j]
      for(let i=0;i<pos.count;i++)pos.setZ(i,rest.getZ(i)-bend*(rest.getY(i)/1.93)**2)
      pos.needsUpdate=true
    }
    rod.localToWorld(this.tip.set(0,1.93,-bend))
  }
  private drawLine(){
    const points=this.line.geometry.getAttribute('position')
    for(let i=0;i<points.count;i++){
      const u=i/(points.count-1),arc=4*u*(1-u)
      const q=this.point.copy(this.tip).lerp(this.hook,u)
      q.y-=arc*(1-this.tension)*.38
      q.x+=arc*this.tension*.035*sin(this.clock*7)
      points.setXYZ(i,q.x,q.y,q.z)
    }
    points.needsUpdate=true
  }
  tick(dt:number,time:number,paused:boolean,held:boolean){
    const low=!this.data.quality||navigator.hardwareConcurrency<=2
    this.fishers.forEach((o,i)=>{
      o.visible=i<(low?7:15)
      if(!o.visible)return
      const a=time*(.46+.06*(i%3))+i*2.4
      const z=i<6?.53+sin(a)*1.37:-.23-(i-6)*1.17+sin(a)*1.24
      o.position.set(-5.94+cos(a)*(.73+i%4*.23),-.124+.032*sin(a*3),z)
      o.rotation.y=Math.atan2(-cos(a),-sin(a))
      o.children[1].rotation.y=sin(time*8+i)*.57
    })
    if(paused)dt=0
    if(this.active&&dt)this.advance(dt,held)
    const gear=this.data.camp.gear,e=this.elapsed,p=this.phase,t=this.clock
    const lift=p==='lift',up=p==='caught',bite=p==='bite',reel=p==='reel'
    const line=this.active&&(p==='casting'||p==='wait'||this.pulling||lift)
    this.line.visible=line
    this.float.visible=line&&!lift
    this.rods.forEach((o,i)=>o.visible=this.active&&i===gear)
    this.catchModels.forEach((o,i)=>o.visible=this.active&&i===this.index&&
      (p==='wait'||this.pulling||lift||up&&e<1.04))
    this.ripples.forEach(o=>o.visible=line&&p!=='casting')
    this.drops.visible=this.active&&this.spray<.65
    if(!this.active)return
    this.bend(gear)
    const a=p==='casting'?smooth(e,0,.61):1
    this.hook.copy(this.tip).lerp(this.target,a)
    this.hook.y+=4*a*(1-a)*1.12+(bite?-.063+.12*sin(t*22):this.nibble?-.04+.048*sin(t*18):.028*sin(t*4))
    if(reel){
      const pull=this.progress,side=sin(e*7)*(.39-.24*pull)
      this.hook.x+=pull*.71+side*cos(this.yaw)
      this.hook.z+=pull*.61-side*sin(this.yaw)
      this.hook.y+=.066*sin(e*13)
    }
    this.float.position.copy(this.hook)
    this.float.scale.setScalar(bite?1.25+.12*sin(t*13):1)
    this.float.rotation.z=this.pulling?.46*sin(t*17):this.nibble?.22*sin(t*18):.13*sin(t*3)
    const obj=this.catchModels[this.index]
    if(obj.visible){
      const size=fish[this.index].size
      obj.scale.setScalar(size)
      if(lift||up){
        const u=up?1:smooth(e,0,.88)
        this.hook.copy(this.liftStart).lerp(this.landing,u)
        this.hook.y+=4*u*(1-u)*.73
        const drop=up?smooth(e,.43,1.04):0
        obj.position.copy(this.hook).lerp(this.basket.position,drop)
        obj.position.y+=drop*.21+sin(PI*drop)*.38
        obj.scale.multiplyScalar(1-drop*.86)
        obj.rotation.set(.32*sin(t*17),-.53+.47*sin(t*8),.38*sin(t*15))
      }else{
        // Follow the selected species all the way from the school to the hook.
        const approach=p==='wait'?smooth(e/this.duration,0,.91):1
        const away=1-approach
        const distance=1.46*away+size*.28+(this.nibble?.11+.09*sin(t*15):0)
        const heading=.73+away*.41*sin(t*4)+(reel?.74*sin(e*7):0)
        obj.position.copy(this.hook)
        obj.position.x-=distance*cos(heading)
        obj.position.z-=distance*sin(heading)
        obj.position.y=-.152+.024*sin(t*6)+(reel?.09*Math.abs(sin(e*8)):0)
        obj.rotation.set(0,-heading,this.pulling?.23*sin(t*22):.03)
      }
      obj.children[1].rotation.y=.82*sin(t*(this.pulling||lift?26:11))
    }
    if(line)this.drawLine()
    this.ripples.forEach((r,i)=>{
      r.position.copy(lift?this.waveCenter:this.hook).setY(-.093)
      const u=(e*(this.pulling?1.7:.74)+i/3)%1
      r.scale.setScalar(.12+u*(this.pulling?1.13:.63))
      const m=r.material as T.MeshBasicMaterial
      m.color.set(bite?0xffdc36:0xccffff)
      m.opacity=(1-u)*(this.pulling?1:.65)
    })
    this.spray+=dt
    if(this.drops.visible){
      const u=this.spray/.65,d=this.dummy
      for(let i=0;i<24;i++){
        d.position.copy(this.waveCenter).add(polar(i*TAU/24,u*(.46+i%5*.18),4*u*(1-u)*(.23+i%6*.104)))
        d.scale.set(.7,1.42,.7).multiplyScalar(Math.max(0,1-u))
        d.updateMatrix();this.drops.setMatrixAt(i,d.matrix)
      }
      this.drops.instanceMatrix.needsUpdate=true
    }
  }
}
