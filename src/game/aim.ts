import * as T from 'three'
import { CUT } from './data'
import { V, TAU, PI, polar, type Vec } from '../world/geo'
import type { Tree } from '../world/tree'

function halo(){
  const map=document.createElement('canvas')
  map.width=map.height=256
  const c=map.getContext('2d')!
  c.translate(128,128)
  const glow=c.createRadialGradient(0,0,61,0,0,126)
  glow.addColorStop(0,'#fff0')
  glow.addColorStop(.58,'#fff5')
  glow.addColorStop(.69,'#fffc')
  glow.addColorStop(1,'#fff0')
  c.fillStyle=glow
  c.fillRect(-128,-128,256,256)
  c.strokeStyle='white'
  c.lineCap='round'
  for(let i=0;i<8;i++){
    c.beginPath()
    c.lineWidth=3
    c.arc(0,0,105,i*PI/4+.05,(i+1)*PI/4-.05)
    c.stroke()
    c.beginPath()
    c.lineWidth=1.7
    c.arc(0,0,112,i*PI/4-.06,i*PI/4+.06)
    c.stroke()
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  mesh.layers.set(1)
  return mesh
}

// Both the axe and HUD use this projection of the point on the near face.
export class Aim{
  private ring=halo()
  private ray=new T.Raycaster()
  point=new V()
  screen=new V()
  center=0
  x=0
  y=0
  pulse=0
  ready=false
  constructor(scene:T.Scene){scene.add(this.ring)}
  private pointer=new T.Vector2()
  private anchor=new V()
  pick(x:number,y:number,camera:T.PerspectiveCamera,trees:Tree[],padding=0){
    this.ray.setFromCamera(this.pointer.set(x/innerWidth*2-1,1-y/innerHeight*2),camera)
    const {origin:o,direction:d}=this.ray.ray
    let best:Tree|undefined,closest=Infinity
    // Follow the same lean as Tree.section, in camera space for either POV.
    // A second pass may forgive a near miss, never stealing a direct hit.
    for(const tree of trees){
      if(tree.state!=='alive')continue
      const u=tree.pos.x-o.x,v=tree.pos.z-o.z
      const extra=Math.min(.28,padding*Math.hypot(u,v)*2*Math.tan(camera.fov*PI/360)/innerHeight)
      const segment=(low:number,high:number,start:number,end:number,r:number,z=0,Z=0)=>{
        const slope=(end-start)/(high-low),dx=d.x-slope*d.y,dz=d.z-(Z-z)/(high-low)*d.y
        const x=u+start+slope*(o.y-low),q=v+z+(Z-z)/(high-low)*(o.y-low),a=dx*dx+dz*dz,b=dx*x+dz*q
        const delta=b*b-a*(x*x+q*q-(tree.r*r+extra)**2)
        if(delta<0||b<=0||a<1e-8)return
        const t=(b-Math.sqrt(delta))/a,h=o.y+d.y*t
        if(t<0||t>=closest||h<low-.06||h>high+.06)return
        best=tree;closest=t
      }
      segment(0,CUT+.42,0,0,1.11)
      const spine=tree.spine
      for(let i=1;i<spine.length;i++){
        const a=spine[i-1],b=spine[i]
        segment(a.y,b.y,a.x,b.x,a.r*1.035,a.z,b.z)
      }
    }
    return best
  }
  inView(tree:Tree,player:Vec,camera:T.PerspectiveCamera){
    const p=this.anchor.subVectors(player,tree.pos).setLength(tree.r).add(tree.pos).setY(CUT).project(camera)
    return p.z>0&&p.z<1&&Math.abs(p.x)<.74&&p.y<.45&&p.y>-.51
  }
  update(tree:Tree|undefined,player:Vec,camera:T.PerspectiveCamera,time:number){
    this.ring.visible=!!tree
    this.pulse=tree?.pulse??0
    this.ready=this.pulse>.84
    if(tree){
      const front=Math.atan2(player.x-tree.pos.x,player.z-tree.pos.z)
      this.point.copy(tree.pos).add(polar(front,tree.r,CUT)).project(camera)
      this.center=(1+this.point.x)*innerWidth*.5
      // A close trunk can fill a narrow phone screen. Pull the knot inward
      // along the bark so it stays tappable clear of the side controls.
      let offset=tree.spot??0
      for(let i=0;i<5;i++){
        this.point.copy(tree.pos).add(polar(front+offset,tree.r,CUT))
        this.screen.copy(this.point).project(camera)
        if(Math.abs(this.screen.x)<.68)break
        offset*=.5
      }
      this.ring.position.copy(tree.pos).y=.047
      this.ring.rotation.y=(time*.28)%TAU
      this.ring.scale.setScalar(2.72*(tree.r+.48))
      this.ring.material.color.set(tree.gold||tree.spot!==undefined?0xffac31:0x99ffac)
      this.ring.material.opacity=.73+.13*Math.sin(time*3.6)
    }else this.screen.set(0,0,0)
    this.x=(this.screen.x+1)*innerWidth*.5
    this.y=(1-this.screen.y)*innerHeight*.5
  }
}
