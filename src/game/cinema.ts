import * as T from 'three'
import { V, sin, cos, PI, type Vec } from '../world/geo'
import type { Tree } from '../world/tree'

type Shot='build'|'fish'|'gold'|'sky'
const duration={build:2.32,fish:2.57,gold:1.44,sky:3.41}
const ease=T.MathUtils.smootherstep

export class Director{
  private age=0
  private kind?:Shot
  private tree?:Tree
  private eye=new V()
  private look=new V()
  private pivot=new T.Object3D()
  focus=4
  get active(){return this.kind!==undefined}
  get slow(){return !!this.kind&&this.kind!=='sky'}
  start(kind:Shot,tree?:Tree){
    if(kind==='gold'&&this.active)return
    this.kind=kind
    this.tree=tree
    this.age=0
  }
  stop(){this.kind=undefined;this.tree=undefined}
  advance(dt:number){
    this.age+=dt
    if(this.kind&&this.age>=duration[this.kind])this.stop()
  }
  frame(cam:T.PerspectiveCamera,t:number,breathing:boolean,hook:Vec,fireworks:Vec,level:number){
    const shot=this.kind
    if(breathing){
      cam.position.y+=sin(t*.88)*.019
      cam.rotateZ(.0022*sin(t*.66))
      cam.fov+=sin(t*.81)*.24
    }
    if(!shot)return
    const p=this.eye,a=this.look,u=this.age/duration[shot],portrait=cam.aspect<.87
    const weight=ease(u,0,.19)*(1-ease(u,.76,1))
    let fov=portrait?68:51
    if(shot==='build'){
      const angle=.78-u*1.35,r=portrait?7.4:5.7
      p.set(-4.52+cos(angle)*r,2.14+1.75*sin(PI*u),4.68+sin(angle)*r)
      a.set(-4.73,level===1?.58:level<3?1.26:1.78,4.68)
    }else if(shot==='fish'){
      a.copy(hook)
      p.copy(a)
      p.x+=portrait?2.31:1.49
      p.y+=.68-.41*u
      p.z+=.19+.86*u
      fov=portrait?61:43
    }else if(shot==='gold'&&this.tree){
      const tree=this.tree,d=tree.direction
      const slide=(portrait?2.64:1.82)+u*.85
      p.copy(tree.pos).addScaledVector(d,portrait?-4.63:-3.07)
      p.x+=d.z*slide;p.z-=d.x*slide;p.y=1.21+u
      a.copy(tree.pos).addScaledVector(d,tree.h*(.12+.21*u))
      a.y=2.95-1.95*u
    }else{
      // An open stretch over the water keeps the shells clear of the canopy.
      p.set(-5.36+u*.45,2.47,2.01)
      a.copy(fireworks)
      fov=portrait?74:49
    }
    this.pivot.position.copy(p)
    this.pivot.lookAt(a)
    // Object3D looks along +Z, the camera looks along -Z.
    this.pivot.rotateY(PI)
    cam.position.lerp(p,weight)
    cam.quaternion.slerp(this.pivot.quaternion,weight)
    cam.fov+=(fov-cam.fov)*weight
    this.focus=T.MathUtils.lerp(this.focus,p.distanceTo(a),weight)
  }
}

// A single full-screen pass samples scene depth; the HUD and first-person
// weapon are drawn afterwards. No render target is created on the lite path.
export class Lens{
  private image=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  private scene=new T.Scene()
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  private pixel=new T.Vector2()
  private depth=new V()
  constructor(){
    this.image.texture.colorSpace=T.SRGBColorSpace
    const shader=new T.ShaderMaterial({
      uniforms:{source:{value:this.image.texture},zMap:{value:this.image.depthTexture},
        pixel:{value:this.pixel},lens:{value:this.depth}},
      depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v;
        uniform sampler2D source,zMap;
        uniform vec2 pixel;
        uniform vec3 lens;
        void main(){
          float z=texture2D(zMap,v).x;
          float dist=lens.x*lens.y/(lens.y-z*(lens.y-lens.x));
          float blur=smoothstep(.38,1.7,abs(dist-lens.z)/max(lens.z,1.));
          vec3 c=texture2D(source,v).rgb;
          vec3 soft=vec3(0.),bloom=vec3(0.);
          for(int i=0;i<8;++i){
            float angle=float(i)*2.4;
            vec2 d=vec2(cos(angle),sin(angle))*(1.+float(i)*.17);
            vec3 tap=texture2D(source,v+pixel*d*(1.+blur*.78)).rgb;
            soft+=tap;
            bloom+=tap*smoothstep(.58,.99,max(max(tap.r,tap.g),tap.b));
          }
          c=mix(c,soft*.125,blur*.81)+bloom*.019;
          c*=mix(vec3(.93,1.02,1.07),vec3(1.08,1.01,.92),smoothstep(.07,.7,c.g));
          c*=1.-.39*dot(v-.5,v-.5);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  }
  draw(r:T.WebGLRenderer,world:T.Scene,c:T.PerspectiveCamera,focus:number){
    const {width,height}=r.domElement
    this.image.setSize(width,height)
    this.pixel.set(1/width,1/height)
    this.depth.set(c.near,c.far,focus)
    r.setRenderTarget(this.image)
    r.clear()
    r.render(world,c)
    r.setRenderTarget(null)
    r.render(this.scene,this.camera)
  }
  release(){
    this.image.dispose()
    const quad=this.scene.children[0] as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
    quad.geometry.dispose()
    quad.material.dispose()
  }
}
