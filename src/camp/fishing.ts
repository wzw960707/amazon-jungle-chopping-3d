import * as T from 'three'
import {Batch,V,PI,TAU,sin,cos,unlit,polar} from '../world/geo'
import type {World} from '../world/world'
import type {ForestAudio} from '../audio/forest'
import {record} from '../game/voyage'
import {save,type Save} from '../game/data'
import {chooseFish,fish} from './state'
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
type Phase='ready'|'casting'|'wait'|'bite'|'caught'|'miss'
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
  private rodAxis=new V()
  private up=new V(0,1,0)
  get yaw(){return this.data.camp.level?.59:.93}
  private line=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xebffdc,transparent:true,opacity:.72}))
  private ripples:T.Mesh[]=[]
  private drops=new T.InstancedMesh(new T.OctahedronGeometry(.036),new T.MeshBasicMaterial({color:0xb1fbff}),24)
  private dummy=new T.Object3D()
  private spray=3
  private origin=new V()
  private grip=new V()
  get raise(){
    return this.phase==='caught'?1-smooth(this.elapsed,.5,1.5):this.phase==='casting'?1-smooth(this.elapsed,0,.56):0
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
      const rod=new Batch(),c=[0xdda253,0x7c9dab,0xffc024][i]
      rod.rod(new V(),new V(0,1.93,0),.043,.018,c,8)
      for(let k=1;k<=5;k++)rod.rod(new V(0,.34*k,0),new V(0,.34*k+.043,0),.048-k*.004,.048-k*.004,0x482526)
      if(i===1)for(const k of [-1,0,1])rod.rod(new V(0,1.53,0),new V(.114*k,1.99,0),.038,.004,0xcefafd)
      const m=rod.mesh(undefined,false)
      m.visible=false
      this.rods.push(m);dynamic(scene,m)
    }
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
    return this.phase==='ready'||this.phase==='miss'||this.phase==='caught'&&this.elapsed>=1.16
  }
  private set(p:Phase){this.phase=p;this.elapsed=0}
  toggle(enter:boolean){
    if(this.active===enter)return
    this.active=enter
    this.set('ready');this.spray=3
    if(!enter)return
    // The starter spot stands on the bank. The built deck is 62 cm higher.
    if(this.data.camp.level){
      this.stance.set(-3.86,.62,2.98)
      this.origin.set(-3.49,1.27,2.96)
      this.target.set(-5.66,-.09,.37)
      this.landing.set(-4.62,1.47,1.59)
    }else{
      this.stance.set(-2.91,-.02,1)
      this.origin.set(-3.04,1.03,.43)
      this.target.set(-5.82,-.09,-1.19)
      this.landing.set(-4.33,1.09,-.12)
    }
    this.hook.copy(this.target)
  }
  action(){
    if(!this.active)return
    const c=this.data.camp
    if(this.phase==='bite'){
      this.set('caught')
      c.basket[this.index]++;c.caught[this.index]++
      this.spray=0
      record(this.data.voyage,'fish',this.index)
      this.audio.splash(true);save(this.data)
      this.onCatch(this.index)
    }else if(this.canCast){
      // Early taps during the cast, wait or lift don't consume another bait
      // or pull an empty hook out of the water.
      if(this.data.voyage.bait){
        this.index=Math.random()<(this.world.night?.46:.31)?4:3
        this.data.voyage.bait=false
        save(this.data)
      }else this.index=chooseFish(c,this.world.weather.rain,this.world.night)
      this.duration=(1.67+Math.random()*1.27)*(1-c.gear*.18)
      this.set('casting')
      this.audio.windup(false)
    }
  }
  tick(dt:number,t:number,paused:boolean){
    const c=this.data.camp
    const low=!this.data.quality||navigator.hardwareConcurrency<=2
    this.fishers.forEach((o,i)=>{
      o.visible=i<(low?7:15)
      if(!o.visible)return
      const a=t*(.46+.06*(i%3))+i*2.4
      const z=i<6?.53+sin(a)*1.37:-.23-(i-6)*1.17+sin(a)*1.24
      o.position.set(-5.94+cos(a)*(.73+i%4*.23),-.124+.032*sin(a*3),z)
      o.rotation.y=Math.atan2(-cos(a),-sin(a))
      o.children[1].rotation.y=sin(t*8+i)*.57
    })
    if(paused)dt=0
    this.elapsed+=dt
    if(this.phase==='casting'&&this.elapsed>=.61){
      this.set('wait');this.spray=0;this.audio.splash()
    }
    if(this.phase==='wait'&&this.elapsed>=this.duration){
      this.set('bite');this.audio.bite();this.spray=0
    }
    if(this.phase==='bite'&&this.elapsed>this.window)this.set('miss')
    const e=this.elapsed,p=this.phase,up=p==='caught',bite=p==='bite'
    const line=this.active&&(p==='casting'||p==='wait'||bite||up&&e<1)
    this.line.visible=line;this.float.visible=line&&!up
    this.rods.forEach((o,i)=>o.visible=this.active&&i===c.gear)
    this.catchModels.forEach((o,i)=>o.visible=this.active&&up&&i===this.index&&e<2.7)
    this.ripples.forEach(o=>o.visible=line)
    this.drops.visible=this.active&&this.spray<.65
    if(!this.active)return
    const rod=this.rods[c.gear]
    const raise=this.raise
    const yaw=this.yaw
    const axis=this.rodAxis.set(-sin(yaw),.16+1.06*raise+(bite?.055*sin(t*22):0),-cos(yaw)).normalize()
    rod.position.copy(this.data.third?this.grip:this.origin)
    rod.quaternion.setFromUnitVectors(this.up,axis)
    this.tip.copy(rod.position).addScaledVector(axis,1.93)
    const a=p==='casting'?smooth(e,0,.61):1
    this.hook.copy(this.tip).lerp(this.target,a)
    this.hook.y+=sin(a*PI)*1.08+(bite?-.063+.12*sin(t*22):.028*sin(t*4))
    this.float.position.copy(this.hook)
    this.float.scale.setScalar(bite?1.25+.12*sin(t*13):1)
    this.float.rotation.z=bite?.46*sin(t*17):.13*sin(t*3)
    if(up){
      const u=smooth(e,0,1.16)
      this.hook.copy(this.target).lerp(this.landing,u)
      this.hook.y+=sin(PI*u)*.89
      const obj=this.catchModels[this.index]
      obj.position.copy(this.hook)
      obj.scale.setScalar(fish[this.index].size*(1-smooth(e,2.32,2.7)))
      obj.rotation.set(.32*sin(e*17),-.53+.47*sin(e*8),.38*sin(e*15))
      obj.children[1].rotation.y=.8*sin(t*24)
    }
    const points=this.line.geometry.getAttribute('position')
    points.setXYZ(0,this.tip.x,this.tip.y,this.tip.z)
    points.setXYZ(1,this.hook.x,this.hook.y,this.hook.z)
    points.needsUpdate=true
    this.ripples.forEach((r,i)=>{
      r.visible=line&&p!=='casting'
      r.position.copy(this.target)
      const u=(e*(bite?1.7:.74)+i/3)%1
      r.scale.setScalar(.12+u*(bite?1.13:.63))
      const m=r.material as T.MeshBasicMaterial
      m.color.set(bite?0xffdc36:0xccffff)
      m.opacity=(1-u)*(bite?1:.65)
    })
    this.spray+=dt
    if(this.drops.visible){
      for(let i=0;i<24;i++){
        const u=this.spray/.65,d=this.dummy
        d.position.copy(this.target).add(polar(i*TAU/24,u*(.46+i%5*.18),4*u*(1-u)*(.23+i%6*.104)))
        d.scale.set(.7,1.42,.7).multiplyScalar(Math.max(0,1-u))
        d.updateMatrix();this.drops.setMatrixAt(i,d.matrix)
      }
      this.drops.instanceMatrix.needsUpdate=true
    }
  }
}
