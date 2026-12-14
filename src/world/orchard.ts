import { ISLANDS } from '../level'
import { SITES } from './obstacles'
import { Clay, Frame, Studio, Y, abs, bronze, cos, face, gild, hypot, lathe, mid, mix, move, offset, plus, rad, random, shade, sin, smooth, strand, turn, v } from './sculpt'
import type { V,Rng,Tone } from './sculpt'
import { contact,shard } from './islands'
import { corona,crystal } from './arcade'

/** Leaf atlas. The four normals follow the actual crown, rather than the
 * geometric normal of each little branch, to make a continuous canopy. */
function cutting(g:Clay,f:Frame,w:number,h:number,index:number,tint:Tone,normal:V,dark=.69){
  const u=index%2*.5,vv=1-Math.floor(index/2)/3
  const bot=vv-1/3+.001,top=vv-.001
  const a=u+.001,b=u+.499
  const p=f.p(-w*.5,-h*.5),q=f.p(w*.5,-h*.5),r=f.p(w*.5,h*.5),s=f.p(-w*.5,h*.5)
  const canopy=index<2
  const len=canopy?.37:.095
  const n=(x:number,y:number)=>normal.clone().addScaledVector(f.x,x*len).addScaledVector(f.y,y*len).normalize()
  const k=g.add(p,n(-1,-1),tint,a,bot,dark)
  g.add(q,n(1,-1),tint,b,bot,dark)
  g.add(r,n(1,1),tint,b,top)
  g.add(s,n(-1,1),tint,a,top)
  g.join(k,k+1,k+2,k+3)
}

function sprig(g:Clay,p:V,w:number,h:number,index:number,c:Tone,a:number,lean:number,brilliance=1){
  const f=face(p,a),y=f.n(0,cos(lean),sin(lean)),z=f.n(0,-sin(lean),cos(lean))
  const center=move(p,y,h*.5)
  const plane=new Frame(center,f.x,y,z)
  cutting(g,plane,w,h,index,c,v().addScaledVector(f.z,.27).addScaledVector(Y,.86).normalize(),brilliance*.46)
}
function tendril(g:Clay,p:V,w:number,h:number,angle:number,c:Tone){
  const f=face(plus(p,0,-h*.5),angle)
  cutting(g,f,w,h,5,c,f.n(0,.78,.62).normalize(),.83)
}

