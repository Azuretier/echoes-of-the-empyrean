import { ISLANDS, BRIDGES } from '../level'
import { SITES } from './obstacles'
import { Clay, Studio, Y, PI, ash, block, bronze, clamp, cos, face, gem, gild, hypot, ivory, lathe, max, min, mix, offset, plus, rad, random, shade, sin, slate, star, turn, v } from './sculpt'
import type { Rng,Tone,V } from './sculpt'

export function contact(st:Studio,x:number,z:number,rx:number,rz=rx,a=0,y=.014){
  const f=face(v(x,y,z),a)
  st.at('shade').quad(f.p(-rx,0,rz),f.p(rx,0,rz),f.p(rx,0,-rz),f.p(-rx,0,-rz),0xffffff,1,1,1)
}

/** Shattered basalt pieces. Adjacent facets share a cool bounced-light
 * gradient while the exposed cap catches sun. */
export function shard(g:Clay,p:V,r:number,h:number,color:Tone,roll:Rng,sides=6,base=.54){
  const lean=roll(-.47,.47), angle=roll(0,turn)
  const loop:Array<[V,V,V]>=[]
  for(let i=0;i<sides;i++){
    const t=angle+turn*i/sides
    const q=r*roll(.78,1.24)
    loop.push([
      offset(p,t,q*roll(.47,.8),h*roll(.07,.28)),
      offset(p,t,q,h*roll(-.17,.035)),
      offset(plus(p,r*lean*.69),t,q*roll(.47,.89),h*roll(-.69,-.35))
    ])
  }
  const tail=plus(p,r*lean,-h*.81,r*.3)
  const tip=plus(p,r*.25,h*.29)
  for(let i=0;i<sides;i++){
    const [a,b,c]=loop[i],[d,e,f]=loop[(i+1)%sides]
    const k=roll(.8,1.12)
    g.tri(a,d,tip,color,k*1.07)
    g.quad(b,e,d,a,color,k)
    g.quad(c,f,e,b,color,k*.79)
    g.tri(tail,f,c,color,k*base)
  }
}

/** Extrude a serrated ledge down to a hanging crag. Low and high frequency
 * displacements are locked to the same bearing so the ribs remain intact
 * from the grass shelf to the eroded tips. */
export function outcrop(st:Studio,p:V,r:number,h:number,rand:Rng,detail=true,tint=0x7386a6){
  const g=st.at('basalt')
  const n=detail?60:23
  const phase=rand(0,turn),phase2=rand(0,turn)
  const levels=detail?
    [[.009,.99,.8],[.093,1,.98],[.21,.958,.91],[.28,.9,.8],[.44,.85,.84],[.56,.73,.7],[.62,.69,.79],[.7,.61,.7],[.81,.48,.6],[.91,.25,.56],[1,0,.54]]:
    [[0,.98,.93],[.14,1,.9],[.57,.76,.74],[.83,.44,.59],[1,0,.54]]
  const rib:number[]=[], skirt:number[]=[]
  for(let i=0;i<n;i++){
    const a=i*turn/n
    rib.push(.09*sin(a*3+phase)+.068*cos(a*7+phase2)+.041*sin(a*11+phase)+rand(-.054,.076))
    skirt.push(.067*sin(a*5+phase)+.048*sin(a*2+phase2)+rand(-.009,.009))
  }
  const top=detail||tint===0x7386a6?mix(tint,0x6cab6e,.41):tint
  const rings=levels.map(([f,s,l],j)=>rib.map((z,i)=>{
    const a=i*turn/n
    const k=j===0?.16:j===levels.length-1?0:1
    const slope=j===0?0:skirt[i]*sin(f*PI)+rand(-.021,.021)*s
    const radius=r*(s+(z+rand(-.036,.036))*k*(detail?1:.92))
    const o=plus(p,h*f*.118,-h*(f+slope),h*f*.067)
    return {q:offset(o,a,radius),a,l:l*(1+z*1.22+rand(-.057,.057)),color:j<2?top:tint}
  }))
  for(let j=0;j<rings.length-1;j++){
    for(let i=0;i<n;i++){
      const right=(i+1)%n
      const a=rings[j+1][i], b=rings[j+1][right], c=rings[j][right], d=rings[j][i]
      const nrm=v().crossVectors(c.q.clone().sub(a.q),d.q.clone().sub(b.q)).normalize()
      const u0=i*turn*r/n*.137, u1=(i+1)*turn*r/n*.137
      let k=g.count
      for(const [q,u] of [[a,u0],[b,u1],[c,u1],[d,u0]] as const){
        const normal=nrm.clone().lerp(rad(q.a),.1).normalize()
        g.add(q.q,normal,q.color,u,(q.q.y-p.y)*.132,q.l)
      }
      if(j===rings.length-2)g.join(k,k+2,k+3)
      else g.join(k,k+1,k+2,k+3)
    }
  }
  for(let i=0;i<n;i++)g.tri(rings[0][i].q,rings[0][(i+1)%n].q,p,top)
  const pieces=detail?22:5
  for(let i=0;i<pieces;i++){
    const a=(i+rand())*turn/pieces, k=rand(.06,.42)
    const q=offset(p,a,r*(.87-k*.21),-max(.21,k)*h)
    shard(g,q,r*rand(.07,.2),h*rand(.25,.55),shade(tint,rand(.8,1.21)),rand,detail?6:4)
  }
  if(detail)for(let i=0;i<20;i++){
    const q=offset(p,rand(0,turn),r*rand(.73,1.54),-h*rand(.32,1.16))
    const size=r*rand(.01,.066)
    shard(g,q,size,size*rand(1,3.2),shade(tint,rand(.7,1.26)),rand,4)
  }
}

