import {Batch, V, polar, tint, TAU, PI, sin, cos, type Vec, type Tint} from './geo'

type Random=()=>number
const greens=[0x598442,0x8ca648,0x277748,0x668f42,0x489444,0x236745,0x39815b]
export function leaf(g:Batch,p:Vec,a:number,l:number,rise:number,arc:number,w:number,col:Tint,sections=5,split=false){
  const d=polar(a,l,rise),side=polar(a+PI/2,w), line=(t:number)=>p.clone().addScaledVector(d,t).add(new V(0,4*arc*t*(1-t),0))
  for(let j=0;j<sections;j++){
    const t=j/sections,u=(j+1)/sections,m=line(t),n=line(u)
    for(const s of [-1,1]){
      const edge=(v:number,cut:number)=>{
        const b=Math.pow(Math.max(0,sin(v*PI)),.72)
        return line(v+cut*b).addScaledVector(side,s*b).add(new V(0,-w*b*(split?.55:.32),0))
      }
      const x=edge(t,split?.065:0),y=edge(u,split?.033:0)
      const c=s===1?1:.94
      const low=tint(col,c*(.34+.9*t)),high=tint(col,c*(.34+.9*u))
      g.quad(m,x,y,n,low,high)
      g.uv(.5,t,.5+.5*s,u)
    }
  }
}
// A spray is a textured branch, curved at its midrib. Different inclinations
// preserve open sky between the leaves from below and from across the river.
export function spray(g:Batch,p:Vec,a:number,length:number,rise:number,width:number,color:Tint,roll:number){
  const right=polar(a+PI/2,width*cos(roll),width*sin(roll))
  const end=p.clone().add(polar(a,length,rise))
  const mid=p.clone().lerp(end,.51)
  mid.y+=length*.13
  for(let i=0;i<2;i++){
    const m=i?mid:p,n=i?end:mid
    g.quad(m.clone().sub(right),m.clone().add(right),n.clone().add(right),n.clone().sub(right),
      tint(color,i?.88:.57),tint(color,i?1.23:.88))
    g.uv(0,i*.5,1,i*.5+.5)
  }
}

