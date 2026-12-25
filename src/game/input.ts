export type Press={x:number,y:number} | 'key'

export class Input{
  keys=new Set<string>()
  private down=false
  private contact=-1
  private holdTimer=0
  sceneTap?:()=>void
  press?:Press
  dx=0
  dy=0
  lookX=0
  lookY=0
  zoom=0
  active=false
  buttonHeld=false
  stickX=0
  stickY=0
  constructor(canvas:HTMLCanvasElement,unlock:()=>void,hotkey:(k:string)=>void){
    let x=0,y=0,drag=false
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return
      if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'&&!this.sceneTap))return
      if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
      if(e.repeat)return
      unlock()
      hotkey(e.code)
      // A movement shortcut can leave camp and take its first step on the
      // same keydown. Inputs consumed in camp must never leak into the axe.
      if(this.active||this.sceneTap)return
      this.keys.add(e.code)
      if(e.code==='Space')this.press='key'
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.clear())
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(!this.active&&!this.sceneTap)this.zoom=Math.max(-14,Math.min(12,this.zoom+e.deltaY*.025))
    },{passive:false})
    canvas.addEventListener('pointerdown',e=>{
      if(this.active || this.contact>=0)return
      unlock()
      canvas.setPointerCapture(this.contact=e.pointerId)
      x=e.clientX;y=e.clientY
      drag=e.button!==0
      // Resolve a short tap on release so swiping doesn't also swing the axe.
      if(!drag&&!this.sceneTap)this.holdTimer=window.setTimeout(()=>{
        this.press={x,y}
        this.down=true
      },155)
    })
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId===this.contact){
        const mx=e.clientX-x,my=e.clientY-y
        if(!drag&&Math.hypot(mx,my)>(this.down?25:e.pointerType==='touch'?17:11)){
          clearTimeout(this.holdTimer)
          drag=true
          this.down=false
          this.press=undefined
        }
        if(drag&&!this.sceneTap){
          x=e.clientX;y=e.clientY
          this.dx+=mx*.0054;this.dy+=my*.004
          this.lookX=this.lookY=0
        }
      }else if(!this.sceneTap&&e.pointerType==='mouse'){
        this.lookX=(e.clientX/innerWidth-.5)*.067
        this.lookY=(e.clientY/innerHeight-.5)*.052
      }
    })
    const end=(e:PointerEvent)=>{
      if(this.contact!==e.pointerId)return
      clearTimeout(this.holdTimer)
      if(e.type==='pointerup'&&!drag&&!this.down){
        if(this.sceneTap)this.sceneTap()
        else this.press={x,y}
      }
      this.down=false;this.contact=-1
    }
    canvas.addEventListener('pointerup',end)
    canvas.addEventListener('pointercancel',end)
    canvas.addEventListener('lostpointercapture',end)
  }
  get held(){return this.down||this.buttonHeld||this.keys.has('Space')}
  clear(){
    clearTimeout(this.holdTimer)
    this.keys.clear()
    this.press=undefined
    this.contact=-1
    this.buttonHeld=false
    this.down=false
    this.dx=this.dy=this.stickX=this.stickY=0
  }
}
