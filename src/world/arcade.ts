import { SITES } from './obstacles'
import { Clay, Frame, Studio, Y, PI, ash, azurite, between, block, bronze, cos, cream, face, gem, gild, goldLight, hypot, ivory, lathe, max, min, offset, plus, random, sin, smooth, star, strand, turn, v } from './sculpt'
import type { V,Rng,Tone,Profile } from './sculpt'

/** Ridge and two sloping faces of a chased leaf. */
export function blade(g:Clay,f:Frame,w:number,h:number,d:number,c:Tone){
  const base=f.o,tip=f.p(0,h,d*.3),a=f.p(-w,h*.29,d*.27),b=f.p(w,h*.29,d*.27),spine=f.p(0,h*.31,d)
  g.tri(base,spine,a,c,1.08)
  g.tri(a,spine,tip,c,1.1)
  g.tri(base,b,spine,c,.78)
  g.tri(spine,b,tip,c,.83)
}

export function crystal(st:Studio,p:V,h:number,r:number,c:Tone=gem){
  lathe(st.gem,p,[[-h*.38,0,.55],[-h*.136,r,.82],[h*.16,r,1.2],[h*.62,0,1.8]],c,6,.28,turn,true)
}
export function corona(st:Studio,p:V,s:number,c:Tone=0x4deafa){
  const g=st.at('glow')
  for(let i=0;i<2;i++){
    const f=face(p,PI*i/2)
    g.quad(f.p(-s,-s),f.p(s,-s),f.p(s,s),f.p(-s,s),c,.41,1,1)
  }
}

function pennant(base:Studio,f:Frame,width:number,height:number){
  const cloth=base.at('cloth'),gold=base.gold
  const cols=6,rows=12
  block(gold,f,width*1.24,.046*width,.069*width,gild)
  for(const sign of [-1,1]){
    star(gold,f.shift(sign*width*.614,0),width*.097,width*.14,width*.044,goldLight)
  }
  for(let row=0;row<=rows;row++){
    const t=row/rows
    for(let column=0;column<=cols;column++){
      const u=column/cols
      const x=(u-.5)*width
      const q=u*turn*1.2+t*1.86
      const d=(.038*cos(2*q)+.093*sin(q)*t+.097*t*t)*width
      const n=f.n(.095*sin(q*2)-.127*cos(q)*t,.014,1).normalize()
      const p=f.p(x+.08*width*t*t,-height*t,d)
      const k=cloth.add(p,n,0xffffff,u,1-t,.72+t*.32+.1*sin(q*2))
      if(row&&column)cloth.join(k-1,k,k-cols-1,k-cols-2)
    }
  }
}

/** A tapered, channeled shaft with alternating shallow and deep grooves. */
function flutes(fine:Studio,p:V,r:number,lo:number,hi:number){
  for(let k=0;k<12;k++){
    const a=k*turn/12
    const f=face(p,a)
    const z0=r*.59,z1=r*.498,w=r*.068
    const g=fine.stone
    const v0=f.p(-w,lo,z0),v1=f.p(0,lo+r*.1,z0+r*.044),v2=f.p(w,lo,z0)
    const v3=f.p(-w*.8,hi,z1),v4=f.p(0,hi-r*.1,z1+r*.044),v5=f.p(w*.8,hi,z1)
    g.quad(v0,v1,v4,v3,cream,.9)
    g.quad(v1,v2,v5,v4,ivory,.86)
  }
}

function pinnacle(base:Studio,fine:Studio,p:V,w:number,h:number){
  const f=(y:number,r:number,k=1):Profile=>[y*h,r*w,k]
  lathe(base.stone,p,[f(0,.81),f(.17,.72),f(.22,.85),f(.26,.86),f(.32,.65)],ivory,8,.3927,turn,true)
  lathe(base.at('enamel'),p,[f(.22,.6,.6),f(.3,1.09,.83),f(.33,1.14),f(.39,.81),f(.55,.45),f(.712,.23),f(.84,.08)],azurite,8,.3927,turn,true)
  lathe(base.gold,p,[f(.297,1.12),f(.322,1.17),f(.343,1.06)],gild,8,.3927,turn,true)
  lathe(base.gold,p,[f(.68,.253),f(.729,.272),f(.763,.135),f(.82,.18),f(1,0)],gild,8)
  for(let i=0;i<8;i++){
    const a=turn*i/8+.3927
    const line=[[1.3,.367],[1.12,.332],[.807,.394],[.448,.556],[.23,.72]].map(([s,t])=>offset(p,a,w*s,h*t))
    strand(fine.gold,line,[0,w*.064,w*.047,w*.044,.023*w],gild,4)
  }
}

