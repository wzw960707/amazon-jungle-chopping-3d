import * as T from 'three'
import { Batch, V, tint, sin, cos, PI, type Vec } from '../world/geo'
import { axes } from './data'

const handle=(g:Batch,id:number)=>{
  const ring=(y:number,h:number,r:number,s:number,color:number)=>{
    g.rod(new V(0,y,0),new V(0,y+h,0),r,s,color,10)
  }
  ring(-2,2.25,.065,.082,0xac5625)
  ring(.233,.035,.082,.072,0xe1974a)
  ring(-2,1.42,.073,.078,0x522e23)
  for(let i=-8;i<12;i++)ring(-1.4+i*.07,.056,.077,.083,i%2?0x7a3820:0x904422)
  for(const i of [-.61,-.52,-.256,.178]){
    ring(i,.042,.092,.085,id?0xffbe4d:0x562e1a)
    ring(i+.034,.016,.089,.091,0xffbe58)
  }
  for(let i=0;i<7;i++)ring(-.48+i*.032,.035,.087,.082,i%2?0x157774:0x26b7a2)
  for(let i=0;i<4;i++)g.rod(new V(-.038+i*.021,-.16,.075),new V(-.029+i*.021,.18,.073),.004,.003,0x6e351d,4)
}
function model(id:number){
  const g=new Batch()
  handle(g,id)
  const steel=[0x65788b,0x83b5dd,0x373f54,0x8861ba,0xffac21,0x158a99][id]
  const edge=[0xd7eced,0xf8ffff,0xffdec2,0xe5e8ff,0xfff99e,0x61ffed][id]
  const blade=(shape:number[][],mirror=1)=>{
    const outline=shape.map(([x,y])=>new V(x*mirror,y,0))
    for(const s of [-1,1]){
      const mid=new V(-.126*mirror,.008,s*.137)
      const inset=outline.map((v,i)=>new V(v.x*.78,v.y*.72,s*(.084+.013*cos(i*7))))
      for(let i=0;i<outline.length;i++){
        const next=(i+1)%outline.length, u=outline[i],v=outline[next]
        const bright=u.x*mirror<-.31 && v.x*mirror<-.28
        g.quad(u,v,inset[next],inset[i],tint(bright?edge:steel,.85+.11*sin(i*35)),tint(bright?edge:steel,.67+.09*cos(i*8)))
        g.tri(mid,inset[i],inset[next],tint(steel,.75+.26*sin(i*17.1)))
      }
    }
  }
  if(id===0)blade([[.18,.086],[.112,.146],[-.095,.164],[-.231,.219],[-.366,.254],[-.46,.166],[-.502,.043],[-.481,-.017],[-.499,-.042],[-.478,-.133],[-.421,-.259],[-.294,-.193],[-.179,-.14],[.132,-.132],[.189,-.057]])
  if(id>0&&id<4){
    const shape=[[.156,.113],[-.22,.16],[-.44,.254],[-.491,.092],[-.493,-.11],[-.443,-.293],[-.319,-.193],[-.21,-.117],[.156,-.12]]
    blade(shape)
    if(id===2)blade(shape,-1)
  }
  if(id===0){
    // Individual rope strands wrap both sides of the stone.
    for(let i=0;i<6;i++){
      const x=-.088+i*.032
      for(const s of [-1,1]){
        const a=new V(x,-.164,.061*s),b=new V(x-.007,.013,.149*s),c=new V(x,.173,.069*s)
        const col=i%2?0xe49d4d:0xffca76
        g.rod(a,b,.024,.023,col,7)
        g.rod(b,c,.023,.024,col,7)
        g.rod(c,new V(x,.195,0),.023,.024,col,7)
        g.rod(a,new V(x,-.18,0),.023,.021,col,7)
      }
    }
    for(let i=-1;i<=1;i+=2){
      const q=new V(.008*i,.002,.188)
      g.rod(new V(-.13,i*.129,.092),q,.021,.021,0xb5662a,7)
      g.rod(new V(.123,-i*.128,.096),q,.021,.021,0xffbd66,7)
    }
  }else{
    g.rod(new V(0,-.18,0),new V(0,.19,0),.15,.15,0x383a48,8)
    g.ball(new V(0,0,.15),.084,.084,.042,edge,0,true)
  }
  if(id>=4){
    g.rod(new V(0,.15,0),new V(0,.82,0),.126,.142,steel,6)
    g.rod(new V(-.12,.15,0),new V(-.153,.87,0),.034,.041,edge,6)
    g.ball(new V(-.027,.82,0),.144,.198,.129,steel)
    if(id===5)for(let k=0;k<13;k++)g.rod(new V(-.13,.15+k*.055,0),new V(-.237,.192+k*.055,0),.045,0,edge,5)
  }
  const obj=g.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73,metalness:id?.28:.06}),false)
  obj.receiveShadow=false
  return obj
}