export function bush(g:Batch,p:Vec,size:number,rnd:Random,n=9){
  const angle=rnd()*TAU,base=greens[Math.floor(rnd()*greens.length)]
  for(let i=0;i<n;i++){
    const h=i/n,l=size*(.66+rnd()*.5)
    const color=tint(base,.6+rnd()*.65).lerp(tint(0xb5de32),h*.23)
    leaf(g,p,angle+i*2.4,l*(1-h*.72),l*(h+.08),l*(.21+rnd()*.23),l*(.1+.09*rnd()),color,5,l>1.18)
  }
}
export function fern(g:Batch,p:Vec,size:number,rnd:Random){
  const n=7
  for(let k=0;k<n;k++){
    const a=k*TAU/n+rnd()*.4, l=size*(.6+.48*rnd()),h=rnd()*.53
    const curve=(t:number)=>p.clone().add(polar(a,l*t,l*t*(1.6-t*1.55+h)))
    const green=tint(k%2?0x8eae3e:0x559738,.55+rnd()*.74)
    for(let i=0;i<10;i++){
      const t=i/10, m=curve(t),end=curve(t+.1)
      const col=tint(green,.42+t*.85)
      g.quad(m,m.clone().add(polar(a+PI/2,.015)),end.clone().add(polar(a+PI/2,.011)),end,0xa8d93c)
      if(i<2)continue
      for(const s of [-1,1]){
        const w=l*(1.15-t)*.27
        leaf(g,m,a+s*(.97+.09*sin(k+i)),w,.013,.047*l,w*.17,col,3)
      }
    }
  }
}
export function blooms(g:Batch,p:Vec,sz:number,rnd:Random){
  const a=rnd()*TAU
  const red=rnd()>.45
  for(let i=0;i<3;i++){
    const s=(.42+rnd()*.48)*sz,b=i*2.4+a
    const q=p.clone().add(polar(b,s*.5,s))
    g.rod(p,q,.012,.008,0x5d941e,4)
    for(let j=0;j<5;j++){
      const angle=b+j*PI,m=q.clone().add(new V(0,-j*.068*sz,0))
      const end=m.clone().add(polar(angle,sz*(.09+j*.02),sz*.13))
      const c=red?0xff4114:0xff2466
      g.rod(m,end,.056*sz,.009,red?0xda1904:0xd10b46,5,c)
      g.rod(end,end.clone().add(polar(angle,.044*sz,sz*.05)),.019*sz,0,0xffc524,4)
    }
  }
}
export function vine(g:Batch,start:Vec,end:Vec,dip:number,rnd:Random,leaves=true){
  const n=Math.ceil((start.distanceTo(end)+dip*2)*4)+2
  let m=start
  for(let i=1;i<=n;i++){
    const t=i/n,p=start.clone().lerp(end,t)
    p.y-=sin(t*PI)*dip
    p.x+=.08*sin(t*9)
    g.rod(m,p,.021,.024,0x42551b,4,0x456424,false)
    if(leaves && rnd()>.28)leaf(g,p,i*2.4,.15+rnd()*.15,-.22,.07,.084,tint(0x80a944,.47+rnd()*.7),3)
    m=p
  }
}
export function palm(g:Batch,p:Vec,r:number,rnd:Random){
  for(let k=0;k<15;k++){
    const a=2.4*k,l=r*(2.2+rnd()*1.35),h=l*(k/14*1.25-.66)
    const curve=(t:number)=>p.clone().add(polar(a,l*t*(1-k/38),h*t+l*1.36*t*(1-t)))
    const c=tint(k<5?0x3e7538:0x7da345,.7+rnd()*.55)
    for(let i=0;i<15;i++){
      const t=i/15,m=curve(t),q=curve((i+1)/15)
      g.rod(m,q,.044*r*(1-t),.044*r*(1-t-.06),0x8aab42,4,0x84a633,false)
      for(const s of [-1,1]){
        const w=.25*l*(.22+sin(PI*t)*.79)
        const tip=m.clone().add(polar(a+s*.86,w,-w*(.33+rnd()*.41)))
        const mid=q.clone().add(polar(a+s*1.3,w*.43,-w*.14))
        g.tri(m,mid,tip,c,c,tint(c,.57))
        g.tri(mid,q,tip,tint(c,.72))
      }
    }
  }
  for(let i=0;i<5;i++)g.ball(p.clone().add(polar(i*1.26,.23,-.16)),.16,.21,.16,0xa36121,0,true)
}
export function butterflyWing(){
  const g=new Batch(),o=new V(),v=new V(.066,0,.008)
  for(let i=0;i<6;i++){
    const edge=(j:number)=>new V(.104+.066*cos(j*PI/3),0,.078*sin(j*PI/3)-.025)
    const p=edge(i),q=edge(i+1)
    g.tri(o,p,q,0x18243b)
    g.tri(v,p.lerp(v,.22).setY(.002),q.lerp(v,.22).setY(.002),0x28eaff,0x0077ff,0x20bbff)
  }
  return g.geometry()
}

// Broad folded leaves with lateral veins and small splits along the edge.
export function calathea(g:Batch,p:Vec,scale:number,rnd:Random){
  const a=rnd()*TAU
  for(let j=0;j<8;j++){
    const b=a+j*2.4,h=scale*(.5+j*.07),l=scale*(.84-j*.065)
    const base=tint(j%3===0?0x96b647:0x2b8650,.58+.56*rnd())
    const mid=(u:number)=>p.clone().add(polar(b,u*l,u*h+u*(1-u)*h*1.13))
    const edge=(u:number,s:number)=>{
      const size=scale*.183*Math.max(0,sin(PI*u))**.75
      return mid(u).add(polar(b+PI/2,size*s,-.45*size))
    }
    for(let i=0;i<8;i++){
      const u=i/8,v=u+.125
      const m=mid(u),n=mid(v)
      for(const s of [-1,1]){
        const bright=(s===1?.94:.68)*(.45+u)
        g.quad(m,edge(Math.min(1,u*1.04),s),edge(v,s),n,tint(base,bright),tint(base,bright*1.26))
        g.uv(.5,u,.5+s*.5,v)
      }
      g.rod(m,n,scale*.011*(1-u),scale*.011*(1-v),0xc7d95b,3,0x9ab638,false)
    }
  }
}
