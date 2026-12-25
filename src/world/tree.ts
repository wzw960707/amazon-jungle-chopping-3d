import * as T from 'three'
import { CUT,species,golden } from '../game/data'
import { Batch, V, polar, seed, tint, TAU, PI, sin, cos, shade, unlit, type Vec } from './geo'
import { bush, leaf, palm, spray, vine } from './plants'
import { surfaceMaterial } from './materials'

const joint=CUT-.42, sides=28
export class Tree {
  root=new T.Group()
  body=new T.Group()
  band:T.Mesh
  hp:number
  reward=0
  gold=false
  get info(){return this.gold?golden:species[this.kind]}
  private wood: T.Mesh
  private stem:T.Mesh
  private crown: T.Mesh
  private sprays:T.Mesh
  private original:T.BufferAttribute[]=[]
  spot?:number
  pulse=0
  state:'alive'|'falling'|'stump'|'growing'='alive'
  timer=0
  hit=0
  direction=new V()
  private axis=new V()
  private rest=0
  face=0
  r:number
  h:number
  private radii:number[]=[]
  private colors:T.Color[]=[]
  private rnd:()=>number
  lean:number
  get collisionRadius(){return this.r+(this.state==='alive'||this.state==='growing'?.76:.38)}
  get pos(){return this.root.position}
  constructor(public kind:number,x:number,z:number,size:number,id:number,rare=false){
    this.rnd=seed(48945+id*925)
    const rnd=this.rnd,info=species[kind]
    this.r=info.r*size
    this.h=info.h*size
    this.gold=rare
    this.hp=this.info.hp
    this.pos.set(x,0,z)
    this.root.add(this.body)
    this.body.position.y=joint
    shade(this.root,new V(),this.r*6.8,this.r*5.8)
    const groundLeaves=new Batch(),base=new Batch(),stem=new Batch(),top=new Batch(),canopy=new Batch(),lights=new Batch()
    for(let i=0;i<sides;i++){
      this.radii.push(this.r*(.988+.017*sin(i*TAU*5/sides)+rnd()*.033))
      this.colors.push(tint(info.bark,.93+rnd()*.14))
    }
    const h=this.h,r=this.r
    this.lean=(rnd()-.5)*r*2.32
    this.section(base,-.11,.27,1.37,1.12)
    this.section(base,.27,joint,1.12,1)
    const baseCount=base.p.length/3
    const segments=this.spine
    for(let j=1;j<segments.length;j++){
      const a=segments[j-1],b=segments[j]
      this.section(stem,a.y,b.y,a.r,b.r)
    }
    const trunkCount=stem.p.length/3
    base.rod(new V(0,joint-.05,0),new V(0,joint,0),r*.94,r*.94,0xce7b3a,14)
    for(let i=0;i<5;i++){
      base.rod(new V(0,joint+i*.001,0),new V(0,joint+.001+i*.001,0),r*(.86-i*.17),r*(.86-i*.17),i%2?0xe3994b:0xffcc75,14)
    }
    // Thin, asymmetric buttresses fan into the litter. Their high ends stay
    // below the cut so the notch and the stump remain independent.
    for(let i=0;i<8;i++){
      const a=i*TAU/8+.27*rnd(),len=r*(kind===2?1.78:2.16+rnd()*1.11)
      const height=.55+rnd()*.29,turn=(rnd()-.5)*.77
      const wood=tint(info.bark,.87+rnd()*.27)
      const at=(u:number,s:number)=>{
        const w=r*(.27-.21*u)*(1+.26*sin(i+7*u))
        const y=s?-.057:height*(1-u)**2+.082*sin(PI*u)-.042*u
        return polar(a+turn*u*u,r*.81+(len-r*.81)*u,y).add(polar(a+PI/2,s*w))
      }
      for(let j=0;j<7;j++)for(const side of [-1,1]){
        const u=j/7,v=(j+1)/7
        const low=tint(wood,.35),ridge=tint(wood,1.09)
        const m=at(u,0),n=at(v,0)
        base.quad(at(u,side),at(v,side),n,m,low,ridge)
        base.uv(u*len,0,v*len,n.y+.17)
        if(j>2&&side===1&&rnd()>.7){
          const start=m.clone(),end=m.clone().add(polar(a+.94,.23+r*.25,-m.y-.03))
          base.rod(start,end,r*.071,.018,0x605035,5,0x3b3621,false)
        }
      }
      if(i%3!==0)bush(groundLeaves,polar(a,r*1.48,.09),.23+rnd()*.21,rnd,6)
    }
    const tip=this.center(h)
    if(kind===2){
      palm(top,tip,size,rnd)
      for(let i=0;i<19;i++){
        const y=1.8+i*(h-1.9)/19
        const m=this.center(y),s=r*(1.14-.61*(y-CUT-.42)/(h-CUT-.42))
        stem.rod(m,m.clone().add(new V(0,.052,0)),s,s*.95,0x80604a,14,0x947958,false)
      }
    } else {
      for(let i=0;i<10;i++){
        const a=i*2.4+id,baseY=h*(.49+.043*i)
        const start=this.center(baseY),length=(1.16+rnd()*1.39)*size
        const b=start.clone().add(polar(a,length,h*(.19+.078*rnd())))
        const m=start.clone().lerp(b,.48).add(polar(a+.63,r*.62,-.21))
        const width=r*(.46-.022*i)
        stem.rod(start,m,width,width*.63,info.bark,9,info.bark,false)
        stem.rod(m,b,width*.68,.064,info.bark,8,info.bark,false)
        for(let j=-1;j<=1;j++){
          const angle=a+j*.79
          const q=b.clone().add(polar(angle,size*(.34+rnd()*.56),rnd()*.85-.18))
          const fork=b.clone().lerp(m,j?.35:0)
          stem.rod(fork,q,.083,.024,info.bark,5,info.bark,false)
          const tinting=tint(info.crown,(.57+.049*i)*(.92+rnd()*.47))
          for(let k=0;k<6;k++){
            const dir=angle+k*2.4,f=size*(1.17+rnd()*1.39)
            spray(canopy,q,dir,f*(k<4?1:.53),f*(rnd()*.84+(k<4?-.57:.08)),f*.58,
              tinting,(rnd()-.5)*1.79)
          }
          if(j===0)bush(top,q,.91*size,rnd,7)
        }
        if(i%3===0)vine(top,m,b.clone().add(new V(.26,-1.3,0)),1+rnd()*1.52,rnd)
      }
      // Lianas cling to the trunk, leaving the striking area visible.
      for(let j=0;j<2;j++){
        let p=polar(.98+j*PI,r*1.05,1.8)
        for(let i=1;i<=29;i++){
          const a=1+j*PI-i*.155+.18*sin(i*.37)
          const q=polar(a,r*(1.066-i*.005),1.8+i*.16)
          q.add(this.center(Math.min(q.y,h)).setY(0))
          top.rod(p,q,r*.045,r*.052,0x435113,5,0x617621,false)
          if(rnd()>.22)leaf(top,q,a+sin(i*PI/2),.13+rnd()*.2,-.24,.13,.06+rnd()*.072,tint(0x85a63d,.5+rnd()*.86),4)
          p=q
        }
      }
      for(const a of [-1.45,1.48]){
        const p=polar(a,r*.98,2.14+rnd()*1.35)
        bush(top,p,.45+rnd()*.62,rnd,11)
        vine(top,p,p.clone().add(new V(.1,-.64,.1)),.16,rnd)
      }
      for(let i=0;i<5;i++){
        const a=-.9-i*.15,p=polar(a,r*1.09,.41-i*.065)
        const fungus=kind===3?lights:base
        fungus.ball(p,.12,.049,.127,kind===3?0x51ffeb:0xac6c34)
        fungus.ball(p.add(new V(0,.02,0)),.12,.038,.125,kind===3?0xcaffff:0xba6637)
      }
    }
    if(kind!==2){
      // Mossy brackets and clusters of young leaves catch the light below the canopy.
      const detail=seed(223+id)
      for(let i=0;i<5;i++){
        const a=1.48+i*1.27,y=2.36+detail()*1.47
        const p=polar(a,r*.96,y)
        p.add(this.center(y).setY(0))
        bush(top,p,.35+detail()*.48,detail,7)
        for(let j=0;j<5;j++){
          const q=p.clone().add(polar(a+j*.29,.09,.06-j*.052))
          top.ball(q,.11,.044,.097,tint(0x799844,.59+detail()*.52),j,true)
        }
      }
      for(let i=0;i<31;i++){
        const a=i*2.4,y=h*(.72+.28*detail())
        const p=this.center(y).add(polar(a,1.8+detail()*.83))
        for(let j=-2;j<=2;j++){
          leaf(top,p,a+.6*j,.46+detail()*.76,-.53,.39,.21,tint(info.crown,.61+detail()),3)
        }
      }
    }
    if(kind===3){
      for(let i=0;i<15;i++){
        const a=i*2.4,y=1.9+rnd()*3,p=polar(a,r*1.02,y)
        lights.rod(p,p.clone().add(polar(a,.18,.38)),.096,.001,0x27e3ff,4,0xc3ffe7)
      }
      const m=lights.mesh(unlit,false)
      m.position.y=-joint
      this.body.add(m)
    }
    this.wood=base.mesh(surfaceMaterial('bark'))
    Batch.soften(this.wood.geometry,0,baseCount)
    this.root.add(this.wood,groundLeaves.mesh(surfaceMaterial('leaf'),false))
    this.stem=stem.mesh(surfaceMaterial('bark'))
    Batch.soften(this.stem.geometry,0,trunkCount)
    this.stem.position.y=-joint
    this.body.add(this.stem)
    const crown=this.crown=top.mesh(surfaceMaterial('leaf'))
    crown.position.y=-joint
    this.sprays=canopy.mesh(surfaceMaterial('spray'))
    this.sprays.position.y=-joint
    this.body.add(crown)
    if(kind!==2)this.body.add(this.sprays)
    this.band=new T.Mesh(this.notch(),surfaceMaterial('bark'))
    this.band.castShadow=this.band.receiveShadow=true
    this.band.position.y=-joint
    this.body.add(this.band)
    if(kind!==2&&kind!==3)this.original=[this.wood,this.crown,this.stem,this.sprays].map(m=>m.geometry.getAttribute('color').clone() as T.BufferAttribute)
    if(this.gold)this.gild()
  }
  private gild(){
    // Swap only the vertex tints. Regrowth keeps the original geometry and shaders.
    ;[this.wood,this.crown,this.stem,this.sprays].forEach((mesh,index)=>{
      const source=this.original[index]
      const attr=mesh.geometry.getAttribute('color') as T.BufferAttribute
      if(this.gold){
        const c=new T.Color()
        for(let i=0;i<attr.count;i++){
          c.fromBufferAttribute(source,i)
          const leaf=c.g>c.r
          const brightness=leaf?c.g:c.r
          c.set(leaf?0xf2c258:0xd99742).multiplyScalar(.28+brightness*1.61)
          if(!leaf)c.g*=.68+brightness
          attr.setXYZ(i,c.r,c.g,c.b)
        }
      }else attr.copyArray(source.array)
      attr.needsUpdate=true
    })
  }
  // Aim.pick follows exactly the same bent centre line as the rendered trunk.
  get spine(){
    return Array.from({length:11},(_,i)=>{
      const y=T.MathUtils.lerp(CUT+.42,this.h,i/10)
      const c=this.center(y)
      return {x:c.x,y,z:c.z,r:1-.58*(i/10)**1.32}
    })
  }
  private center(y:number){
    const t=Math.max(0,(y-CUT-.42)/(this.h-CUT-.42))
    return new V(this.lean*t*t+this.r*.32*sin(t*6.2),y,this.r*.26*sin(t*8.6)*t)
  }
  private vertex(i:number,y:number,f=1){
    return this.center(y).add(polar(i*TAU/sides,this.radii[i%sides]*f))
  }
  private wrap(g:Batch,i:number,y:number,Y:number){
    const width=Math.max(1,Math.round(this.r*TAU*.61))/.61
    g.uv(width*i/sides,y,width*(i+1)/sides,Y)
  }
  private section(g:Batch,y:number,Y:number,f:number,F:number){
    for(let i=0;i<sides;i++){
      const a=this.vertex(i,y,f),b=this.vertex(i+1,y,f)
      const c=this.vertex(i+1,Y,F),d=this.vertex(i,Y,F)
      const bark=this.colors[i]
      const moss=(h:number)=>bark.clone().lerp(tint(0x575f32),.77*(1-T.MathUtils.smoothstep(h,.05,.68+.11*sin(i*2))))
      g.quad(a,b,c,d,moss(y),moss(Y))
      this.wrap(g,i,y,Y)
    }
  }
  private notch(){
    const g=new Batch(), d=1-this.hp/this.info.hp
    const ring=(i:number,j:number)=>{
      const a=i*TAU/sides
      const opening=Math.max(0,1-(1-cos(a-this.face))/(.54+1.36*d))
      const depth=opening*d
      const widths=[-.42,-.055-.31*depth,-.036-.24*depth,0,.042+.24*depth,.065+.31*depth,.42]
      const v=this.vertex(i,CUT+widths[j])
      if(j===3)v.add(polar(this.face,-depth*this.r*1.54))
      else if(j===2||j===4)v.add(polar(this.face,-depth*this.r*.23))
      return {v,depth}
    }
    for(let i=0;i<sides;i++){
      const col=this.gold?tint(0xd99742,.87+.09*sin(i*7)):this.colors[i]
      for(let j=0;j<6;j++){
        const a=ring(i,j),b=ring(i+1,j)
        const exposed=a.depth+b.depth>0 && j!==0 && j!==5
        const core=[0,0xffb052,0xffdb86,0xc46930,0xffae58][j]
        const c=ring(i+1,j+1).v,e=ring(i,j+1).v
        g.quad(a.v,b.v,c,e,exposed?core:col)
        this.wrap(g,i,a.v.y,e.y)
      }
    }
    const geometry=g.geometry(true)
    return d?geometry:Batch.soften(geometry)
  }
  damage(amount:number,from:Vec,critical=false){
    this.direction.subVectors(this.pos,from).setY(0).normalize()
    this.face=Math.atan2(-this.direction.x,-this.direction.z)
    this.hp=Math.max(0,this.hp-amount)
    if(this.spot===undefined||critical){
      this.pulse=.12
      this.spot=(Math.random()<.5?-1:1)*(.17+Math.random()*.32)
    }
    this.hit=.21
    this.rebuild()
    if(!this.hp){
      this.state='falling';this.timer=0
      this.axis.set(this.direction.z,0,-this.direction.x)
      this.rest=PI*.5+Math.atan2(joint-this.r*.76,this.h-joint)
    }
  }
  private rebuild(){
    this.band.geometry.dispose()
    this.band.geometry=this.notch()
  }
  tick(dt:number,player:Vec,grove?:Tree[]){
    this.timer+=dt
    if(this.state==='alive'){
      this.hit=Math.max(this.hit-dt,0)
      this.body.rotation.set(-this.direction.z*.025*sin(this.hit*30)*this.hit/.21,0,this.direction.x*.025*sin(this.hit*30)*this.hit/.21)
    }else if(this.state==='falling'){
      const f=Math.min(1,this.timer/(.69+this.h*.043))
      const tilt=.09*f+.91*f**2.45+.013*sin(f*PI*6)*(1-f)
      this.body.quaternion.setFromAxisAngle(this.axis,tilt*this.rest)
      if(f===1){
        this.state='stump';this.timer=0
        return true
      }
    }else if(this.state==='stump'){
      if(this.body.visible){
        const bounce=.145*Math.abs(sin(this.timer*14))*Math.exp(-this.timer*5.6)
        this.body.quaternion.setFromAxisAngle(this.axis,this.rest-bounce)
        this.body.scale.setScalar(1-T.MathUtils.smoothstep(this.timer,.19,.47))
        this.body.visible=this.timer<.47
      }
      // Reserve full clearance before sprouting, even while the player is in camp.
      if(this.timer>10&&player.distanceToSquared(this.pos)>(this.r+.94)**2){
        this.state='growing';this.timer=0
        // Preserve a normal specimen of each kind and bring gold back if the last one fell.
        const other=grove?.some(t=>t!==this&&t.kind===this.kind&&!t.gold)
        const scarce=grove&&!grove.some(t=>t!==this&&t.gold&&(t.state==='alive'||t.state==='growing'))
        const rare=this.original.length>0&&other!==false&&(scarce||Math.random()<.19)
        if(this.gold!==rare){this.gold=rare;this.gild()}
        this.pulse=0
        this.spot=undefined
        this.hit=0
        this.hp=this.info.hp
        this.rebuild()
        this.body.rotation.set(0,0,0)
        this.body.visible=true
      }
    }else{
      const t=Math.min(1,this.timer/2.2)
      this.body.scale.setScalar(t*t*(3-2*t)+.065*sin(t*PI*3)*t)
      if(t===1)this.state='alive'
    }
    return false
  }
}