function garden(base:Studio,fine:Studio,i:number,rand:Rng){
  const s=SITES[i],ground=base.at('soil'),limit=ISLANDS[i].r
  s.beds.forEach(([x,z,r],b)=>{
    const n=42
    const hue=mix(0xb4cfba,0xcfdab9,rand(.14,.86))
    // Red carries normalized distance for the eroded perimeter shader.
    const patch=(p:V,k:number,edge:number)=>{
      const dye=shade(hue,k)
      dye.r=edge
      return ground.add(p,Y,dye,p.x*.21,p.z*.21)
    }
    const y=.018+b*.0011
    const k=patch(v(x,y,z),1,0)
    for(let j=0;j<n;j++){
      const a=j*turn/n,p=offset(v(x,y,z),a,r*(1.101+.024*sin(a*8)+rand(-.032,.031)))
      if(hypot(p.x,p.z)>limit-.12){p.y=0;p.setLength(limit-.12);p.y=y}
      const q=patch(p,rand(.73,.94),1)
      ground.join(k,q,k+1+((j+1)%n))
    }
    // Dappled undergrowth at the foot of the trees.
    for(let j=0;j<9;j++){
      const q=offset(v(x,0,z),j*2.41,r*rand(.05,.64))
      contact(fine,q.x,q.z,r*rand(.23,.64),r*.25,j,.034)
    }
  })
  for(const [x,z,r] of s.pillars){
    contact(base,x,z,r*3.15,r*3.15,0,.025)
    contact(fine,x,z,r*1.92,r*1.92,0,.032)
  }
  for(const [x,z,r] of s.trees){
    contact(base,x,z,r*5.2,r*4.65,1,.045)
    contact(fine,x,z,r*2.5,r*2.5,1,.051)
  }
}

/** Cut smooth horizontal strips through the union of all spring footprints
 * so that the translucent shallows have no double-blended intersections. */
