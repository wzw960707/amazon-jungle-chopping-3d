import * as T from 'three'
export const {sin,cos,PI}=Math, TAU=2*PI
export const V=T.Vector3, C=T.Color
export type Vec=T.Vector3
export type Tint=number|T.Color
export function seed(n:number){
  return ()=>{ n=(Math.imul(1664525,n)+1013904223)>>>0; return n/4294967296 }
}
export function tint(color:Tint,f=1){return new C(color).multiplyScalar(f)}
export function polar(a:number,r:number,y=0){return new V(sin(a)*r,y,cos(a)*r)}
export const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export const unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const rock=new T.DodecahedronGeometry(1).getAttribute('position')
const crystal=new T.IcosahedronGeometry(1).getAttribute('position')
// Build many small, flat-shaded shapes into one draw call per patch.
export class Batch{
  constructor(private alongGrain=false){}
  // Only store explicit UVs where the dominant-plane projection is unsuitable.
  private mapping=new Map<number,number[]>()
  uv(u:number,v:number,U:number,V:number){
    this.mapping.set(this.p.length-18,[u,v,U,v,u,V])
    this.mapping.set(this.p.length-9,[U,v,U,V,u,V])
  }
  p:number[]=[]
  c:number[]=[]
  tri(a:Vec,b:Vec,c:Vec,ca:Tint,cb:Tint=ca,cc:Tint=ca){
    this.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
    for (let t of [ca,cb,cc]){
      if(typeof t==='number') t=new C(t)
      this.c.push(t.r,t.g,t.b)
    }
  }
  quad(a:Vec,b:Vec,c:Vec,d:Vec,low:Tint,high:Tint=low){
    this.tri(a,b,d,low,low,high)
    this.tri(b,c,d,low,high,high)
  }
  ball(pos:Vec,x:number,y:number,z:number,color:Tint,angle=0,rough=false){
    const src=rough?crystal:rock
    const point=new V(), coords:Vec[]=[]
    for(let i=0;i<src.count;i++){
      point.fromBufferAttribute(src,i)
      coords.push(new V((point.x*cos(angle)+point.z*sin(angle))*x,point.y*y,(point.z*cos(angle)-point.x*sin(angle))*z).add(pos))
      if(i%3===2){
        const f=.96+.12*sin(i*7+pos.x*67)
        this.tri(coords[0],coords[1],coords[2],tint(color,f))
        coords.length=0
      }
    }
  }
  rod(a:Vec,b:Vec,r:number,s:number,color:Tint,sides=6,end:Tint=color,cap=true){
    const length=a.distanceTo(b),dir=b.clone().sub(a).normalize()
    const u=new V(Math.abs(dir.y)>.95?1:0,Math.abs(dir.y)>.95?0:1,0).cross(dir).normalize()
    const w=dir.clone().cross(u)
    const ring=(i:number)=>u.clone().multiplyScalar(cos(i*TAU/sides)).addScaledVector(w,sin(i*TAU/sides))
    for(let i=0;i<sides;i++){
      const e=ring(i),f=ring(i+1)
      const p=a.clone().addScaledVector(e,r),q=a.clone().addScaledVector(f,r)
      const t=b.clone().addScaledVector(f,s),v=b.clone().addScaledVector(e,s)
      this.quad(p,q,t,v,color,end)
      if(this.alongGrain){
        // Rotate the grain along each beam; offset repeated neighbouring logs.
        const offset=a.y*1.317+a.x*.731+a.z*.493
        const u=offset+length,v=i*TAU*r/sides+offset,V=(i+1)*TAU*r/sides+offset
        this.mapping.set(this.p.length-18,[offset,v,offset,V,u,v])
        this.mapping.set(this.p.length-9,[offset,V,u,V,u,v])
      }
      if(cap){this.tri(a,q,p,color);this.tri(b,v,t,end)}
    }
  }
  // Keep distant foliage outside the view frustum off the GPU.
  tiles(scene:T.Scene,width:number,shadow:boolean,order=0,material:T.Material=matte){
    const cells=new Map<number,Batch>()
    for(let i=0;i<this.p.length;i+=9){
      const key=Math.floor(this.p[i]/width)*128+Math.floor(this.p[i+2]/width)
      let cell=cells.get(key)
      if(!cell){cell=new Batch();cells.set(key,cell)}
      const uv=this.mapping.get(i)
      if(uv)cell.mapping.set(cell.p.length,uv)
      for(let j=i;j<i+9;j++){
        cell.p.push(this.p[j])
        cell.c.push(this.c[j])
      }
    }
    for(const cell of cells.values()){
      const mesh=cell.mesh(material,shadow)
      mesh.renderOrder=order
      scene.add(mesh)
    }
    this.p.length=this.c.length=0
    this.mapping.clear()
  }
  geometry(textured=false){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.computeVertexNormals()
    if(textured){
      // Project each flat triangle onto its dominant plane in local space,
      // so bark and grain stay attached while trees fall or buildings rise.
      const uv=new Float32Array(this.p.length/3*2),n=g.getAttribute('normal')
      for(let i=0;i<n.count;i+=3){
        const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
        const flat=y>=x&&y>=z
        for(let j=i;j<i+3;j++){
          uv[j*2]=this.p[j*3+(!flat&&x>z?2:0)]
          uv[j*2+1]=this.p[j*3+(flat?2:1)]
        }
      }
      this.mapping.forEach((coords,offset)=>uv.set(coords,offset/3*2))
      g.setAttribute('uv',new T.BufferAttribute(uv,2))
    }
    return g
  }
  // Smooth coincident vertices without welding the longitudinal UV seam.
  static soften(g:T.BufferGeometry,first=0,end=g.getAttribute('position').count){
    const pos=g.getAttribute('position'),n=g.getAttribute('normal')
    const bins=new Map<number,T.Vector3>()
    const key=(i:number)=>Math.round(pos.getX(i)*2000)*1e10+Math.round(pos.getY(i)*2000)*1e5+Math.round(pos.getZ(i)*2000)
    const v=new V()
    for(let i=first;i<end;i++){
      const k=key(i)
      let sum=bins.get(k)
      if(!sum){sum=new V();bins.set(k,sum)}
      sum.add(v.fromBufferAttribute(n,i))
    }
    for(let i=first;i<end;i++){
      const sum=bins.get(key(i))!.normalize()
      if(sum.lengthSq()>.5)n.setXYZ(i,sum.x,sum.y,sum.z)
    }
    return g
  }
  mesh(material:T.Material=matte,shadow=true){
    const m=new T.Mesh(this.geometry(material instanceof T.MeshStandardMaterial),material)
    m.castShadow=shadow
    m.receiveShadow=true
    return m
  }
}
export function softTexture(center=1){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  const gradient=c.createRadialGradient(64,64,0,64,64,64)
  for(let i=0;i<=10;i++)gradient.addColorStop(i/10,'rgba(255,255,255,'+Math.pow(1-i/10,center)+')')
  c.fillStyle=gradient
  c.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}
export const glow=softTexture(2)
export const shadowMat=new T.MeshBasicMaterial({map:softTexture(1.2),transparent:true,depthWrite:false,color:0x171c20,opacity:.84})
const flat=new T.PlaneGeometry(1,1).rotateX(-PI/2)
export function shade(parent:T.Object3D,p:Vec,w:number,d:number){
  const m=new T.Mesh(flat,shadowMat)
  m.position.set(p.x,.018,p.z)
  m.scale.set(w,1,d)
  parent.add(m)
  return m
}
