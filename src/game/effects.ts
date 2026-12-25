import * as T from 'three'
import { Batch, V, C, polar, PI, TAU, sin, glow, type Vec } from '../world/geo'
import { CUT } from './data'
import type {Tree} from '../world/tree'

type Particle={p:Vec,v:Vec,spin:Vec,size:Vec,life:number,color:T.Color,leaf:boolean}
type Pickup={obj:T.Object3D,from:Vec,t:number,value:number}
type Puff={obj:T.Sprite,life:number,delta:Vec}
export class Effects{
  private particles:Particle[]=[]
  private logs:Pickup[]=[]
  private dust:Puff[]=[]
  private chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),480)
  private wave=new T.Mesh(new T.RingGeometry(.88,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffdb91,transparent:true,depthWrite:false}))
  private block=new T.Object3D()
  private log:T.Mesh
  private haze=new T.SpriteMaterial({map:glow,color:0xffd591,transparent:true,depthWrite:false})
  constructor(private scene:T.Scene){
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
    this.wave.visible=false
    this.chips.frustumCulled=false
    this.chips.count=0
    for(const m of [this.chips,this.wave,this.log])m.layers.set(1)
    scene.add(this.chips,this.wave)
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
  hit(tree:Tree,fever:boolean){
    const p=tree.pos.clone().addScaledVector(tree.direction,-tree.r)
    p.y=CUT
    this.scatter(p,fever?44:28,1)
    if(!tree.hp)this.scatter(p,45,1.3)
  }
  land(tree:Tree){
    const at=(f:number)=>tree.pos.clone().addScaledVector(tree.direction,(tree.h-.7)*f)
    this.wave.position.copy(at(.45)).y=.04
    this.wave.visible=true
    this.wave.scale.setScalar(.1)
    this.scatter(at(.5),43,1.6)
    this.scatter(at(.83),37,1.4,true)
    for(let j=0;j<22;j++){
      const obj=new T.Sprite(this.haze.clone())
      obj.layers.set(1)
      obj.position.copy(at(Math.random())).y=.24
      this.dust.push({obj,life:1,delta:polar(j*2.4,1+Math.random()*2,.5+Math.random())})
      this.scene.add(obj)
    }
    const n=Math.min(8,Math.floor(tree.h*.76))
    for(let i=0;i<n;i++){
      const obj=this.log.clone(),from=at(.12+.78*i/n)
      from.y=.33
      obj.position.copy(from)
      obj.rotation.y=Math.atan2(tree.direction.x,tree.direction.z)
      this.logs.push({obj,from,t:-i*.084,value:Math.floor(tree.info.wood/n)+(i<tree.info.wood%n?1:0)})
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
      const f=T.MathUtils.smoothstep(l.t,.32,1.04)
      l.obj.position.copy(l.from).lerp(player,f)
      l.obj.position.y=.31+Math.abs(sin(Math.min(1,l.t/.45)*PI))*.67+1.49*sin(f*2.32)
      l.obj.rotation.x+=dt*5
      l.obj.rotation.z+=dt*3
      l.obj.scale.setScalar((1-f)*1.24)
      if(f===1){collect(l.value);this.scene.remove(l.obj);return false}
      return true
    })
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
