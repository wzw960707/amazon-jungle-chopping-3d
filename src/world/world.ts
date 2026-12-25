import * as T from 'three'
import { Batch, V, C, seed, tint, sin, cos, glow, matte, unlit } from './geo'
import { configureSurfaces, surfaceMaterial } from './materials'
import { butterflyWing } from './plants'
import { stream, lightShafts, Drifts } from './light'
import { Weather, gust } from './weather'
import { bank, land } from './land'
import type { Save } from '../game/data'

const light=[
  {sky:0xfff7b9,fog:0x77cec1,sun:0xffebac,top:0xfff4d7,bottom:0x97b8d2,power:2.54,ambient:2.12,x:-11,y:14},
  {sky:0x8de9ff,fog:0x79dbe1,sun:0xfffbdc,top:0xe6ffff,bottom:0xb1c6d4,power:2.3,ambient:2.02,x:4,y:20},
  {sky:0xffac64,fog:0xffae77,sun:0xff913f,top:0xffcebe,bottom:0xba86bc,power:2.7,ambient:1.8,x:15,y:9},
  {sky:0x18234c,fog:0x245581,sun:0x6389ff,top:0x8fb9ff,bottom:0x6454b5,power:1.72,ambient:1.17,x:-8,y:11}
]
export class World{
  scene=new T.Scene()
  trees=land(this.scene)
  sun=new T.DirectionalLight()
  hemi=new T.HemisphereLight()
  fog=new T.FogExp2(0xffffff)
  private flow={value:0}
  river=stream(this.flow,this.sun)
  private drifts=new Drifts(this.scene,this.trees)
  foam=new T.Group()
  weather=new Weather(this.scene)
  time=0
  rain:T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>
  dust:T.Points<T.BufferGeometry,T.PointsMaterial>
  rays=lightShafts()
  shine:T.Sprite
  butterflies:T.Group[]=[]
  private skyMat:T.ShaderMaterial
  private sky:T.Mesh
  private foamDots:T.Points
  private wind={value:0}
  night=false
  raining=false
  constructor(){
    this.scene.background=new C()
    this.scene.fog=this.fog
    this.skyMat=new T.ShaderMaterial({
      uniforms:{top:{value:new C()},horizon:{value:this.fog.color},sun:{value:new V()},
        time:this.flow,night:{value:0},cover:{value:0}},
      vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 top,horizon,sun; uniform float time,night,cover; varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          vec3 col=mix(horizon,top,smoothstep(.02,.91,d.y));
          vec2 p=d.xz/(.28+max(0.,d.y));
          float w=sin(p.x*5.+time*.043)+sin(p.y*7.-time*.031)+.58*sin(p.x*13.+p.y*11.+time*.07);
          w+=.25*sin(p.x*25.+p.y*23.+w*2.);
          vec3 cloud=mix(vec3(1.4,1.31,1.12),horizon*.86,max(night,cover));
          col=mix(col,cloud,smoothstep(.65-cover,1.5,w)*.64*smoothstep(.14,.5,d.y));
          float light=max(dot(d,sun),0.);
          col+=mix(vec3(1.,.71,.36),vec3(.23,.38,.66),night)*(pow(light,26.)+2.*pow(light,640.))*(1.-cover);
          float a=atan(d.x,d.z);
          float ridge=.21+.069*sin(a*6.)+.031*sin(a*17.)+.018*sin(a*36.);
          float low=.13+.042*sin(a*9.)+.019*sin(a*21.);
          col=mix(col,horizon*vec3(.73,.84,.96),1.-smoothstep(ridge-.004,ridge,d.y));
          col=mix(col,horizon*vec3(.52,.74,.81),1.-smoothstep(low-.003,low,d.y));
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side:T.BackSide,depthWrite:false,depthTest:false,fog:false
    })
    this.sky=new T.Mesh(new T.SphereGeometry(61,32,16),this.skyMat)
    this.sky.frustumCulled=false;this.sky.renderOrder=-100
    this.scene.add(this.sky)
    this.sun.castShadow=true
    this.sun.shadow.mapSize.setScalar(2048)
    Object.assign(this.sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:52})
    this.sun.shadow.normalBias=.027
    this.sun.shadow.bias=-.00035
    this.sun.shadow.radius=2
    this.scene.add(this.sun,this.hemi)
    this.sun.layers.enable(1);this.hemi.layers.enable(1)
    // Soft, moving gaps of light through the canopy, in world coordinates.
    matte.onBeforeCompile=(s)=>{
      s.uniforms.wind=this.wind
      s.uniforms.wet=this.weather.wet
      s.uniforms.clockTime=this.flow
      s.vertexShader='uniform float clockTime,wind; varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 loc=(modelMatrix*vec4(transformed,1.)).xyz;
        float wave=wind*(.68+.53*sin(clockTime*2.4-loc.x*.83-loc.z*.41));
        float greenery=smoothstep(.0,.15,color.g-color.r);
        float flex=smoothstep(2.,10.,loc.y)*.32+greenery*smoothstep(.02,1.6,loc.y)*.09;
        transformed.xz+=vec2(1.,.42)*flex*wave;
      `).replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader='uniform float wind,wet; varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=wp.xz+vec2(wp.y*.57,wp.y*.26);
        float w=sin(q.x*4.5+wind)+cos(q.y*5.2+q.x*1.1)+sin(7.*q.y-3.*q.x+wind*.5)+.52*sin(q.x*13.5+q.y*16.);
        outgoingLight *= mix(vec3(.72,.84,.98),vec3(1.52,1.36,1.04),smoothstep(.39,1.94,w))
          *mix(.78,1.04,smoothstep(-.1,2.,wp.y));
        float gleam=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.69,.78,.85)+vec3(.26,.4,.5)*gleam*(.49+.32*sin(q.x*12.+q.y*4.)),wet);
        #include <opaque_fragment>`)
    }
    for(const m of [surfaceMaterial('leaf'),surfaceMaterial('bark'),surfaceMaterial('earth'),surfaceMaterial('rock')]){
      m.onBeforeCompile=matte.onBeforeCompile
    }
    const rnd=seed(56)
    const water=new T.Mesh(new T.PlaneGeometry(19,56).rotateX(-Math.PI/2),this.river)
    water.position.set(-3.1,-.122,-3)
    water.layers.set(1)
    water.receiveShadow=true
    const ripples=new Batch(),falls=new Batch()
    for(let i=0;i<290;i++){
      const v=new V(-3-rnd()*6,-.108,11-rnd()*28)
      const l=.07+rnd()**3*.58
      ripples.tri(v,v.clone().add(new V(l,0,0)),v.clone().add(new V(.08,0,.05)),i%4===0?0xfffaca:0x79f2cb)
    }
    for(let i=0;i<9;i++){
      const x=-8.64+i*.6
      falls.ball(new V(x,1.29,-12.14),1.18,2.64,1.38,i%2?0x376054:0x42685a,i)
      falls.ball(new V(x,3.34,-12.13),1.12,.65,1.26,0x70a624,i)
    }
    for(let i=0;i<24;i++){
      const x=-7.34+i*.093,y=3.36+rnd()*.19,z=-11.1+rnd()*.25
      falls.rod(new V(x,y,z),new V(x,0,z+1),.1,.18,tint(0x72f6ff,.59+rnd()*.92),5,0xfaffff)
      falls.ball(new V(x,.05,z+1),.75,.49,.77,0xc3fffa,0,true)
    }
    this.foam.add(ripples.mesh(unlit,false))
    const foamPos:number[]=[]
    for(let i=0;i<160;i++){
      const z=-14+i*.18
      foamPos.push(bank(z)+.07,-.102,z)
    }
    const foamGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(foamPos,3))
    this.foamDots=new T.Points(foamGeo,new T.PointsMaterial({map:glow,color:0xd9ffff,size:.13,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}))
    this.foamDots.frustumCulled=false;this.foamDots.layers.set(1)
    this.scene.add(water,this.foam,falls.mesh(undefined,false),this.foamDots)
    this.shine=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff097,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
    this.shine.position.set(-3.54,3.66,-5.82)
    this.shine.scale.setScalar(7.9)
    const drops=[],dust=[]
    for(let i=0;i<2000;i++){
      const x=rnd()*26-13,y=rnd()*11,z=rnd()*26-13
      drops.push(x,y,z,x+.036,y+.25,z)
      if(i<720)dust.push(x,y*.52,z)
    }
    const geometry=(p:number[])=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
    this.rain=new T.LineSegments(geometry(drops),new T.LineBasicMaterial({color:0xd2f7ff,transparent:true,depthWrite:false,opacity:.37}))
    this.dust=new T.Points(geometry(dust),new T.PointsMaterial({color:0xffed7e,map:glow,size:.14,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    this.scene.add(this.rain,this.dust,this.rays,this.shine)
    for(const obj of [this.rain,this.dust,this.foam])obj.traverse(o=>o.layers.set(1))
    const wing=butterflyWing()
    for(let i=0;i<12;i++){
      const b=new T.Group()
      for(const s of [-1,1]){
        const m=new T.Mesh(wing,unlit)
        m.scale.x=s
        b.add(m)
      }
      b.position.set(i===0?-1.6:rnd()*13-4,1,i===0?-.94:rnd()*18-10)
      b.traverse(o=>o.layers.set(1))
      this.scene.add(b)
      this.butterflies.push(b)
    }
  }
  configure(data:Save,renderer:T.WebGLRenderer){
    const {time,weather,quality}=data, l=light[time]
    this.night=time===3
    this.time=time
    this.weather.quality=quality
    configureSurfaces(quality)
    this.weather.flashes=data.flashes
    this.weather.select(weather)
    this.dust.geometry.setDrawRange(0,[220,460,720][quality])
    this.sun.color.set(l.sun)
    this.sun.position.set(l.x,l.y,8)
    this.illuminate()
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.12
    renderer.outputColorSpace=T.SRGBColorSpace
    this.skyMat.uniforms.sun.value.copy(this.sun.position).normalize()
    this.skyMat.uniforms.night.value=this.night?1:0
    this.hemi.color.set(l.top)
    this.hemi.groundColor.set(l.bottom)
    this.river.color.set(this.night?0x147195:time===2?0x498d97:0x15adac)
    this.river.emissiveIntensity=this.night?.24:.32
    this.dust.material.color.set(this.night?0x76ffef:0xffec86)
    this.dust.material.size=time>=2?.34:.16
    this.shine.material.color.set(l.sun)
    this.rays.scale.x=time===2?-1:1
    this.rays.material.color.set(time===2?0xffaf4a:0xfff0b4)
    renderer.shadowMap.enabled=quality>0
    renderer.shadowMap.type=T.PCFSoftShadowMap
    const side=quality===2?2048:navigator.hardwareConcurrency<=2?768:1024
    if(this.sun.shadow.mapSize.x!==side){
      this.sun.shadow.mapSize.setScalar(side)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map=null
    }
    this.sun.shadow.camera.layers.enable(1)
    this.sun.shadow.autoUpdate=false
    this.sun.shadow.needsUpdate=true
  }
  private tint=new C()
  private illuminate(){
    const w=this.weather,l=light[this.time],sky=this.scene.background as T.Color
    this.raining=this.rain.visible=w.rain>.01
    this.fog.color.set(l.fog).lerp(this.tint.set(this.night?0x253348:0x7594ad),w.cover*.85)
      .lerp(this.tint.set(this.night?0x506380:0xffdda3),w.clear*.44)
    this.fog.density=.061+.046*w.mist+.018*w.storm
    sky.set(l.sky).lerp(this.tint.set(this.night?0x111e42:0x485974),w.cover)
      .lerp(this.tint.set(0xd7ecff),w.flash)
    this.skyMat.uniforms.top.value.copy(sky)
    this.skyMat.uniforms.cover.value=w.cover
    this.sun.intensity=l.power*(1-.84*w.cover+.33*w.clear)+w.flash*4
    this.hemi.intensity=l.ambient*(1-.33*w.cover)+w.flash*2
    this.sun.color.set(l.sun).lerp(this.tint.set(0xffcf73),.41*w.clear)
    this.hemi.color.set(l.top).lerp(this.tint.set(0x9fc3f4),w.cover*.64)
    this.rays.visible=this.shine.visible=!this.night&&w.cover<.69
    this.shine.material.opacity=(this.time===1?.32:.67)*(1-w.cover)+w.clear*.27
    this.rays.material.color.set(this.time===2?0xffaf4a:0xfff0b4).lerp(this.tint.set(0xffbf50),w.clear)
  }
  tick(dt:number,t:number,cam:T.Camera){
    const w=this.weather
    w.tick(dt,t,cam,this.night)
    this.illuminate()
    this.flow.value=t
    this.sky.position.copy(cam.position)
    this.wind.value=gust(t,w.wind)
    this.drifts.tick(t,this.trees,this.night,w.wind,w.quality)
    this.rays.position.x=sin(t*.24)*.21
    this.rays.material.opacity=(.162+sin(t*.95)*.023)*(1-w.cover)+w.clear*.24
    this.foam.position.z=sin(t*.59)*.44
    const foamAttr=this.foamDots.geometry.getAttribute('position')
    const foamCount=[56,112,160][w.quality]
    this.foamDots.geometry.setDrawRange(0,foamCount)
    for(let i=0;i<foamCount;i++){
      const z=-14+28*(i+.24*sin(t*1.4+i))/foamCount
      foamAttr.setXYZ(i,bank(z)+.14+.077*sin(i*7.2)+sin(t*2.8+i)*.035,-.101+sin(t*4+i)*.008,z)
    }
    foamAttr.needsUpdate=true
    ;(this.foamDots.material as T.PointsMaterial).opacity=.25+.3*(1-w.cover)+.15*sin(t*3.1)
    this.dust.position.set(sin(t*.53)*.46+w.wind*1.1,sin(t)*.19,cos(t*.61)*.39)
    this.dust.material.opacity=(.84+.16*sin(t*2.1))*(1-.66*w.rain)
    if(this.time>=2){
      this.dust.material.size=.34+.085*sin(t*2.6)
      this.dust.material.opacity=.72+.26*sin(t*1.89)
    }
    this.butterflies.forEach((b,i)=>{
      b.rotation.y=t*.8+i
      b.position.y=1.34+sin(t*1.47+i*15)*.43
      b.rotation.z=sin(t*1.42+i)*.18
      b.children.forEach((c,j)=>{
        c.rotation.z=(j?1:-1)*(.49+sin(t*19+i)*.78)
        c.position.x=sin(t*.75+i)*.54
      })
    })
    if(this.raining){
      this.rain.position.set(cam.position.x,0,cam.position.z)
      const pos=this.rain.geometry.getAttribute('position')
      const count=Math.ceil([540,1340,2000][w.quality]*w.rain)*2
      this.rain.geometry.setDrawRange(0,count)
      this.rain.material.opacity=.18+w.rain*.32
      for(let i=0;i<count;i+=2){
        const h=(pos.getY(i)-dt*(8+w.rain*5)+11)%11
        const x=(pos.getX(i)+13+dt*4*w.wind)%26-13
        pos.setXYZ(i,x,h,pos.getZ(i))
        pos.setXYZ(i+1,x-.15*w.wind,h+.28+w.rain*.17,pos.getZ(i))
      }
      pos.needsUpdate=true
    }
  }
}
