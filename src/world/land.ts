import * as T from 'three'
import { Batch, V, polar, seed, tint, TAU, sin, cos, shade, type Vec } from './geo'
import { blooms, bush, calathea, fern, leaf, palm, spray, vine } from './plants'
import { Tree } from './tree'
import { surfaceMaterial } from './materials'

import { bank } from './shore'
export { bank }
const path=(x:number,z:number)=>Math.min(Math.abs(x-1.9*sin(-z*.62)),Math.hypot(x,z)*.47,Math.hypot(x*.24,z-1.02))
function ground(scene:T.Scene){
  const rnd=seed(87)
  const g=new Batch(),litter=new Batch(),gravel=new Batch()
  // Closely spaced cross sections continue under the actual water plane.
  // The tops of the banks and the playable clearing stay at the old height.
  const row=(z:number)=>{
    const river=bank(z)
    const profile=[[-26,1.35],[-12,1.17],[-9,.12],[-8.6,-.11],[-8.1,-.45],
      [river-1.8,-.89],[river-.86,-.42],[river-.31,-.215],[river,-.124],[river+.29,-.042],[river+.6,0]]
    for(let i=1;i<46;i++)profile.push([river+.6+.72*i,0])
    return profile.map(([x,y])=>{
      const f=T.MathUtils.smoothstep(path(x,z)+rnd()*.58,.37,2.41)
      const base=tint(0xfff1dc).lerp(tint(0x94bb78),f).multiplyScalar(.84+rnd()*.35)
      const bump=(sin(x*2.7+z)+cos(z*3.3)+rnd()-.5)*.008
      return {p:new V(x,y+bump,z),c:base}
    })
  }
  let prev=row(-30)
  for(let j=-99;j<=80;j++){
    const next=row(j*.3)
    for(let i=0;i<next.length-1;i++){
      const a=prev[i],b=prev[i+1],c=next[i+1],d=next[i]
      g.tri(a.p,d.p,b.p,a.c,d.c,b.c)
      g.tri(d.p,c.p,b.p,d.c,c.c,b.c)
    }
    prev=next
  }
  for(let i=0;i<816;i++){
    const p=new V(rnd()*19-4,.017,rnd()*26-15)
    if(p.x<bank(p.z)+.65)continue
    const a=rnd()*TAU,l=.056+rnd()**2*.19
    const col=tint([0x8f562c,0xbb8638,0x66442a,0x887740][i%4],.8+rnd()*.46)
    leaf(litter,p,a,l,-.007,.012,l*.28,col,3)
    if(i%7===0)gravel.ball(p,l*.45,l*.17,l*.31,tint(0x897b68,.67+rnd()*.6),a,true)
  }
  for(let i=0;i<616;i++){
    const z=rnd()*28-15,d=rnd()*1.33-.62,r=.017+.091*rnd()**3
    const p=new V(bank(z)+d,Math.min(-.002,-.12+d*(d>0?.24:.31)),z)
    gravel.ball(p,r,r*.57,r*.87,tint(0x928578,.51+rnd()),rnd()*TAU,true)
  }
  const soil=g.mesh(surfaceMaterial('earth'),false)
  Batch.soften(soil.geometry)
  scene.add(soil,gravel.mesh(surfaceMaterial('rock'),false))
  litter.tiles(scene,7,false,0,surfaceMaterial('leaf'))
}

// Irregular, rounded boulders with moss concentrated on upward facing ledges.
const boulder=new T.IcosahedronGeometry(1,2).getAttribute('position')
export function mossRock(g:Batch,p:Vec,w:number,h:number,d:number,angle:number){
  const shape=(i:number)=>{
    const v=new V().fromBufferAttribute(boulder,i)
    const n=sin(6*v.x+4*v.y+angle)+cos(7*v.z+angle)+.47*sin(11*v.y-6*v.x)
    v.multiplyScalar(.96+.063*n)
    const moss=T.MathUtils.smoothstep(v.y+.21*n,.31,.83)
    const c=tint(0x76736a).lerp(tint(0x6d8737),moss).multiplyScalar(.8+.21*v.y+.083*n)
    v.set(w*(v.x+.13*v.y),h*v.y,d*v.z).add(p)
    return {v,c}
  }
  for(let i=0;i<boulder.count;i+=3){
    const a=shape(i),b=shape(i+1),c=shape(i+2)
    g.tri(a.v,b.v,c.v,a.c,b.c,c.c)
  }
}

