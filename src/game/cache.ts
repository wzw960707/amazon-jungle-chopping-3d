import * as T from 'three'
import type { Tree } from '../world/tree'

// On very low-core machines reuse the opaque forest (including depth) while
// stationary. Particles, butterflies, pickups and the active tree stay 3D.
export class ForestCache{
  private target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  private screen=new T.Scene()
  private flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
  private key=''
  private dynamic=new Set<Tree>()
  private lock?:Tree
  private climate=new T.Vector3()
  private lightKey=''
  weather(cover:number,clear:number,flash:number){
    this.climate.set(cover,clear,flash)
  }
  invalidate(){
    this.key=''
    this.target.dispose()
    this.screen.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  }
  private fixed=new T.PerspectiveCamera()
  constructor(){
    const mat=new T.ShaderMaterial({
      uniforms:{climate:{value:this.climate},colorMap:{value:this.target.texture},depthMap:{value:this.target.depthTexture}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform vec3 climate; uniform sampler2D colorMap,depthMap;
        varying vec2 v;
        void main(){
          gl_FragDepth=texture2D(depthMap,v).r;
          gl_FragColor=texture2D(colorMap,v);
          gl_FragColor.rgb+=climate.z*vec3(.43,.53,.7);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
    this.target.texture.colorSpace=T.SRGBColorSpace
  }
  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,tree:Tree|undefined,dirty:boolean,trees:Tree[]){
    const {position:p,rotation:r}=camera
    const {width,height}=renderer.domElement
    const key=[p.x.toFixed(2),p.z.toFixed(2),Math.round(p.y*9),Math.round(r.y*20),Math.round(r.x*20),width,height,Math.round(camera.fov)].join()
    // Only the cut changes on a standing tree. The crown joins the
    // dynamic layer for the fall and regrowth, saving thousands of triangles.
    if(tree!==this.lock){
      if(this.lock)this.lock.band.layers.set(0)
      this.lock=tree
      if(tree)tree.band.layers.set(1)
      dirty=true
    }
    for(const t of trees){
      const animate=t.state==='falling'||t.state==='growing'||(t.state==='stump'&&t.timer<.5)
      if(animate===this.dynamic.has(t))continue
      if(animate)this.dynamic.add(t)
      else this.dynamic.delete(t)
      t.body.traverse(o=>o.layers.set(animate?1:0))
      if(t===tree)t.band.layers.set(1)
      dirty=true
    }
    const mood=[Math.round(this.climate.x*2),Math.round(this.climate.y*2)].join()
    if(dirty||key!==this.key||mood!==this.lightKey){
      this.lightKey=mood
      this.key=key
      this.fixed.copy(camera,false)
      this.fixed.layers.set(1)
      this.target.setSize(width,height)
      camera.layers.set(0)
      const output=renderer.getRenderTarget()
      const type=output?.texture.type??T.UnsignedByteType
      if(this.target.texture.type!==type){
        this.target.dispose()
        this.target.texture.type=type
        this.target.texture.colorSpace=type===T.HalfFloatType?T.NoColorSpace:T.SRGBColorSpace
      }
      renderer.setRenderTarget(this.target)
      renderer.clear()
      renderer.render(scene,camera)
      renderer.setRenderTarget(output)
    }
    const bg=scene.background
    scene.background=null
    renderer.render(this.screen,this.flat)
    renderer.render(scene,this.fixed)
    camera.layers.enable(0)
    scene.background=bg
  }
}
