import { ISLANDS } from '../level'
import { SITES } from './obstacles'
import { Frame, Studio, shade, PI, azurite, between, cream, gild, ivory, lathe, min, random, sin, cos, v } from './sculpt'
import { keel,outcrop,waterfall } from './islands'
import { orchardDistant } from './orchard'

/** The same silhouettes without chisel marks or individual flowers. All
 * distant stone, ledges and trim are combined into one diffuse draw. */
export function distantIsland(i:number,st:Studio){
  const {pillars,arches}=SITES[i]
  const g=st.far
  for(const [x,z,r,h,k] of pillars){
    const p=v(x,0,z)
    if(k===0){
      lathe(g,p,[[0,r],[1.26*r,r*.789],[h,.52*r],[h,0]],ivory,6)
      continue
    }
    lathe(g,p,[[0,r],[1.12*r,r*.79],[r*1.8,r*.62],[h-1.77*r,r*.53],[h-.55*r,r],[h,r],[h,0]],ivory,6)
    if(k>=2){
      const top=k===3?h*.76:h*.38
      lathe(g,p,[[h,.73*r],[h+top*.31,1.68*r],[h+top*.43,.91*r],[h+top*.82,.16*r]],azurite,6)
      lathe(g,p,[[h+top*.76,.32*r],[h+top,0]],gild,5)
    }
    if(k===1)lathe(g,p,[[h,.45*r],[h+1.79*r,0]],0x54c6e6,5)
  }
  for(const [a,b,height,flags] of arches){
    const [x,z,r,h]=pillars[a],[nx,nz,q,j]=pillars[b]
    const p=v(x,h,z),m=v(nx,j,nz),f=between(p,m),span=p.distanceTo(m)*.5
    const width=.634*(r+q)
    const edge=(n:number,hi:number,side:number)=>{
      const angle=PI*n/12
      return f.p((span+hi*width)*cos(angle),(height+width*hi)*(.8*sin(angle)+.2*(1-Math.abs(cos(angle)))),side*.705*width)
    }
    for(let k=0;k<12;k++){
      const a=edge(k,-.41,1),b=edge(k,.89,1),c=edge(k+1,.89,1),d=edge(k+1,-.41,1)
      const e=edge(k,-.41,-1),g0=edge(k,.89,-1),h=edge(k+1,.89,-1),j=edge(k+1,-.41,-1)
      g.quad(a,b,c,d,cream);g.quad(j,h,g0,e,cream)
      g.quad(a,d,j,e,0xc09047);g.quad(b,g0,h,c,cream)
    }
    const tip=f.p(0,height)
    lathe(g,tip,[[-width*.41,width*.31],[width*.87,width*.694],[width*1.32,0]],gild,5)
    lathe(g,tip,[[width,0],[width*1.53,width*.31],[width*2.56,0]],0x6bdaf9,5)
    if(flags){
      const w=min(width*1.28,span*.324)*.5,l=min(flags===1?height*.87:height*1.11,span*1.15)
      for(const dx of [-span,span]){
        const p=f.shift(dx,-.26*width,width*1.16)
        st.at('cloth').quad(p.p(-w,-l),p.p(w,-l),p.p(w,0),p.p(-w,0),0xffffff,1,1,1)
      }
    }
  }
  orchardDistant(i,st)
}

/** A lit shelf without individual hanging buttresses. */
export function shelf(i:number,st:Studio){
  const {r}=ISLANDS[i]
  outcrop(st,v(0,-.58,0),r*.986,r*1.36,random(12360+i),false,0x7386a6)
  keel(i,st)
  for(const [x,z,r] of SITES[i].pools)lathe(st.far,v(x,0,z),[[.04,r],[.04,0]],0x72d3d9,12)
  if(i===3)waterfall(st,v(19.9,0,1.35),5.56,32,PI*.48,1907)
}

export function distantOrrery(i:number,st:Studio){
  const f=new Frame(v(0,12.5,i===5?-20:-8),v(1),v(0,0,1),v(0,-1))
  lathe(st.far,f,[[0,6.96],[0,6.68],[0,6.96]],gild,28)
  const p=f.o
  if(i===5){
    lathe(st.far,p,[[-3,0],[-3,3.46],[-2.76,3.46]],gild,9)
    lathe(st.far,p,[[-2.77,3.34],[-1,2.23],[1.83,1.78],[2.65,.42]],azurite,9)
    lathe(st.far,p,[[2.21,1.64],[3.01,.55],[12.4,.35]],gild,6)
  }else{
    lathe(st.far,p,[[-3.22,0],[-1.14,1.28],[1.33,1.24],[3.27,0]],shade(0x77defb,2.43),6)
    lathe(st.far,f,[[0,4.42],[0,4.29],[0,4.42]],gild,22)
  }
}
