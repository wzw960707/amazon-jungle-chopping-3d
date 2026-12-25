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
  private nextWind=0
  private nextEmber=0
  private nextPickup=0
  private step=0
  private nextCrack=0
  private nextCrash=0
  constructor(private settings:Save){}
  unlock(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      const limiter=c.createDynamicsCompressor()
      limiter.threshold.value=-12
      limiter.ratio.value=5
      limiter.attack.value=.004
      limiter.release.value=.14
      limiter.connect(c.destination)
      this.fx=c.createGain();this.fx.gain.value=0;this.fx.connect(limiter)
      this.bed=c.createGain();this.bed.gain.value=0;this.bed.connect(limiter)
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
      this.rain=layer(3200,.79)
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
    this.bed.gain.setTargetAtTime(this.settings.sound&&this.settings.ambient?.64:0,t,this.settings.sound?.09:.018)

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
  private burst(f:number,end:number,amp:number,length:number,q=1,delay=0,rise=.003,pan=0,ambient=false){
    const c=this.ctx!,t=c.currentTime+delay,n=c.createBufferSource(),filter=c.createBiquadFilter()
    n.buffer=this.noise
    filter.type='bandpass'
    filter.Q.value=q
    filter.frequency.setValueAtTime(f,t)
    filter.frequency.exponentialRampToValueAtTime(end,t+length)
    n.connect(filter)
    this.envelope(filter,amp,t,length,rise,ambient,pan)
    n.start(t,Math.random()*2);n.stop(t+length)
  }
  windup(fast:boolean){
    if(this.ctx&&this.settings.sound)this.burst(420,fast?2900:2100,.22,fast?.105:.2,1.2,0,fast?.041:.082,.23)
  }
  hit(combo:number,critical:boolean,fever:boolean){
    if(!this.ctx||!this.settings.sound)return
    const f=1+Math.min(combo,12)*.016+Math.random()*.055
    this.burst(2450*f,730,.98,.12,.69)
    this.burst(640*f,233,1.34,.24,3)
    this.sweep(198*f,77,.64,.22)
    this.sweep(554*f,401*f,.19,.115)
    this.burst(4900,1700,.35,.21,2,.038,.002,-.18)
    this.sweep(fever?126:112,fever?45:61,fever?.52:.27,.29,.009)
    if(critical){
      this.burst(6100,1680,.36,.12,1,.014)
      this.sweep(1180,1080,.16,.32,.009,false,-.18)
      this.sweep(2200,2160,.068,.21,.026,false,.18)
    }
    this.rustle(fever?.09:.16)
  }
  fever(){
    if(!this.ctx||!this.settings.sound)return
    this.burst(330,3400,.49,.59,1.6,0,.21)
    this.sweep(175,42,.76,.64)
    this.sweep(122,39,.57,.54,.29)
  }
  private nextTap=0
  tap(){
    if(!this.ctx||!this.settings.sound||this.ctx.currentTime<this.nextTap)return
    this.nextTap=this.ctx.currentTime+.06
    this.sweep(690,384,.069,.067)
    this.burst(3200,920,.14,.054,1.6)
  }
  reward(grand:boolean){
    if(!this.ctx||!this.settings.sound)return
    this.burst(430,3100,.24,.35,1.4,0,.12)
    this.sweep(133,57,grand?.34:.16,.4)
    for(const side of [-1,1]){
      this.sweep(964,980,.093,.66,.09,false,.21*side)
      this.sweep(1957,1960,.036,.55,.12,false,-.37*side)
      if(grand)this.burst(6800,3800,.15,.7,2,.19,.15,.52*side)
    }
  }
  confirm(){
    if(this.ctx&&this.settings.sound)this.sweep(530,880,.09,.15)

  }
  rustle(volume=.52){
    if(!this.ctx||!this.settings.sound)return
    for(let j=0;j<(volume<.2?3:6);j++)this.burst(2600+Math.random()*1900,1100,volume*.46,.31,1.12,j*.05,.038,Math.sin(j)*.62)
  }
  crack(){
    if(!this.ctx||!this.settings.sound||this.ctx.currentTime<this.nextCrack)return
    this.nextCrack=this.ctx.currentTime+.11
    this.burst(339,75,.85,1.1,1.8,0,.24)
    for(let j=0;j<24;j++){
      const delay=.8*Math.random(),freq=320+Math.random()*1500
      this.burst(freq,freq*.57,.34+Math.random()*.3,.066+Math.random()*.16,4,delay)
      if(j%3===0)this.sweep(freq*.34,freq*.16,.083,.23,delay)
    }
    this.rustle()
  }
  crash(){
    if(!this.ctx||!this.settings.sound||this.ctx.currentTime<this.nextCrash)return
    this.nextCrash=this.ctx.currentTime+.11
    this.sweep(99,28,.82,.9)
    this.burst(128,53,2.8,1.58,.65)
    this.burst(830,128,1.05,.64,1)
    this.burst(226,90,.67,.42,2,.23)
    this.rustle(.7)
  }
  pickup(){
    if(!this.ctx||!this.settings.sound)return
    // Keep a little separation even if multiple logs arrive on the same frame.
    const t=this.ctx.currentTime
    if(t-this.nextPickup>.41)this.step=0
    const delay=Math.max(0,this.nextPickup-t)
    if(delay>.17)return
    const step=Math.min(13,this.step++)
    const semitones=[0,2,4,5,7,9,11][step%7]+12*Math.floor(step/7)
    const hz=392*2**(semitones/12),pan=step%2?.18:-.18
    this.nextPickup=t+delay+.046
    this.sweep(hz*1.04,hz,.135,.24,delay,false,pan)
    this.sweep(hz*2.02,hz*2,.035,.15,delay,false,-pan)
    this.burst(2180,640,.105,.068,2,delay)
  }
  horn(){
    if(!this.ctx||!this.settings.sound)return
    for(const hz of [154,308,460])this.sweep(hz*.86,hz,.11,.94)
    this.burst(510,1540,.2,.82,.8,0,.23)
    this.chirp(0)
  }
  launch(){
    if(!this.ctx||!this.settings.sound)return
    for(let i=0;i<3;i++)this.burst(310,3400,.21,.61,3,i*.51,.24,(i-1)*.54)
  }
  bloom(pan:number){
    if(!this.ctx||!this.settings.sound)return
    this.sweep(149,33,.45,.75,0,false,pan)
    this.burst(950,80,.82,.81,.8,0,.007,pan)
    for(let j=0;j<9;j++)this.burst(5500,1300,.19,.086,1.6,.13+Math.random()*.56,.002,pan+Math.sin(j)*.36)
  }
  hammer(){
    if(!this.ctx||!this.settings.sound)return
    for(let i=0;i<4;i++){
      this.burst(1600,330,.52,.106,2,.25+i*.23)
      this.sweep(246+i*32,87,.36,.16,.26+i*.23)
    }
  }
  nibble(){
    if(!this.ctx||!this.settings.sound)return
    this.burst(1600,460,.12,.12)
    this.sweep(410,690,.043,.09,.11)
  }
  reel(tension:number){
    if(!this.ctx||!this.settings.sound)return
    this.burst(3200,780,.15,.052,2)
    this.sweep(310+tension*310,176,.073,.054)
    if(tension>.84)this.burst(690,1270,.11,.19,6)
  }
  bite(){
    if(!this.ctx||!this.settings.sound)return
    this.burst(770,2900,.21,.18,1.4)
    for(const [i,hz] of [784,1175,1568].entries())this.sweep(hz*.96,hz,.13,.34,i*.095)
  }
  splash(caught=false){
    if(!this.ctx||!this.settings.sound)return
    this.burst(930,4800,.31,.42,.85,0,.052)
    for(let i=0;i<4;i++)this.sweep(380+i*51,780+i*80,.072,.12,.041*i)
    if(caught)this.sweep(740,1290,.14,.4,.18)
  }
  chirp(kind:number){
    if(!this.ctx||!this.settings.sound)return
    const f=kind?1140:1960
    for(let j=0;j<3;j++)this.sweep(f*(1+j*.13),f*(1.47-j*.19),.061,.23,j*.128,false,j*.36-.36)
    this.rustle(.24)
  }
  croak(){
    if(!this.ctx||!this.settings.sound||!this.settings.ambient)return
    const f=560+Math.random()*240
    for(let j=0;j<4;j++)this.sweep(f,f*.72,.042,.091,.063*j,true,-.36)
  }
  thunder(strength:number){
    if(!this.ctx||!this.settings.sound||!this.settings.ambient)return
    for(let i=0;i<5;i++){
      const dt=.64+i*.31
      this.burst(165-i*13,42,(1-i*.12)*strength*1.25,2.4,1.3,dt,.17+.08*i,-.5+i*.21,true)
    }
  }
  sizzle(){
    if(!this.ctx||!this.settings.sound)return
    this.burst(4600,1100,.24,1.47,.92,0,.12)
    for(let i=0;i<9;i++)this.burst(6100,1500,.23,.087,1.15,.14*i)
  }
  tick(rain:number,wind:number,fireside=false){
    if(!this.ctx||!this.settings.sound||!this.settings.ambient)return
    const t=this.ctx.currentTime,night=fireside||this.settings.time===3
    if(fireside&&t>this.nextEmber){
      this.nextEmber=t+.092+Math.random()*.26
      const pan=Math.random()*.5-.25
      this.burst(385,145,.29,.52,.73,0,.041,pan,true)
      this.burst(1900+Math.random()*2600,521,.13+Math.random()*.27,.049+Math.random()*.079,2,.03,.001,pan,true)
    }
    if(t>this.nextWind){
      this.nextWind=t+.21
      this.rain.gain.setTargetAtTime(.01+.19*rain,t,.24)
      this.breeze.gain.setTargetAtTime(.068+wind*.11+.03*Math.sin(t*.53)+.018*Math.sin(t*1.2),t,.24)
    }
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