function undergrowth(st:Studio,fine:Studio,i:number,rand:Rng){
  const {beds,pools}=SITES[i]
  const meadow=[0x9dcb95,0x7ebca7,0xbae5a4,0xa6d6a3,0x8fbb8b]
  const colors=[0xff9eb8,0xffefd3,0xf8a47e,0xffce8c,0xfff3ec,0x79c9ff,0xc5a3ff]
  for(const [x,z,r] of beds){
    const anchor=v(x,.004,z)
    const patch=rand(0,turn)
    for(let k=0;k<r*r*3.8;k++){
      const t=rand(0,turn),d=r*Math.sqrt(rand())
      const p=offset(anchor,t,d)
      const h=rand(.24,.68)*(.84+.33*cos(p.x)*sin(p.z))
      const color=shade(meadow[Math.floor(rand(0,5))],rand(.69,1.15))
      const angle=rand(0,turn)
      sprig(st.grove,p,rand(.51,1.03),h,2,color,angle,rand(-.25,.25))
      sprig(fine.grove,p,rand(.38,.81),h*rand(.65,1.17),2,color,angle+1.67,rand(-.45,.56))
    }
    for(let k=0;k<r*r*1.94;k++){
      const t=rand(0,turn),d=r*rand(.4,1.03)
      const index=(Math.floor((t+patch)*1.38)+i*2)%colors.length
      const p=offset(anchor,t,d)
      const variant=index>4?4:3
      const h=(variant===4?.78:.56)*rand(.53,1.08)
      const color=shade(colors[index],rand(.83,1.22))
      for(let j=0;j<3;j++){
        const q=offset(p,j*turn/3,rand(.035,.26))
        const g=j===0?st.grove:fine.grove
        sprig(g,q,h*rand(.67,1.21),h*rand(.69,1.18),variant,color,t+j*2.09,rand(-.23,.23))
      }
    }
    // Low tumbled border stones, clothed in saxifrage.
    for(let k=0;k<r*3;k++){
      const a=k*2.4+patch,d=r*rand(.84,1.02)
      const p=offset(anchor,a,d)
      const r0=rand(.078,.376)
      shard(fine.at('basalt'),p,r0,r0*rand(.8,1.85),mix(0xd8c7a8,0x899789,rand()),rand,5)
      contact(fine,p.x,p.z,r0*2,r0*1.63,a,.036)
    }
  }
  if(i===3){
    const near=random(118)
    for(let j=0;j<7;j++){
      const p=v(7.2+near(-.82,1.4),.055+near(0,.015),-3.91-near(.02,1.17))
      lotus(fine.far,p,near(.18,.31),near,j===1||j===5)
    }
  }
  const bank=random(128+i)
  pools.forEach(([x,z,r],index)=>{
    const center=v(x,.046,z)
    const step=turn/Math.ceil(r*3.41)
    for(let a=bank()*step;a<turn;a+=step){
      const p=offset(center,a,r)
      if(hypot(p.x,p.z)>ISLANDS[i].r-.72)continue
      if(pools.some(([x,z,s],j)=>index!==j&&hypot(x-p.x,z-p.z)<s+.59))continue
      if(bank()<.45){
        const q=offset(p,a,-bank(.54,1.07))
        lotus(fine.far,q,bank(.134,.26),bank,true)
        for(let n=0;n<bank(2,5);n++){
          const o=offset(q,a+bank(1.07,5.1),bank(.26,.65),bank(.002,.013))
          lotus(fine.far,o,bank(.116,.271),bank,false)
        }
      }else if(bank()<.56){
        // Vertical clusters of reed and iris amid tumbled fragments.
        for(let n=0;n<5;n++){
          const q=offset(p,a+3,bank(.032,.342))
          const o=offset(q,bank()*turn,bank(.06,.39))
          const angle=a+bank(-2.61,2.17)
          sprig(fine.grove,o,bank(.27,.41),bank(.39,.87),2,0x84cfab,angle,bank(-.23,.19))
          if(n%3===1)sprig(fine.grove,o,.31,bank(.42,.73),n%2?4:3,n%2?0xbee7ff:0xffdfec,angle+1.22,-.138)
        }
        const rock=offset(p,a,-.16)
        shard(fine.at('basalt'),rock,.266,.367,0xb4c0aa,bank,6)
      }
    }
  })
}

/** Cupped leaves and two staggered whorls of petals. */
function lotus(g:Clay,p:V,r:number,rand:Rng,bloom:boolean){
  const a=rand(0,turn)
  const c=mix(0x488662,0x8cb267,rand())
  const ring=Array.from({length:13},(_,j)=>{
    const t=a+turn*.94*j/12
    return offset(p,t,r*(.96+.09*cos(2*t)),.013+.005*sin(3*t))
  })
  for(let j=0;j<12;j++){
    g.tri(p,ring[j],ring[j+1],c,.87+.11*sin(j*2.4))
  }
  if(!bloom)return
  const q=plus(p,0,.018)
  const color=mix(0xff689c,0xffbda4,rand())
  for(let j=0;j<14;j++){
    const b=face(q,a+2.4*j),s=r*(j<8?.78:.543)
    const u=b.p(-s*.275,s*.229,s*.611),k=b.p(s*.275,s*.229,s*.611)
    const m=b.p(0,s*.169,s*.68)
    const top=b.p(0,s*(j<8?.49:1.029),s*.918)
    const hue=mix(color,0xffedd7,j/16)
    g.tri(q,u,m,hue,.88)
    g.tri(q,m,k,hue,.93)
    g.tri(u,top,m,hue,1.12)
    g.tri(m,top,k,hue,1.19)
  }
  lathe(g,q,[[.001,.198*r],[.211*r,.145*r],[.242*r,0]],0xffb028,7)
  for(let j=0;j<6;j++){
    const tip=offset(q,j*turn/6,.106*r,.155*r)
    lathe(g,tip,[[0,.039*r],[.091*r,.035*r],[.134*r,0]],0xffdb62,3)
  }
}

