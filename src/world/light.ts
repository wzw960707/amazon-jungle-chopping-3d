import * as T from 'three'
import { Batch, V, seed, TAU, PI, sin, cos, glow, unlit, type Vec } from './geo'
import { leaf } from './plants'
import type { Tree } from './tree'

// A small procedural sky strip reflected about the rippling surface normal.
// With no second scene pass the river stays animated on the cached renderer.
function riverBank(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=256
  const c=canvas.getContext('2d')!,random=seed(497)
  const sky=c.createLinearGradient(0,256,0,0)
  sky.addColorStop(0,'#a3ffef');sky.addColorStop(.4,'#fffbd7');sky.addColorStop(1,'#8ee5ff')
  c.fillStyle=sky;c.fillRect(0,0,1024,256)
  for(let layer=0;layer<3;layer++){
    c.fillStyle=['#53a7a2','#176858','#0c454a'][layer]
    for(let i=0;i<48;i++){
      const x=random()*1024,y=38+layer*55+random()*61
      c.fillRect(x,y,3+random()*8,256-y)
      for(let j=0;j<5;j++){
        c.beginPath()
        c.ellipse(x+random()*51-24,y+random()*30,12+random()*17,15+random()*29,random()*2,0,TAU)
        c.fill()
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function stream(clock:{value:number},sun:T.DirectionalLight){
  const material=new T.MeshLambertMaterial({color:0x15adac,emissive:0x0b797b,emissiveIntensity:.32})
  const sky=riverBank()
  material.onBeforeCompile=s=>{
    s.uniforms.bank={value:sky}
    s.uniforms.flow=clock
    s.uniforms.riverSun={value:sun.position}
    s.uniforms.riverTint={value:sun.color}
    s.vertexShader='varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      surface=(modelMatrix * vec4(transformed,1.)).xyz;`)
    s.fragmentShader='uniform sampler2D bank; uniform float flow; uniform vec3 riverSun,riverTint; varying vec3 surface;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=surface.xz;
      float a=sin(p.y*11.0-flow*2.2+1.4*sin(p.x*3.+flow*.76));
      float b=sin(p.y*27.0+p.x*4.0-flow*3.7+cos(p.x*5.4-flow));
      float c=sin(dot(p,vec2(6.2,3.4))+flow*1.07+sin(p.x*4.-flow*.54));
      vec3 n=normalize(vec3(b*.042+c*.046,1.,a*.059+b*.048));
      vec3 eye=normalize(cameraPosition-surface);
      vec3 r=reflect(-eye,n);
      vec3 shore=texture2D(bank,vec2(atan(r.z,r.x)/6.283185+.5,clamp(r.y*1.65,0.,1.))).rgb;
      float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      vec3 tint=mix(vec3(.006,.065,.095),vec3(.8,1.,.93),min(1.,length(outgoingLight)*1.65));
      outgoingLight=mix(outgoingLight,shore*tint,0.28+.46*edge);
      float sunPath=pow(max(0.,dot(r,normalize(riverSun))),72.);
      outgoingLight+=riverTint*tint*sunPath*1.8+tint*smoothstep(1.95,2.36,a+b+.41*c)*.52;
      #include <opaque_fragment>`)
  }
  return material
}

// A feathered shaft is shared by all the overlapping gaps in the canopy.
export function lightShafts(){
  const random=seed(457),geo=new T.BufferGeometry()
  const pos:number[]=[],uv:number[]=[]
  for(let i=0;i<19;i++){
    const x=i<5?-1.45-i*.46:random()*16-7,z=i<5?-3-i*.27:random()*11-9
    const w=.13+random()**2*1.32
    const push=(u:number,v:number)=>{
      pos.push(x+u*w*(1-v*.62)-v*6.7,v*9,z+v*1.9)
      uv.push(u,v)
    }
    push(0,0);push(1,0);push(0,1)
    push(1,0);push(1,1);push(0,1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const canvas=document.createElement('canvas')
  canvas.width=64;canvas.height=128
  const c=canvas.getContext('2d')!,g=c.createLinearGradient(0,0,64,0)
  for(let i=0;i<=16;i++)g.addColorStop(i/16,'rgba(255,255,255,'+sin(i*PI/16)**2+')')
  c.fillStyle=g;c.fillRect(0,0,64,128)
  const h=c.createLinearGradient(0,0,0,128)
  h.addColorStop(0,'#fff0');h.addColorStop(.41,'#fff');h.addColorStop(.83,'#fffa');h.addColorStop(1,'#fff0')
  c.globalCompositeOperation='destination-in'
  c.fillStyle=h;c.fillRect(0,0,64,128)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,opacity:.165,color:0xffed9d,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true
  }))
  mesh.layers.set(1)
  return mesh
}

export class Drifts{
  private leaflets:T.InstancedMesh
  private dummy=new T.Object3D()
  private knots:T.Points<T.BufferGeometry,T.PointsMaterial>
  private origins:Vec[]=[]
  constructor(scene:T.Scene,trees:Tree[]){
    const g=new Batch(),rnd=seed(433)
    leaf(g,new V(),0,.23,.04,.045,.056,0xffeb93,3)
    this.leaflets=new T.InstancedMesh(g.geometry(),unlit,42)
    for(let i=0;i<this.leaflets.count;i++){
      this.origins.push(new V(rnd()*19-6,rnd()*8,rnd()*23-15))
      this.leaflets.setColorAt(i,new T.Color([0xff983d,0xacf36b,0xccff59][i%3]))
    }
    const points=new T.BufferGeometry()
    points.setAttribute('position',new T.BufferAttribute(new Float32Array(trees.length*22*3),3))
    this.knots=new T.Points(points,new T.PointsMaterial({
      size:.21,map:glow,color:0xffd64a,transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }))
    for(const obj of [this.knots,this.leaflets]){
      obj.layers.set(1)
      obj.frustumCulled=false
      scene.add(obj)
    }
  }
  tick(t:number,trees:Tree[],night:boolean,wind:number,quality:number){
    const m=this.dummy
    this.leaflets.count=[14,28,42][quality]
    this.origins.forEach((o,i)=>{
      if(i>=this.leaflets.count)return
      const a=t*(.9+i%3*.35)+i*2.4
      m.position.set(o.x+wind*((o.y+t*(.49+i%6*.069))%8)+.73*sin(a)+.24*sin(t*2),8-(o.y+t*(.49+i%6*.069))%8,o.z+cos(a)*.63)
      m.rotation.set(sin(a)*.93,a*1.6,cos(2*a))
      m.scale.setScalar((night?.36:.74)*Math.min(m.position.y*2,1))
      m.updateMatrix()
      this.leaflets.setMatrixAt(i,m.matrix)
    })
    this.leaflets.instanceMatrix.needsUpdate=true
    const geo=this.knots.geometry,points=geo.getAttribute('position')
    let index=0
    for(const tree of trees){
      if(!tree.gold||tree.state!=='alive')continue
      for(let i=0;i<22;i++){
        const a=t*.85+i*2.4,r=tree.r+.22+.26*sin(a*4)
        points.setXYZ(index++,tree.pos.x+r*cos(a),.4+(t*.84+i*.62)%3.4,tree.pos.z+r*sin(a))
      }
    }
    geo.setDrawRange(0,index)
    points.needsUpdate=true
  }
}
