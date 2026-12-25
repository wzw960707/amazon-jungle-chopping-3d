import * as T from 'three'
import {Batch,V,PI,glow,unlit,cos,sin,polar} from '../world/geo'
import {leaf} from '../world/plants'
import {surfaceMaterial} from '../world/materials'
import type {CampData} from './state'

const wood=0x9d5024,reed=0xe19b50,dark=0x573024
export function board(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  const p=(i:number,j:number,k:number)=>new V(x+i*w*.5,y+j*h*.5,z+k*d*.5)
  for(const s of [-1,1]){
    b.quad(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),c)
    b.quad(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),c)
    b.quad(p(-1,s,-1),p(-1,s,1),p(1,s,1),p(1,s,-1),c)
  }
}
export function dynamic(scene:T.Object3D,o:T.Object3D){
  o.traverse(m=>m.layers.set(1));scene.add(o)
}
export function platform(g:Batch,width:number,z:number,depth:number,y=.55){
  const n=Math.ceil(depth/.235)
  for(let j=0;j<n;j++)board(g,0,y,z+depth*((j+.5)/n-.5),width,.13,depth/n-.012,[0xd78740,0xbb672e,0xe39b57][j%3])
  for(const side of [-1,1])for(const edge of [-1,1]){
    const x=side*(width/2-.14),a=z+edge*(depth/2-.15)
    g.rod(new V(x,-.65,a),new V(x,y+.19,a),.129,.113,dark,8,wood)
    g.rod(new V(x,y+.17,a),new V(x,y+.2,a),.1,.1,reed,8)
  }
}
export function rail(g:Batch,a:number,b:number,z:number){
  for(let i=0;i<=4;i++){
    const x=a+(b-a)*i/4
    g.rod(new V(x,.6,z),new V(x,1.19,z),.049,.044,wood)
  }
  for(const y of [.83,1.2])g.rod(new V(a,y,z),new V(b,y,z),.055,.055,reed)
}
function glowLight(parent:T.Group,x:number,y:number,z:number){
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9d29,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  s.position.set(x,y,z);s.scale.setScalar(2.15)
  parent.add(s)
}
export class Lodge{
  readonly root=new T.Group()
  private stages:T.Group[]=[]
  private lamps=new T.Group()
  private flame=new T.Group()
  private marker=new T.Mesh(new T.RingGeometry(.81,.86,54).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xffdd74,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  private planks:T.Mesh[]=[]
  private clouds:T.Sprite[]=[]
  private age=4
  private step=-1
  constructor(scene:T.Scene,private data:CampData){
    const r=this.root
    r.position.set(-4.94,0,4.68)
    r.rotation.y=PI/2
    const part=(b:Batch,material:T.Material=surfaceMaterial('wood'))=>{
      const layer=new T.Group()
      layer.add(b.mesh(material,false))
      this.stages.push(layer)
      r.add(layer)
    }
    const deck=new Batch()
    platform(deck,4.12,0,3.92)
    platform(deck,1.34,2.98,2.18)
    for(let j=0;j<4;j++)board(deck,0,.46-j*.124,4.12+j*.205,1.39,.144,.225,reed)
    for(const s of [-1,1])for(const z of [1.93,3.85]){
      const x=.61*s
      deck.rod(new V(x,-.3,z),new V(x,1.18,z),.081,.075,wood)
      for(let j=0;j<3;j++)deck.rod(new V(x,1+j*.05,z),new V(x,1.04+j*.05,z),.082,.082,0xf7c56d)
    }
    part(deck)
    const hut=new Batch()
    for(let i=0;i<11;i++){
      const y=.716+i*.169,c=i%2?wood:0xbb6f37
      hut.rod(new V(-1.56,y,-1.51),new V(1.56,y,-1.51),.098,.098,c,8)
      for(const s of [-1,1]){
        hut.rod(new V(1.46*s,y,-1.61),new V(1.46*s,y,.76),.101,.101,c,8)
        const window=s===1&&i>=4&&i<=8
        if(!window||i>9)hut.rod(new V(1.57*s,y,.67),new V(i>9?0:.39*s,y,.67),.096,.096,c,8)
      }
    }
    for(const s of [-1,1]){
      board(hut,.398*s,1.47,.76,.118,1.77,.12,dark)
      for(const x of [.42,1.45])board(hut,x,1.718,.74,.071,.91,.1,reed)
      board(hut,.935,1.7,.72,.05,.94,.071,reed)
      hut.rod(new V(s*1.54,.58,1.64),new V(s*1.54,2.5,1.64),.078,.071,dark)
      rail(hut,s*.69,s*1.92,1.82)
    }
    board(hut,0,2.5,1.25,3.58,.14,1.21,wood)
    board(hut,0,.648,1,.93,.018,.61,0x147968)
    part(hut)
    const roof=new Batch()
    for(const s of [-1,1]){
      roof.quad(new V(0,3.62,-1.9),new V(0,3.62,2),new V(s*1.99,2.44,2),new V(s*1.99,2.44,-1.9),0x365425)
      for(let j=0;j<17;j++)for(let i=0;i<3;i++){
        const m=i*.65
        leaf(roof,new V(s*m,3.71-m*.59,-1.88+j*.241),s*PI/2,.91,-.595,.092,.25,
          [0x7f9c39,0x559040,0xadbb48,0x3e7d43][(i+j)%4],5,true)
      }
      roof.rod(new V(0,3.74,2.05),new V(2*s,2.48,2.05),.072,.064,reed)
    }
    roof.rod(new V(0,3.72,2.13),new V(0,3.72,-2.04),.094,.09,reed)
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18
      const p=(u:number,s:number)=>new V(-1.68+s*.23*sin(u*PI),1.79-.83*sin(PI*u),-1.31+u*2.91)
      roof.quad(p(a,1),p(a,-1),p(b,-1),p(b,1),i%3?0x20bfaf:0xff8955)
    }
    for(let i=0;i<10;i++)roof.ball(polar(i*.628,.315,.677).add(new V(1.15,0,1.21)),.112,.078,.102,0x645557,0,true)
    part(roof,surfaceMaterial('leaf'))
    const fire=new Batch()
    for(let i=0;i<6;i++)fire.rod(polar(i,.179),polar(i,.064,.28+.185*sin(i*7)),.094,.009,0xff5924,5,0xffef80)
    this.flame.add(fire.mesh(unlit,false));glowLight(this.flame,0,.14,0)
    glowLight(this.flame,0,.39,0)
    this.flame.position.set(1.15,.69,1.21)
    r.add(this.flame)
    const loft=new Batch(),lit=new Batch()
    platform(loft,4.64,-2.64,1.46)
    rail(loft,-2.22,2.22,-3.24)
    board(loft,-.98,1.006,1.17,.9,.085,.48,reed)
    for(const x of [-1.33,-.65])board(loft,x,.803,1.17,.09,.42,.39,dark)
    for(let i=0;i<3;i++)loft.ball(new V(-1.27+i*.266,1.18,1.19),.106,.162,.103,[0x3cdfbf,0xfec438,0x409fcb][i],0,true)
    for(const s of [-1,1]){
      const x=s*1.37
      loft.rod(new V(x,2.54,1.85),new V(x,2.08,1.85),.025,.025,dark)
      for(const y of [1.898,2.19])board(loft,x,y,1.85,.246,.066,.24,dark)
      board(loft,x,2.04,1.85,.185,.25,.185,0xc27b29)
      board(lit,x,2.04,1.85,.19,.26,.19,0xffefab)
      glowLight(this.lamps,x,2.04,1.85)
    }
    board(lit,.94,1.718,.647,.99,.812,.01,0xffbb56)
    this.lamps.add(lit.mesh(unlit,false))
    r.add(this.lamps)
    part(loft)
    for(let j=0;j<4;j++){
      const plaque=new Batch()
      plaque.ball(new V(-.42+j*.28,2.73,1.98),.107,.107,.066,0xffcd3a,0,true)
      part(plaque)
    }
    const log=new Batch()
    log.rod(new V(-.66,0,0),new V(.66,0,0),.107,.107,reed)
    const model=log.mesh(undefined,false)
    for(let i=0;i<8;i++){
      const m=model.clone()
      this.planks.push(m);r.add(m)
      const cloud=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,color:0xffdfab}))
      r.add(cloud);this.clouds.push(cloud)
    }
    this.marker.position.set(-1.13,.067,4.22)
    dynamic(scene,r);dynamic(scene,this.marker)
    this.tick(0,0,false)
  }
  build(){
    this.step=this.data.level-1
    this.age=0
  }
  tick(dt:number,t:number,night:boolean){
    this.age+=dt
    const c=this.data
    this.marker.visible=!c.level
    this.marker.material.opacity=.78+.21*sin(t*4)
    this.marker.scale.setScalar(.93+.06*cos(t*3))
    this.root.visible=c.level>0
    if(!c.level)return
    this.stages.forEach((s,i)=>{
      s.visible=c.level>i
      if(i===this.step)s.scale.y=T.MathUtils.smoothstep(this.age,.19,1.22)
      else s.scale.y=1
    })
    this.flame.visible=c.level>=3&&(this.step!==2||this.age>1)
    this.flame.scale.y=.98+.19*sin(t*14)+.12*cos(t*19)
    this.lamps.visible=c.level>=4&&night&&(this.step!==3||this.age>1)
    if(this.lamps.visible)this.lamps.children.forEach((light,i)=>{
      if(light instanceof T.Sprite){
        light.material.opacity=.82+.12*sin(t*3+i)+.06*cos(t*7)
        light.scale.setScalar(2.36+.15*cos(t*4.6+i))
      }
    })
    this.planks.forEach((m,i)=>{
      const u=(this.age-i*.089)/.62
      m.visible=u>=0&&u<=1
      if(m.visible){
        m.position.set(sin(i*12)*1.28,1+sin(u*PI)*1.32,4.6-u*(4.2+i*.18))
        m.rotation.set(u*4,u*3.14,(1-u)*.73)
      }
      const dust=this.clouds[i],v=u-1
      dust.visible=v>=0&&v<1
      if(dust.visible){
        dust.material.opacity=(1-v)*.75
        dust.position.set(sin(i)*1.47,.64+v*.96,1.34+cos(i))
        dust.scale.setScalar(1.12+v*1.56)
      }
    })
  }
}