/** Broad, asymmetrical sprays of blossom capping the twisting limbs. */
function bloom(st:Studio,fine:Studio,o:V,r:number,floral:boolean,tint:Tone,rand:Rng,proxy=false){
  const kind=floral?0:1
  const rotation=rand(0,turn)
  for(let j=0;j<11;j++){
    const angle=j*2.39996+rotation
    const t=rand(-.81,1)
    const d=r*rand(.44,.83)*Math.sqrt(1-t*t)
    const p=offset(o,angle,d,t*r*.51)
    const phi=t*.79+rand(-.5,.5)
    const bearing=angle+rand(-1.31,1.31),gain=(.91+t*.22)*rand(.76,1.15)
    const size=r*rand(1.07,1.69),tall=size*rand(.66,.96)
    if(proxy&&j>(r>2.5?3:2))continue
    const spin=face(p,bearing)
    const norm=rad(angle,.53,.81+t*.42).normalize()
    const f=new Frame(p,spin.x,spin.n(0,cos(phi),-sin(phi)),spin.n(0,sin(phi),cos(phi)))
    const width=proxy?1.131:1
    cutting(j<8?st.grove:fine.grove,f,size*width,tall*width,kind,shade(tint,gain),norm,.61)
  }
  // Keep the crown closed from above without a horizontal seam at eye level.
  const sky=face(o,rotation)
  if(proxy){
    cutting(st.grove,new Frame(plus(o,0,r*.28),sky.x,sky.z.clone().negate(),Y),r*1.93,r*1.81,kind,tint,Y,.96)
    return
  }
  const g=st.grove, u=.5*kind+.25
  const center=g.add(sky.p(.06*r,.706*r,-.12*r),Y,tint,u,5/6)
  for(let j=0;j<8;j++){
    const angle=j*turn/8
    const x=cos(angle),z=sin(angle)
    const length=r*(1.11+.053*sin(3*angle+rotation))
    const y=r*(.047+.135*sin(2*angle+.92*rotation))
    const reach=j%2?.955:1
    g.add(sky.p(x*length,y,z*length*.923),sky.n(x*.77,1,z*.77).normalize(),
      tint,u+.248*x/reach,5/6-.165*z/reach,.86)
  }
  for(let j=0;j<8;j++)g.join(center,center+1+(j+1)%8,center+1+j)
}

function lantern(st:Studio,p:V,size:number,hang:number){
  const q=plus(p,0,-hang)
  strand(st.gold,[p,q],size*.035,bronze,4)
  crystal(st,q,size*1.34,size*.29)
  corona(st,q,size*1.12)
  lathe(st.gold,q,[[size*.18,.38*size],[size*.29,size*.36],[size*.42,0]],gild,6)
  lathe(st.gold,q,[[-size*.41,.01],[-size*.29,size*.33],[-size*.19,size*.32]],gild,6)
}

type Crown={x:number,y:number,z:number,r:number}
// Transmittance along the direction of the field light. Work in a stretched
// local space so a wide, shallow crown is a sphere. Bake once per tree and
// keep the wind deformation and the far and near LODs on the same palette.
const sunThroughCrown=v(43,69*1.42,-35).normalize()
function sunlit(grove:Clay,first:number,crowns:Crown[]){
  const sun=sunThroughCrown
  grove.illuminate(first,(x,y,z,light)=>{
    let density=0
    for(const c of crowns){
      const dx=c.x-x,dy=(c.y-y)*1.42,dz=c.z-z
      const s=dx*sun.x+dy*sun.y+dz*sun.z
      if(s<-.82*c.r||s>5*c.r)continue
      const spread=1.15*c.r+.074*s
      const d=dx*dx+dy*dy+dz*dz-s*s
      if(d>=spread*spread)continue
      const chord=1-d/(spread*spread)
      density+=chord*chord*Math.min(1,.48+.575*s/c.r)
    }
    const sky=Math.exp(-.86*density)
    light.setRGB(.43+1.06*sky,.57+.72*sky,.755+.285*sky)
  })
}

