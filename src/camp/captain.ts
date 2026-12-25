import * as T from 'three'
import { Explorer } from '../game/explorer'
import { Batch, V, sin, cos, PI, glow } from '../world/geo'
import { board, dynamic } from './lodge'

// A moored canoe keeps the captain accessible before the first bridge is built.
export class Captain{
  private boat=new T.Group()
  private skipper=new Explorer(this.boat,true)
  private beacon=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffad37,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  constructor(scene:T.Scene){
    const b=new Batch()
    for(let i=0;i<14;i++){
      const point=(j:number,s:number,top=false)=>{
        const u=j/14,a=sin(PI*u)
        return new V(s*(.09+a**.64*(top?.53:.36)),top?.34+.21*(1-a):-.13,(u-.5)*3.27)
      }
      for(const s of [-1,1]){
        b.quad(point(i,s),point(i+1,s),point(i+1,s,true),point(i,s,true),0x235057,0x18a7a1)
        b.rod(point(i,s,true),point(i+1,s,true),.05,.05,0xe28232)
      }
      b.quad(point(i,1),point(i+1,1),point(i+1,-1),point(i,-1),0x724029)
    }
    for(let j=-4;j<=4;j++)board(b,0,.132,j*.215,.96-.053*Math.abs(j),.068,.199,j%2?0xcd7636:0xeba15a)
    board(b,0,.45,-1.02,.79,.062,.26,0xffbb5e)
    b.rod(new V(-.34,.2,.87),new V(-.34,1.11,.87),.038,.038,0x6f371d)
    b.ball(new V(-.34,.9,.87),.111,.159,.111,0xffc344)
    this.beacon.position.set(-.34,.9,.87)
    this.beacon.scale.setScalar(1.45)
    this.boat.add(b.mesh(undefined,false),this.beacon)
    this.boat.rotation.y=-.66
    this.skipper.root.position.y=.17
    this.skipper.root.rotation.y=-1.25
    dynamic(scene,this.boat)
  }
  tick(t:number,visiting:boolean,night:boolean){
    this.boat.position.set(-6.76,-.163+.028*sin(t*2),1.23)
    this.boat.rotation.z=.032*cos(t*1.7)
    this.beacon.visible=night
    this.skipper.pose(t,visiting||t%7<2.2?'greet':'idle')
  }
}
