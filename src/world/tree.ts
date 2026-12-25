import * as T from 'three'
import { CUT,species,golden } from '../game/data'
import { Batch, V, polar, seed, tint, TAU, PI, sin, cos, shade, unlit, type Vec } from './geo'
import { bush, leaf, palm, vine } from './plants'
import { surfaceMaterial } from './materials'

const joint=CUT-.42, sides=14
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
    const base=new Batch(),stem=new Batch(),top=new Batch(),lights=new Batch()
    for(let i=0;i<sides;i++){
      this.radii.push(this.r*(.96+rnd()*.1))
      this.colors.push(tint(info.bark,.75+rnd()*.73))
    }
    const h=this.h,r=this.r
    this.section(base,-.1,joint,1.27,1,0,0,true)
    const lean=this.lean=(rnd()-.5)*r*2.3
    this.section(stem,CUT+.42,h*.52,1,.91,0,lean*.18)
    this.section(stem,h*.52,h*.99,.91,.6,lean*.18,lean)
    base.rod(new V(0,joint-.05,0),new V(0,joint,0),r*.94,r*.94,0xce7b3a,14)
    for(let i=0;i<5;i++){
      base.rod(new V(0,joint+i*.001,0),new V(0,joint+.001+i*.001,0),r*(.86-i*.17),r*(.86-i*.17),i%2?0xe3994b:0xffcc75,14)
    }
    for(let i=0;i<9;i++){
      const angle=i*TAU/9, length=(kind===2?1.7:2.1+rnd()*1.05)*r
      const w=.22+rnd()*.2
      const tip=polar(angle+.1,length,-.03),mid=polar(angle,length*.62,.23+rnd()*.2)
      const apex=polar(angle,r*.89,.66+rnd()*.23)
      const wood=tint(info.bark,.78+rnd()*.25)
      for(const s of [-1,1]){
        const m=polar(angle+s*w*.52,length*.72,-.045),q=polar(angle+s*w,r,-.04)
        base.tri(apex,q,mid,wood,tint(wood,.38),wood)
        base.tri(q,m,mid,tint(wood,.45),tint(wood,.54),wood)
        base.tri(m,mid,tip,tint(wood,.45),wood,tint(wood,.48))
      }
      if(i>0 && i%3!==0)bush(base,polar(angle,r*1.42,.08),.26+rnd()*.26,rnd,7)
    }
    const tip=new V(lean,h,0)
    if(kind===2){
      palm(top,tip,size,rnd)
      for(let i=0;i<19;i++){
        const y=1.8+i*(h-1.9)/19
        const m=new V(lean*(y/h)**2,y,0),s=r*(1.24-y/h*.5)
        top.rod(m,m.clone().add(new V(0,.081,0)),s,s*.94,0x653a25,10)
      }
    } else {
      for(let i=0;i<7;i++){
        const a=i*2.4, b=tip.clone().add(polar(a,(1.1+rnd()*1.55)*size,(rnd()-.7)*h*.29))
        const start=new V(lean*.3,h*(.51+rnd()*.16),0)
        const m=start.clone().lerp(b,.62).add(polar(a,r,-.4))
        top.rod(start,m,r*.5,r*.26,info.bark)
        top.rod(m,b,r*.26,.1,info.bark)
        for(let j=0;j<4;j++){
          const p=b.clone().add(polar(j*2.4,rnd()*1.32,rnd()*1.48))
          const f=(1.06+rnd()*.95)*size
          top.ball(p,f,.67*f,f,tint(info.crown,.55+rnd()*.55),a,true)
        }
        if(i%3===0)vine(top,m,b.clone().add(new V(.26,-1.3,0)),1+rnd()*1.52,rnd)
      }
      top.ball(tip.add(new V(0,.98,0)),2.5*size,1.28*size,2.4*size,info.crown,0,true)
      // Lianas cling to the trunk, leaving the striking area visible.
      for(let j=0;j<2;j++){
        let p=polar(.98+j*PI,r*1.05,1.8)
        for(let i=1;i<=29;i++){
          const a=1+j*PI-i*.155+.18*sin(i*.37)
          const q=polar(a,r*(1.066-i*.005),1.8+i*.16)
          q.x+=lean*.18*i/22
          top.rod(p,q,r*.045,r*.052,0x435113,5,0x617621,false)
          if(rnd()>.22)leaf(top,q,a+sin(i*PI/2),.13+rnd()*.2,-.24,.13,.06+rnd()*.072,tint(0x78bf25,.5+rnd()*.86),4)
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
        fungus.ball(p,.12,.049,.127,kind===3?0x51ffeb:0xffb543)
        fungus.ball(p.add(new V(0,.02,0)),.12,.038,.125,kind===3?0xcaffff:0xff7122)
      }
    }
    if(kind!==2){
      // Mossy brackets and clusters of young leaves catch the light below the canopy.
      const detail=seed(223+id)
      for(let i=0;i<5;i++){
        const a=1.48+i*1.27,y=2.36+detail()*1.47
        const p=polar(a,r*.96,y)
        p.x+=lean*.12
        bush(top,p,.35+detail()*.48,detail,7)
        for(let j=0;j<5;j++){
          const q=p.clone().add(polar(a+j*.29,.09,.06-j*.052))
          top.ball(q,.11,.044,.097,tint(0x96bf37,.59+detail()*.52),j,true)
        }
      }
      for(let i=0;i<31;i++){
        const a=i*2.4,y=h*(.72+.28*detail())
        const p=new V(lean*.8,y,0).add(polar(a,1.8+detail()*.83))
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
    this.root.add(this.wood)
    this.stem=stem.mesh(surfaceMaterial('bark'))
    this.stem.position.y=-joint
    this.body.add(this.stem)
    const crown=this.crown=top.mesh(surfaceMaterial('leaf'))
    crown.position.y=-joint
    this.body.add(crown)
    this.band=new T.Mesh(this.notch(),surfaceMaterial('bark'))
    this.band.castShadow=this.band.receiveShadow=true
    this.band.position.y=-joint
    this.body.add(this.band)
    if(kind!==2&&kind!==3)this.original=[this.wood,this.crown,this.stem].map(m=>m.geometry.getAttribute('color').clone() as T.BufferAttribute)
    if(this.gold)this.gild()
  }
  private gild(){
    // Swap only the vertex tints. Regrowth keeps the original geometry and shaders.
    ;[this.wood,this.crown,this.stem].forEach((mesh,index)=>{
      const source=this.original[index]
      const attr=mesh.geometry.getAttribute('color') as T.BufferAttribute
      if(this.gold){
        const c=new T.Color()
        for(let i=0;i<attr.count;i++){
          c.fromBufferAttribute(source,i)
          const leaf=c.g>c.r
          const brightness=leaf?c.g:c.r
          c.set(leaf?0xffc314:0xff9817).multiplyScalar(.38+brightness*2.7)
          if(!leaf)c.g*=.68+brightness
          attr.setXYZ(i,c.r,c.g,c.b)
        }
      }else attr.copyArray(source.array)
      attr.needsUpdate=true
    })
  }
  private vertex(i:number,y:number,f=1,offset=0){
    const v=polar(i*TAU/sides,this.radii[i%sides]*f,y)
    v.x+=offset
    return v
  }
  private section(g:Batch,y:number,Y:number,f:number,F:number,x:number,X:number,base=false){
    const rnd=this.rnd
    for(let i=0;i<sides;i++){
      const a=this.vertex(i,y,f,x),b=this.vertex(i+1,y,f,x)
      const c=this.vertex(i+1,Y,F,X),d=this.vertex(i,Y,F,X)
      const col=this.colors[i]
      g.quad(a,b,c,d,base?tint(col,.35):tint(col,.93),tint(col,1.05))
      // Each ridge has a tapered end, a lit bevel and a dark fissure.
      const furrow=(u:number,v:number,depth:number)=>{
        const bend=.064*sin(v*6+i*1.45)+.026*sin(v*14+i*3)
        return a.clone().lerp(b,u+bend).lerp(d.clone().lerp(c,u+bend),v)
          .add(polar((i+.5)*TAU/sides,depth))
      }
      for(let k=0;k<3;k++){
        const u=.15+k*.33+.043*sin(i*8+k)
        const start=.09+.14*sin(i+k)**2,end=.82+.15*cos(i*4.3+k)**2
        const width=.045+.061*cos(i*k+1)**2
        const dark=tint(col,.47),ridge=tint(col,1.36)
        let last:Vec[]=[]
        for(let j=0;j<=4;j++){
          const f=j*.25,v=start+(end-start)*f,w=width*sin(PI*f)
          const row=[furrow(u-w,v,.004),furrow(u,v,.009+w*.14),furrow(u+w*.61,v,.004)]
          if(j){
            g.quad(last[0],last[1],row[1],row[0],ridge)
            g.quad(last[1],last[2],row[2],row[1],dark)
          }
          last=row
        }
      }
      const point=(t:number,h:number)=>a.clone().lerp(b,t).lerp(d.clone().lerp(c,t),h).add(polar((i+.5)*TAU/sides,.006))
      for(let j=0;j<8;j++){
        const u=rnd()*.88+.03,v=rnd()*.77,w=.02+rnd()*.076,l=.05+rnd()*.18
        const color=tint(col,j%3===0?1.32:.43+rnd()*.35)
        g.quad(point(u,v),point(u+w,v+l*.18),point(u+w*.8,v+l),point(u+.02,v+l*.89),color)
        if(base&&j<3&&i%3!==0){
          const x=point(u,.17+j*.056+.11*sin(i))
          g.ball(x,.074,.062,.077,tint(0x77a436,.63+.28*j),i,true)
        }
      }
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
      const col=this.gold?tint(0xff8d11,.74+.28*sin(i*7)):this.colors[i]
      for(let j=0;j<6;j++){
        const a=ring(i,j),b=ring(i+1,j)
        const exposed=a.depth+b.depth>0 && j!==0 && j!==5
        const core=[0,0xffb052,0xffdb86,0xc46930,0xffae58][j]
        g.quad(a.v,b.v,ring(i+1,j+1).v,ring(i,j+1).v,exposed?core:col)
      }
      const stripe=(f:number,y:number)=>this.vertex(i,y).lerp(this.vertex(i+1,y),f).add(polar((i+.5)*TAU/sides,.004))
      const edge=joint+.29+.1*sin(i*37)
      const t=.32+sin(i*7)*.19
      if(!d||ring(i,0).depth+ring(i+1,0).depth===0){
        g.tri(stripe(t,edge-.26),stripe(t+.084,edge-.21),stripe(t+.06,edge+.25),tint(col,.61))
        // Bark splits taper to a point on both ends.
        const m=.46+.24*sin(i*2.8)
        g.quad(stripe(m,joint+.02),stripe(m+.055,joint+.14),stripe(m+.027,CUT+.23),stripe(m-.029,CUT+.08),tint(col,.64))
        g.tri(stripe(.79,edge+.04),stripe(.85,CUT+.41),stripe(.69,CUT+.37),tint(col,1.29))
        const n=.18+.57*cos(i*13)**2
        g.quad(stripe(n,CUT-.06),stripe(n+.05,CUT+.09),stripe(n+.09,CUT+.41),stripe(n+.032,CUT+.28),tint(col,.47))
        g.tri(stripe(n,CUT-.06),stripe(n+.031,CUT+.26),stripe(n-.025,CUT+.14),tint(col,1.4))
      }
    }
    return g.geometry(true)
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
  tick(dt:number,player:Vec){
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
        const rare=this.original.length>0&&Math.random()<.19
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