function tree(st:Studio,fine:Studio,origin:V,r:number,seed:number,pink:boolean,giant:boolean,proxy=false){
  const rand=random(seed)
  const clusters:Crown[]=[]
  const baseAt=st.grove.count,detailAt=fine.grove.count
  const tint=pink?mix(0xff8db0,0xffdfdb,rand(.21,.81)):mix(0x65bb9b,0xb8d492,rand(.15,.92))
  const trunk=proxy?(giant?0x976e87:0x855d52):giant?0xd2bdd0:0xb4a29d
  const bark=proxy?st.far:st.at('bark'),branches=proxy?st.far:fine.at('bark')
  // Buttress roots are built flush with the traversable lawn.
  for(let i=0;i<11;i++){
    const a=(i+rand(0,.57))*turn/11, b=a+rand(-.81,.81)
    const t1=rand(1.89,2.63),t2=rand(2.64,3.71)
    if(proxy)continue
    const path=smooth([
      offset(origin,a,r*.32,r*1.87),
      offset(origin,a,r*.65,r*.51),
      offset(origin,a,r*1.51,0),
      offset(origin,b,r*t1,-.072),
      offset(origin,b+.35,r*t2,-.134)
    ],8)
    strand(branches,path,[.21,.238,.29,.31,.223,.14,.108,.052,.024].map(l=>l*r),trunk,6,.73)
  }
  const a0=Math.atan2(origin.x,origin.z)+rand(-.77,.77)
  const trunkLine=smooth([
    plus(origin,0,-.18), offset(origin,a0,.39*r,2.18*r),
    offset(origin,a0-.16,.52*r,3.31*r),offset(origin,a0+1.06,.41*r,4.72*r),
    offset(origin,a0+2.33,1.31*r,6.33*r),offset(origin,a0+1.51,.9*r,8.33*r),
    offset(origin,a0+1.29,1.48*r,10.21*r)
  ],18)
  const taper=trunkLine.map((_,j)=>r*(j===0?1.31:j>14?.173-(j-15)*.035:.891-.046*j+.043*sin(j)))
  if(proxy){
    const keep=[0,4,6,10,13,16,18]
    strand(bark,keep.map(i=>trunkLine[i]),keep.map(i=>taper[i]),trunk,7)
  }else strand(bark,trunkLine,taper,trunk,giant?24:16,.49,undefined,.166)
  // Gold votive strands wind up the trunk of the ancient tree.
  if(giant&&!proxy){
    for(let j=0;j<2;j++){
      const points=Array.from({length:51},(_,k)=>{
        const t=1+k*.16,m=Math.floor(t)
        const center=mid(trunkLine[m],trunkLine[m+1],t-m)
        return offset(center,k*.35+j*.49,taper[m]*1.065)
      })
      strand(fine.gold,points,.038,gild,5)
    }
  }
  const count=giant?14:9
  for(let j=0;j<count;j++){
    const a=a0+j*2.4+rand(-.21,.24)
    const left=1-j/count
    const spread=(giant?8.73:6.72)*r*(.43+.68*left)*rand(.87,1.12)
    const oy=trunkLine[Math.round(5+j/count*9)]
    const s=rand(-.67,.67)
    const bough=smooth([oy,
      offset(oy,a+s*.68,spread*.21,r*rand(.76,1.43)),
      offset(oy,a+s*.37,spread*.54,r*rand(1.13,2.67)),
      offset(oy,a,spread*.78,r*rand(2.24,3.43)),
      offset(oy,a+s*.27,spread*.96,r*rand(3.13,4.37))
    ],9)
    const width=r*(.149+.236*left)
    if(proxy)strand(bark,[oy,bough[3],bough[6],bough[9]],[width,width*.75,width*.42,width*.09],trunk,4)
    else strand(bark,bough,[1.04,.98,.84,.67,.54,.55,.41,.26,.16,.06].map(w=>w*width),trunk,7,.65)
    for(let side=0;side<4;side++){
      const start=bough[2+2*side]
      const sign=side%2===0?-1:1
      const b=a+sign*rand(.51,1.28)
      const length=rand(1.1,2.61)*r
      const end=offset(start,b,length,rand(1.4,2.86)*r)
      const twig=smooth([start,offset(start,b+.25*sign,length*.43,r*.69),offset(start,b-.15*sign,length*.82,r*1.06),end],5)
      if(proxy)strand(bark,[start,end],[width*.43,width*.074],trunk,3)
      else strand(bark,twig,[.45,.41,.32,.21,.12,.042].map(w=>w*width),trunk,5,.78)
      const radius=r*rand(1.47,2.4)
      clusters.push({x:end.x,y:end.y,z:end.z,r:radius})
      bloom(st,fine,end,radius,pink,tint,rand,proxy)
      if(giant||side===2){
        const p=offset(twig[2],b-.81*sign,length*.74,rand(.53,1.78)*r)
        if(!proxy)strand(branches,[twig[2],mid(twig[3],p),p],[.13,.09,.014].map(w=>w*width),trunk,5,.66)
        clusters.push({x:p.x,y:p.y,z:p.z,r:radius*.79})
        bloom(st,fine,p,radius*.79,pink,shade(tint,.87),rand,proxy)
      }
      if(pink&&side===3&&j%2===1){
        const length=r*rand(1.38,3.88)
        if(!proxy)lantern(fine,start,giant?.93:.46,length)
      }
      if((giant||!pink)&&j%2===0&&side===2){
        const length=r*rand(3.69,5.91)
        if(!proxy)tendril(fine.grove,plus(end,0,.38*r),r*2.2,length,a,0xc6e1a8)
      }
    }
  }
  sunlit(st.grove,baseAt,clusters)
  if(st!==fine)sunlit(fine.grove,detailAt,clusters)
}

