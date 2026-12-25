import * as T from 'three'

type Surface='bark'|'leaf'|'earth'|'rock'|'wood'
const scale={bark:1.08,wood:.83,leaf:1.48,rock:.66,earth:.54}

// Seamless, neutral detail multiplies the existing species and biome colors.
// Red carries height and green carries roughness in a single linear texture.
function textures(kind:Surface,detail:boolean){
  const n=detail?128:64
  const image=()=>{
    const c=document.createElement('canvas')
    c.width=c.height=n
    return c.getContext('2d')!
  }
  const color=image(),relief=detail?image():undefined
  const pixels=color.createImageData(n,n),data=relief?.createImageData(n,n)
  const wave=Math.sin,tau=2*Math.PI
  let seed=49
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    const u=x*tau/n,v=y*tau/n
    seed=Math.imul(seed,1664525)+1013904223>>>0
    const grain=seed/4294967296-.5
    const field=wave(3*u+wave(5*v))+wave(7*v+wave(u*6))+wave(11*u-9*v)
    let h=.54+field*.095+grain*.38
    if(kind==='bark'){
      const furrow=u*13+wave(v*2+u*3)*1.2+wave(v*4+u*6)*.53
      h=.63-.5*(.5+.5*wave(furrow))**4+.14*wave(furrow*2)+grain*.22
    }else if(kind==='wood'){
      h=.57+.24*wave(v*24+2*wave(u+v*4)+.6*wave(3*u))+grain*.19
    }else if(kind==='leaf'){
      h=.61+.19*wave(14*(v+Math.abs(wave(u))))+field*.066+grain*.13
    }else if(kind==='rock')h=.57+.13*field+grain*.27-.23*(Math.abs(field)<.14?1:0)
    const value=183+78*h
    pixels.data.set([value,value,kind==='wood'?value-5:value,255],k)
    if(data)data.data.set([h*255,226-h*61,0,255],k)
  }
  color.putImageData(pixels,0,0)
  if(data)relief!.putImageData(data,0,0)
  const texture=(ctx:CanvasRenderingContext2D)=>{
    const t=new T.CanvasTexture(ctx.canvas)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.setScalar(scale[kind])
    return t
  }
  const map=texture(color)
  map.colorSpace=T.SRGBColorSpace
  return {map,packed:relief?texture(relief):null}
}

const surfaces=new Map<Surface,T.MeshStandardMaterial>()
export function surfaceMaterial(kind:Surface){
  let material=surfaces.get(kind)
  if(!material){
    material=new T.MeshStandardMaterial({
      vertexColors:true,color:0xffffff,side:T.DoubleSide,
      bumpScale:kind==='rock'?.058:kind==='leaf'?.016:.037,
      roughness:kind==='leaf'?.76:.96
    })
    surfaces.set(kind,material)
  }
  return material
}
export function configureSurfaces(quality:number){
  for(const [kind,m] of surfaces){
    const detail=quality>0&&(quality===2||kind!=='leaf')
    if(m.map&&!!m.bumpMap===detail)continue
    m.map?.dispose()
    m.bumpMap?.dispose()
    const {map,packed}=textures(kind,detail)
    m.map=map
    m.roughnessMap=m.bumpMap=packed
    m.needsUpdate=true
  }
}
