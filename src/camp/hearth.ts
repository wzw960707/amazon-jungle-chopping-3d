import * as T from 'three'
import { Batch, V, polar, sin, TAU } from '../world/geo'

// Local coordinates in the lodge are rotated a quarter-turn into world space.
export const hearth=new V(-3.73,1.37,3.53)

export function lash(g:Batch,x:number,y:number,z:number,r:number){
  const turns=5,segments=16
  const point=(i:number)=>polar(i*TAU/segments,r+.003*sin(i*1.9),y+i*.023/segments).add(new V(x,0,z))
  for(let i=0;i<turns*segments;i++)
    g.rod(point(i),point(i+1),.013,.013,i%3===1?0x9e7447:0xd8ac71,5,0xb68750,false)
  for(const side of [-1,1]){
    const knot=new V(x+side*r*.28,y+.056,z+r+.013)
    g.rod(point(2+turns*segments-5),knot,.015,.017,0xb38657,6)
    g.rod(knot,new V(x+side*r*.47,y-.061,z+r+.045),.015,.011,0xd8aa69,6)
  }
}

export function flames(time:{value:number}){
  const fire=new T.Mesh(new T.PlaneGeometry(.77,.96),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},
    vertexShader:`varying vec2 v;
      void main(){
        v=uv;
        vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`uniform float time; varying vec2 v;
      void main(){
        float y=v.y;
        float x=v.x-.5+.047*sin(time*6.-y*12.)+.077*y*sin(3.*time+11.*y);
        float tongues=sin(31.*x+time*5.-y*6.)+.6*sin(52.*x-time*7.+y*9.);
        float fuel=1.-pow(abs(x)*2.4,.85)-y*1.25+.094*tongues+.07*sin(14.*time+9.*v.x);
        float alpha=smoothstep(0.,.34,fuel)*smoothstep(.03,.14,y);
        vec3 c=mix(vec3(2.3,.18,.018),vec3(5.,2.8,.51),smoothstep(.16,.72,fuel));
        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  fire.position.y=.39
  return fire
}