export function land(scene:T.Scene,wind:{value:number},clock:{value:number}){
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
  const rocks=new Batch(), grasses=new Batch(), plants=new Batch(), forest=new Batch(), distant=new Batch(),crowns=new Batch(),logs=new Batch()
  function stone(p:Vec,s:number){
    const col=tint(rnd()>.5?0x67716a:0x646569,.6+rnd()*.64)
    const h=s*(.36+.47*rnd()),a=rnd()*TAU
    if(s<=.28)rocks.ball(p,s,h,s*.84,col,a)
    else{
      mossRock(rocks,p,s,h,s*.86,a)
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
    const c=tint([0x8fa13a,0x59843c,0x90a94c,0x61983c,0xb2bc56][i%5],.62+rnd()*.54)
    for(let j=0;j<9;j++){
      const m=p.clone().add(polar(rnd()*TAU,rnd()*.21)),a=j*2.4,h=s*(.6+rnd()*.72)
      const side=polar(a,.009+h*.048),knee=m.clone().add(polar(a+1.5,h*.17,h*.58))
      grasses.quad(m,m.clone().add(side),knee.clone().addScaledVector(side,.67),knee,tint(c,.28),c)
      grasses.tri(knee,knee.clone().addScaledVector(side,.67),m.clone().add(polar(a+1.5,h*.61,h)),c,c,tint(c,1.36))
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
  // Splintered logs with moss growing over the top and individual fernlets.
  for(const [x,z,a,l,r] of [[-2.39,-.76,3.53,1.68,.19],[3.28,.28,.68,2.39,.24],
    [-8.94,-2.1,2.96,3.64,.32],[5.12,-8.18,1.1,2.81,.29],[7.63,5.13,2.72,2.07,.24]]){
    const p=new V(x,r*.7,z),end=p.clone().add(polar(a,l,.075))
    logs.rod(p,end,r,r*.94,0x76553d,16,0x59402b)
    for(let j=0;j<46;j++){
      const t=rnd(),b=p.clone().lerp(end,t).add(polar(a+1.57,(rnd()-.5)*r*.91,r*.88))
      rocks.ball(b,.082,.04+rnd()*.042,.091,tint(0x717d38,.55+rnd()*.66),j,true)
      if(j%9===0)bush(plants,b,.16+rnd()*.24,rnd,7)
    }
    for(let j=0;j<6;j++){
      const b=p.clone().add(polar(a+1.57,(rnd()-.5)*r,rnd()*r*.68))
      logs.rod(b,b.clone().add(polar(a,-rnd()*.18,.05)),.048,.007,0xb1824f,5)
    }
    const shadow=shade(scene,p.lerp(end,.5),r*4,l*1.69)
    shadow.rotation.y=a
  }
  // A second bank and taller, simplified trees give the forest depth.
  for(let i=0;i<220;i++){
    const a=i*2.4,r=14+rnd()*17
    const p=i<46 ? new V(-9-rnd()*12,-.6,15-rnd()*37):polar(a,r,-.7)
    if(p.x> -8 && p.x<12 && Math.abs(p.z)<15)continue
    const h=6+rnd()*13,rad=.18+rnd()**2*.68
    const end=p.clone().add(new V(rnd()*2-1,h,0))
    distant.rod(p,end,rad,rad*.66,tint(0x634435,.35+rnd()*.55),7)
    for(let j=0;j<4;j++){
      const q=end.clone().add(polar(j*2.4,2.2,-rnd()*3))
      distant.rod(p.clone().lerp(end,.48),q,rad*.44,.16,0x614436,5)
      for(let k=0;k<3;k++)spray(crowns,q,i+k*2.4,3.66,rnd()*4.2-1.7,2.15,
        tint(0x648839,.57+rnd()*.62),rnd()*2.6-1.3)
    }
    for(let k=0;k<5;k++)spray(crowns,p,k*2.4,1.8,1+rnd()*3.6,1.69,
      tint(0x407f3c,.51+rnd()*.52),rnd()-.5)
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
    for(let k=0;k<11;k++)spray(crowns,p,k*2.4,3.14,rnd()*2.8-1.6,1.77,tint(0x658638,.6+rnd()*.68),rnd()*2-1)
    bush(forest,p.clone().add(new V(0,-1.81,0)),1.57,rnd)
  }
  // Draw the distant canopy last, after opaque trunks have filled depth.
  const stones=rocks.mesh(surfaceMaterial('rock'))
  Batch.soften(stones.geometry)
  scene.add(stones,logs.mesh(surfaceMaterial('bark')),forest.mesh(surfaceMaterial('leaf')))
  plants.tiles(scene,7,navigator.hardwareConcurrency>2,0,surfaceMaterial('leaf'))
  const grass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  grass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{wind,clock})
    s.vertexShader='uniform float wind,clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wave=sin(clock*3.-position.z*1.72-position.x*.85);
      transformed.xz+=vec2(1.,.42)*max(0.,position.y)*wind*(.5+.41*wave+.19*sin(clock*5.+position.x*3.));
    `)
  }
  grasses.tiles(scene,8,false,0,grass)
  crowns.tiles(scene,11,false,4,surfaceMaterial('spray'))
  distant.tiles(scene,9,false,3)
  return trees
}