function basins(base:Studio,fine:Studio,i:number){
  const pools=SITES[i].pools
  if(!pools.length)return
  const g=base.at('water'),r=ISLANDS[i].r
  const slice=(z:number)=>{
    const result:Array<[number,number]>=[]
    const cap=Math.sqrt(max(0,r*r-z*z))
    for(const [u,v,radius] of pools){
      const width=Math.sqrt(max(0,radius*radius-(v-z)**2))
      if(width>0)result.push([max(-cap,u-width),min(cap,u+width)])
    }
    result.sort((a,b)=>a[0]-b[0])
    for(let k=result.length-1;k>0;k--){
      if(result[k-1][1]>=result[k][0]){
        result[k-1][1]=max(result[k-1][1],result[k][1])
        result.splice(k,1)
      }
    }
    return result
  }
  const h=.036
  const vertex=(x:number,z:number)=>{
    let d=0
    for(const [u,w,radius] of pools)d=max(d,radius-hypot(x-u,z-w))
    return g.add(v(x,h,z),Y,0xffffff,d,0)
  }
  const step=.144
  for(let z=-r;z<r;z+=step){
    const a=slice(z),b=slice(z+step)
    const spans=b.length===a.length?a:slice(z+step*.5)
    spans.forEach(([lx,rx],j)=>{
      const [u,w]=b.length===a.length?b[j]:[lx,rx]
      const n=Math.max(1,Math.ceil(max(rx-lx,w-u)/.78))
      for(let k=0;k<=n;k++){
        const t=k/n
        const index=vertex(u+(w-u)*t,z+step)
        vertex(lx+(rx-lx)*t,z)
        if(k)g.join(index-2,index,index+1,index-1)
      }
    })
  }
  // Stepped porcelain coping, inlaid with a thin brass line. Continue it
  // only around the exterior of the merging pools.
  pools.forEach(([x,z,radius],pool)=>{
    const n=60,origin=v(x,.0006*pool,z)
    for(let j=0;j<n;j++){
      const a=turn*j/n,c=a+PI/n
      const ox=x+sin(c)*radius,oz=z+cos(c)*radius
      if(hypot(ox,oz)>r-.28||pools.some(([u,w,s],k)=>pool!==k&&(u-ox)**2+(w-oz)**2<s*s))continue
      const skin=j%2===0?0xadbaba:0xd2d2b7
      lathe(base.far,origin,[[.009,radius+.266],[.065,radius+.218],[.066,radius-.109],[.004,radius-.175]],skin,1,a,turn/n)
      lathe(fine.gold,origin,[[.069,radius+.203],[.069,radius+.167]],bronze,1,a,turn/n)
      lathe(fine.gold,origin,[[.069,radius+.036],[.069,radius-.101]],slate,1,a,turn/n)
      lathe(fine.gold,origin,[[.071,radius-.01],[.071,radius-.038]],gild,1,a,turn/n)
    }
  })
}

export function waterfall(st:Studio,p:V,span:number,down:number,angle:number,seed:number){
  const g=st.at('fall'),f=face(p,angle),rand=random(seed)
  const cols=st.simplified?4:clamp(Math.floor(span*2.5),8,21)
  const line=[[0,-.44],[.008,0],[.16,.23],[.5,.34],[1.1,.49],[2.1,.6],[down*.3,.77],[down*.68,1.05],[down,1.33]]
  const shifts=Array.from({length:cols+1},()=>rand(-.1,.1))
  for(let row=0;row<line.length;row++){
    const [fall,d]=line[row], t=fall/down
    for(let i=0;i<=cols;i++){
      const u=i/cols, x=(u-.5)*span*(1-t*.22)
      const q=f.p(x,.065-fall*(1+shifts[i]*.08),d+shifts[i]*min(2,1+t)+.19*t*sin(u*12+t*4))
      const k=g.add(q,f.z,0xffffff,u,1-t)
      if(row&&i)g.join(k-1,k,k-cols-1,k-cols-2)
    }
  }
}

