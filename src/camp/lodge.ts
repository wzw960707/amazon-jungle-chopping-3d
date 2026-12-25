import * as T from 'three'
import {Batch,V,PI,glow,cos,sin,polar,seed,shade} from '../world/geo'
import {lash,flames} from './hearth'
import {leaf} from '../world/plants'
import {surfaceMaterial} from '../world/materials'
import type {CampData} from './state'

const wood=0x986341,reed=0xc49663,dark=0x50372b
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
  for(let j=0;j<n;j++)board(g,0,y,z+depth*((j+.5)/n-.5),width,.13,depth/n-.012,[0xb07c50,0x96603e,0xb38457][j%3])
  for(const side of [-1,1])for(const edge of [-1,1]){
    const x=side*(width/2-.14),a=z+edge*(depth/2-.15)
    g.rod(new V(x,-.65,a),new V(x,y+.19,a),.129,.113,dark,8,wood)
    g.rod(new V(x,y+.17,a),new V(x,y+.2,a),.1,.1,reed,14)
    lash(g,x,y+.065,a,.122)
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
  private candleTime={value:0}
  private lanterns:T.PointLight[]=[]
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
      layer.add(b.mesh(material,true))
      this.stages.push(layer)
      r.add(layer)
    }
    const rnd=seed(733)
    const deck=new Batch(true)
    platform(deck,4.12,0,3.92)
    platform(deck,1.34,2.98,2.18)
    for(let j=0;j<4;j++)board(deck,0,.46-j*.124,4.12+j*.205,1.39,.144,.225,reed)
    for(const s of [-1,1])for(const z of [1.93,3.85]){
      const x=.61*s
      deck.rod(new V(x,-.3,z),new V(x,1.18,z),.081,.075,wood)
      lash(deck,x,1,z,.082)
    }
    part(deck)
    const hut=new Batch(true)
    const footprint=shade(this.stages[0],new V(),5.3,5.1)
    footprint.position.y=-.096
    const base=shade(this.stages[0],new V(0,0,3.91),1.83,2.18)
    base.position.y=.022
    for(let i=0;i<11;i++){
      const y=.716+i*.169,c=i%2?wood:0xa5754c
      hut.rod(new V(-1.56,y,-1.51),new V(1.56,y,-1.51),.1,.095,c,14)
      for(const s of [-1,1]){
        hut.rod(new V(1.46*s,y,-1.61),new V(1.46*s,y,.76),.105,.096,c,14)
        const window=s===1&&i>=4&&i<=8
        if(!window||i>9)hut.rod(new V(1.57*s,y,.67),new V(i>9?0:.39*s,y,.67),.098,.094,c,14)
      }
    }
    for(const s of [-1,1]){
      board(hut,.398*s,1.47,.76,.118,1.77,.12,dark)
      for(const x of [.42,1.45])board(hut,x,1.718,.74,.071,.91,.1,reed)
      board(hut,.935,1.7,.72,.05,.94,.071,reed)
      hut.rod(new V(s*1.54,.58,1.64),new V(s*1.54,2.5,1.64),.078,.071,dark)
      for(const y of [.68,2.24])lash(hut,s*1.54,y,1.64,.082)
      rail(hut,s*.69,s*1.92,1.82)
    }
    board(hut,0,2.5,1.25,3.58,.14,1.21,wood)
    board(hut,0,.648,1,.93,.018,.61,0x147968)
    part(hut)
    const roof=new Batch(true),thatch=new Batch()
    for(const s of [-1,1]){
      roof.quad(new V(0,3.62,-1.9),new V(0,3.62,2),new V(s*1.99,2.44,2),new V(s*1.99,2.44,-1.9),0x634b28)
      for(let i=0;i<5;i++)for(let j=0;j<54;j++){
        const m=i*.413+rnd()*.07,length=.58+rnd()*.18
        const root=new V(s*m,3.81-m*.62-i*.009,-1.92+j*.074)
        const color=[0xaf8646,0x968046,0x957244,0x826538,0xb2985b][Math.floor(rnd()*5)]
        leaf(thatch,root,s*PI/2+rnd()*.16-.08,length,-length*.76,.047,.087+rnd()*.052,color,4,true)
        if(i===4)for(let k=0;k<3;k++){
          const tip=root.clone().add(new V(s*length,-length*.74,(rnd()-.5)*.16))
          thatch.rod(tip,tip.clone().add(new V(s*.042,-.05-rnd()*.146,(rnd()-.5)*.049)),.013,.003,color,3,color,false)
        }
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
    part(roof)
    this.stages[2].add(thatch.mesh(surfaceMaterial('wood')))
    for(const s of [-1,1]){
      const occlusion=shade(this.stages[1],new V(1.5*s,0,.39),1.08,3.5)
      occlusion.position.y=.621
    }
    const fire=new Batch(true)
    for(let i=0;i<7;i++)fire.rod(polar(i,.234),polar(i+.6,.061,.14+.074*sin(i*7)),.061,.043,0x382624,8,0xa1380e)
    this.flame.add(fire.mesh(surfaceMaterial('wood'),false),flames(this.candleTime));glowLight(this.flame,0,.14,0)
    glowLight(this.flame,0,.39,0)
    this.flame.position.set(1.15,.69,1.21)
    r.add(this.flame)
    const loft=new Batch(true),lit=new Batch()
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
      const bulb=new T.PointLight(0xffb761,1.78,3.6,1.85)
      bulb.position.set(x,2.01,1.78)
      this.lanterns.push(bulb)
      this.lamps.add(bulb)
      glowLight(this.lamps,x,2.04,1.85)
    }
    board(lit,.94,1.718,.647,.99,.812,.01,0xffbb56)
    this.lamps.add(lit.mesh(new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.35,1.68,1.06),side:T.DoubleSide}),false))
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
    this.tick(0,0,false,false)
  }
  build(){
    this.step=this.data.level-1
    this.age=0
  }
  tick(dt:number,t:number,night:boolean,low:boolean){
    this.candleTime.value=t
    for(const bulb of this.lanterns)bulb.visible=!low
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
