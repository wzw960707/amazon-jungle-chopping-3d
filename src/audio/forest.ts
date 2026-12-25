import type { Save } from '../game/data'

// No samples or oscillators run until the first user gesture.
export class ForestAudio {
  private ctx?: AudioContext
  private noise!: AudioBuffer
  private fx!: GainNode
  private bed!: GainNode
  private rain!: GainNode
  private breeze!: GainNode
  private nextBird=0
  private nextBug=0
  constructor(private settings:Save){}
  unlock(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      const limiter=c.createDynamicsCompressor()
      limiter.threshold.value=-14
      limiter.ratio.value=5
      limiter.connect(c.destination)
      this.fx=c.createGain();this.fx.connect(limiter)
      this.bed=c.createGain();this.bed.connect(limiter)
      this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
      const a=this.noise.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
      const layer=(freq:number,q:number)=>{
        const n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain()
        n.loop=true;n.buffer=this.noise
        f.type='bandpass';f.frequency.value=freq;f.Q.value=q
        n.connect(f).connect(v).connect(this.bed)
        n.start(0,Math.random()*3)
        v.gain.value=0
        return v
      }
      this.rain=layer(4700,.71)
      this.breeze=layer(485,.62)
      layer(194,1).gain.value=.094
      this.configure()
    }
    if(this.ctx.state==='suspended')void this.ctx.resume()
  }
  configure(){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.fx.gain.setTargetAtTime(this.settings.sound?.82:0,t,.026)
    this.bed.gain.setTargetAtTime(this.settings.sound&&this.settings.ambient?.8:0,t,.11)
    this.rain.gain.setTargetAtTime(this.settings.weather===2?.15:.016,t,.36)
  }
  pause(pause:boolean){
    if(pause)void this.ctx?.suspend()
    else if(this.ctx)void this.ctx.resume()
  }
  private envelope(node:AudioNode,amp:number,t:number,length:number,rise:number,ambient:boolean,pan:number){
    const c=this.ctx!,v=c.createGain(),st=c.createStereoPanner()
    st.pan.value=pan
    v.gain.setValueAtTime(.0001,t)
    v.gain.linearRampToValueAtTime(amp,t+rise)
    v.gain.exponentialRampToValueAtTime(.0001,t+length)
    node.connect(v).connect(st).connect(ambient?this.bed:this.fx)
  }
  private sweep(hz:number,end:number,amp:number,length:number,delay=0,ambient=false,pan=0){
    const c=this.ctx!,t=c.currentTime+delay,o=c.createOscillator()
    o.frequency.setValueAtTime(hz,t)
    o.frequency.exponentialRampToValueAtTime(end,t+length*.78)
    this.envelope(o,amp,t,length,ambient?.026:.003,ambient,pan)
    o.start(t);o.stop(t+length)
  }
  private burst(f:number,end:number,amp:number,length:number,q=1,delay=0,rise=.003,pan=0){
    const c=this.ctx!,t=c.currentTime+delay,n=c.createBufferSource(),filter=c.createBiquadFilter()
    n.buffer=this.noise
    filter.type='bandpass'
    filter.Q.value=q
    filter.frequency.setValueAtTime(f,t)
    filter.frequency.exponentialRampToValueAtTime(end,t+length)
    n.connect(filter)
    this.envelope(filter,amp,t,length,rise,false,pan)
    n.start(t,Math.random()*2);n.stop(t+length)
  }
  windup(){
    if(this.ctx)this.burst(480,2600,.28,.2,1.2,0,.082,.23)
  }
  hit(combo:number){
    if(!this.ctx)return
    const f=1+Math.min(combo,12)*.016+Math.random()*.055
    this.burst(2450*f,730,.98,.12,.69)
    this.burst(640*f,233,1.34,.24,3)
    this.sweep(198*f,77,.64,.22)
    this.sweep(554*f,401*f,.19,.115)
    this.burst(4900,1700,.35,.21,2,.038,.002,-.18)
    this.rustle(.18)
  }
  rustle(volume=.52){
    if(!this.ctx)return
    for(let j=0;j<6;j++)this.burst(2600+Math.random()*1900,1100,volume*.46,.31,1.12,j*.05,.038,Math.sin(j)*.62)
  }
  crack(){
    if(!this.ctx)return
    this.burst(339,75,.85,1.1,1.8,0,.24)
    for(let j=0;j<24;j++){
      const delay=.8*Math.random(),freq=320+Math.random()*1500
      this.burst(freq,freq*.57,.34+Math.random()*.3,.066+Math.random()*.16,4,delay)
      if(j%3===0)this.sweep(freq*.34,freq*.16,.083,.23,delay)
    }
    this.rustle()
  }
  crash(){
    if(!this.ctx)return
    this.sweep(99,28,.82,.9)
    this.burst(128,53,2.8,1.58,.65)
    this.burst(830,128,1.05,.64,1)
    this.rustle(.84)
  }
  pickup(){
    if(!this.ctx)return
    this.sweep(680+Math.random()*60,1320,.13,.13)
    this.burst(2180,640,.198,.078,2)
  }
  tick(){
    if(!this.ctx||!this.settings.sound||!this.settings.ambient)return
    const t=this.ctx.currentTime,night=this.settings.time===3
    this.breeze.gain.setTargetAtTime(.091+.027*Math.sin(t*.53)+.015*Math.sin(t*1.2),t,.24)
    if(t>this.nextBug){
      this.nextBug=t+.41+Math.random()*(night?.47:2)
      const pan=Math.random()*1.8-.9
      for(let i=0;i<5;i++)this.sweep(4650,4790,night?.009:.004,.073,.083*i,true,pan)
    }
    if(t>this.nextBird){
      this.nextBird=t+4+Math.random()*8
      const pan=Math.random()*1.5-.75
      const f=(night?490:2130)*(.8+Math.random()*.55)
      this.sweep(f,f*1.49,.039,.31,0,true,pan)
      this.sweep(f*1.36,f*.75,.026,.35,.18,true,pan)
    }
  }
}
