import * as T from 'three'
import { Batch,V,PI,TAU,cos,sin,glow,unlit,polar,type Vec } from './geo'
import type { World } from './world'
import { bank } from './land'
import type { Tree } from './tree'
import type { ForestAudio } from '../audio/forest'
import { save, type Save } from '../game/data'

export const fieldGuide=[
  ['金刚鹦鹉','红羽蓝翼，常在低枝上成对停歇。'],
  ['巨嘴鸟','留意林冠下橙黄色的长喙。'],
  ['蓝闪蝶','白天围绕花丛飞舞，挥斧时躲进树影。'],
  ['萤火虫','日落后，河岸会亮起成群的微光。'],
  ['水豚','沿河散步，在浅水里只露出头和背。'],
  ['箭毒蛙','雨天更爱跳跃，走近板根听听蛙鸣。'],
  ['树懒','抬头看看河边的枝干，寻找慢慢摇晃的身影。']
]
const pale=0xffe8c3,ink=0x171426
const clamp=T.MathUtils.clamp
const ease=(x:number)=>T.MathUtils.smoothstep(x,0,1)
const ball=(g:Batch,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>
  g.ball(new V(x,y,z),w,h,d,c,0,true)
function eyes(g:Batch,x:number,y:number,z:number,r:number){
  for(const s of [-1,1]){
    ball(g,x,y,z*s,r,r,r,ink)
    ball(g,x+r*.48,y+r*.44,(z+r*.65)*s,r*.35,r*.35,r*.35,0xffffff)
  }
}
function add(parent:T.Object3D,obj:T.Object3D){
  obj.traverse(m=>m.layers.set(1))
  parent.add(obj)
}
export function bird(toucan:boolean){
  const g=new Batch(),root=new T.Group()
  const body=toucan?0x172740:0xf93321
  ball(g,0,.16,0,.225,.155,.124,body)
  ball(g,.135,.286,0,.136,.144,.13,body)
  ball(g,.192,.253,0,.093,.103,.123,toucan?0xffda55:pale)
  eyes(g,.187,.313,.114,.027)
  if(toucan){
    g.rod(new V(.21,.282,0),new V(.475,.288,0),.093,.072,0xffc429,8,0xff7413)
    g.rod(new V(.475,.288,0),new V(.55,.234,0),.074,.025,ink,8)
  }else{
    ball(g,.26,.29,0,.082,.07,.074,0xffcc7b)
    g.rod(new V(.3,.29,0),new V(.315,.209,0),.05,.012,ink)
  }
  for(const s of [-1,1]){
    g.rod(new V(0,.098,s*.046),new V(.04,0,s*.057),.014,.019,0xca852a,4)
    g.rod(new V(-.12,.16,0),new V(toucan?-.35:-.56,-.008,.043*s),.064,.018,body,5,toucan?ink:0x2366e9)
  }
  root.add(g.mesh(undefined,false))
  const wing=new Batch()
  for(let i=0;i<7;i++){
    const z=.33+.145*sin(i*.53)
    wing.rod(new V(.09-i*.035,0,.01),new V(-.075-i*.053,-.032,z),.043,.012,toucan?ink:0x006bc3,5,0x249de1)
  }
  ball(wing,-.05,0,.167,.19,.045,.176,toucan?0x273750:0xffcc18)
  ball(wing,-.01,.018,.073,.155,.046,.096,body)
  const geometry=wing.geometry()
  const wings=[-1,1].map(s=>{
    const w=new T.Mesh(geometry,(root.children[0] as T.Mesh).material)
    w.position.set(0,.208,s*.064)
    w.scale.z=s
    root.add(w)
    return w
  })
  return {root,wings}
}

export function capybara(){
  const root=new T.Group(),g=new Batch(),head=new Batch()
  ball(g,0,.405,0,.578,.359,.328,0xad6934)
  ball(g,-.16,.472,0,.447,.304,.312,0xbf8047)
  ball(head,.11,.086,0,.276,.281,.238,0xc7894c)
  ball(head,.313,.031,0,.221,.147,.186,0x926036)
  ball(head,.475,.063,0,.069,.074,.147,0x513125)
  for(const s of [-1,1]){
    ball(head,-.023,.305,.16*s,.07,.078,.045,0x794224)
    ball(head,.007,.319,.17*s,.047,.05,.031,0xe1a168)
  }
  eyes(head,.202,.163,.202,.036)
  const face=head.mesh(undefined,false)
  face.position.set(.308,.52,0)
  root.add(g.mesh(undefined,false),face)
  const legs=[]
  for(let i=0;i<4;i++){
    const l=new Batch()
    l.rod(new V(),new V(.05,-.295,0),.095,.058,0x99602e,6,0x563222)
    ball(l,.078,-.29,0,.1,.049,.069,0x4d3024)
    const obj=l.mesh(undefined,false)
    obj.position.set(i<2?.296:-.298,.31,i%2?.174:-.174)
    legs.push(obj);root.add(obj)
  }
  return {root,legs,face}
}

export function frog(id:number){
  const g=new Batch(),skin=[0x159cff,0xff5522,0xffd30b][id%3]
  ball(g,0,.068,0,.126,.075,.093,skin)
  ball(g,.083,.103,0,.091,.059,.093,skin)
  for(const s of [-1,1]){
    ball(g,-.058,.046,.088*s,.108,.047,.052,ink)
    g.rod(new V(.064,.085,.052*s),new V(.13,.016,.128*s),.023,.015,skin)
    ball(g,.13,.018,.128*s,.047,.014,.036,0xff9b1c)
    ball(g,-.046,.129,.041*s,.022,.023,.021,ink)
    ball(g,.099,.145,.06*s,.036,.04,.035,0xffcc35)
  }
  eyes(g,.124,.153,.073,.025)
  return g.mesh(undefined,false)
}

function sloth(){
  const g=new Batch()
  ball(g,0,-.406,0,.45,.25,.216,0x846047)
  ball(g,.322,-.36,0,.222,.217,.216,0xd8ba88)
  for(const s of [-1,1]){
    ball(g,.401+s*.078,-.339,.161,.089,.057,.049,0x533322)
    ball(g,.401+s*.062,-.33,.201,.026,.026,.022,ink)
    for(const k of [-1,1]){
      const p=new V(.218*s,-.35,k*.094),q=new V(.314*s,.046,k*.044)
      g.rod(p,q,.091,.063,0x956b48,7)
      g.rod(q,q.clone().add(new V(.051,0,-k*.058)),.041,.018,pale,5)
    }
  }
  ball(g,.413,-.397,.202,.043,.031,.029,ink)
  return g.mesh(undefined,false)
}

function perch(tree:Tree,side:number,height:number){
  const p=new V(side*(tree.r+.71),height,.16)
  const g=new Batch()
  g.rod(new V(0,height-.39,0),p,.106,.046,0x6b3b21,7,0x9f622f)
  g.rod(p,p.clone().add(new V(side*.45,.04,.025)),.052,.021,0x90613d)
  const obj=g.mesh(undefined,false)
  obj.position.y=-tree.body.position.y
  tree.body.add(obj)
  return p.add(tree.pos)
}

function feather(){
  const g=new Batch()
  for(let i=0;i<9;i++){
    const f=i/9,y=f*.49,w=.09*sin(f*PI)
    for(const s of [-1,1])g.tri(new V(0,y),new V(w*s,y+.087),new V(0,y+.074),i<3?0xff512e:i<6?0xffce24:0x40dfff)
  }
  g.rod(new V(0,-.059),new V(0,.52),.009,.003,0xffffba)
  const item=g.mesh(unlit,false)
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb237,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  halo.scale.setScalar(1.1);halo.position.y=.2;item.add(halo)
  return item
}

export class Animals{
  private birds:ReturnType<Animals['makeBird']>[]=[]
  private frogs:{obj:T.Mesh,home:Vec,start:Vec,end:Vec,age:number,next:number,near:boolean}[]=[]
  private herd:ReturnType<typeof capybara>[]=[]
  private wakes=new T.InstancedMesh(new T.RingGeometry(.955,1,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xc2ffed,transparent:true,opacity:.58,depthWrite:false}),6)
  private dummy=new T.Object3D()
  private sleeper=sloth()
  private prize=feather()
  private fall=0
  private origin=new V()
  private scatter=0
  private startled=new V()
  private cooldown=0
  private probe=new V()
  private nextCall=0
  private scan=0
  private deck:Vec[]=[]
  private trees:Tree[]=[]
  onFind=(_id:number,_bonus:boolean)=>{}
  constructor(private world:World,private data:Save,private audio:ForestAudio){
    const scene=world.scene
    for(const [n,s,h] of [[0,-1,2.58],[1,1,2.76],[3,-1,2.9],[6,-1,3.2],[5,1,3.1],[7,-1,2.58],[12,1,3.4],[15,-1,3.2]]){
      this.trees.push(world.trees[n])
      this.deck.push(perch(world.trees[n],s,h))
    }
    for(let i=0;i<5;i++)this.birds.push(this.makeBird(i))
    for(const [i,x,z] of [[0,-.85,.92],[1,1.29,-.45],[2,-2.45,-2.21],[3,3.65,-1.18],[4,5.97,2.52],[5,1.19,-5.52]]){
      const obj=frog(i),home=new V(x,.046,z)
      obj.position.copy(home);obj.scale.setScalar(1.18)
      this.frogs.push({obj,home,start:home.clone(),end:home.clone(),age:1,next:i+1,near:false})
      add(scene,obj)
    }
    for(let i=0;i<2;i++){
      const pet=capybara()
      this.herd.push(pet);add(scene,pet.root)
    }
    this.wakes.frustumCulled=false
    add(scene,this.wakes)
    const branch=perch(world.trees[2],1,3.42)
    this.sleeper.position.copy(branch)
    add(scene,this.sleeper)
    this.prize.visible=false
    add(scene,this.prize)
  }
  private makeBird(index:number){
    const model=bird(index%2===1)
    model.root.position.copy(this.deck[index])
    add(this.world.scene,model.root)
    return {...model,index,from:new V(),u:1,next:9+index*3,duration:4}
  }
  private fly(b:typeof this.birds[number],t:number,scared:boolean){
    b.from.copy(b.root.position)
    let next=-1,score=Infinity
    for(let i=0;i<this.deck.length;i++){
      if(this.trees[i].state!=='alive'||this.birds.some(other=>other.index===i&&other.root.visible))continue
      const dist=b.from.distanceTo(this.deck[i])+Math.random()*5
      if(dist<score){score=dist;next=i}
    }
    if(next>=0)b.index=next
    b.u=0
    b.duration=scared?3.4:4.7
    b.next=t+b.duration+8+Math.random()*13
  }
  private discover(id:number){
    if(this.data.found.includes(id))return
    this.data.found.push(id)
    save(this.data)
    this.onFind(id,false)
  }
  disturb(tree:Tree,t:number,landing=false){
    this.startled.copy(tree.pos);this.scatter=1
    let call=false
    this.birds.forEach((b,i)=>{
      if(!b.root.visible||b.u<1||b.root.position.distanceTo(tree.pos)>(landing?8:5.65))return
      this.discover(i%2)
      if(!call)this.audio.chirp(i%2)
      if(!call&&!landing&&!this.prize.visible&&t>this.cooldown&&Math.random()<.38){
        this.cooldown=t+9
        this.prize.visible=true;this.origin.copy(b.root.position)
        this.fall=0;this.data.pendingFeather=true;this.data.pending+=3;save(this.data)
      }
      call=true
      this.fly(b,t,true)
    })
  }
  summon(){
    if(this.prize.visible)this.collectPrize()
    this.audio.horn()
  }
  private collectPrize(){
    this.prize.visible=false;this.data.pendingFeather=false;this.data.pending-=3;this.data.wood+=3
    this.data.camp.feathers++
    save(this.data);this.audio.pickup();this.onFind(0,true)
  }
  private visible(o:T.Object3D,cam:T.Camera){
    const p=this.probe.copy(o.position)
    if(!o.visible||p.distanceToSquared(cam.position)>65)return false
    p.project(cam)
    return Math.abs(p.x)<.94&&Math.abs(p.y)<.85&&p.z<1&&p.z>0
  }
  tick(dt:number,t:number,cam:T.Camera,horn=0,center=cam.position){
    const {weather:w,trees,butterflies,time,night}=this.world
    const low=this.data.quality===0||navigator.hardwareConcurrency<=2
    const scan=(this.scan-=dt)<=0
    if(scan)this.scan=.34
    this.scatter=Math.max(0,this.scatter-dt*.62)
    this.birds.forEach((b,i)=>{
      const o=b.root
      o.visible=!low||i<(horn?3:2)
      if(horn>0&&o.visible){
        const a=t*2.32+i*TAU/(low?3:5)
        o.position.copy(center)
        o.position.x+=2.34*cos(a)
        o.position.z+=2.34*sin(a)
        o.position.y+=2.03+.41*sin(t*4+i)
        o.rotation.set(.27,-a-PI/2,.13)
        b.wings.forEach((wing,k)=>wing.rotation.set((k?1:-1)*sin(t*18+i),0,0))
        b.from.copy(o.position);b.u=0;b.next=t+9
        if(scan&&this.visible(o,cam))this.discover(i%2)
        return
      }
      if(!o.visible)return
      if(b.u>=1&&(t>b.next||this.trees[b.index].state!=='alive'))this.fly(b,t,false)
      b.u=Math.min(1,b.u+dt/b.duration)
      const f=b.u,a=f*TAU,side=i%2?-1:1,lift=sin(PI*f),end=this.deck[b.index]
      if(f<1){
        const dx=(end.x-b.from.x)+3.3*side*cos(a),dz=(end.z-b.from.z)-5*sin(a)
        o.rotation.y=Math.atan2(-dz,dx)
        o.rotation.z=.29*cos(PI*f)
        o.rotation.x=.24*side*sin(a)
        o.position.lerpVectors(b.from,end,f)
        o.position.x+=side*1.68*sin(a)
        o.position.z+=1.72*lift*lift
        o.position.y+=lift*(1.74+.28*sin(a*2))
      }else{
        o.position.copy(end)
        o.position.y+=.025+.012*sin(4*t+i)
        o.rotation.set(0,(b.index===0?.12:PI)+.32*sin(t+i),.055*sin(t*3+i))
      }
      const beat=f<1?.21+sin(t*23+i)*(.91-.6*lift**4):1.07
      b.wings.forEach((wing,k)=>{
        const s=k?1:-1
        wing.rotation.set(f<1?-beat*s:.75*s,f<1?-.15*s:-1.24*s,0,'YXZ')
      })
      if(scan&&this.visible(o,cam))this.discover(i%2)
    })
    if(this.prize.visible){
      this.fall+=dt
      const f=ease((this.fall-.63)/.86)
      this.prize.position.copy(this.origin).lerp(cam.position,f)
      this.prize.position.x+=sin(this.fall*5)*.45*(1-f)
      this.prize.position.y-=Math.min(1.19,this.fall*1.3)*(1-f)
      this.prize.scale.setScalar(1-f)
      this.prize.rotation.set(0,t*5,.38*sin(t*6))
      if(f>=1||horn>0)this.collectPrize()
    }
    const dusk=time>=2
    butterflies.forEach((b,i)=>{
      b.visible=!night&&i<(low?4:dusk?6:12)
      if(!b.visible)return
      const dx=b.position.x-this.startled.x,dz=b.position.z-this.startled.z
      const evade=this.scatter*Math.max(0,1-Math.hypot(dx,dz)/4)
      b.position.y+=evade*1.19
      for(const c of b.children)c.position.x+=evade*(dx>0?1:-1)
      if(scan&&this.visible(b,cam))this.discover(2)
    })
    if(scan&&dusk&&t>1.5)this.discover(3)
    const sleepTree=trees[2]
    this.sleeper.visible=sleepTree.state==='alive'
    this.sleeper.rotation.x=.15*sin(.9*t)+.08*w.wind
    this.sleeper.position.x=sleepTree.pos.x+sleepTree.r+.71+.24*sin(t*.23)
    if(scan&&this.visible(this.sleeper,cam))this.discover(6)
    this.frogs.forEach(({obj,home,start,end},i)=>{
      const frog=this.frogs[i]
      obj.visible=!low||i<3
      if(!obj.visible)return
      const d=Math.hypot(cam.position.x-obj.position.x,cam.position.z-obj.position.z)
      const near=d<2.13
      frog.age+=dt
      if(frog.age>.49&&((near&&!frog.near)||t>frog.next)){
        start.copy(obj.position)
        end.copy(home).add(polar(t*2.14+i,.37+Math.random()*.49))
        obj.rotation.y=Math.atan2(start.z-end.z,end.x-start.x)
        frog.age=0
        frog.next=t+(5+Math.random()*8)*(1-w.rain*.79)
        if(d<6&&t>this.nextCall){
          this.nextCall=t+1.4;this.audio.croak()
        }
      }
      frog.near=near
      const u=Math.min(1,frog.age/.49)
      obj.position.lerpVectors(start,end,u)
      obj.position.y+=u*(1-u)*1.54
      obj.rotation.z=(1-2*u)*sin(PI*u)*.86
      if(scan&&d<4.7&&this.visible(obj,cam))this.discover(5)
    })
    let count=0
    this.herd.forEach(({root,legs,face},i)=>{
      root.visible=!low||i===0
      if(!root.visible)return
      const phase=(t+i*15)*.189
      const rest=ease((sin(phase*1.46)-.44)*3)
      const swim=ease((-cos(phase)-.27)*1.7)
      const curious=!this.data.fever?ease((7-root.position.distanceTo(cam.position))/4):0
      const z=-2.35+3.19*cos(phase)+i*3
      root.position.z=z
      root.position.x=bank(z)+.79-swim*1.72+curious*.36
      root.position.y=.026-rest*.219-swim*.45+.023*sin(t*3)
      root.rotation.y=1.35*Math.tanh(4*sin(phase))
      face.rotation.y=curious*clamp(Math.atan2(root.position.z-cam.position.z,cam.position.x-root.position.x)-root.rotation.y,-.79,.79)
      face.rotation.z=.096*sin(t*1.8)+.09*curious
      legs.forEach((l,j)=>l.rotation.z=.46*sin(t*5.4+(j===1||j===2?PI:0))*(1-rest))
      if(swim>.43)for(let j=0;j<3;j++){
        const d=this.dummy,u=(t*.78+j/3)%1
        d.position.copy(root.position);d.position.y=-.096
        d.scale.set(.36+.49*u,1,.58+.68*u)
        d.updateMatrix();this.wakes.setMatrixAt(count++,d.matrix)
      }
      if(scan&&this.visible(root,cam))this.discover(4)
    })
    this.wakes.count=count
    this.wakes.instanceMatrix.needsUpdate=true
  }
}
