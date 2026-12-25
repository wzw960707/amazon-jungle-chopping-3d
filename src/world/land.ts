import * as T from 'three'
import { Batch, V, polar, seed, tint, TAU, sin, shade, type Vec } from './geo'
import { blooms, bush, calathea, fern, palm, vine } from './plants'
import { Tree } from './tree'
import { surfaceMaterial } from './materials'

export function bank(z:number){return -4.26+sin(z*.49)*.66 + Math.max(0,z*.44)}
const path=(x:number,z:number)=>Math.min(Math.abs(x-1.9*sin(-z*.62)),Math.hypot(x,z)*.47,Math.hypot(x*.24,z-1.02))
function ground(scene:T.Scene){
  const rnd=seed(87)
  const g=new Batch()
  const color=(p:Vec)=>{
    const f=T.MathUtils.smoothstep(path(p.x,p.z)+rnd()*.49,.42,2.3)
    return tint(0xe5a658).lerp(tint(0x70ae3e),f).multiplyScalar(.8+rnd()*.31)
  }
  const row=(j:number)=>Array.from({length:42},(_,i)=>{
    const z=j*.65+(rnd()-.5)*.26
    const p=new V(bank(z)+i*.66+(i>0?(rnd()-.5)*.35:0),i===0?-.2:0,z)
    return {p,c:color(p)}
  })
  let prev=row(-43)
  for(let j=-42;j<33;j++){
    const next=row(j)
    for(let i=0;i<41;i++){
      const a=prev[i],b=prev[i+1],c=next[i+1],d=next[i]
      g.tri(a.p,d.p,b.p,a.c,d.c,b.c)
      g.tri(d.p,c.p,b.p,d.c,c.c,b.c)
    }
    prev=next
  }
  for(let i=0;i<2000;i++){
    const p=new V(rnd()*19-4,0.005,rnd()*26-15)
    if(p.x<bank(p.z)+.65)continue
    const a=rnd()*TAU,l=.03+rnd()**3*.21
    const c=path(p.x,p.z)<1.6?0xb56b28:0x549420
    const col=tint(i%3===1?0xffcb60:c,.8+rnd()*.4)
    g.tri(p,p.clone().add(polar(a,l)),p.clone().add(polar(a+2,l*.49)),col)
    if(i%6===0)g.ball(p,l*.54,l*.27,l*.42,tint(0x98866d,.67+rnd()*.6),a,true)
  }
  scene.add(g.mesh(surfaceMaterial('earth'),false))
}
export function land(scene:T.Scene){
  ground(scene)
  const rnd=seed(394)
  const layout=[
    [0,0,0,1],[2,3.1,-1.45,1],[1,-3.56,-3.24,.81],[0,2.6,-6.6,.83],
    [3,6.1,-4.5,1],[2,-1.95,-8.21,1],[4,6.65,1.65,1],
    [0,3.88,5.8,.94],[2,-1.4,6.9,.98],[1,1.45,10,.92],[3,6.86,9.4,1],
    [2,9.7,5,.88],[0,10.47,-1,1.05],[1,10,-8,.9],
    [4,1,-11,.89],[0,6.66,-10,.96],[2,4.4,-14,.86],[3,-2,-14.3,.98]
  ]
  // One enchanted tree within the first few stops, another deeper in the forest.
  const rare=[Math.random()<.5?2:3, [6,7,12,13,14,15][Math.floor(Math.random()*6)]]
  const trees=layout.map(([kind,x,z,size],i)=>new Tree(kind,x,z,size,i,rare.includes(i)))
  trees.forEach(t=>scene.add(t.root))
  const rocks=new Batch(), grasses=new Batch(), plants=new Batch(), forest=new Batch(), distant=new Batch()
  function stone(p:Vec,s:number){
    const col=tint(rnd()>.5?0x67716a:0x646569,.6+rnd()*.64)
    const h=s*(.36+.47*rnd()),a=rnd()*TAU
    rocks.ball(p,s,h,s*.84,col,a)
    if(s>.4){
      rocks.ball(p.clone().add(new V(0,h*.52,0)),s*.84,h*.61,s*.78,tint(0x80ae23,.52+rnd()*.5),a)
      if(p.x>bank(p.z))shade(scene,p,s*3,s*2.6)
    }
  }
  for(let i=0;i<48;i++){
    const z=rnd()*26-15
    stone(new V(bank(z)-rnd()*.42,0,z),.12+rnd()**2*.55)
    stone(new V(-8.4-rnd()*1.65,-.26,z),.76+rnd()*1.58)
  }
  for(let i=0;i<46;i++){
    const p=new V(rnd()*17-3.1,0,rnd()*23-13)
    if(path(p.x,p.z)>2.36 && trees.every(t=>t.pos.distanceTo(p)>2))stone(p,.26+rnd()*.97)
  }
  for(let i=0;i<4100;i++){
    const z=rnd()*29-16,x=rnd()*23-9
    if(x<bank(z)+.2 && x>-8.6)continue
    const d=path(x,z)
    if(d<1.35+rnd()*.63 && rnd()>.035)continue
    const p=new V(x,0,z),s=(.068+rnd()**2*.37)*Math.min(1,d/2)
    const c=tint([0x87c121,0x4caa21,0x9dc92c,0x62ad23,0xc0d632][i%5],.62+rnd()*.54)
    for(let j=0;j<9;j++){
      const m=p.clone().add(polar(rnd()*TAU,rnd()*.21)),a=j*2.4,h=s*(.6+rnd()*.72)
      grasses.tri(m,m.clone().add(polar(a,.036+h*.15)),m.clone().add(polar(a+1.5,h*.62,h)),tint(c,.42),tint(c,.49),tint(c,1.27))
    }
  }
  function cluster(p:Vec,s:number,flowers=false,fronds=false){
    if(fronds)fern(plants,p,s,rnd)
    else bush(plants,p,s,rnd,11)
    if(flowers)blooms(plants,p,s*1.18,rnd)
    if(p.length()<10)shade(scene,p,s*2.18,s*1.7)
  }
  for(let i=0;i<197;i++){
    const x=rnd()*24-10,z=rnd()*27-17
    if((x<bank(z)+.08 && x>-8.3)||path(x,z)<2.35 || (Math.abs(x)<4&&z>-2&&z<6))continue
    cluster(new V(x,0,z),.51+rnd()**2*1.41,i%4===0,i%5===0)
  }
  // Frame the clearing with a lower layer of ferns and flowering heliconias.
  for(const [x,z,s,f,k] of [
    [-2.05,1.68,1.12,1,0],[-1.45,1.91,.81,0,1],[-1.55,2.21,.83,0,0],
    [-2.92,.24,.77,0,1],[-1.29,-.17,.66,0,1],[-1.66,-.47,.59,1,0],
    [1.43,.02,.79,0,1],[2.11,.11,.99,1,0],[2.86,.84,1.13,0,0],
    [1.86,1.99,.86,0,1],[1.29,2.18,.69,0,0],[3.6,-3.32,1.07,1,0],
    [-3.39,-2.61,.85,1,0],[.13,-4.57,.8,1,0],[-1.3,-6,.97,0,1],
  ])cluster(new V(x,0,z),s,!!f,!!k)
  const leafRnd=seed(900)
  for(const [x,z,size] of [[-1.12,.79,.68],[1.18,.31,.75],[-1.78,1.31,.94],[2.02,1.68,1.12],
    [-3.17,-4.72,.84],[3.81,-3.44,1.17],[7,3,.92],[-.11,-6.48,1.1],[4.1,5.52,1.2]]){
    const p=new V(x,.016,z)
    calathea(plants,p,size,leafRnd)
    shade(scene,p,size*2.32,size*1.84)
    if(x<2)blooms(plants,p.clone().add(new V(.07,0,.08)),size*1.48,leafRnd)
  }
  // A second bank and taller, simplified trees give the forest depth.
  for(let i=0;i<220;i++){
    const a=i*2.4,r=14+rnd()*17
    const p=i<46 ? new V(-9-rnd()*12,-.6,15-rnd()*37):polar(a,r,-.7)
    if(p.x> -8 && p.x<12 && Math.abs(p.z)<15)continue
    const h=6+rnd()*13,rad=.23+rnd()**2*1.27
    const end=p.clone().add(new V(rnd()*2-1,h,0))
    distant.rod(p,end,rad,rad*.66,tint(0x634435,.35+rnd()*.55),7)
    for(let j=0;j<4;j++){
      const q=end.clone().add(polar(j*2.4,2.2,-rnd()*3))
      distant.rod(p.clone().lerp(end,.48),q,rad*.44,.16,0x614436,5)
      distant.ball(q,3.45,2.2,3.65,tint(0x458323,.46+rnd()*.51),j,true)
    }
    distant.ball(p,3,1+rnd()*3.2,3,tint(0x318236,.64+rnd()*.55),i,true)
  }
  for(const [x,z,h] of [[-9,-4,5.6],[-7.91,-11,6.2],[7,-7,6],[12,7,5],[.1,-18,7],[-9,5,6]]){
    const t=new V(x+1,h,z)
    forest.rod(new V(x,-1,z),t,.36,.2,0x744321,8)
    palm(forest,t,1.23,rnd)
  }
  for(const [x,z,y,xx,zz,yy,d] of [
    [-5,0,5.6,0,0,5.2,1.69],[-4,-2,6,0,0,6,1.2],[0,0,5,4,-.5,5.3,1.52],
    [2.9,-1,5,7,1,6,2],[3,-1,5,-3,-5,7,1.84],[-2,-4,6.1,-8,-1,7,2.32],
    [7,-4,5.9,2,-7,6.5,2.75],[4,6,6,-3,6,6,2.8]
  ]){
    vine(forest,new V(x,y,z),new V(xx,yy,zz),d,rnd)
    vine(forest,new V(x-.18,y+.16,z),new V(xx,yy+.2,zz-.17),d*.81,rnd,false)
    for(let i=0;i<4;i++){
      const p=new V(x,y,z).lerp(new V(xx,yy,zz),rnd())
      vine(forest,p,p.clone().add(new V(.04,-1-rnd()*2.54,.09)),0,rnd)
    }
  }
  for(let i=0;i<48;i++){
    const p=polar(i*2.4,rnd()*19,6+rnd()*2)
    if(p.x<1&&p.x>-9&&p.z>-9)continue
    forest.ball(p,2.7,1.87,2.82,tint(0x579b21,.56+rnd()*.62),i,true)
    bush(forest,p.clone().add(new V(0,-1.81,0)),1.57,rnd)
  }
  // Draw the distant canopy last, after opaque trunks have filled depth.
  scene.add(rocks.mesh(surfaceMaterial('rock')),forest.mesh(surfaceMaterial('leaf')))
  plants.tiles(scene,7,navigator.hardwareConcurrency>2,0,surfaceMaterial('leaf'))
  grasses.tiles(scene,8,false)
  distant.tiles(scene,9,false,3)
  return trees
}
