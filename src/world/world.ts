import * as T from 'three'
import { C, seed, sin, cos, glow, unlit } from './geo'
import { configureSurfaces } from './materials'
import { Sky } from './sky'
import { butterflyWing } from './plants'
import { stream, waterfall } from './water'
import { lightShafts, Drifts } from './light'
import { Weather, gust } from './weather'
import { land } from './land'
import type { Save } from '../game/data'

const light=[
  {sky:0x81b4d1,fog:0xc4d2bd,sun:0xffdda0,top:0xc3d8e9,bottom:0x8b785c,power:3.85,ambient:1.38,x:-13,y:13,z:6},
  {sky:0x639cc7,fog:0xa8c8c8,sun:0xfff2da,top:0xd2e8ff,bottom:0xa08a65,power:3.48,ambient:1.28,x:5,y:21,z:8},
  {sky:0xba8585,fog:0xecad7c,sun:0xffaa5f,top:0xffdece,bottom:0x9a8377,power:4.25,ambient:1.03,x:-15,y:6,z:-11},
  {sky:0x101b36,fog:0x345372,sun:0x95bcff,top:0x91b5e6,bottom:0x56546c,power:1.08,ambient:.84,x:-12,y:7,z:-10}
]
export class World{
  scene=new T.Scene()
  private flow={value:0}
  private impact={value:new T.Vector3(0,0,-10)}
  splash(point:T.Vector3){
    if(this.weather.quality)this.impact.value.set(point.x,point.z,this.flow.value)
  }
  private wind={value:0}
  trees=land(this.scene,this.wind,this.flow)
  sun=new T.DirectionalLight()
  hemi=new T.HemisphereLight()
  fog=new T.FogExp2(0xffffff)
  private drifts=new Drifts(this.scene,this.trees)
  weather=new Weather(this.scene)
  time=0
  rain:T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>
  dust:T.Points<T.BufferGeometry,T.PointsMaterial>
  rays=lightShafts()
  shine:T.Sprite
  butterflies:T.Group[]=[]
  sky=new Sky()
  private rainfall={value:0}
  private power={value:0}
  surfacesChanged=false
  night=false
  raining=false
  constructor(){
    this.scene.background=new C()
    this.scene.fog=this.fog
    this.scene.add(this.sky.dome)
    this.sun.castShadow=true
    this.sun.shadow.mapSize.setScalar(2048)
    Object.assign(this.sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:52})
    this.sun.shadow.normalBias=.018
    this.sun.shadow.intensity=.86
    this.sun.shadow.bias=-.00023
    this.sun.shadow.radius=2
    this.scene.add(this.sun,this.hemi)
    this.sun.layers.enable(1);this.hemi.layers.enable(1)
    const rnd=seed(56)
    this.scene.add(stream(this.flow,this.sky,this.power,this.rainfall,this.impact))
    waterfall(this.scene,this.sky)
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
    for(const obj of [this.rain,this.dust])obj.traverse(o=>o.layers.set(1))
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
    configureSurfaces(quality,{
      wind:this.wind,wet:this.weather.wet,clockTime:this.flow,solar:this.sky.uniforms.sun,
      lightPower:this.power,grain:this.sky.uniforms.grain
    },()=>{
      this.sun.shadow.needsUpdate=true
      this.surfacesChanged=true
    })
    this.weather.flashes=data.flashes
    this.weather.select(weather)
    this.dust.geometry.setDrawRange(0,[220,460,720][quality])
    this.sun.color.set(l.sun)
    this.sun.position.set(l.x,l.y,l.z)
    this.illuminate()
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.outputColorSpace=T.SRGBColorSpace
    this.sky.uniforms.sun.value.copy(this.sun.position).normalize()
    this.sky.uniforms.night.value=this.night?1:0
    this.hemi.color.set(l.top)
    this.hemi.groundColor.set(l.bottom)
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
    this.fog.density=.038+.043*w.mist+.012*w.storm
    this.sky.uniforms.horizon.value.copy(this.fog.color)
    this.sky.uniforms.time.value=this.flow.value
    sky.set(l.sky).lerp(this.tint.set(this.night?0x111e42:0x485974),w.cover)
      .lerp(this.tint.set(0xd7ecff),w.flash)
    this.sky.uniforms.zenith.value.copy(sky)
    this.sky.uniforms.cover.value=w.cover
    this.power.value=this.sun.intensity=l.power*(1-.84*w.cover+.33*w.clear)+w.flash*4
    this.hemi.intensity=(l.ambient+(w.quality?0:.58))*(1-.33*w.cover)+w.flash*2
    this.sun.color.set(l.sun).lerp(this.tint.set(0xffcf73),.41*w.clear)
    this.hemi.color.set(l.top).lerp(this.tint.set(0x9fc3f4),w.cover*.64)
    this.sky.uniforms.solar.value.copy(this.sun.color)
    this.rays.visible=this.shine.visible=!this.night&&w.cover<.69
    this.shine.material.opacity=(this.time===1?.09:.19)*(1-w.cover)+w.clear*.1
    this.rays.material.color.set(this.time===2?0xffaf4a:0xfff0b4).lerp(this.tint.set(0xffbf50),w.clear)
  }
  tick(dt:number,t:number,cam:T.Camera){
    const w=this.weather
    w.tick(dt,t,cam,this.night)
    this.illuminate()
    this.flow.value=t
    this.sky.dome.position.copy(cam.position)
    this.wind.value=gust(t,w.wind)
    this.drifts.tick(t,this.trees,this.night,w.wind,w.quality)
    this.rays.position.x=sin(t*.24)*.21
    this.rays.material.opacity=(.084+sin(t*.95)*.013)*(1-w.cover)+w.clear*.11
    this.rainfall.value=w.rain
    this.dust.position.set(sin(t*.53)*.46+w.wind*1.1,sin(t)*.19,cos(t*.61)*.39)
    this.dust.material.opacity=(.51+.15*sin(t*2.1))*(1-.66*w.rain)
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
