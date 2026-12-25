import * as T from 'three'
import { Batch, V, seed, sin, cos, glow } from './geo'
import { bankGLSL } from './shore'
import { mossRock } from './land'
import { surfaceMaterial } from './materials'
import type { Sky } from './sky'

// Sum periodic waves of different wavelengths and store their derivatives.
// Sampling this normal field twice costs two fetches regardless of wave count.
function waves(){
  const n=256,data=new Uint8Array(n*n*4),rnd=seed(814)
  const slopes=new Float32Array(n*n*2)
  for(let j=0;j<38;j++){
    const f=2+j*1.18,a=rnd()*Math.PI*2
    const x=Math.round(cos(a)*f),z=Math.round(sin(a)*f)
    const phase=rnd()*6.28,amp=.18/(f*Math.sqrt(1+f*.07))
    for(let v=0,i=0;v<n;v++)for(let u=0;u<n;u++){
      const h=amp*cos(phase+(x*u+z*v)*Math.PI*2/n)
      slopes[i++]+=h*x
      slopes[i++]+=h*z
    }
  }
  for(let k=0;k<n*n;k++){
    data[4*k]=128+127*Math.tanh(slopes[2*k])
    data[4*k+1]=128+127*Math.tanh(slopes[2*k+1])
    data[4*k+2]=rnd()*255
    data[4*k+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function stream(flow:{value:number},sky:Sky,power:{value:number},rain:{value:number},impact:{value:T.Vector3}){
  const river=new T.MeshStandardMaterial({color:0x345849,roughness:.22,transparent:true})
  const water=new T.Mesh(new T.PlaneGeometry(19,56,52,146).rotateX(-Math.PI/2),river)
  water.position.set(-3.1,-.122,-3)
  water.layers.set(1)
  water.renderOrder=-2
  water.receiveShadow=true
  const bank=waves()
  river.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{...sky.uniforms,bank:{value:bank},flow,power,rain,impact})
    s.vertexShader='uniform float flow; varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=.009*sin(position.z*4.-flow*1.4+sin(position.x*2.))+.005*cos(position.x*5.+flow*1.3);
      surface=(modelMatrix*vec4(transformed,1.)).xyz;`)
    s.fragmentShader=`
      uniform sampler2D bank,grain;
      uniform float flow,power,rain;
      uniform vec3 sun,solar,horizon,zenith,impact;
      varying vec3 surface;
      ${bankGLSL}
      vec2 rainRing(vec2 p){
        vec2 seed=texture2D(bank,(floor(p)+.5)/256.).rb;
        float age=fract(flow*1.52+seed.y);
        vec2 delta=fract(p)-.5-(seed-.5)*.18;
        float radius=length(delta),phase=radius-.39*age;
        float wave=sin(phase*108.)*exp(-880.*phase*phase);
        return delta/max(radius,.001)*wave*(1.-age)*smoothstep(.03,.12,age);
      }
    `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 p=surface.xz;
      vec2 current=vec2(.013*sin(p.y*.83+flow*.47),-.071*flow);
      vec2 a=texture2D(bank,p*vec2(.196,.34)+current).rg-.5;
      vec2 b=texture2D(bank,mat2(.32,-.65,.65,.32)*p+current.yx*.77+.047*a).rg-.5;
      vec2 slope=(a+.61*b)*vec2(.27,.43)*(1.+rain*.63);
      if(rain>.01)slope+=.19*rain*(rainRing(p*2.4)+rainRing(p*3.47+.53));
      float age=flow-impact.z;
      if(age<1.5){
        vec2 delta=p-impact.xy;
        float radius=length(delta);
        float wave=radius-1.17*age;
        float wake=sin(wave*46.)*exp(-wave*wave*13.)*(1.-age/1.5);
        slope+=.26*wake*delta/max(.001,radius);
      }
      vec3 ripple=normalize(vec3(slope.x,1.,slope.y));
      normal=mat3(viewMatrix)*ripple;
    `).replace('#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-surface);
      vec3 reflection=reflect(-eye,ripple);
      float facing=clamp(dot(eye,ripple),0.,1.);
      float fresnel=.034+.966*pow(1.-facing,5.);
      float distanceToBank=min(bankX(p.y)-p.x,p.x+8.6);
      float depth=smoothstep(-.09,1.5,distanceToBank+.11*a.x);
      vec3 reflected=mix(horizon,zenith,smoothstep(.13,.82,reflection.y));
      #ifdef ENVMAP_TYPE_CUBE_UV
        reflected=textureCubeUV(envMap,reflection,.095+.12*rain).rgb;
      #else
        reflected*=mix(vec3(.18,.34,.23),vec3(.98),smoothstep(.12,.48,reflection.y+b.x*.19));
      #endif
      // Suspended sediment warms the shallows. Keep enough transmission for
      // the real submerged shingle, pilings and approaching fish to show.
      vec3 body=totalDiffuse*mix(vec3(1.64,1.19,.89),vec3(.64,.92,.91),depth);
      outgoingLight=mix(body,reflected,.14+.76*fresnel)+.58*totalSpecular;
      vec3 h=normalize(eye+sun);
      float glint=pow(max(dot(h,ripple),0.),840.);
      float path=pow(max(dot(reflection,sun),0.),54.);
      outgoingLight+=solar*power*(glint*2.2+path*.18);
      float froth=texture2D(grain,p*.119+current*.25).r;
      float surge=distanceToBank-.085-.095*sin(flow*2.6+p.y*4.+b.x*4.)-.21*a.y;
      float wash=exp(-abs(surge)*11.)*smoothstep(.22,.73,froth+.48*b.y);
      float rapid=1.-smoothstep(.15,1.36,length((p-vec2(-6.2,-10.13))*vec2(.71,1.)));
      wash=max(wash,rapid*smoothstep(.15,.57,froth+a.x));
      outgoingLight=mix(outgoingLight,horizon*1.37,wash*.85);
      diffuseColor.a=clamp(.17+.64*depth+.36*fresnel+wash*.55,.16,.97);
      #include <opaque_fragment>`)
  }
  return water
}

export function waterfall(scene:T.Scene,sky:Sky){
  const cliff=new Batch(),rnd=seed(442)
  for(let i=0;i<13;i++){
    const x=-10.4+i*.67
    mossRock(cliff,new V(x,1.01,-12.33+rnd()*.35),1.23,2.36+rnd()*.77,1.4,i)
  }
  const rocks=cliff.mesh(surfaceMaterial('rock'))
  Batch.soften(rocks.geometry)
  scene.add(rocks)
  const sheet=new T.Mesh(new T.PlaneGeometry(2.52,3.57,12,32),new T.ShaderMaterial({
    uniforms:sky.uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`varying vec2 v;
      void main(){
        v=uv;
        vec3 p=position;
        p.z+=1.23*sqrt(1.-uv.y)+.08*sin(p.x*10.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 v;uniform sampler2D grain;uniform vec3 horizon;uniform float time;
      void main(){
        float u=v.x+.011*sin(v.y*11.+time*2.);
        float streak=texture2D(grain,vec2(u*.46,.18)).r;
        float f=texture2D(grain,vec2(u*.77,.044*v.y+time*.11)).r;
        float a=smoothstep(.01,.21,min(v.x,1.-v.x))*smoothstep(.21,.68,streak*.57+.57*f);
        gl_FragColor=vec4(horizon*vec3(.88,1.11,1.21)*(.71+f),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sheet.position.set(-6.2,1.64,-11.25)
  sheet.layers.set(1)
  scene.add(sheet)
  const mist=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,opacity:.68,depthWrite:false}))
  mist.position.set(-6.26,.16,-9.93)
  mist.scale.set(4.8,1.54,1)
  mist.layers.set(1)
  scene.add(mist)
}
