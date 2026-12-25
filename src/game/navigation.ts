import {V,type Vec} from '../world/geo'
import {bank} from '../world/land'
import type {Tree} from '../world/tree'

function inside(x:number,z:number){
  return z>=-15&&z<=11.5&&x>=bank(z)+.52&&x<=12
}

// A stump still blocks feet, but the axe can pass over it.
function clear(from:Vec,to:Vec,trees:Tree[],cut?:Tree){
  const dx=to.x-from.x,dz=to.z-from.z,len=dx*dx+dz*dz
  for(const tree of trees){
    if(cut&&(tree===cut||tree.state==='stump'||tree.state==='falling'))continue
    const x=tree.pos.x-from.x,z=tree.pos.z-from.z
    const f=len?Math.max(0,Math.min(1,(dx*x+dz*z)/len)):0
    const r=cut?tree.r+.04:tree.collisionRadius
    if((x-dx*f)**2+(z-dz*f)**2<r*r-1e-6)return false
  }
  if(!cut){
    const n=Math.ceil(Math.sqrt(len)/.2)
    for(let i=1;i<=n;i++)if(!inside(from.x+dx*i/n,from.z+dz*i/n))return false
  }
  return true
}

export function reachable(p:Vec,tree:Tree,range:number,trees:Tree[]){
  return tree.state==='alive'&&p.distanceToSquared(tree.pos)<=(range+tree.r)**2&&clear(p,tree.pos,trees,tree)
}

// Try the straight approach first. Only search the small clearing if blocked.
// Stop at any open striking position, including for trees on the far bank edge.
export function approach(p:Vec,target:Tree,range:number,trees:Tree[]){
  const end=p.clone().sub(target.pos).setLength(range+target.r).add(target.pos)
  if(clear(p,end,trees)&&reachable(end,target,range+.001,trees))return [end]
  const grid=.4
  const queue=[p.clone()],parents=[-1],seen=new Set([0])
  for(let i=0;i<queue.length;i++){
    const a=queue[i]
    if(reachable(a,target,range,trees)){
      const route:Vec[]=[]
      let j=i
      while(j>0){
        route.push(queue[j])
        let k=parents[j]
        while(k>0&&clear(queue[parents[k]],queue[j],trees))k=parents[k]
        j=k
      }
      return route.reverse()
    }
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      const x=a.x+grid*u,z=a.z+grid*v
      const key=Math.round((x-p.x)/grid)*256+Math.round((z-p.z)/grid)
      if(seen.has(key)||!inside(x,z))continue
      const b=new V(x,0,z)
      if(!clear(a,b,trees))continue
      seen.add(key)
      queue.push(b);parents.push(i)
    }
  }
  return []
}

// Keep the tangential component and assist a head-on push around the trunk.
// Try both sides at a river bend, without projecting the player into another tree.
export function walk(p:Vec,direction:Vec,step:number,trees:Tree[]){
  const dx=direction.x*step,dz=direction.z*step
  const length=Math.hypot(dx,dz)
  if(!length)return 0
  const x=p.x+dx,z=p.z+dz
  let best=0,bx=p.x,bz=p.z
  const tryStep=(nx:number,nz:number)=>{
    nz=Math.max(-15,Math.min(11.5,nz))
    nx=Math.max(bank(nz)+.52,Math.min(12,nx))
    const moved=Math.hypot(nx-p.x,nz-p.z)
    if(moved<=best||moved>length*1.01)return
    for(const t of trees)if((nx-t.pos.x)**2+(nz-t.pos.z)**2<t.collisionRadius**2-1e-6)return
    best=moved;bx=nx;bz=nz
  }
  tryStep(x,z)
  if(best<length*.999&&x<bank(z)+.52){
    // Move along a curved bank even when clamping x alone would lengthen a step.
    const slope=(bank(p.z+.05)-bank(p.z-.05))/.1
    const along=(dx*slope+dz)/(1+slope*slope)
    tryStep(p.x+slope*along,p.z+along)
  }
  if(best<length*.999){
    for(const t of trees){
      const r=t.collisionRadius
      if((x-t.pos.x)**2+(z-t.pos.z)**2>=r*r)continue
      const ax=p.x-t.pos.x,az=p.z-t.pos.z,d=Math.hypot(ax,az)
      const side=(ax*dz-az*dx)/d
      const offset=Math.max(Math.abs(side),length*.62)*(side<0?-1:1)
      for(const s of [offset,-offset]){
        tryStep(p.x-az*s/d,p.z+ax*s/d)
        if(best>length*.5)break
      }
    }
  }
  p.set(bx,0,bz)
  return best/step
}
