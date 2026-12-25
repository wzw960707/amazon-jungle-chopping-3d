import * as T from 'three'
import { bankGLSL } from './shore'
import bark from '../art/bark.webp'
import barkNR from '../art/bark-nr.webp'
import earth from '../art/earth.webp'
import earthNR from '../art/earth-nr.webp'
import rock from '../art/rock.webp'
import rockNR from '../art/rock-nr.webp'
import sand from '../art/sand.webp'
import sandNR from '../art/sand-nr.webp'
import leaf from '../art/leaf.webp'
import leafNR from '../art/leaf-nr.webp'
import spray from '../art/spray.webp'
import wood from '../art/wood.webp'
import woodNR from '../art/wood-nr.webp'
import metal from '../art/metal.webp'
import metalNR from '../art/metal-nr.webp'

const maps={
  bark:[bark,barkNR,.61],leaf:[leaf,leafNR,1],earth:[earth,earthNR,.32],
  rock:[rock,rockNR,.72],wood:[wood,woodNR,.85],metal:[metal,metalNR,2],
  spray:[spray,null,1]
} as const
type Surface=keyof typeof maps
type Climate={
  wind:{value:number},wet:{value:number},clockTime:{value:number},
  solar:{value:T.Vector3},lightPower:{value:number},grain:{value:T.Texture}
}
const materials=new Map<Surface,T.MeshStandardMaterial>()
const loader=new T.TextureLoader()
const strand={value:null as T.Texture|null},strandNR={...strand}
let level=-1
export function surfaceMaterial(kind:Surface){
  let mat=materials.get(kind)
  if(!mat){
    mat=new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,metalness:kind==='metal'?.93:0,
      alphaTest:kind==='spray'?.36:0
    })
    mat.customProgramCacheKey=()=>kind
    materials.set(kind,mat)
  }
  return mat
}

function climateShader(kind:Surface,m:T.MeshStandardMaterial,weather:Climate){
  const leaves=kind==='spray'||kind==='leaf',soil=kind==='earth'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,weather,{strand,strandNR})
    s.vertexShader='uniform float wind, clockTime; varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wp=(modelMatrix*vec4(transformed,1.)).xyz;
      ${leaves?`
      float sway=sin(wp.x*.93+wp.z*.57-clockTime*2.6)+.42*sin(wp.z*3.4+clockTime*4.);
      float bend=smoothstep(0.,1.3,wp.y)*.058+smoothstep(2.,11.,wp.y)*.32;
      transformed.xz+=vec2(1.,.38)*wind*bend*(.65+.58*sway);
      transformed.y+=.022*wind*uv.y*sin(clockTime*5.+wp.x*4.);
      `:''}
    `)
    s.fragmentShader=`
      varying vec3 wp;
      uniform float wet,lightPower,wind;
      uniform vec3 solar;
      uniform sampler2D grain,strand,strandNR;
      ${bankGLSL}
    `+s.fragmentShader
    if(soil)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 bed=wp.xz*.82;
      float shore=1.-smoothstep(.22,1.38,wp.x-bankX(wp.z)+.28*(texture2D(grain,wp.xz*.043).r-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(strand,bed).rgb,shore);
    `)
    // X and Y of the tangent normal and roughness share one linear fetch.
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=roughness;
      #ifdef USE_ROUGHNESSMAP
        vec3 packedNR=texture2D(roughnessMap,vRoughnessMapUv).rgb;
        ${soil?'packedNR=mix(packedNR,texture2D(strandNR,bed).rgb,shore);':''}
        roughnessFactor*=packedNR.b;
      #endif
      roughnessFactor=max(.155,roughnessFactor*(1.-wet*${kind==='metal'?'.08':'.43'}));
      diffuseColor.rgb*=1.-wet*${kind==='metal'?'.015':'.18'};
    `).replace('#include <normal_fragment_maps>',`
      #ifdef USE_NORMALMAP
        vec2 xy=(packedNR.rg*2.-1.)*normalScale;
        normal=normalize(tbn*vec3(xy,sqrt(max(.025,1.-dot(xy,xy)))));
      #endif
    `)
    if(kind!=='metal'&&kind!=='wood')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=(wp.xz-solar.xz*wp.y/max(.3,solar.y))*.013+wind*.001;
      float gaps=texture2D(grain,p).r*.62+texture2D(grain,p*3.7).r*.38;
      float dappling=smoothstep(.48,.73,gaps)*clamp(lightPower*.31,0.,1.);
      outgoingLight*=mix(vec3(.89,.96,1.),vec3(1.46,1.29,.98),dappling);
      ${leaves?`
        vec3 sunView=mat3(viewMatrix)*solar;
        float back=max(0.,-dot(sunView,normal));
        float halo=pow(max(0.,-dot(normalize(vViewPosition),sunView)),4.);
        outgoingLight+=diffuseColor.rgb*vec3(1.28,1.07,.38)*(.04+.17*halo)*back*lightPower;
      `:''}
      #include <opaque_fragment>
    `)
  }
}

export function releaseSurfaceTextures(){
  strand.value?.dispose()
  strandNR.value?.dispose()
  for(const m of materials.values()){
    m.map?.dispose()
    m.normalMap?.dispose()
  }
}

export function configureSurfaces(quality:number,weather:Climate,refresh:()=>void){
  if(level===quality)return
  level=quality
  const texture=(url:string,repeat:number,color=true)=>{
    const t=loader.load(url,loaded=>{
      if(!quality&&loaded.image.width>256){
        const small=document.createElement('canvas')
        small.width=small.height=256
        small.getContext('2d')!.drawImage(loaded.image,0,0,256,256)
        loaded.image=small
      }
      refresh()
    })
    if(color)t.colorSpace=T.SRGBColorSpace
    if(url!==spray)t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.setScalar(repeat)
    t.anisotropy=[1,2,4][quality]
    return t
  }
  releaseSurfaceTextures()
  strand.value=texture(sand,1)
  strandNR.value=quality?texture(sandNR,1,false):null
  for(const kind of Object.keys(maps) as Surface[]){
    const m=surfaceMaterial(kind),[color,nr,repeat]=maps[kind]
    m.map=texture(color,repeat)
    m.normalMap=m.roughnessMap=quality&&nr?texture(nr,repeat,false):null
    m.roughness=m.normalMap?1:kind==='metal'?.39:kind==='leaf'||kind==='spray'?.63:.89
    m.normalScale.setScalar(kind==='bark'?.86:.68)
    climateShader(kind,m,weather)
    m.needsUpdate=true
  }
}