function ivy(base:Studio,fine:Studio,i:number,proxy=false){
  const {r}=ISLANDS[i],{pillars}=SITES[i]
  const rand=random(60498+i)
  for(let j=0;j<r*.95;j++){
    const a=j*turn/(r*.95)+rand(-.07,.07)
    if(i<=1&&abs(sin(a))<.29)continue
    const h=rand(1.6,5.21)
    const p=rad(a,r+.21,.051)
    tendril(base.grove,p,rand(1.28,4.48),h,a,shade(0xbadaae,rand(.8,1.21)))
    const w=rand(.81,2.6)
    if(!proxy)tendril(fine.grove,offset(p,a+1.59,.7,.014),w,h*.72,a,0x92bfcd)
    for(let j=0;j<4;j++){
      const h=rand(.28,.69)
      if(!proxy)sprig(fine.grove,offset(p,a+1.56,j*.39-.75),.93,h,2,0xa2dfaf,a,.24)
    }
  }
  if(proxy)return
  pillars.forEach(([x,z,r,h,kind],j)=>{
    const ang=Math.atan2(-x,-z)
    const p=v(x,h,z)
    if(kind===0){
      for(let l=0;l<5;l++){
        const a=ang+l*turn/5
        tendril(base.grove,offset(p,a,r*.585,r*.184),r*1.24,h*rand(.51,.91),a,0xaecca7)
        sprig(fine.grove,offset(p,a,r*.27),r*1.12,r*.73,2,0xd4dd9e,a,.18)
      }
    }
    if(kind===1&&j%2===1){
      tendril(fine.grove,offset(p,ang+.56,r*1.16,.062),r*1.83,h*.467,ang+.56,0xa6cdbe)
    }
    for(let l=0;l<13;l++){
      const a=ang+l*2.399,p=offset(v(x,.016,z),a,r*rand(.96,1.36))
      sprig(fine.grove,p,rand(.35,.64),rand(.16,.37),l%4===0?3:2,0xd4e6b8,a,.22)
    }
  })
}

