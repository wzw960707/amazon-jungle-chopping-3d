import * as T from 'three'
import { Batch, V, sin, cos, PI, shade, type Vec } from '../world/geo'
import { board, dynamic } from '../camp/lodge'
import type { AxeView } from './axe'
import type { Tree } from '../world/tree'

const leather=0x643825, brass=0xffbc49, ink=0x262032, canvas=0xffcc75
const fabric=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x151112})
const smooth=T.MathUtils.smoothstep
type Pose='trail'|'cast'|'build'|'pet'|'sit'|'greet'|'idle'
function joint(parent:T.Object3D,x:number,y:number,z=0){
  const o=new T.Group()
  o.position.set(x,y,z)
  parent.add(o)
  return o
}
function head(captain:boolean,skin:number){
  const b=new Batch(),hair=captain?0xdfd6b9:0x42272a
  b.ball(new V(),.173,.208,.179,skin)
  b.ball(new V(0,.05,.052),.183,.178,.167,hair)
  b.ball(new V(0,-.036,-.171),.035,.038,.034,skin)
  b.ball(new V(0,-.103,-.155),.045,.009,.01,leather)
  for(const s of [-1,1]){
    b.ball(new V(.16*s,-.017,0),.036,.053,.039,skin)
    b.ball(new V(.145*s,.039,-.051),.03,.087,.065,hair)
    b.ball(new V(.066*s,.007,-.158),.033,.029,.014,0xfffadc)
    b.ball(new V(.066*s,.008,-.169),.018,.026,.012,ink)
    b.ball(new V(.062*s,.019,-.179),.007,.007,.006,0xffffff,0,true)
    b.rod(new V(.04*s,.045,-.17),new V(.104*s,.052,-.142),.012,.016,hair)
    if(captain){
      b.ball(new V(.056*s,-.07,-.167),.074,.034,.035,hair,.35*s)
      b.ball(new V(.073*s,-.121,-.077),.093,.114,.084,hair)
    }
  }
  if(captain){
    b.ball(new V(0,-.174,-.104),.108,.105,.069,hair)
    b.ball(new V(0,.099,-.147),.216,.029,.161,0x132f4b)
    b.rod(new V(0,.087),new V(0,.169),.193,.212,0x19375e,14)
    b.rod(new V(0,.16),new V(0,.245),.25,.199,0xffffdb,14)
    b.rod(new V(0,.109),new V(0,.122),.205,.206,brass,14)
    b.ball(new V(0,.146,-.21),.043,.044,.012,brass)
  }else{
    // A pinched felt crown, raised brim, leather band and a macaw plume.
    b.rod(new V(0,.097),new V(0,.135),.313,.318,0x9e5427,18,canvas)
    b.rod(new V(0,.135),new V(0,.276),.212,.165,0xc48335,12,canvas)
    b.rod(new V(0,.131),new V(0,.186),.218,.201,leather,12)
    b.rod(new V(0,.18),new V(0,.193),.206,.205,0x12b8a1,12)
    b.rod(new V(-.2,.14,.05),new V(-.25,.32,.147),.024,.006,0xe74e29,6,brass)
    b.rod(new V(-.23,.235,.095),new V(-.27,.36,.17),.027,.001,0x14b4cc)
    b.ball(new V(-.21,.167,.043),.021,.03,.031,brass)
  }
  return b.mesh(fabric,false)
}
function outfit(captain:boolean,skin:number,shirt:number){
  const b=new Batch()
  b.rod(new V(0,.43),new V(0,.637),.099,.087,skin,9)
  b.rod(new V(0,.01),new V(0,.462),.17,.223,shirt,10)
  b.ball(new V(0,.434),.311,.124,.186,shirt)
  b.rod(new V(),new V(0,.093),.192,.186,leather,10)
  board(b,0,.05,-.185,.108,.071,.028,brass)
  for(const s of [-1,1]){
    board(b,.17*s,.059,-.092,.095,.107,.102,0x96552f)
    b.rod(new V(.12*s,.07,-.13),new V(.177*s,.47,-.15),.034,.043,captain?0xffefbf:leather,6)
    board(b,.16*s,.342,-.172,.072,.037,.032,brass)
  }
  if(captain){
    for(let i=0;i<4;i++)b.ball(new V(0,.143+i*.081,-.205),.018,.018,.018,brass,0,true)
    for(const s of [-1,1])board(b,.213*s,.502,0,.13,.04,.166,brass)
  }else{
    board(b,0,.261,.237,.405,.443,.227,0x844625)
    board(b,0,.388,.277,.433,.171,.194,0xd58336)
    board(b,0,.227,.356,.286,.148,.073,0xb56735)
    for(const s of [-1,1]){
      board(b,s*.127,.338,.38,.037,.231,.026,leather)
      board(b,s*.127,.3,.401,.058,.044,.012,brass)
      b.rod(new V(s*.161,.436,0),new V(s*.149,.42,.293),.042,.039,leather)
    }
    b.rod(new V(-.298,.494,.272),new V(.298,.494,.272),.089,.089,0x51b49b,10)
    for(const s of [-1,1]){
      b.rod(new V(.15*s,.494,.272),new V(.19*s,.494,.272),.096,.096,leather,10)
      b.rod(new V(.298*s,.494,.272),new V(.304*s,.494,.272),.046,.046,0xa1d899,9)
    }
    b.ball(new V(-.226,.155,.208),.069,.117,.095,0x309d94)
    board(b,-.226,.262,.208,.062,.055,.057,brass)
    b.ball(new V(0,.395,.377),.052,.052,.023,brass)
    b.ball(new V(0,.395,.394),.034,.034,.012,0x0f8a72)
  }
  b.rod(new V(0,.495),new V(0,.558),.184,.153,0xcc3521,10,0xff7333)
  b.tri(new V(-.157,.5,-.173),new V(.141,.5,-.174),new V(.06,.314,-.222),0xf65221)
  return b.mesh(fabric,false)
}

