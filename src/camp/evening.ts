import * as T from 'three'
import { Batch, V, sin, cos, PI, TAU, seed, glow, unlit, polar } from '../world/geo'
import { board, dynamic } from './lodge'
import { fishModel } from './fishing'

function dots(n:number,size:number,color:number,halo=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
  const p=new T.Points(g,new T.PointsMaterial({
    size,color,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,
    map:halo?glow:null
  }))
  p.frustumCulled=false
  return p
}
const pools=[[-6.75,2.76],[-3.13,2.76],[-6.75,6.6],[-3.13,6.6],[-5.84,7.1],[-2.44,7.1],
  [-6.92,-1.85],[-5.02,-3.34],[-6.58,8.9]]

export class Evening{
  private stars=dots(1200,.134,0xfff7cc,true)
  private embers=dots(46,.023,0xffb13d)
  private fireflies=dots(94,.24,0xbcff62,true)
  private pinlights=dots(94,.032,0xffefa8)
  private warmth=new T.PointLight(0xff9242,0,4.3,1.53)
  private rings=new T.InstancedMesh(new T.RingGeometry(.955,1,32).rotateX(-PI/2),
    new T.MeshBasicMaterial({transparent:true,color:0xbcffef,depthWrite:false,opacity:.43}),18)
  private stool=new T.Group()
  private grill=new T.Group()
  private dummy=new T.Object3D()
  private roast=0
  constructor(scene:T.Scene){
    const rnd=seed(45),sky=this.stars.geometry.getAttribute('position')
    for(let i=0;i<sky.count;i++){
      const a=rnd()*TAU,h=rnd()*1.3+.19
      sky.setXYZ(i,36*cos(h)*sin(a),36*sin(h),36*cos(h)*cos(a))
    }
    const g=new Batch(),rocks=new Batch()
    board(g,-3.72,.96,2.93,.63,.114,.35,0x9e562d)
    for(const s of [-1,1]){
      board(g,-3.72+.22*s,.78,2.93,.075,.32,.25,0x623729)
      g.rod(new V(-3.73+s*.235,.66,3.53),new V(-3.73-s*.195,.772,3.53),.068,.069,0x502724)
    }
    const pool=new T.Mesh(new T.PlaneGeometry(2.1,1.86).rotateX(-PI/2),
      new T.MeshBasicMaterial({map:glow,color:0xff8f28,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    pool.position.set(-3.73,.623,3.53)
    this.stool.add(g.mesh(undefined,false),pool)
    for(let i=6;i<pools.length;i++){
      const [x,z]=pools[i]
      rocks.ball(new V(x,-.128,z),.46,.43,.52,0x395760,1.3)
      rocks.ball(new V(x,.112,z),.351,.256,.33,0x759152,.33,true)
    }
    this.warmth.position.set(-3.68,1.32,3.58)
    this.warmth.layers.set(1)
    const spit=new Batch()
    spit.rod(new V(-.47,0,0),new V(.47,0,0),.018,.016,0x784122)
    const roast=fishModel(1)
    roast.scale.setScalar(.72)
    this.grill.add(spit.mesh(unlit,false),roast)
    this.grill.position.set(-3.73,1.215,3.53)
    this.rings.frustumCulled=false
    scene.add(rocks.mesh(undefined,false))
    for(const m of [this.warmth,this.embers,this.stars,this.fireflies,this.pinlights,this.rings,this.stool,this.grill])dynamic(scene,m)
  }
  cook(){this.roast=3.6}
  tick(dt:number,t:number,level:number,night:boolean,cover:number,cam:T.Camera,low:boolean){
    this.stars.visible=this.fireflies.visible=this.pinlights.visible=night
    if(night){
      this.stars.position.copy(cam.position)
      this.stars.material.opacity=(.85+.15*sin(t*1.1))*(1-cover)
      this.stars.geometry.setDrawRange(0,low?550:1200)
      const n=low?26:94
      for(const points of [this.fireflies,this.pinlights]){
        const pos=points.geometry.getAttribute('position')
        for(let i=0;i<n;i++){
          const a=i*2.41,r=1.02+i%9*.48
          pos.setXYZ(i,-3.51+cos(a)*r+.42*cos(t*.83+i),.54+(i%7)*.36+.28*sin(2*t+i),
            5.65+sin(a)*r+.52*sin(t*.61+i))
        }
        points.geometry.setDrawRange(0,n);pos.needsUpdate=true
      }
      this.fireflies.material.size=.27+.081*sin(t*2.32)
    }
    const fire=level>=3
    this.embers.visible=this.stool.visible=fire
    this.roast=Math.max(0,this.roast-dt)
    this.grill.visible=this.roast>0
    if(this.grill.visible)this.grill.rotation.x=t*3
    // The low quality path lights the hearth with additive sprites.
    this.warmth.visible=fire&&!low
    this.warmth.intensity=fire?(night?2.84:1.08)*(.96+.13*cos(t*17)+.12*sin(t*9)):0
    if(fire){
      const pos=this.embers.geometry.getAttribute('position'),n=low?16:46
      for(let i=0;i<n;i++){
        const u=(t*(.62+i%4*.17)+i*.724)%1
        const q=polar(t*3+i*2.4,.044+u*.17)
        pos.setXYZ(i,-3.73+q.x+u*u*.22, .84+u*(.73+i%5*.17),3.53+q.z)
      }
      this.embers.geometry.setDrawRange(0,n);pos.needsUpdate=true
      this.embers.material.opacity=.82+.18*sin(t*14)
    }
    const d=this.dummy
    let count=0
    pools.forEach(([x,z],i)=>{
      if(i<6&&!level||low&&i%2)return
      for(let j=0;j<2;j++){
        const u=(t*.55+i*.35+j*.5)%1,r=(i>=6?.44:.12)+u*.58
        d.position.set(x,-.107,z+.071*u)
        d.scale.set(r,1,r*(1.11+.08*sin(t+i)))
        d.updateMatrix()
        this.rings.setMatrixAt(count++,d.matrix)
      }
    })
    this.rings.count=count;this.rings.instanceMatrix.needsUpdate=true
  }
}
