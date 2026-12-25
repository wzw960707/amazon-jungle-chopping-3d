import * as T from 'three'
import { C, V, seed } from './geo'

// One repeatable noise field for clouds, leaf shadows, and the reflection probe.
function noise(){
  const rnd=seed(673)
  const data=new Uint8Array(256*256)
  for(let i=0;i<data.length;i++)data[i]=rnd()*256
  const t=new T.DataTexture(data,256,256,T.RedFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

export class Sky {
  readonly grain=noise()
  readonly uniforms={
    grain:{value:this.grain},zenith:{value:new C()},horizon:{value:new C()},
    solar:{value:new C()},sun:{value:new V()},time:{value:0},
    night:{value:0},cover:{value:0}
  }
  private probe=new T.Scene()
  private generator?:T.PMREMGenerator
  private map?:T.WebGLRenderTarget
  private last=''
  readonly dome:T.Mesh
  constructor(){
    const geometry=new T.SphereGeometry(60,32,16)
    const make=(capture:boolean)=>new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:this.uniforms,defines:capture?{CANOPY:1}:{},
      side:T.BackSide,depthWrite:false,depthTest:false,
      vertexShader:'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
      uniform vec3 zenith,horizon,sun,solar;
      uniform float time,night,cover;
      uniform sampler2D grain;
      varying vec3 ray;
      float fbm(vec2 p){
        return dot(vec4(texture2D(grain,p).r,texture2D(grain,p*2.07).r,
          texture2D(grain,p*4.31).r,texture2D(grain,p*9.43).r),vec4(.48,.28,.16,.08));
      }
      void main(){
        vec3 d=normalize(ray);
        float lum=max(0.,dot(d,sun));
        float day=1.-night;
        vec3 col=mix(horizon*1.24,zenith*1.6,smoothstep(.03,.86,d.y));
        vec2 p=d.xz/(.28+max(0.,d.y));
        float billow=fbm(p*.019+vec2(time*.00046,0.));
        vec3 white=mix(vec3(1.72,1.63,1.49),horizon*.93,max(night,cover));
        col=mix(col,white,smoothstep(.48-.17*cover,.72,billow)*smoothstep(.04,.4,d.y));
        col+=solar*(.46*pow(lum,12.)+1.8*pow(lum,330.)+13.*pow(lum,5100.))*(1.-cover)*(.19+day);
        float detail=fbm(d.xz*.45)-.5;
        float ridge=.19+.22*(fbm(d.xz*.023)-.5)+.036*detail;
        float hill=.115+.16*(fbm(d.zx*.048)-.5)+.067*detail;
        col=mix(horizon*vec3(.73,.82,.91),col,smoothstep(ridge-.003,ridge+.002,d.y));
        col=mix(horizon*vec3(.38,.57,.61),col,smoothstep(hill-.003,hill+.002,d.y));
        #ifdef CANOPY
          // Occlude the lower sky with a broken tree line, leaving high energy
          // windows between crowns. The hemisphere below reflects the forest floor.
          float height=.33+.62*(fbm(d.xz*.051)-.5)+.38*detail;
          float leaves=fbm(d.xy*.12+d.zz*.09);
          float mask=1.-smoothstep(height-.02,height+.025,d.y+leaves*.16-.08);
          mask=max(mask,smoothstep(.55,.72,leaves)*.82);
          vec3 jungle=(horizon+.38*zenith)*vec3(.103,.21,.087)*(.21+leaves*leaves*3.);
          col=mix(col,jungle,mask);
          col=mix(col,horizon*vec3(.117,.084,.048),smoothstep(.04,.52,-d.y));
        #endif
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    }))
    this.dome=make(false)
    this.dome.frustumCulled=false
    this.dome.renderOrder=-100
    this.probe.add(make(true))
  }
  invalidate(){
    // PMREM is a render target. Its old pixels cannot survive context loss.
    this.map?.dispose()
    this.generator?.dispose()
    this.map=this.generator=undefined
    this.last='invalid'
  }
  // Update in weather bands, never per simulation step or for a lightning flash.
  reflect(renderer:T.WebGLRenderer,scene:T.Scene,quality:number,time:number){
    const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
    const key=quality&&hdr?[quality,time,Math.round(this.uniforms.cover.value*4)].join():''
    if(key===this.last)return false
    this.last=key
    const old=this.map
    if(key){
      this.generator??=new T.PMREMGenerator(renderer)
      this.map=this.generator.fromScene(this.probe,0,.1,80,{size:quality===2?128:64})
    }else{
      this.generator?.dispose()
      this.generator=this.map=undefined
    }
    scene.environment=this.map?.texture??null
    scene.environmentIntensity=.86
    old?.dispose()
    return true
  }
}