export function terraces(i:number,base:Studio,fine:Studio){
  const {r}=ISLANDS[i],rand=random(12360+i)
  outcrop(base,v(0,-.58,0),r*.986,r*1.36,rand)
  keel(i,base)
  const floor=base.at('paver')
  const center=v()
  const disk=floor.add(v(),Y,ivory,0,0,1)
  const n=120
  for(let k=0;k<n;k++){
    const q=rad(turn*k/n,r)
    const id=floor.add(q,Y,ivory,q.x/7.2,-q.z/7.2,.868)
    floor.join(disk,id,disk+1+(k+1)%n)
  }
  const radius=i===0?3.52:i===5?15.25:r*.466
  const dial=base.at('dial')
  const p=plus(center,0,.006)
  dial.quad(plus(p,-radius,0,radius),plus(p,radius,0,radius),plus(p,radius,0,-radius),plus(p,-radius,0,-radius),0xffffff,1,1,1)
  // Concentric rain channels in the outer gallery.
  for(const [dist,width,c] of [[.22,.1,gild],[.34,.18,slate],[.62,.037,bronze],[1.18,.046,bronze]]){
    lathe(fine.gold,v(),[[.007,r-dist],[.007,r-dist-width]],c,120)
  }
  for(let j=0;j<48;j++){
    const t=j*turn/48,b=t+turn/48
    const a=rad(t+.001,r-.66,.006),q=rad(b-.001,r-.66,.006)
    const c=rad(b-.001,r-1.136,.006),d=rad(t+.001,r-1.136,.006)
    fine.stone.quad(a,q,c,d,j%2===0?0xc7bea9:0x9ba7b4)
  }
  // A clear sightline from the fountain to the broken bridge.
  if(i<=1){
    const z0=i===0?-r+1.3:radius+.3,z1=i===0?center.z-radius-.18:r-1.36
    for(const side of [-1,1])processional(fine,side,.01,z0,z1)
  }
  garden(base,fine,i,rand)
  basins(base,fine,i)
  if(i===3)waterfall(base,v(19.9,0,1.35),5.56,32,PI*.48,1907)
}

/** Each strip uses the same edges on both sides of the joint. */
function processional(st:Studio,side:number,y:number,start:number,end:number,x=0){
  for(const [inner,outer,c] of [[2.239,2.277,bronze],[2.277,2.35,gild],[2.35,2.59,slate],[2.59,2.663,gild]]){
    const left=x+(side<0?-outer:inner),right=x+(side<0?-inner:outer)
    st.gold.quad(v(left,y,end),v(right,y,end),v(right,y,start),v(left,y,start),c)
  }
}

/** Mirror the ornaments in the paving, at the last intact stones. */
function threshold(st:Studio,x:number,z:number){
  const f=face(v(x,0,z))
  const lozenge=(width:number,length:number,y:number,c:Tone)=>{
    st.gold.quad(f.p(-width,y),f.p(0,y,length),f.p(width,y),f.p(0,y,-length),c)
  }
  lozenge(.379,.74,.019,gild)
  lozenge(.319,.618,.021,slate)
  const center=f.p(0,.026,0)
  const rays=[f.p(-.255,.023,0),f.p(-.069,.023,.118),f.p(0,.023,.501),f.p(.069,.023,.118),
    f.p(.255,.023,0),f.p(.069,.023,-.118),f.p(0,.023,-.501),f.p(-.069,.023,-.118)]
  for(let i=0;i<8;i++)st.gold.tri(center,rays[i],rays[(i+1)%8],gild,i%2?1:.72)
}

/** The bridge lights echo Lucia's sapphire diadem. A twisted cut catches
 * several different values even in the diffuse light of the cloud layer. */
function waylight(base:Studio,fine:Studio,p:V,h:number){
  const gold=fine.gold,glass=base.gem,step=turn/8
  lathe(gold,p,[[h+.146,.13,.62],[h+.175,.185],[h+.202,.177],[h+.23,.083,.74]],gild,8,0,turn,true)
  lathe(gold,p,[[h+.196,.182],[h+.222,.17]],slate,8,0,turn,true)
  const tip=plus(p,0,h+.709),seat=plus(p,0,h+.17)
  for(let i=0;i<8;i++){
    const t=i*step
    const a=offset(p,t,.173,h+.333),b=offset(p,t+step,.173,h+.333)
    const c=offset(p,t+step/2,.135,h+.496),d=offset(p,t-step/2,.135,h+.496)
    glass.tri(b,a,seat,0x005780,i%2?.48:1)
    glass.tri(a,b,c,i%2?0x1484bd:0x00b6e4)
    glass.tri(a,c,d,i%2?gem:0x2880ad)
    glass.tri(d,c,tip,i%2?0xb0f6ff:0x17a6d8)
    if(i%2)continue
    const f=face(p,t)
    // A flared gold leaf folds around the base of each crystal.
    const l=f.p(-.074,h+.212,.131),r=f.p(.074,h+.212,.131)
    const mid=f.p(0,h+.349,.216),top=f.p(0,h+.506,.183)
    const left=f.p(-.035,h+.33,.168),right=f.p(.035,h+.33,.168)
    gold.tri(l,r,mid,bronze)
    gold.tri(l,mid,left,gild,.87);gold.tri(r,right,mid,gild)
    gold.tri(left,mid,top,gild);gold.tri(mid,right,top,0xffeabb)
    // Match both sizes of post, tapering the inlay to the marble.
    const mark=face(p,t+step/2),y=(h+.14)/2,w=.36*(h-.31)
    gold.quad(mark.p(-.087,y,.228),mark.p(0,y-w,.244),mark.p(.087,y,.228),mark.p(0,y+w,.215),slate)
    star(gold,mark.shift(0,y,.234),.064,w*.9,.032,gild,.25)
  }
}

