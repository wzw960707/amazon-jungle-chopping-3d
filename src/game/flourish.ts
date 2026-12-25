import * as T from 'three'
import { Batch, V, sin, cos, PI, TAU, type Vec } from '../world/geo'
import { dynamic } from '../camp/lodge'
import type { ForestAudio } from '../audio/forest'

const colors=[0xffb43b,0x5cfff1,0xff5882,0xa88bff,0xfff498]
function crescent(){
  const b=new Batch()
  for(let i=0;i<28;i++){
    const p=(j:number,r:number)=>{
      const u=j/28,a=u*1.77
      return new V(cos(a)*r,sin(u*PI)*.06,sin(a)*r)
    }
    const w=(i:number)=>1-.13*sin(PI*i/28)
    const a=new T.Color(0x28ffc7).multiplyScalar(i/27)
    b.quad(p(i,w(i)),p(i+1,w(i+1)),p(i+1,1),p(i,1),a,0xfffbab)
  }
  return b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    opacity:.81,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending}),false)
}
export class Flourish{
  private whirl=new T.Group()
  private slash=crescent()
  private spark=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}),3*86)
  private dummy=new T.Object3D()
  private shade=new T.Color()
  private position=new V()
  private fireAge=10
  private axis=new V()
  private sideways=new V()
  center=new V()
  constructor(scene:T.Scene,private audio:ForestAudio){
    this.spark.frustumCulled=false
    for(let i=0;i<6;i++)this.whirl.add(this.slash.clone())
    for(const m of [this.whirl,this.spark,this.slash]){
      m.visible=false
      dynamic(scene,m)
    }
  }
  cut(from:Vec,to:Vec,f:number){
    const m=this.slash
    m.visible=f>.19&&f<.72
    if(!m.visible)return
    const v=this.position.subVectors(to,from)
    const a=T.MathUtils.smoothstep(f,.19,.68)
    m.position.copy(from).y=1.18
    m.rotation.set(.08,Math.atan2(-v.z,v.x)+1.03+a*.76,.16,'YXZ')
    m.scale.setScalar(Math.hypot(v.x,v.z)*(.81+.23*sin(a*PI)))
  }
  launch(origin:Vec,direction:Vec){
    this.fireAge=0
    this.axis.copy(direction).setY(0).normalize()
    this.sideways.set(-this.axis.z,0,this.axis.x)
    this.center.copy(origin).addScaledVector(this.axis,5.8)
    this.center.y=origin.y+4.35
    this.audio.launch()
  }
  get firing(){return this.fireAge<3.36}
  tick(dt:number,t:number,player:Vec,spin:number,range:number,low:boolean){
    this.whirl.visible=spin>0
    if(spin>0){
      this.whirl.position.copy(player)
      this.whirl.rotation.y=t*8
      this.whirl.children.forEach((o,i)=>{
        const s=i%3
        const r=i<3?1.74+.26*sin(t*7):range*(.68+.32*sin(t*6)**2)
        o.rotation.set(.16*sin(t*5+i),TAU*s/3,.11*cos(t*4+i),'YXZ')
        o.position.y=.85+.24*sin(t*7+i)
        o.scale.setScalar(r*Math.min(1,spin*3))
      })
    }
    this.spark.visible=this.firing
    if(!this.spark.visible)return
    this.fireAge+=dt
    const d=this.dummy,n=low?32:86
    let count=0
    for(let k=0;k<3;k++){
      const age=this.fireAge-.65-k*.51
      if(age<-.64||age>1.64)continue
      if(age>=0&&age<dt)this.audio.bloom((k-1)*.54)
      const p=this.position.copy(this.center).addScaledVector(this.sideways,(k-1)*1.06)
      p.y+=k===1?.69:0
      for(let j=0;j<(age<0?9:n);j++){
        const a=j*2.4+k,h=(j+.5)/n*2-1,r=Math.sqrt(1-h*h)
        const f=Math.max(0,age),radius=(1-Math.exp(-2.82*f))*(1.12+j%4*.176)
        const size=(age<0?1-j/10:Math.max(0,1-age/1.64))*(low?.055:.045)
        d.position.copy(p)
        if(age<0)d.position.y+=age*6.3-j*.078
        else{
          d.position.x+=r*cos(a)*radius
          d.position.z+=r*sin(a)*radius
          d.position.y+=h*radius-1.32*f*f
        }
        d.rotation.set(f*4,a,h*2)
        d.scale.set(size,size*(age<0?2:1.6),size)
        d.updateMatrix()
        this.spark.setMatrixAt(count,d.matrix)
        this.spark.setColorAt(count++,this.shade.set(colors[j%4===0?4:(k+j%2)%4]).multiplyScalar(1.5))
      }
    }
    this.spark.count=count
    this.spark.instanceMatrix.needsUpdate=true
    if(this.spark.instanceColor)this.spark.instanceColor.needsUpdate=true
  }
}
