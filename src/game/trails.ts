import * as T from 'three'
import { V, type Vec } from '../world/geo'

// Short camera-facing ribbons, streamed into a single buffer for all pickups.
const segments=10, capacity=64*segments*6
export class Trails{
  private geometry=new T.BufferGeometry()
  private points=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  private colors=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  private edge=new V()
  private eye=new V()
  private count=0
  constructor(scene:T.Scene){
    this.geometry.setAttribute('position',this.points)
    this.geometry.setAttribute('color',this.colors)
    this.geometry.setDrawRange(0,0)
    const mesh=new T.Mesh(this.geometry,new T.MeshBasicMaterial({
      vertexColors:true,blending:T.AdditiveBlending,transparent:true,
      depthWrite:false,side:T.DoubleSide,opacity:.74,fog:false,forceSinglePass:true
    }))
    mesh.frustumCulled=false
    mesh.layers.set(1)
    scene.add(mesh)
  }
  track(history:Vec[],p:Vec,viewer:Vec,gold:boolean){
    const tip=history.length>segments?history.pop()!:new V()
    history.unshift(tip.copy(p))
    const put=(v:Vec,sign:number,light:number)=>{
      const w=sign*light*.072,i=this.count++
      this.points.setXYZ(i,v.x+w*this.edge.x,v.y+w*this.edge.y,v.z+w*this.edge.z)
      this.colors.setXYZ(i,light,light*(gold?.57:.88),light*(gold?.09:.45))
    }
    for(let i=1;i<history.length&&this.count+6<=capacity;i++){
      const a=history[i-1],b=history[i],u=1-(i-1)/segments,v=1-i/segments
      this.eye.subVectors(viewer,a).y+=1.66
      this.edge.subVectors(b,a).cross(this.eye).normalize()
      put(a,1,u);put(a,-1,u);put(b,1,v)
      put(b,1,v);put(a,-1,u);put(b,-1,v)
    }
  }
  flush(){
    this.geometry.setDrawRange(0,this.count)
    if(this.count)for(const attr of [this.points,this.colors]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,this.count*3)
      attr.needsUpdate=true
    }
    this.count=0
  }
}
