import * as T from 'three'
import { V, sin, cos, PI, type Vec } from '../world/geo'
import { hearth } from '../camp/hearth'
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

// Keep HDR energy through the cache and tone map only on the final composite.
// Extract highlights at quarter resolution. Two mip levels give a narrow halo
// and a much softer outer glow without blurring dark leaves or the HUD.
export class Lens{
  private image:T.WebGLRenderTarget
  private glow:T.WebGLRenderTarget
  private screen=new T.Scene()
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  private quad:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private threshold:T.ShaderMaterial
  private composite:T.ShaderMaterial
  private pixel=new T.Vector2()
  private depth=new V()
  private heat=new T.Vector4()
  constructor(r:T.WebGLRenderer){
    const hdr=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float')
    const type=hdr?T.HalfFloatType:T.UnsignedByteType
    this.image=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
    this.glow=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const pass=(fragmentShader:string)=>new T.ShaderMaterial({
      uniforms:{source:{value:this.image.texture},zMap:{value:this.image.depthTexture},
        halo:{value:this.glow.texture},heat:{value:this.heat},pixel:{value:this.pixel},lens:{value:this.depth}},
      depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v;
        uniform sampler2D source,zMap,halo;
        uniform vec2 pixel;
        uniform vec3 lens;
        uniform vec4 heat;
        float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
        `+fragmentShader
    })
    this.threshold=pass(`
      vec3 bright(vec2 d){
        vec3 c=texture2D(source,v+d*pixel).rgb;
        return min(c,vec3(9.))*smoothstep(.59,1.6,luma(c));
      }
      void main(){
        gl_FragColor=vec4(.25*(bright(vec2(1.))+bright(vec2(-1.))+
          bright(vec2(1.,-1.))+bright(vec2(-1.,1.))),1.);
      }`)
    this.composite=pass(`
      void main(){
        vec2 sampleUV=v;
        if(heat.z>0.){
          vec2 q=(v-heat.xy)/pixel/heat.z;
          float falloff=1.-smoothstep(.05,1.,length(q*vec2(1.68,.86)));
          if(falloff>0.){
            float wave=sin(q.y*17.-heat.w*8.+sin(q.x*13.+heat.w*3.));
            sampleUV.x+=pixel.x*falloff*wave*min(2.4,.035*heat.z);
          }
        }
        vec3 c=texture2D(source,sampleUV).rgb;
        float radius=.62;
        float blur=0.;
        if(lens.z>0.){
          float z=texture2D(zMap,v).r;
          float dist=lens.x*lens.y/(lens.y-z*(lens.y-lens.x));
          blur=smoothstep(.45,1.84,abs(dist-lens.z)/max(lens.z,1.));
          radius+=blur*1.6;
        }
        vec2 d=pixel*radius;
        vec3 avg=.25*(texture2D(source,sampleUV+d).rgb+texture2D(source,sampleUV-d).rgb+
          texture2D(source,sampleUV+vec2(d.x,-d.y)).rgb+texture2D(source,sampleUV+vec2(-d.x,d.y)).rgb);
        float edge=smoothstep(.045,.35,abs(luma(avg-c)));
        c=mix(c,avg,.27*edge+.63*blur);
        c+=textureLod(halo,v,1.).rgb*.105+textureLod(halo,v,2.8).rgb*.145;
        float y=luma(c);
        c=mix(vec3(y),c,.94)*mix(vec3(.93,1.014,1.07),vec3(1.056,1.018,.965),smoothstep(.035,.65,y));
        vec2 offset=v*(1.-v);
        c*=.78+.22*pow(max(0.,16.*offset.x*offset.y),.58);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`)
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.threshold)
    this.screen.add(this.quad)
  }
  begin(r:T.WebGLRenderer){
    const {width,height}=r.domElement
    this.image.setSize(width,height)
    this.glow.setSize(Math.ceil(width/4),Math.ceil(height/4))
    this.pixel.set(1/width,1/height)
    r.setRenderTarget(this.image)
    r.clear()
  }
  finish(r:T.WebGLRenderer,c:T.PerspectiveCamera,focus:number,fireTime:number){
    this.heat.z=0
    if(fireTime>0){
      const p=this.heat.set(hearth.x,hearth.y,hearth.z,1).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix)
      if(p.w>.1)p.set(.5+.5*p.x/p.w,.5+.5*p.y/p.w,.24*c.projectionMatrix.elements[5]/(this.pixel.y*p.w),fireTime)
    }
    this.depth.set(c.near,c.far,focus)
    this.quad.material=this.threshold
    r.setRenderTarget(this.glow)
    r.render(this.screen,this.camera)
    this.quad.material=this.composite
    r.setRenderTarget(null)
    r.render(this.screen,this.camera)
  }
  release(){
    this.image.dispose()
    this.glow.dispose()
    this.quad.geometry.dispose()
    this.threshold.dispose()
    this.composite.dispose()
  }
}
