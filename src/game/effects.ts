import * as T from 'three'
import { Batch, V, C, polar, PI, TAU, sin, glow, type Vec } from '../world/geo'
import { Trails } from './trails'
import { CUT } from './data'
import type {Tree} from '../world/tree'

type Particle={p:Vec,v:Vec,spin:Vec,size:Vec,life:number,color:T.Color,leaf:boolean}
type Pickup={
  obj:T.Object3D,from:Vec,v:Vec,side:Vec,t:number,value:number,
  delay:number,gold:boolean,history:Vec[]
}
type Puff={obj:T.Sprite,life:number,delta:Vec}
export class Effects{
  private trails:Trails
  private particles:Particle[]=[]
  private logs:Pickup[]=[]
  private dust:Puff[]=[]
  private chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),480)
  private wave=new T.Mesh(new T.RingGeometry(.88,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffdb91,transparent:true,depthWrite:false}))
  private block=new T.Object3D()
  private log:T.Mesh
  private goldLog:T.Mesh
  private sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffe377}),240)
  private flecks:{p:Vec,v:Vec,life:number}[]=[]
  private haze=new T.SpriteMaterial({map:glow,color:0xffd591,transparent:true,depthWrite:false})
  constructor(private scene:T.Scene){
    this.trails=new Trails(scene)
    const g=new Batch()
    const a=new V(0,0,-.47),b=new V(0,0,.47)
    g.rod(a,b,.17,.18,0x8e4323,9)
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const p=new V(0,0,s*(.47+i*.004)),r=.145-.035*i
        g.rod(p,p.clone().add(new V(0,0,.004*s)),r,r,i%2?0xd38637:0xffca6a,9)
      }
    }
    this.log=g.mesh(undefined,false)
    this.goldLog=this.log.clone()
    this.goldLog.material=new T.MeshLambertMaterial({vertexColors:true,emissive:0xff9900,emissiveIntensity:.69})
    this.sparks.count=0
    this.sparks.frustumCulled=false
    this.wave.visible=false
    this.chips.frustumCulled=false
    this.chips.count=0
    for(const m of [this.chips,this.wave,this.log,this.goldLog,this.sparks])m.layers.set(1)
    scene.add(this.chips,this.wave,this.sparks)
  }
  private scatter(p:Vec,n:number,strength:number,leaves=false){
    for(let i=0;i<n;i++){
      const rnd=Math.random, leaf=leaves||i%6===0
      const v=polar(rnd()*TAU,(1+rnd()*3)*strength,rnd()*4.5+.54)
      const size=new V(.029,.02,.074).multiplyScalar(.37+rnd()*1.41)
      if(leaf)size.set(.067,.008,.129)
      const life=(leaf?1.45:.69)+rnd()*.5
      const color=new C((leaf?[0x8ed429,0x309c21,0xd0dc36]:[0xffc36b,0xffffb5,0x8f4320,0xe79032])[i%(leaf?3:4)])
      const start=p.clone()
      if(leaf)start.y+=rnd()*.91
      this.particles.push({p:start,v,spin:polar(rnd()*TAU,8,rnd()*10),size,life,color,leaf})
    }
    if(this.particles.length>480)this.particles.splice(0,this.particles.length-480)
  }
  private glitter(p:Vec,n:number){
    for(let i=0;i<n;i++){
      const v=polar(Math.random()*TAU,1+Math.random()*5,Math.random()*6-1)
      this.flecks.push({p:p.clone(),v,life:.34+Math.random()*.71})
    }
    if(this.flecks.length>240)this.flecks.splice(0,this.flecks.length-240)
  }
  hit(tree:Tree,fever:boolean,critical:boolean,point?:Vec){
    const p=point??tree.pos.clone().add(polar(tree.face,tree.r,CUT))
    this.scatter(p,(fever?44:28)*(critical?2:1),critical?1.28:1)
    if(critical||tree.gold)this.glitter(p,critical?36:14)
    if(!tree.hp){
      this.scatter(p,45,1.3)
      if(tree.gold)this.glitter(p,105)
    }
  }
  magnet(){
    let total=0
    for(const log of this.logs){
      if(!log.value)continue
      total+=log.value
      log.value=0
      log.from.copy(log.obj.position)
      log.delay=0;log.t=0
    }
    return total
  }
  land(tree:Tree){
    const at=(f:number)=>tree.pos.clone().addScaledVector(tree.direction,(tree.h-.7)*f)
    this.wave.position.copy(at(.45)).y=.04
    this.wave.visible=true
    this.wave.scale.setScalar(.1)
    if(tree.gold)this.glitter(at(.46),165)
    this.wave.material.color.set(tree.gold?0xffb81b:0xffe6ab)
    this.scatter(at(.5),43,1.6)
    this.scatter(at(.83),37,1.4,true)
    const epic=tree.gold||tree.kind===4
    for(let j=0;j<(epic?36:22);j++){
      const obj=new T.Sprite(this.haze.clone())
      obj.layers.set(1)
      obj.position.copy(at(Math.random())).y=.24
      if(tree.gold)obj.material.color.set(0xffb439)
      this.dust.push({obj,life:1,delta:polar(j*2.4,(epic?2.5:1)+Math.random()*2,.5+Math.random())})
      this.scene.add(obj)
    }
    const n=tree.gold?14:Math.min(8,Math.floor(tree.h*.76),tree.info.wood)
    // Transfer ownership once. After this point only the pickups can pay out.
    const reward=tree.reward
    tree.reward=0
    for(let i=0;i<n;i++){
      const obj=(tree.gold?this.goldLog:this.log).clone()
      const from=at(.12+.78*i/n),sign=i%2?1:-1
      from.y=.48
      const side=new V(-tree.direction.z,0,tree.direction.x).multiplyScalar(sign)
      const v=tree.direction.clone().multiplyScalar((Math.random()-.5)*1.8)
      v.addScaledVector(side,1.4+Math.random()*2.3).y=1.8+Math.random()*2.5
      obj.position.copy(from)
      obj.rotation.y=Math.atan2(tree.direction.x,tree.direction.z)
      const value=Math.floor(reward/n)+(i<reward%n?1:0)
      this.logs.push({obj,from,v,t:0,value,side,gold:tree.gold,history:[],delay:.5+i*(tree.gold?.061:.085)})
      this.scene.add(obj)
    }
  }
  tick(dt:number,player:Vec,collect:(n:number)=>void){
    if(this.wave.visible){
      this.wave.scale.addScalar(dt*9)
      this.wave.material.opacity=Math.max(0,.56-this.wave.scale.x*.127)
      if(this.wave.material.opacity<=0)this.wave.visible=false
    }
    this.dust=this.dust.filter(d=>{
      d.life-=dt
      d.obj.position.addScaledVector(d.delta,dt)
      d.obj.material.opacity=d.life*.76
      d.obj.scale.setScalar(1+(1-d.life)*3)
      if(d.life<=0){this.scene.remove(d.obj);d.obj.material.dispose();return false}
      return true
    })
    this.logs=this.logs.filter(l=>{
      l.t+=dt
      const {obj,v,from}=l
      const f=T.MathUtils.smootherstep(l.t,l.delay,l.delay+.73)
      if(f===1){if(l.value)collect(l.value);this.scene.remove(obj);return false}
      if(l.t<l.delay){
        v.y-=dt*15
        from.addScaledVector(v,dt)
        if(from.y<.22){
          from.y=.22
          v.y=Math.abs(v.y)*.44
          v.x*=.72;v.z*=.72
        }
        obj.position.copy(from)
      }else{
        const arc=sin(f*PI)
        obj.position.copy(from).lerp(player,f).addScaledVector(l.side,arc*.73)
        obj.position.y+=f*1.41+arc*1.22
        this.trails.track(l.history,obj.position,player,l.gold)
      }
      obj.rotation.x+=dt*(2.8+f*6)
      obj.rotation.z+=dt*(l.side.x+l.side.z)*4
      obj.scale.setScalar((1-f)*1.15)
      return true
    })
    this.trails.flush()
    let spark=0
    this.flecks=this.flecks.filter(a=>{
      if((a.life-=dt)<=0)return false
      a.p.addScaledVector(a.v,dt)
      a.v.multiplyScalar(1-2.4*dt)
      a.v.y-=dt*3
      this.block.position.copy(a.p)
      this.block.scale.set(.021,.068,.021).multiplyScalar(Math.min(1,a.life*4))
      this.block.rotation.set(a.life*6,spark,a.life*8)
      this.block.updateMatrix()
      this.sparks.setMatrixAt(spark++,this.block.matrix)
      return true
    })
    this.sparks.count=spark
    this.sparks.instanceMatrix.needsUpdate=true
    let count=0
    this.particles=this.particles.filter(p=>{
      if((p.life-=dt)<=0)return false
      p.p.addScaledVector(p.v,dt)
      p.v.y-=dt*(p.leaf?5:11)
      if(p.leaf)p.v.multiplyScalar(1-dt*1.6)
      if(p.p.y<.014){p.p.y=.015;p.v.y*=-.38;p.v.multiplyScalar(.65)}
      this.block.position.copy(p.p)
      this.block.scale.copy(p.size).multiplyScalar(Math.min(1,p.life*4))
      this.block.rotation.set(p.spin.x*p.life,p.spin.y*p.life,p.spin.z*p.life)
      this.block.updateMatrix()
      this.chips.setMatrixAt(count,this.block.matrix)
      this.chips.setColorAt(count++,p.color)
      return true
    })
    this.chips.count=count
    this.chips.instanceMatrix.needsUpdate=true
    if(this.chips.instanceColor)this.chips.instanceColor.needsUpdate=true
  }
}