/** Each broken block still has a foothold across its top. Below that lip
 * the limestone fractures into a deeper, cold seam above the dark rock. */
function fracture(g:Clay,x:number,z:number,s:number,width:number,len:number,c:Tone,seed:number){
  const rand=random(seed)
  const edge=(t:number)=>{
    const dx=x+t*width,r=len+rand(-.097,.027)
    const lift=rand(-.024,.004)
    return [
      v(dx,.003,z),v(dx,lift,z+s*(r-.072)),
      v(dx+rand(-.013,.013),rand(-.108,-.046),z+s*r),
      v(dx+rand(-.034,.034),rand(-.42,-.19),z+s*(r+rand(-.091,.048))),
      v(dx+rand(-.083,.083),rand(-.77,-.43),z+s*rand(.11,.32)),
      v(dx,-.816,z)
    ]
  }
  const strips=[-.5,rand(-.31,-.02),rand(.07,.34),.5].map(edge)
  const tri=(a:V,b:V,d:V,k:number)=>s<0?g.tri(a,b,d,c,k):g.tri(b,a,d,c,k)
  const shade=[1,.83,.62,.31,.14]
  for(let j=0;j<strips.length-1;j++){
    const left=strips[j],right=strips[j+1]
    for(let n=0;n<shade.length;n++){
      const a=left[n],b=right[n],p=right[n+1],q=left[n+1],light=shade[n]
      tri(a,b,p,light*rand(.82,1.03))
      tri(a,p,q,light*rand(.75,1.04))
    }
  }
  const left=strips[0],right=strips[strips.length-1]
  for(let j=1;j<shade.length;j++){
    tri(left[0],left[j],left[j+1],.31)
    tri(right[0],right[j+1],right[j],.31)
  }
}

export function brokenBridge(base:Studio,fine:Studio){
  const rand=random(45)
  BRIDGES.forEach(({x,z,w,d},idx)=>{
    const sign=idx===0?-1:1,tip=z+sign*d*.5,foot=z-sign*d*.5
    const end=tip-sign*.52
    // Transverse fractures. Never span the jump gap.
    block(base.stone,face(v(x,-.413,(end+foot)*.5)),w,.786,d-.52,shade(ash,.41))
    const tooth=random(7481+idx)
    const a=min(end,foot),b=max(end,foot)
    base.at('paver').quad(v(x-w*.5,.005,b),v(x+w*.5,.005,b),v(x+w*.5,.005,a),v(x-w*.5,.005,a),ivory,1,w/7.2,(b-a)/7.2)
    for(let j=0;j<9;j++){
      const slab=w/9-.01,q=x-w*.5+(j+.5)*w/9,len=rand(.31,.51)
      // The apron has broken back from the lip. Dark hanging ribs
      // splinter at uneven heights, with daylight between them.
      const p=v(q+tooth(-.107,.107),tooth(-.815,-.636),end-sign*tooth(.03,.47))
      const scale=tooth(.6,1.27)
      fracture(base.stone,q,end,sign,slab,len,shade(ivory,rand(.86,1)),20373+idx*73+j)
      shard(base.at('basalt'),p,.394*scale,scale*rand(.59,1.61),0x9997a1,rand,5)
    }
    for(const side of [-1,1]){
      const px=x+side*w*.5
      block(base.gold,face(v(px,-.29,z)),.051,.095,d-.33,gild)
      block(base.stone,face(v(px,-.96,z-sign*.58)),.25,.25,d-.55,0xccc9bd)
      block(base.gold,face(v(px,-.77,z-sign*.58)),.12,.092,d-.55,bronze)
      block(base.stone,face(v(px,.085,z-sign*.26)),.34,.21,d-.82,ivory)
      processional(fine,side,.016,z-d*.45,z+d*.45,x)
      threshold(fine,x+side*2.47,tip-sign*.99)
      // Dim edge lanterns mark the broken approaches.
      for(const [pz,h] of [[tip-sign*.82,.63],[foot+sign*1.71,1.08]]){
        const p=v(px,0,pz)
        lathe(base.stone,p,[[0,.38],[.16,.36],[.22,.26],[h,.22],[h+.055,.32],[h+.14,.32],[h+.19,0]],ivory,8)
        lathe(fine.gold,p,[[h-.08,.26],[h,.26],[h+.01,.19]],gild,8)
        waylight(base,fine,p,h)
      }
      for(let i=0;i<5;i++){
        const p=v(px+side*rand(.2,1.2),rand(-4,-.9),tip+rand(-1.6,1.6))
        shard(base.at('basalt'),p,rand(.11,.39),rand(.38,1.3),0x9494a3,rand,4)
      }
    }
  })
}

