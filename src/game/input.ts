export class Input{
  keys=new Set<string>()
  down=false
  queued=false
  dx=0
  dy=0
  lookX=0
  lookY=0
  zoom=0
  active=false
  stickX=0
  stickY=0
  constructor(canvas:HTMLCanvasElement,unlock:()=>void,hotkey:(k:string)=>void){
    let x=0,y=0,drag=false,contact=-1
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return
      if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(e.code))return
      if(!e.repeat){unlock();hotkey(e.code)}
      if(this.active)return
      this.keys.add(e.code)
      if(e.code==='Space'){
        e.preventDefault()
        if(!e.repeat)this.queued=true
      }
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.clear())
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.zoom=Math.max(-14,Math.min(12,this.zoom+e.deltaY*.025))
    },{passive:false})
    canvas.addEventListener('pointerdown',e=>{
      if(this.active || contact>=0)return
      unlock()
      canvas.setPointerCapture(contact=e.pointerId)
      x=e.clientX;y=e.clientY
      drag=e.button===2
      if(!drag)this.down=this.queued=true
    })
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId===contact){
        const mx=e.clientX-x,my=e.clientY-y
        if(!drag&&Math.hypot(mx,my)>8){
          drag=true
          this.down=this.queued=false
        }
        if(drag){
          x=e.clientX;y=e.clientY
          this.dx+=mx*.0054;this.dy+=my*.004
        }
      }else if(e.pointerType==='mouse'){
        this.lookX=(e.clientX/innerWidth-.5)*.092
        this.lookY=(e.clientY/innerHeight-.5)*.071
      }
    })
    const end=(e:PointerEvent)=>{
      if(contact===e.pointerId){this.down=false;contact=-1}
    }
    canvas.addEventListener('pointerup',end)
    canvas.addEventListener('pointercancel',end)
    canvas.addEventListener('lostpointercapture',end)
  }
  get held(){return this.down||this.keys.has('Space')}
  clear(){
    this.keys.clear()
    this.queued=this.down=false
    this.dx=this.dy=this.stickX=this.stickY=0
  }
}