function column(base:Studio,fine:Studio,point:V,r:number,h:number,style:number,rand:Rng){
  const p=point, n=12
  const f=(l:number,q:number,k=1):Profile=>[l*r,q*r,k]
  const c=(l:number,q:number,k=1):Profile=>[h+l*r,q*r,k]
  lathe(base.stone,p,[f(-.04,1.11,.53),f(.21,1.11,.78),f(.3,1.02),f(.4,.927,.84),f(.62,.927),f(.68,1),f(.8,.97),f(.93,.76,.75),f(1.2,.732),f(1.29,.82),f(1.4,.707)],ivory,8,.3927,turn,true)
  lathe(fine.gold,p,[f(.23,1.1),f(.34,1.07),f(.372,.94)],bronze,8,.3927,turn,true)
  lathe(fine.gold,p,[f(.704,1.025),f(.79,1.016),f(.84,.93)],gild,8,.3927,turn,true)
  lathe(base.gold,p,[f(1.205,.797),f(1.258,.9),f(1.332,.866),f(1.406,.748)],gild,n)
  const capLo=h-1.86*r
  const shaftTop=style===0?max(r*1.57,h-r*.4):max(r*1.57,capLo)
  lathe(base.stone,p,[f(1.356,.724,.83),f(1.61,.731),f(1.812,.609),[shaftTop,r*.51,.89]],ivory,n)
  if(shaftTop>r*1.94)flutes(fine,p,r,r*1.807,shaftTop)
  if(style===0){
    const ring=Array.from({length:n},(_,j)=>offset(p,j*turn/n,r*rand(.42,.53),h+r*rand(-.31,.69)))
    const cavity=plus(p,0,h-.23*r)
    for(let j=0;j<n;j++){
      const a=j*turn/n,b=(j+1)*turn/n,l=ring[j],m=ring[(j+1)%n]
      base.stone.quad(offset(p,a,r*.503,shaftTop-.16),offset(p,b,r*.503,shaftTop-.16),m,l,ash,rand(.82,1.12))
      base.stone.tri(l,m,cavity,ash,.84)
    }
    lathe(fine.gold,p,[f(1.495,.76),f(1.586,.76),f(1.621,.72)],gild,12)
    return
  }
  // Raised porcelain petals and engraved borders.
  lathe(base.stone,p,[c(-1.94,.525),c(-1.76,.63),c(-1.57,.63),c(-1.51,.535,.73),c(-.83,.794),c(-.548,.871),c(-.508,1.02),c(-.28,1.04),c(-.09,1.171),c(0,1.171),c(0,0)],ivory,n)
  lathe(base.gold,p,[c(-1.78,.643),c(-1.696,.728),c(-1.573,.714),c(-1.53,.62)],gild,n)
  lathe(fine.gold,p,[c(-.78,.847),c(-.565,.915),c(-.525,.821)],bronze,n)
  lathe(fine.gold,p,[c(-.21,1.12),c(-.119,1.192),c(-.04,1.192)],gild,n)
  for(let j=0;j<8;j++){
    const a=j*turn/8
    const fa=face(p,a)
    const b=fa.shift(0,h-r*1.54,r*.599)
    const tilt=.36
    blade(fine.gold,new Frame(b.o,fa.x,fa.n(0,cos(tilt),sin(tilt)),fa.n(0,-sin(tilt),cos(tilt))),r*.208,r*1.11,r*.253,gild)
    const tail=new Frame(fa.p(0,h-r*1.707,r*.545),fa.x.clone().negate(),Y.clone().negate(),fa.z)
    blade(fine.gold,tail,r*.117,r*(j%2?.72:1.42),r*.102,gild)
    if(j%2===0){
      blade(fine.at('enamel'),fa.shift(0,1.66*r,.644*r),r*.219,r*1.8,r*.096,azurite)
      blade(fine.gold,fa.shift(0,1.696*r,.703*r),r*.145,r*1.54,r*.113,gild)
      star(fine.gem,fa.shift(0,2.04*r,.808*r),r*.082,r*.24,r*.042,gem)
    }
  }
  if(style===1){
    // Small detached spear over each springer.
    lathe(base.stone,plus(p,0,h),[[0,.73*r],[r*.55,.56*r],[r*.61,0]],ivory,8)
    crystal(base,plus(p,0,h+r*1.08),r*1.6,r*.39)
    lathe(fine.gold,p,[c(.41,.69),c(.62,.672),c(.69,.4)],gild,8)
  }else{
    pinnacle(base,fine,plus(p,0,h),r*1.43,style===3?h*.77:h*.38)
  }
}