/** The visible counterweight structure makes each shelf read as the remains
 * of a larger piece of engineering, with a different silhouette underneath. */
export function keel(i:number,base:Studio){
  const {r}=ISLANDS[i],g=base.far
  const n=[8,10,7,9,8,14][i],phase=i*.82
  const rand=random(703+i)
  const height=[.46,.58,.26,.41,.88,.66][i]*r
  for(let j=0;j<n;j++){
    const angle=turn*j/n+phase
    const q=rad(angle,r-.47,-.81)
    const f=face(q,angle)
    const w=r*(j%2===0?.16:.117),h=height*rand(.81,1.19)
    const template=(y:number,z:number,radius:number):[V,number]=>[f.p(0,-y*h,z),radius*w]
    const rings=[template(0,.041,1),template(.079,.057,1.04),template(.17,0,.73),template(.56,-.159,.57),template(.6,-.166,.621),template(.91,-.204,.26),template(1.09,-.25,0)]
    if(base.simplified){
      lathe(g,q,[[-1.09*h,0],[-.6*h,.596*w]],gild,5,angle)
      lathe(g,q,[[-.601*h,.592*w],[-.165*h,.741*w],[-.088*h,w],[0,w]],ash,5,angle)
      lathe(g,q,[[-.169*h,.783*w],[-.079*h,1.027*w]],gild,5,angle)
      continue
    }
    for(let k=0;k<rings.length-1;k++){
      const [o,s]=rings[k],[p,t]=rings[k+1]
      const hue=k===1||k===4||k===5?gild:k===3?slate:ash
      for(let a=0;a<6;a++){
        const u=angle+(a+.5)*turn/6,b=u+turn/6
        g.quad(offset(p,u,t),offset(p,b,t),offset(o,b,s),offset(o,u,s),hue,(.94-k*.075)*(a===2?.69:1))
      }
    }
    const o=f.shift(0,-h*.402,w*.62)
    star(g,o,w*.216,h*.2,w*.118,gild)
    if(j%2===0){
      const orb=f.p(0,-h*1.08,-.25)
      lathe(g,orb,[[-w,0],[-w*.28,w*.198],[0,0]],0x51bed1,5,0,turn,true)
    }
  }
  if(base.simplified){
    lathe(g,v(),[[-2,r*.96,.62],[-.86,r-.29],[-.626,r],[0,r]],ivory,39)
    lathe(g,v(),[[-.25,r+.103],[-.107,r+.103]],gild,39)
    return
  }
  // Floor shell and rim persist across mesh-detail changes.
  lathe(g,v(),[[-2.26,r-.72,.49],[-1.65,r-.225,.56],[-1.47,r-.225,.89],[-1.27,r-.54,.55],[-.9,r-.54,.49],[-.65,r-.096,.87],[-.54,r-.096],[-.44,r+.07],[-.059,r+.07],[0,r]],ivory,72)
  lathe(g,v(),[[-1.57,r-.19],[-1.44,r-.19],[-1.39,r-.33]],gild,72)
  lathe(g,v(),[[-.24,r+.094],[-.114,r+.094]],gild,72)
}
