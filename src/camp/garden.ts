import * as T from 'three'
import {Batch,V,PI,cos,sin,unlit,polar} from '../world/geo'
import {bird,capybara,frog} from '../world/animals'
import {board,dynamic,platform,rail} from './lodge'
import {fishModel} from './fishing'
import type {CampData} from './state'

function love(){
  const path=new T.Shape()
  path.moveTo(0,-.6)
  path.bezierCurveTo(-1.48,.46,-.42,1.02,0,.46)
  path.bezierCurveTo(.42,1.02,1.48,.46,0,-.6)
  return new T.Mesh(new T.ShapeGeometry(path,6),new T.MeshBasicMaterial({color:0xff597d,side:T.DoubleSide}))
}
function resident(kind:number):T.Object3D{
  if(kind===0)return capybara().root
  if(kind===2)return frog(1)
  if(kind<4){
    const model=bird(kind===3)
    model.wings.forEach((m,i)=>m.rotation.set(.77*(i?1:-1),-1.25*(i?1:-1),0,'YXZ'))
    return model.root
  }
  return fishModel(kind-4)
}
export class Garden{
  private root=new T.Group()
  private models=new Map<number,T.Object3D>()
  private hearts:T.Mesh[]=[]
  private signs:T.Mesh[]=[]
  private chosen=-1
  private elapsed=4
  constructor(scene:T.Scene,private data:CampData){
    const r=this.root
    r.position.set(-4.14,0,9.06)
    r.rotation.y=PI/2
    const deck=new Batch()
    platform(deck,4.2,0,3.7)
    rail(deck,-2.05,2.05,-1.77)
    board(deck,-.95,.644,0,1.83,.08,3.27,0x74ad42)
    for(const x of [-1.98,0,1.98]){
      for(let i=0;i<6;i++)board(deck,x,.84,-1.62+i*.6,.089,.53,.091,0xdf9754)
      board(deck,x,1.06,-.12,.097,.079,3.22,0xb96a30)
    }
    for(let i=0;i<24;i++){
      const a=i*PI/12
      deck.ball(new V(1+.87*sin(a),.72,1.5*cos(a)),.172,.128,.218,i%2?0x7e815f:0xbdab78,i,true)
      if(i%2===0)deck.ball(new V(-1.66,.79,-1.47+i*.122),.17,.156,.21,0x4d9926,i,true)
    }
    for(let i=0;i<4;i++){
      const sign=new Batch()
      sign.rod(new V(-1.79+i*.395,.7,1.61),new V(-1.79+i*.395,1.2,1.61),.051,.039,0xc97a42)
      sign.ball(new V(-1.79+i*.395,1.26,1.61),.094,.094,.094,0xffdb57,0,true)
      const m=sign.mesh(undefined,false)
      r.add(m);this.signs.push(m)
    }
    const pool=new Batch()
    for(let i=0;i<36;i++){
      const p=(n:number)=>new V(1+.89*sin(n*PI/18),.735,1.54*cos(n*PI/18))
      pool.tri(new V(1,.735,0),p(i),p(i+1),0x0c8193,0x50dfbd,0x50dfbd)
    }
    r.add(deck.mesh(undefined,false),pool.mesh(unlit,false))
    const bridge=new Batch()
    for(let j=0;j<6;j++)board(bridge,-2.17-j*.114,.545,.3,.22,.12,1.13,0xca8140)
    r.add(bridge.mesh(undefined,false))
    const shape=love()
    for(let i=0;i<6;i++){
      const heart=shape.clone()
      this.hearts.push(heart)
      r.add(heart)
    }
    dynamic(scene,r)
    this.sync()
  }
  sync(){
    this.root.visible=this.data.slots>0
    this.signs.forEach((m,i)=>m.visible=i<this.data.slots)
    for(const m of this.models.values())m.visible=false
    for(const entry of this.data.residents){
      if(!this.models.has(entry.kind)){
        const m=resident(entry.kind)
        this.models.set(entry.kind,m)
        dynamic(this.root,m)
      }
      this.models.get(entry.kind)!.visible=true
    }
  }
  pick(x:number,y:number,camera:T.Camera){
    const center=new V()
    let best=-1,distance=Math.max(38,Math.min(innerWidth,innerHeight)*.095)
    this.data.residents.forEach(({kind},i)=>{
      const obj=this.models.get(kind)
      if(!obj?.visible)return
      obj.getWorldPosition(center)
      if(kind<4)center.y+=kind===0?.28:.17
      center.project(camera)
      if(center.z<0||center.z>1)return
      const pixels=Math.hypot((1+center.x)*innerWidth/2-x,(1-center.y)*innerHeight/2-y)
      if(pixels<distance){distance=pixels;best=i}
    })
    return best
  }
  petTarget(v:T.Vector3){
    const obj=this.models.get(this.chosen)
    if(!obj?.visible||this.elapsed>1.45)return false
    obj.getWorldPosition(v)
    return true
  }
  celebrate(kind:number){this.chosen=kind;this.elapsed=0}
  tick(dt:number,t:number){
    if(!this.root.visible)return
    this.elapsed+=dt
    const list=this.data.residents
    const total=list.filter(r=>r.kind<4).length
    let land=0,aqua=0
    for(const {kind} of list){
      const m=this.models.get(kind)!
      const jump=this.chosen===kind&&this.elapsed<1.16?.39*Math.abs(sin(this.elapsed*8))*(1-this.elapsed/1.16):0
      if(kind>=4){
        const a=t*1.24+2*PI*(aqua++)/(list.length-total)
        m.position.set(1+.49*cos(a),.756+.041*cos(a*4)+jump,.98*sin(a))
        m.rotation.y=Math.atan2(-cos(a),-sin(a))
        m.children[1].rotation.y=.57*sin(t*11)
        m.scale.setScalar(.92)
      }else{
        const row=land++
        const x=total>2?(row%2?-.51:-1.33):-.92
        const z=total===1?0:total===2?row*1.39-.66:Math.floor(row/2)*1.4-.63
        m.position.set(x+.108*sin(t+kind),.707+jump,z)
        m.rotation.set(0,-1.14+.29*sin(t*1.6+kind),.07*cos(t*3+kind)+jump*.54)
        m.scale.setScalar(kind===0?.83:kind===2?2.33:1.31)
      }
    }
    this.hearts.forEach((h,i)=>{
      const p=(this.elapsed-i*.092)/1.12,target=this.models.get(this.chosen)
      h.visible=!!target?.visible&&p>=0&&p<1
      if(h.visible&&target){
        h.position.copy(target.position).add(polar(i*2.4,p*.5,.38+p))
        h.scale.setScalar(.212*sin(p*PI))
        h.rotation.x=-.64
      }
    })
  }
}