export class AxeView{
  scene=new T.Scene()
  camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  private hands=[new T.Group(),new T.Group()]
  private id=-1
  private trail:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private aspect=1
  private coords:Vec[]=[]
  private side=0
  constructor(){
    this.camera.position.z=4
    const sun=new T.DirectionalLight(0xfff1c4,2.3)
    sun.position.set(-4,6,4)
    const rim=new T.DirectionalLight(0xa4fff8,2.48)
    rim.position.set(5,3,-3)
    this.trail=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true}))
    const trail=this.trail.geometry
    trail.setAttribute('position',new T.BufferAttribute(new Float32Array(14*3),3).setUsage(T.DynamicDrawUsage))
    trail.setAttribute('color',new T.BufferAttribute(new Float32Array(14*3),3).setUsage(T.DynamicDrawUsage))
    const index:number[]=[]
    for(let i=2;i<14;i+=2)index.push(i-2,i-1,i,i-1,i+1,i)
    trail.setIndex(index)
    this.trail.frustumCulled=false
    this.trail.renderOrder=-1
    this.scene.add(new T.HemisphereLight(0xfffaff,0xc5c8db,1.75),sun,rim,...this.hands,this.trail)
  }
  resize(aspect:number){
    this.aspect=aspect
    this.camera.left=-aspect;this.camera.right=aspect;this.camera.updateProjectionMatrix()
  }
  equip(id:number){
    if(id===this.id)return
    this.id=id
    const old=this.hands[0].children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined
    if(old){old.geometry.dispose();old.material.dispose()}
    const axe=model(id)
    this.hands.forEach((hand,i)=>{
      hand.clear()
      hand.add(i?axe.clone():axe)
      hand.visible=i===0||id===3
    })
  }
  get weapon(){return this.hands[0].children[0]}
  get activeSide(){return this.side}
  begin(){
    this.side=this.id===3?1-this.side:0
    this.coords=[]
  }
  tick(t:number,f:number,walk:number,frenzy:boolean,point:Vec){
    const asp=this.aspect
    const scale=T.MathUtils.clamp(asp*.84,.55,1)*(this.id>=4?.78:1)
    this.hands.forEach((hand,i)=>{
      const p=this.side===i?f:0,s=i?-1:1
      const start=T.MathUtils.smootherstep(p,0,.21)
      const move=T.MathUtils.smoothstep(p,.21,.49)
      const back=T.MathUtils.smootherstep(p,.54,1)
      const load=start-move, hit=move-back
      const x=asp*.565+.009*sin(t*1.45)+.14*scale*load
      const high=this.id>=4
      const y=(high?-.53:-.17)+.018*sin(t*2)+walk*.045+.109*load
      hand.position.set(s*T.MathUtils.lerp(x,(high?.71:.32)*scale+s*asp*point.x,hit),T.MathUtils.lerp(y,(high?-.15:.287)*scale+point.y,hit)+sin(hit*PI)*.13,0)
      hand.rotation.set(-.16+.18*hit,(-.33-.34*load+.32*hit)*s,(.34-.59*load+(high?1.09:.46)*hit+.012*sin(t*2))*s)
      const size=scale*(1-.14*hit+.08*load)
      hand.scale.set(size*s,size,size)
    })
    this.trail.visible=f>.23&&f<.68
    if(!this.trail.visible)return
    const hand=this.hands[this.side],g=this.trail.geometry
    hand.updateMatrix()
    const blade=this.id>=4
    for(const y of [1,-1]){
      const p=new V(blade?-.19:-.47,blade?.78+y*.18:y*.21,-.18)
      this.coords.push(p.applyMatrix4(hand.matrix))
    }
    if(this.coords.length>14)this.coords.splice(0,2)
    this.trail.material.color.set(frenzy?'#ffb030':axes[this.id].trail)
    const positions=g.getAttribute('position'),colors=g.getAttribute('color')
    this.coords.forEach((p,i)=>{
      const brightness=(i-i%2)/this.coords.length
      positions.setXYZ(i,p.x,p.y,p.z)
      colors.setXYZ(i,brightness,brightness,brightness)
    })
    positions.needsUpdate=colors.needsUpdate=true
    g.setDrawRange(0,(this.coords.length-2)*3)
    this.trail.material.opacity=(1-T.MathUtils.smoothstep(f,.46,.68))*.79
  }
}