// Local forward is -Z. The elbow and knee each have a separate hinge.
export class Explorer{
  root=new T.Group()
  private hips=joint(this.root,0,.87)
  private chest=joint(this.hips,0,0)
  private head=joint(this.chest,0,.708)
  private limbs:ReturnType<Explorer['limb']>[]=[]
  private hammer:T.Mesh
  private equipped=-1
  constructor(scene:T.Object3D,captain=false){
    const skin=captain?0xac603e:0xce7545,shirt=captain?0x225986:0x168577
    shade(this.root,new V(),1.04,.78)
    this.chest.add(outfit(captain,skin,shirt))
    this.head.add(head(captain,skin))
    const hips=new Batch()
    hips.ball(new V(),.228,.131,.158,0x233746)
    this.hips.add(hips.mesh(fabric,false))
    for(const s of [1,-1])this.limbs.push(this.limb(s,skin,shirt))
    const b=new Batch()
    b.rod(new V(0,-.09),new V(0,.36),.03,.025,leather)
    board(b,0,.314,0,.116,.121,.248,0x798ca3)
    this.hammer=b.mesh(fabric,false)
    this.limbs[0].hand.add(this.hammer)
    this.hammer.visible=false
    dynamic(scene,this.root)
  }
  private limb(s:number,skin:number,shirt:number){
    const arm=joint(this.chest,.246*s,.425)
    const elbow=joint(arm,0,-.304)
    const hand=joint(elbow,0,-.292)
    const grip=joint(hand,0,0)
    const thigh=joint(this.hips,.108*s,0)
    const knee=joint(thigh,0,-.412)
    const upper=new Batch(),fore=new Batch(),leg=new Batch(),boot=new Batch()
    upper.ball(new V(),.104,.099,.122,shirt)
    upper.rod(new V(),new V(0,-.284),.11,.084,shirt,8)
    upper.rod(new V(0,-.21),new V(0,-.269),.101,.099,canvas,8)
    fore.rod(new V(0,.052),new V(0,-.258),.079,.056,skin,8)
    fore.rod(new V(0,-.166),new V(0,-.241),.071,.067,leather,8)
    fore.rod(new V(0,-.189),new V(0,-.207),.075,.074,brass,8)
    fore.ball(new V(0,-.293),.076,.091,.086,0x59342a)
    fore.ball(new V(-s*.057,-.281,-.042),.042,.046,.053,0x92502e)
    leg.rod(new V(),new V(0,-.429),.121,.089,0x233746,9)
    board(leg,.084*s,-.193,0,.071,.153,.152,0x3e5351)
    boot.rod(new V(0,.049),new V(0,-.38),.092,.07,0x273947,8)
    boot.rod(new V(0,-.138),new V(0,-.4),.097,.084,leather,8)
    boot.rod(new V(0,-.139),new V(0,-.172),.105,.105,0xc78337,8)
    boot.ball(new V(0,-.378,-.044),.109,.087,.167,leather)
    board(boot,0,-.431,-.049,.18,.048,.261,ink)
    arm.add(upper.mesh(fabric,false));elbow.add(fore.mesh(fabric,false))
    thigh.add(leg.mesh(fabric,false));knee.add(boot.mesh(fabric,false))
    return {arm,elbow,hand,grip,thigh,knee,s}
  }
  equip(axes:AxeView,id:number){
    if(this.equipped===id)return
    this.equipped=id
    this.limbs.forEach(({grip},i)=>{
      grip.clear()
      if(i&&id!==3)return
      const a=axes.weapon.clone(),size=id>=4?.36:.44
      a.scale.setScalar(size)
      a.position.y=1.48*size
      a.rotation.y=-PI/2
      dynamic(grip,a)
    })
  }
  handPosition(v:Vec){return this.limbs[0].hand.getWorldPosition(v)}
  pose(t:number,mode:Pose,progress=0,run=0,step=0,side=0){
    const walk=mode==='trail',sit=mode==='sit',fish=mode==='cast',pet=mode==='pet'
    const f=walk?progress:0
    const load=smooth(f,0,.22)-smooth(f,.22,.49)
    const hit=smooth(f,.22,.49)-smooth(f,.52,1)
    const breathe=.013*sin(2.6*t)
    this.hips.position.set(0,(sit?.46:pet?.59:.868)+run*.054*Math.abs(sin(step)),hit*-.17)
    this.chest.rotation.set(-.13*run-.32*hit+.13*load+(pet?-.61:sit?-.12:0)+breathe,
      (side?-1:1)*(.65*hit-.62*load)+.12*run*cos(step),.034*run*sin(step))
    this.head.rotation.set(pet?-.37:sit?.095:-.052+.083*hit,-this.chest.rotation.y*.61+.095*sin(t*1.72),breathe)
    this.hammer.visible=mode==='build'
    this.limbs.forEach(({arm,elbow,hand,grip,thigh,knee,s},i)=>{
      const stride=run*s*sin(step),bend=run*Math.max(0,s*cos(step))
      thigh.rotation.x=sit?1.47:pet?(i?1.31:.37):stride*.72+.18*run+.21*hit*s
      thigh.rotation.z=s*(sit?.28:.045)
      knee.rotation.x=sit?-1.23:pet?(i?-1.39:-1.86):-.09-bend*.99
      arm.rotation.set(-stride*.63+.06,-s*.09,s*(.14+.04*run))
      elbow.rotation.x=.22+run*.51
      hand.rotation.x=-.44+stride*.23
      grip.visible=walk
      if(walk&&i===side){
        arm.rotation.x+=1.27*load+1.43*hit
        arm.rotation.z+=s*(.65*load-.26*hit)
        elbow.rotation.x+=1.48*load+.11*hit
        hand.rotation.x-=1.63*load+2.63*hit
      }else if(fish){
        arm.rotation.x=.79+progress*.61
        elbow.rotation.x=.58+progress*.56
        arm.rotation.z=-s*.22
      }else if(sit){
        arm.rotation.x=.36;elbow.rotation.x=.84
      }else if(!i&&mode==='build'){
        const lift=.5+.5*cos(progress*PI*8)
        arm.rotation.x=.95+lift*.64;elbow.rotation.x=.41+lift*1.1;hand.rotation.x=-2.65
      }else if(!i&&pet){
        arm.rotation.x=.58+.25*sin(progress*16);elbow.rotation.x=.51
      }else if(!i&&mode==='greet'){
        arm.rotation.set(.12,0,1.7+.14*cos(t*5))
        elbow.rotation.set(.07,0,1.08+.49*sin(t*8))
      }
    })
  }
}