function arch(base:Studio,fine:Studio,f:Frame,w:number,rise:number,size:number,flags:number){
  const a=w*.5
  const thick=size*.67
  const sample=(t:number,bias:number,d:number)=>{
    const j=PI*t
    const s=sin(j),k=cos(j)
    const x=a*k, y=rise*(.8*s+.2*(1.007-Math.sqrt(k*k+.0144)))
    const dx=-a*s, dy=rise*(.8*k+.2*k*s/Math.sqrt(k*k+.0144))
    const inv=1/hypot(dx,dy)
    return f.p(x+dy*bias*inv,y-dx*bias*inv,d)
  }
  function rib(g:Clay,r0:number,r1:number,depth:number,c:Tone,bricks:boolean,n=24){
    for(let i=0;i<n;i++){
      const u=(i+(bricks?.018:0))/n,t=(i+1-(bricks?.018:0))/n
      const A=sample(u,r0,depth),B=sample(u,r1,depth),C=sample(t,r1,depth),D=sample(t,r0,depth)
      const E=sample(u,r0,-depth),F=sample(u,r1,-depth),G=sample(t,r1,-depth),H=sample(t,r0,-depth)
      const k=bricks?[.9,1,.936,1][i%4]:1
      g.quad(A,B,C,D,c,k)
      g.quad(H,G,F,E,c,k)
      g.quad(A,D,H,E,c,.74*k)
      g.quad(B,F,G,C,c,k)
      if(bricks){
        g.quad(E,F,B,A,c,.54)
        g.quad(D,C,G,H,c,.54)
      }
    }
  }
  rib(base.stone,-.33*size,.6*size,thick,ivory,true,24)
  rib(base.gold,-.424*size,-.292*size,thick*1.04,gild,false,24)
  rib(base.stone,.52*size,.83*size,thick*1.18,cream,false)
  rib(fine.gold,.486*size,.59*size,thick*1.24,gild,false)
  rib(fine.gold,.83*size,.892*size,thick*1.31,bronze,false)
  // Pointed springer leaves, inlaid studs and a recessed braid.
  for(const sign of [-1,1]){
    const z=sign*thick*1.04
    strand(fine.gold,Array.from({length:25},(_,j)=>sample(j/24,-.17*size,z)),.027*size,gild,4)
    for(let k=0;k<12;k++){
      const t=(k+.5)/12
      const n=sample(t,.49*size,0).sub(sample(t,0,0)).normalize()
      const side=f.z.clone().multiplyScalar(sign)
      const o=sample(t,.171*size,z)
      const plate=new Frame(o,v().crossVectors(n,side),n,side)
      star(fine.gold,plate,size*.176,size*.274,size*.061,gild)
    }
  }
  // The central pendant leaves the lower bay clear for traversal.
  const keystone=f.shift(0,rise,0)
  lathe(base.gold,keystone.o,[[-.56*size,.206*size],[0,.681*size],[size*.85,.722*size],[size*1.17,.46*size],[size*1.23,0]],gild,8)
  for(const z of [-1,1]){
    const plaque=keystone.shift(0,size*.23,size*.73*z)
    star(base.gold,plaque,size*.792,size*1.41,size*.177,goldLight)
    star(fine.gem,plaque.shift(0,0,size*.185*z),size*.31,size*.69,size*.144,gem)
  }
  crystal(base,plus(keystone.o,0,1.71*size),size*1.59,size*.35)
  // Open voussoir tracery: gilded cusps held under the great arc.
  for(const sign of [-1,1]){
    const side=(x:number,y:number)=>f.p(x*sign*a,rise*y)
    const p=side(.613,.542)
    const key=side(.035,.903)
    const curve=smooth([key,side(.29,.793),side(.49,.734),p],12)
    const second=smooth([p,side(.752,.565),side(.89,.466),side(.97,.265)],10)
    strand(fine.gold,curve,size*.057,gild,5)
    strand(fine.gold,second,size*.062,gild,5)
    const junction=f.p(.613*a*sign,rise*.542)
    const span=rise*.14
    crystal(base,plus(junction,0,-span*.34),span,size*.148)
    lathe(fine.gold,junction,[[-size*.14,size*.089],[size*.01,size*.223],[size*.14,size*.135]],bronze,6)
    strand(fine.gold,[p,side(.613,.722)],size*.024,gild,4)
    if(flags){
      const wide=min(1.28*size,a*.324)
      const hanging=min(flags===1?rise*.87:rise*1.11,a*1.15)
      const banner=f.shift(a*sign,flags===1?-.13*size:-.42*size,size*1.18)
      pennant(base,banner,wide,hanging)
      if(flags===3)pennant(base,f.shift(a*sign,-.37*size,-size*1.13),wide,hanging*.914)
    }
  }
}

export function arcade(index:number,base:Studio,fine:Studio){
  const s=SITES[index],rand=random(4132+index)
  for(const [x,z,r,h,k] of s.pillars)column(base,fine,v(x,0,z),r,h,k,rand)
  for(const [ia,ib,h,flags] of s.arches){
    const [x0,z0,r0,h0]=s.pillars[ia], [x1,z1,r1,h1]=s.pillars[ib]
    const p=v(x0,h0,z0),q=v(x1,h1,z1)
    arch(base,fine,between(p,q),p.distanceTo(q),h,(r0+r1)*.634,flags??0)
  }
}
