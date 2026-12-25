import * as T from 'three'
import { V, PI, TAU, sin, cos, seed, glow } from './geo'
import { bank } from './land'
import { AUTO } from '../game/data'

// Cloud cover, mist, precipitation, wind, clearing light, thunderstorm.
const climates=[
  [0,0,0,.14,0,0],
  [.29,1,0,.23,0,0],
  [.64,.56,.55,.56,0,0],
  [1,.68,1,1,0,1],
  [.04,.32,0,.21,1,0]
]
const period=[28,21,22,22,29]
const ramp=T.MathUtils.smoothstep

function rainbow(){
  const map=document.createElement('canvas')
  map.width=16;map.height=128
  const ctx=map.getContext('2d')!,g=ctx.createLinearGradient(0,0,0,128)
  const colors=['#ff916000','#ff685f99','#ffae6c','#ffef94','#95ffd2','#73dfff','#848bff','#dc90f999','#bcb4ff00']
  colors.forEach((c,i)=>g.addColorStop(i/8,c))
  ctx.fillStyle=g
  ctx.fillRect(0,0,16,128)
  const texture=new T.CanvasTexture(map)
  texture.colorSpace=T.SRGBColorSpace
  const geom=new T.RingGeometry(7.35,8.16,96,1,0,PI)
  const uv=geom.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5,i<97?0:1)
  const arc=new T.Mesh(geom,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,
    side:T.DoubleSide,fog:false,blending:T.AdditiveBlending,forceSinglePass:true}))
  arc.position.set(-4.7,-2.55,-8.7)
  return arc
}

function lightning(){
  const points:T.Vector3[]=[],rnd=seed(765)
  const fork=(start:T.Vector3,count:number,drift:number,step:number)=>{
    let p=start
    for(let i=0;i<count;i++){
      const next=p.clone().add(new V((rnd()-.5)*step*1.3+drift,-step,0))
      points.push(p,next)
      if(count>10&&(i===5||i===9))fork(next,7,i===5?.14:-.1,.22)
      p=next
    }
  }
  fork(new V(0,4,0),19,-.04,.36)
  const line=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({color:0xd7ecff,fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const cloud=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x98baff,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}))
  cloud.position.y=1.5
  cloud.scale.set(14,10,1)
  line.add(cloud)
  return {line,cloud}
}

export class Weather{
  current=0
  mode=-1
  elapsed=0
  private transition=0
  private from=climates[0].slice()
  private state=climates[0].slice()
  private wait=3
  private flashAge=10
  private strike=lightning()
  private bow=rainbow()
  private haze:T.Sprite[]=[]
  private rings=new T.InstancedMesh(new T.RingGeometry(.88,1,14).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xccfaff,transparent:true,opacity:.45,depthWrite:false}),144)
  private spray=new T.InstancedMesh(new T.OctahedronGeometry(.024),
    new T.MeshBasicMaterial({color:0xd6f5ff,transparent:true,opacity:.72,depthWrite:false}),144)
  private drop=new T.Object3D()
  flash=0
  wind=.14
  wet={value:0}
  quality=1
  flashes=true
  onThunder=(_strength:number)=>{}
  get cover(){return this.state[0]}
  get mist(){return this.state[1]}
  get rain(){return this.state[2]}
  get clear(){return this.state[4]}
  get storm(){return this.state[5]}
  constructor(scene:T.Scene){
    const add=(o:T.Object3D)=>{o.traverse(m=>m.layers.set(1));scene.add(o)}
    add(this.bow)
    add(this.strike.line)
    this.spray.frustumCulled=this.rings.frustumCulled=false
    add(this.rings);add(this.spray)
    for(let i=0;i<12;i++){
      const fog=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,color:0xe8fcff,depthWrite:false}))
      fog.scale.set(9+i%3*3,2+i%4*.53,1)
      this.haze.push(fog)
      add(fog)
    }
    this.bow.visible=this.strike.line.visible=false
    this.rings.count=this.spray.count=0
  }
  private begin(stage:number,duration:number){
    this.current=stage
    this.from=this.state.slice()
    this.elapsed=0
    this.transition=duration
    this.wait=duration+1.7
    this.flashAge=10
  }
  select(mode:number){
    if(mode===this.mode)return
    const initial=this.mode<0
    this.mode=mode
    this.begin(mode===AUTO?0:mode,initial?0:2.35)
    if(initial)this.state=climates[this.current].slice()
  }
  tick(dt:number,t:number,cam:T.Camera,night:boolean){
    this.elapsed+=dt
    if(this.mode===AUTO&&this.elapsed>=period[this.current])this.begin((this.current+1)%period.length,7)
    const blend=this.transition?ramp(this.elapsed,0,this.transition):1
    for(let i=0;i<this.state.length;i++)this.state[i]=T.MathUtils.lerp(this.from[i],climates[this.current][i],blend)
    this.wind=this.state[3]*(.85+.25*sin(t*1.74)+.32*cos(t*.74))
    this.wet.value=Math.min(1,this.rain*1.4+this.clear*.6)
    this.flashAge+=dt
    if(this.storm>.6&&this.current===3&&(this.wait-=dt)<=0){
      this.wait=7+Math.random()*9
      this.flashAge=0
      const p=this.strike.line.position
      cam.getWorldDirection(p).setY(0).normalize().multiplyScalar(12).add(cam.position)
      p.x+=Math.random()*6-3;p.y=4.3
      this.onThunder(.65+Math.random()*.35)
    }
    this.flash=this.flashes?Math.exp(-this.flashAge*5.7)*ramp(this.flashAge,0,.07):0
    this.strike.line.visible=this.flash>.01
    this.strike.line.material.opacity=Math.min(1,this.flash*2.2)
    this.strike.cloud.material.opacity=this.flash*1.3
    this.bow.visible=this.clear>.02
    this.bow.material.opacity=this.clear*(night?.18:.59)
    this.haze.forEach((f,i)=>{
      f.visible=this.mist>.02&&i<[4,8,12][this.quality]
      if(!f.visible)return
      f.position.set(-6+i*6%17+sin(.19*t+i)*3,.61+.27*sin(t*.38+i),-4-i*7%13+cos(i+t*.21)*3)
      f.material.opacity=this.mist*(.29+.085*cos(i+.37*t))
      f.material.color.set(night?0x486396:0xd4ece9)
    })
    const count=Math.round(this.rain*[36,84,144][this.quality])
    this.rings.count=this.spray.count=count
    for(let i=0;i<count;i++){
      const age=t*(1.35+i%4*.2)+i*.831,k=Math.floor(age),u=age-k
      const x=cam.position.x+sin(i*43.1+k*2.23)*6,z=cam.position.z+sin(i*17+k*3.72)*6
      const h=x<bank(z)?-.102:.026
      const d=this.drop
      d.position.set(x,h,z)
      d.scale.setScalar(.025+u*(1-u*.52)*(h>0?.26:.62))
      d.updateMatrix();this.rings.setMatrixAt(i,d.matrix)
      d.position.y+=.088*sin(PI*u);d.scale.set(.55,2,.55).multiplyScalar(1-u)
      d.updateMatrix();this.spray.setMatrixAt(i,d.matrix)
    }
    if(count)this.rings.instanceMatrix.needsUpdate=this.spray.instanceMatrix.needsUpdate=true
  }
}

export function gust(t:number,wind:number){
  return wind*(.66+sin(t*2.1)*.42+cos(t*TAU*.22)*.23)
}