export class Chase{
  private boom=new V()
  private aim=new V()
  private reach=1
  private distance=3.12
  follow(camera:T.PerspectiveCamera,p:Vec,yaw:number,trees:Tree[],dt:number,focus?:Tree){
    const forward=sin(yaw),right=cos(yaw),portrait=camera.aspect<.8
    const shoulder=portrait?.83:1.26,distance=portrait?3.61:3.18
    // Orbit vertically about the explorer's shoulders. Keep the boom above
    // the ground when looking into the canopy.
    const pitch=camera.rotation.x
    const lift=Math.max(-1.24,.71-distance*sin(pitch))
    const back=distance*cos(pitch)
    const d=this.boom.set(shoulder*right-back*forward,0,shoulder*forward+back*right)
    const length=d.length()
    d.normalize()
    let limit=length
    // Shorten immediately when a trunk enters the boom, ease back out.
    for(const tree of trees){
      if(tree.state==='stump'||tree.state==='falling')continue
      const x=tree.pos.x-p.x,z=tree.pos.z-p.z,along=x*d.x+z*d.z
      const cross=x*d.z-z*d.x,r=tree.r+.32
      if(along>0&&Math.abs(cross)<r)limit=Math.min(limit,along-Math.sqrt(r*r-cross*cross))
    }
    this.reach=Math.max(0,Math.min(limit/length,this.reach+dt*1.65))
    if(this.reach*length<1.02)return false
    // Aim the shoulder camera at the near face even when standing right
    // against the trunk. A fixed pivot overshoots the cut at close range.
    const pivot=focus?Math.min(3.12,p.distanceTo(focus.pos)-focus.r):3.12
    this.distance+=(pivot-this.distance)*Math.min(1,dt*9)
    camera.getWorldDirection(this.aim).multiplyScalar(this.distance).add(camera.position)
    this.aim.x+=right*.26;this.aim.z+=forward*.26
    camera.position.addScaledVector(d,this.reach*length)
    camera.position.y+=lift*this.reach+.58*(1-this.reach)
    camera.lookAt(this.aim)
    return true
  }
}
