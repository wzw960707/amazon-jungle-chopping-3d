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
  constructor(){
    const mat=new T.ShaderMaterial({
      uniforms:{colorMap:{value:this.target.texture},depthMap:{value:this.target.depthTexture}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D colorMap,depthMap;
        varying vec2 v;
        void main(){
          gl_FragDepth=texture2D(depthMap,v).r;
          gl_FragColor=texture2D(colorMap,v);
          #include <colorspace_fragment>
        }`
    })
    this.screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
    this.target.texture.colorSpace=T.SRGBColorSpace
  }
  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,tree:Tree|undefined,dirty:boolean,trees:Tree[]){
    const {position:p,rotation:r}=camera
    const {width,height}=renderer.domElement
    const key=[p.x.toFixed(2),p.z.toFixed(2),Math.round(r.y*20),Math.round(r.x*20),width,height,Math.round(camera.fov)].join()
    for(const t of trees){
      const animate=t===tree||t.state==='falling'||t.state==='growing'||(t.state==='stump'&&t.timer<.45)
      if(animate===this.dynamic.has(t))continue
      if(animate)this.dynamic.add(t)
      else this.dynamic.delete(t)
      t.body.traverse(o=>o.layers.set(animate?1:0))
      dirty=true
    }
    if(dirty||key!==this.key){
      this.key=key
      this.target.setSize(width,height)
      camera.layers.set(0)
      renderer.setRenderTarget(this.target)
      renderer.clear()
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
    }
    const bg=scene.background
    scene.background=null
    renderer.render(this.screen,this.flat)
    camera.layers.set(1)
    renderer.render(scene,camera)
    camera.layers.enable(0)
    scene.background=bg
  }
}
