export type Press={x:number,y:number} | 'key'

const lookKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK']
export class Input{
  keys=new Set<string>()
  private down=false
  private contact=-1
  private holdTimer=0
  private startX=0
  private startY=0
  private lastX=0
  private lastY=0
  private moved=false
  private button=0
  private touch=false
  private dx=0
  private dy=0
  sceneTap?:(x:number,y:number)=>void
  sceneHold?:()=>boolean
  press?:Press
  zoom=0
  active=false
  buttonHeld=false
  stickX=0
  stickY=0
  private delta={x:0,y:0}
  get locked(){return document.pointerLockElement===this.canvas}

  constructor(private canvas:HTMLCanvasElement,unlock:()=>void,hotkey:(k:string)=>void){
    const rotate=(x:number,y:number)=>{
      this.dx+=x*.0054
      this.dy+=y*.0042
    }
    const lock=()=>{
      if(this.active)return
      if(this.locked){document.exitPointerLock();return}
      // A denied or unsupported lock still leaves both drag gestures available.
      canvas.requestPointerLock?.()?.catch(()=>{})
    }
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||document.body.classList.contains('recovering'))return
      if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'))return
      if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
      if(e.repeat)return
      unlock()
      const key=e.code
      if(key==='Escape'&&this.locked){document.exitPointerLock();return}
      if(!this.active&&key==='KeyP'){lock();return}
      if(!this.active&&lookKeys.includes(key)){
        // Preserve a short tap even when keydown and keyup land between frames.
        rotate(key==='ArrowLeft'||key==='KeyJ'?-10:key==='ArrowRight'||key==='KeyK'?10:0,
          key==='ArrowUp'?-10:key==='ArrowDown'?10:0)
        this.keys.add(key)
        return
      }
      const scene=this.sceneTap
      hotkey(key)
      if(this.active)return
      if(this.sceneTap){
        if(scene===this.sceneTap&&['Space','KeyF','KeyE'].includes(key))this.keys.add(key)
        return
      }
      this.keys.add(key)
      if(key==='Space')this.press='key'
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.clear())
    document.addEventListener('pointerlockchange',()=>{
      document.body.classList.toggle('look-locked',this.locked)
      this.clear()
    })
    document.addEventListener('mousemove',e=>{
      if(this.locked&&!this.active)rotate(e.movementX,e.movementY)
    })
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(!this.active&&!this.sceneTap)this.zoom=Math.max(-14,Math.min(12,this.zoom+e.deltaY*.025))
    },{passive:false})
    const strike=()=>{this.press=this.locked?'key':{x:this.startX,y:this.startY}}
    canvas.addEventListener('pointerdown',e=>{
      if(this.active||this.contact>=0||(e.button!==0&&e.button!==2))return
      unlock()
      this.contact=e.pointerId
      this.button=e.button
      this.touch=e.pointerType==='touch'
      this.startX=this.lastX=e.clientX
      this.startY=this.lastY=e.clientY
      this.moved=false
      if(!this.locked)canvas.setPointerCapture(e.pointerId)
      if(e.button===0)this.holdTimer=window.setTimeout(()=>{
        if(this.sceneTap)this.down=!!this.sceneHold?.()
        else {strike();this.down=true}
      },175)
    })
    canvas.addEventListener('pointermove',e=>{
      if(this.locked||e.pointerId!==this.contact)return
      if(!this.moved){
        if(Math.hypot(e.clientX-this.startX,e.clientY-this.startY)<=(this.touch?13:7))return
        this.moved=true
        clearTimeout(this.holdTimer)
        this.down=false
      }
      if(!this.touch||this.sceneTap||this.startX>=innerWidth*.43){
        rotate(e.clientX-this.lastX,e.clientY-this.lastY)
        this.lastX=e.clientX;this.lastY=e.clientY
      }
    })
    const end=(e:PointerEvent)=>{
      if(this.contact!==e.pointerId)return
      clearTimeout(this.holdTimer)
      const tap=e.type==='pointerup'&&!this.moved&&!this.down
      this.down=false;this.contact=-1
      if(!tap)return
      if(this.button===2)lock()
      else if(this.sceneTap)this.sceneTap(this.startX,this.startY)
      else strike()
    }
    canvas.addEventListener('pointerup',end)
    canvas.addEventListener('pointercancel',end)
    canvas.addEventListener('lostpointercapture',end)
  }
  lookDelta(dt:number){
    const on=(key:string)=>Number(this.keys.has(key))
    const x=(on('ArrowRight')||on('KeyK'))-(on('ArrowLeft')||on('KeyJ'))
    const y=on('ArrowDown')-on('ArrowUp')
    this.delta.x=this.dx+x*1.94*dt
    this.delta.y=this.dy+y*1.42*dt
    this.dx=this.dy=0
    return this.delta
  }
  get held(){return this.down||this.buttonHeld||this.keys.has('Space')}
  get reeling(){return this.held||this.keys.has('KeyE')||this.keys.has('KeyF')}
  clear(){
    clearTimeout(this.holdTimer)
    this.keys.clear()
    this.press=undefined
    this.contact=-1
    this.buttonHeld=false
    this.down=false
    this.moved=false
    this.dx=this.dy=this.stickX=this.stickY=0
    if(this.active&&this.locked)document.exitPointerLock()
  }
}