// Both levels use the same tree seed, trunk path, branch tips and blossom
// centres. Approaching an island adds volume within the distant silhouette.
function grove(i:number,base:Studio,fine:Studio,proxy:boolean){
  SITES[i].trees.forEach(([x,z,r],j)=>{
    const blossom=i===0?j===0:i===1?j===1:i===2||i===3&&j===0||i===5&&j===0
    tree(base,fine,v(x,0,z),r,9000+i*21+j*1001,blossom,i===2&&j===0,proxy)
  })
}

/** Low mats creep onto the limestone, bridging the scripted garden
 * contours. Bright spent petals settle among them and on the flagstones. */
function drift(i:number,fine:Studio){
  const rand=random(1418+i*321)
  const limit=ISLANDS[i].r-.49
  const {beds,pools,trees}=SITES[i]
  for(const [x,z,r] of beds){
    const origin=v(x,.04,z)
    for(let j=0;j<r*12;j++){
      const a=j*2.4+rand(-.24,.24)
      const p=offset(origin,a,r*rand(.89,1.026),rand(-.018,.001))
      if(hypot(p.x,p.z)>limit)continue
      const h=rand(.122,.321),width=rand(.27,.67),tilt=rand(.34,1.176)
      const hue=shade(0x9bc27e,rand(.71,1.12))
      sprig(fine.grove,p,width,h,2,hue,a+rand(-.57,.57),tilt)
      if(j%3===1)sprig(fine.grove,p,rand(.29,.46),h*1.17,3,0xffdab2,a+.43,tilt*.47)
    }
  }
  for(const [x,z,r] of trees){
    for(let j=0;j<48*r;j++){
      const p=offset(v(x,.021,z),rand(0,turn),rand(2.7,10.35)*r)
      for(let k=0;k<6;k++){
        const q=offset(p,rand(0,turn),rand(.16,1.32),rand(-.003,.023))
        if(hypot(q.x,q.z)>limit||pools.some(([u,w,s])=>hypot(q.x-u,q.z-w)<s))continue
        const f=face(q,rand(0,turn))
        const a=rand(.025,.056),b=rand(.011,.029)
        const hue=mix(0xf9b5c5,0xfff2e9,rand())
        fine.far.quad(f.p(0,0,a),f.p(b,0,.29*a),f.p(0,.005,-a),f.p(-b,.008,.17*a),hue)
      }
    }
  }
}

export function orchard(i:number,base:Studio,fine:Studio){
  const rand=random(904+i*94481)
  undergrowth(base,fine,i,rand)
  grove(i,base,fine,false)
  drift(i,fine)
  ivy(base,fine,i)
}

// Unlit seams between crossed branch sprays remain hidden behind broad
// envelopes at distance; the main trunk and colour family are retained.
export function orchardDistant(i:number,st:Studio){
  const rand=random(9000+i)
  const flower=[0xffb0b4,0xb1ddff,0xffce96,0xcb9cff,0xfbf0d5]
  for(const [x,z,r] of SITES[i].beds){
    for(let j=0;j<r*6.31;j++){
      const a=j*2.4,d=r*rand(.34,.97),p=offset(v(x,0,z),a,d)
      const shade=j%3===0?0xaac184:flower[(i+j)%5]
      sprig(st.grove,p,rand(.74,1.18),rand(.36,.751),j%3===0?2:j%3===1?3:4,shade,a,.09)
    }
  }
  ivy(st,st,i,true)
  grove(i,st,st,true)
}
