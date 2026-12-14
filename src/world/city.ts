import * as T from 'three'
import type {Quality} from '../level'
import { OUTLIERS } from './obstacles'
import { Clay, Frame, Studio, Y, PI, ash, azurite, band, between, block, cos, cream, face, gild, goldLight, ivory, lathe, min, move, offset, plus, random, sin, star, strand, turn, v } from './sculpt'
import type { V,Rng,Tone,Profile } from './sculpt'
import { outcrop, waterfall } from './islands'
import { blade } from './arcade'
import type { Palette } from './surfaces'

/** The surrounding city uses assembled bays. Only the nearest cathedral
 * roofs carry individual copper ribs; their line of gold survives in the
 * distant silhouette as a single bright cornice. */
function drum(g:Clay,p:V,r:number,h:number,n:number,top=.94,bays=1,c:Tone=ivory){
  for(let j=0;j<n;j++){
    const a=j*turn/n,b=(j+1)*turn/n
    g.quad(offset(p,a,r),offset(p,b,r),offset(p,b,r*top,h),offset(p,a,r*top,h),c,1,bays,1)
  }
}
function pinnacle(st:Studio,p:V,r:number,h:number,roof:Tone,alternate=false){
  const g=st.far
  const k=alternate?.68:.53
  const d=alternate?1.2:1.087
  const lower=k*h
  if(st.simplified){
    if(r<.96)return
    lathe(g,p,[[0,r,.64],[lower*.468,r*.87]],0xe0dbd2,5)
    drum(st.at('window'),plus(p,0,lower*.456),r*.869,lower*.548,5,.94)
    lathe(g,p,[[lower,.82*r],[lower+.04*h,r*d]],cream,5)
    lathe(g,p,[[lower+.037*h,r*d],[(k+.139)*h,.61*r],[h*.943,.074*r]],roof,5)
    lathe(g,p,[[h*.91,.125*r],[h,0]],gild,4)
    return
  }
  lathe(g,p,[[0,r,.47],[lower*.36,.861*r,.74],[lower*.42,.959*r,.91],[lower*.46,.956*r,.87],[lower*.49,.875*r,.68]],0xe9dfcc,6,0,turn,true)
  drum(st.at('window'),plus(p,0,lower*.484),r*.88,lower*.533,6,.942,1,0xdfdee2)
  lathe(g,p,[[lower,.82*r,.62],[h*(k+.02),r*d,.81],[h*(k+.058),r*d]],0xe9dfcc,6,0,turn,true)
  lathe(g,p,[[h*(k+.056),r*d,.81],[h*(k+.138),r*.61],[h*.88,r*.12]],roof,6,0,turn,true)
  lathe(g,p,[[h*.85,r*.19],[h,0]],gild,6,0,turn,true)
}
function cupola(st:Studio,p:V,r:number,h:number,detail:boolean,blue:Tone,hood=false){
  const g=st.far,a=detail?st.gold:g,n=detail?12:8
  const f=(k:number,x:number):Profile=>[h*k,r*x]
  const parts=hood?
    [f(0,1.08),f(.077,1.21),f(.18,.841),f(.32,.587),f(.54,.33),f(.84,.133),f(.96,.02)]:
    [f(0,.974),f(.114,1.03),f(.34,.924),f(.51,.71),f(.634,.389),f(.684,.22),f(.78,.128)]
  lathe(g,p,parts,blue,n,0,turn,true)
  lathe(a,p,[f(.012,1.16),f(.061,1.177),f(.101,.998)],gild,n)
  lathe(a,p,[f(.688,.21),f(.714,.26),f(.77,.15),f(.867,.139),f(1,0)],goldLight,8)
  if(detail){
    for(let j=0;j<n;j++){
      const angle=j*turn/n,points=parts.map(([y,d])=>offset(p,angle,d*1.022,y))
      strand(a,points,r*.027,gild,4)
      if(j%2===1){
        const q=face(offset(p,angle,r*1.17,h*.068),angle)
        blade(a,new Frame(q.o,q.x,q.n(0,.74,.67),q.n(0,-.67,.74)),.104*r,.475*r,.094*r,goldLight)
      }
    }
  }
}
function tower(st:Studio,p:V,r:number,h:number,detail=false,blue:Tone=0x214c73,hood=true){
  if(st.simplified){
    lathe(st.far,p,[[0,r*1.086,.72],[h*.163,r*.93]],ivory,7)
    drum(st.at('window'),plus(p,0,h*.161),r*.935,h*.23,7,.91,detail?2:1)
    lathe(st.far,p,[[h*.375,r*.86],[h*.416,r],[h*.445,r*.83]],cream,7)
    lathe(st.far,p,[[h*.391,r*.965],[h*.42,r*1.04]],gild,7)
    drum(st.at('window'),plus(p,0,h*.442),r*.842,h*.158,7,.92)
    lathe(st.far,p,[[h*.588,r*.78],[h*.64,r*.976]],ivory,7)
    const cap:Profile[]=hood?[[h*.641,r*1.056],[h*.71,r*.69],[h*.943,r*.1]]:[[h*.641,r*1.056],[h*.746,r*.91],[h*.834,r*.56],[h*.902,r*.086]]
    lathe(st.far,p,cap,blue,8)
    lathe(st.far,p,[[h*.9,r*.181],[h,0]],gild,5)
    return
  }
  const g=st.far,a=detail?st.gold:g,n=detail?12:8
  const f=(k:number,x:number,l=1):Profile=>[h*k,r*x,l]
  const q=(k:number)=>plus(p,0,k*h)
  lathe(g,p,[f(0,1.14,.64),f(.113,1.02),f(.136,1.12),f(.157,.914)],ivory,n)
  drum(st.at('window'),q(.156),r*.94,h*.228,n,.9,detail?2:1)
  lathe(g,p,[f(.369,.85,.74),f(.396,1),f(.423,1),f(.449,.81)],cream,n)
  lathe(a,p,[f(.373,.915),f(.392,1.02),f(.4,.973)],gild,n)
  drum(st.at('window'),q(.443),r*.841,h*.149,n,.91,1)
  lathe(g,p,[f(.579,.76,.64),f(.61,.99),f(.64,.97)],ivory,n)
  cupola(st,q(.626),r*.92,h*.374,detail,blue,hood)
  for(let i=0;i<n;i+=detail?2:4){
    const angle=i*turn/n
    const base=offset(p,angle,r*.924)
    lathe(g,base,[[0,r*.21],[h*.38,r*.138],[h*.435,r*.15],[h*.493,0]],ivory,5)
    if(detail){
      const q=offset(p,angle,r*.891,h*.389)
      pinnacle(st,q,r*.208,h*.298,blue)
      lathe(a,q,[[h*.172,r*.227],[h*.182,r*.227]],gild,5)
      const lantern=offset(p,angle,r*1.03,h*.247)
      const f=face(lantern,angle)
      blade(a,f,r*.129,h*.178,r*.116,gild)
    }
  }
}

function satellite(st:Studio,p:V,r:number,h:number,rng:Rng,detail:boolean){
  detail=detail&&!st.simplified
  outcrop(st,plus(p,0,-.41),r*.95,h,random(rng()*4294967296),detail,detail?0x8292af:0x7788a7)
  lathe(st.far,p,[[-r*.288,.941*r,.41],[-r*.137,r*1.106,.74],[-r*.089,r*1.106],[-r*.072,1.04*r],[-r*.048,1.05*r,.72],[-r*.025,r*1.095],[0,r*1.076],[0,0]],0xd8d8d0,detail?20:11)
  lathe(st.far,p,[[-r*.123,r*1.114],[-r*.112,r*1.114]],gild,detail?20:11)
}
function colony(st:Studio,p:V,r:number,h:number,rng:Rng,n:number,roof:Tone=0x275773){
  satellite(st,p,r,r*rng(.94,1.63),rng,false)
  for(let i=0;i<n;i++){
    const a=i*2.4
    const d=r*rng(.5,.874)
    const w=min(r*.196,rng(.059,.17)*r),height=h*rng(.25,.77)
    const o=offset(p,a,d)
    pinnacle(st,o,w,height,rng()>.37?roof:0x496582,rng()>.52)
    if(i%3===1){
      const z=offset(o,a,w*.95)
      pinnacle(st,z,w*.293,height*.79,0xf1d199)
    }
  }
  tower(st,p,r*.399,h,false,roof,rng()>.4)
  const q=offset(p,1.71,r*.54)
  tower(st,q,r*.22,h*.73,false,roof,true)
}

/** High viaduct suspended between two city precincts. */
function gallery(st:Studio,p:V,q:V,height:number,n:number,depth:number){
  const f=between(p,q),d=p.distanceTo(q),w=d/n
  if(st.simplified){
    block(st.far,f.shift(0,-depth*.42),d,depth*.91,depth,ivory)
    for(let j=1;j<n;j++)lathe(st.far,f.p(j*w-d*.5,-height),[[0,.31*depth],[height,.43*depth]],ivory,4)
    return
  }
  block(st.far,f.shift(0,-depth*.18),d,depth*.34,depth,ivory)
  block(st.far,f.shift(0,-depth*.32),d,depth*.057,depth*1.073,0xd5a651)
  for(let i=0;i<=n;i++){
    const x=i*w-d*.5
    const o=f.p(x,-height)
    lathe(st.far,o,[[-depth*.49,0],[0,depth*.41],[height*.69,depth*.31],[height*.79,depth*.58],[height,depth*.57]],ivory,6,.52,turn,true)
    if(i%2===1)pinnacle(st,f.p(x,0),depth*.53,1.2*depth,azurite)
    if(i===n)break
    const corner=(k:number,z:number)=>{
      const a=PI*k/9
      return f.p(x+w*.5*(1-cos(a)),-height*.51+sin(a)*height*.406,z)
    }
    for(let k=0;k<9;k++){
      const z0=depth*.293
      const a=corner(k,z0),b=corner(k+1,z0),c=corner(k+1,-z0),e=corner(k,-z0)
      const top=-depth*.116
      st.far.quad(a,b,c,e,ash,.63)
      st.far.quad(a,b,v(b.x,p.y+top,b.z),v(a.x,p.y+top,a.z),ivory)
      st.far.quad(c,e,v(e.x,p.y+top,e.z),v(c.x,p.y+top,c.z),ivory)
    }
  }
}
function crown(st:Studio,p:V,r:number,yaw:number){
  const f=face(p,yaw),plane=new Frame(p,f.x,f.z,Y.clone().negate())
  const g=st.far
  if(st.simplified){
    lathe(g,plane,[[0,r+.023*r],[0,r-.023*r],[0,r+.023*r]],goldLight,40)
    return
  }
  band(g,plane,r,.045*r,.036*r,0xe7c082,84)
  band(g,plane,r*1.09,.052*r,.019*r,ivory,86,.4,turn*.74)
  for(let i=0;i<24;i++){
    const a=i*turn/24
    const x=f.n(cos(a),-sin(a)),y=f.n(sin(a),cos(a))
    const q=new Frame(move(p,y,r),x,y,f.z)
    star(g,q,.049*r,r*(i%6===0?.31:i%3===0?.15:.068),.032*r,goldLight)
  }
}

function cataract(st:Studio,p:V,r:number,yaw:number,len:number,seed:number){
  const f=face(p,yaw)
  waterfall(st,f.p(0,0,r*1.132),r*.46,len,yaw,seed)
  const throat=f.shift(0,0,r*.89)
  block(st.far,throat.shift(0,-r*.059),r*.46,r*.125,r*.518,ivory)
  block(st.far,throat.shift(0,r*.003),r*.452,r*.008,r*.51,0x3eacc8)
  for(const side of [-1,1]){
    const lip=throat.shift(side*r*.238,r*.03)
    block(st.far,lip,r*.052,r*.17,r*.517,cream)
    block(st.far,lip.shift(0,-r*.015),r*.057,r*.015,r*.53,gild)
  }
  if(st.simplified)return
  waterfall(st,offset(p,yaw+.43,r*1.06),r*.12,len*.87,yaw+.43,seed*54)
  waterfall(st,offset(p,yaw-.52,r*1.08),r*.198,len*.8,yaw-.52,seed*65)
}

/** Places the capital outside the accessible flight rectangle. Each district
 * remains a separate culling unit, even on the far side of the world. */
export class Horizon{
  private queue:(()=>void)[]=[]
  private sectors:{near:T.Group,far:T.Group,p:V}[]=[]
  constructor(group:T.Group,paint:Palette){
    const sector=(name:string,draw:(s:Studio,r:Rng)=>void,seed:number)=>this.queue.push(()=>{
      const near=new T.Group(),far=new T.Group()
      for(const target of [near,far]){
        const st=new Studio(target===far)
        draw(st,random(seed))
        st.mount(target,paint,false)
        target.name=name
        group.add(target)
      }
      far.visible=false
      const p=new T.Box3().setFromObject(near).getCenter(v())
      this.sectors.push({near,far,p})
    })
    sector('Throne of the northern bells',(st,rng)=>{
      const p=v(0,-3,-292)
      satellite(st,p,43,76,rng,false)
      tower(st,p,16,86,true,0x1c5270,false)
      crown(st,v(0,61,-309),47,0)
      for(const s of [-1,1]){
        tower(st,v(21*s,-3,-286),6.4,48,true,0x325674)
        tower(st,v(13*s,-3,-268),5.2,45,false,0x185375)
        for(let i=0;i<13;i++){
          const a=s*rng(.28,1.4),d=rng(24,39)
          pinnacle(st,offset(p,a,d),rng(2,4.6),rng(21,37),0x395982)
        }
        colony(st,v(s*82,4,-294),29,rng(48,67),rng,13)
        gallery(st,v(s*29,14,-280),v(s*72,14,-292),20,5,3.4)
        cataract(st,v(82*s,4,-294),29,s*-.45,64,rng())
      }
      cataract(st,p,43,.14,47,901)
    },1610)
    sector('Twin lancets',(st,rng)=>{
      for(const {x,z,r} of OUTLIERS.slice(0,2)){
        const p=v(x,3,z)
        satellite(st,p,r,26,rng,true)
        tower(st,p,4.98,64,true,0x123d63)
        for(let j=0;j<5;j++)pinnacle(st,offset(p,j*turn/5,r*.718),1.51,rng(19,37),0x2c5372)
        cataract(st,p,r,x>0?-.73:.73,48,6+x)
      }
    },673)
    sector('Moon observatory',(st,rng)=>{
      const {x,z,r}=OUTLIERS[3],p=v(x,10,z)
      satellite(st,p,r,22,rng,true)
      tower(st,p,4.6,38,true,0x315a93,false)
      for(let j=0;j<5;j++)pinnacle(st,offset(p,j*turn/5,5.2),1.3,rng(10,24),0xe2c28a)
      crown(st,v(x,34,z),13,.98)
      cataract(st,p,r,1.17,41,935)
    },128)
    sector('Source of the falls',(st,rng)=>{
      const {x,z,r}=OUTLIERS[2],p=v(x,11,z)
      satellite(st,p,r,19,rng,true)
      tower(st,p,3.37,19.42,true,0x2683a0,false)
      for(let j=0;j<5;j++)pinnacle(st,offset(p,j*turn/5,5.4),.98,rng(6,14),0x166b91)
      cataract(st,p,r,.31,39,19)
    },494)
    sector('Western aqueduct',(st,rng)=>{
      colony(st,v(-162,14,-91),28,62,rng,15)
      colony(st,v(-145,4,-24),18,39,rng,9)
      gallery(st,v(-160,18,-88),v(-145,18,-27),31,6,4)
      cataract(st,v(-162,14,-91),28,1.17,49,22)
      cataract(st,v(-145,4,-24),18,1.73,46,215)
      colony(st,v(-202,7,-181),42,83,rng,21)
      gallery(st,v(-162,18,-91),v(-194,18,-177),37,8,4)
    },5)
    sector('Eastern gate',(st,rng)=>{
      colony(st,v(162,-4,-81),29,55,rng,14,0x316986)
      colony(st,v(169,2,-183),38,75,rng,19,0x2d6383)
      crown(st,v(169,43,-179),48,-1.48)
      gallery(st,v(165,12,-97),v(165,12,-164),23,6,3.3)
      cataract(st,v(162,-4,-81),29,-1.48,35,7)
      cataract(st,v(169,2,-183),38,-1.31,53,920)
      tower(st,v(144,-6,-20),7.6,56,false)
      satellite(st,v(144,-6,-20),14,38,rng,false)
    },11)
    sector('Southern library',(st,rng)=>{
      colony(st,v(11,6,129),38,54,rng,16)
      colony(st,v(-67,-5,99),24,43,rng,11)
      gallery(st,v(-66,7,99),v(3,7,129),22,9,3)
      crown(st,v(-57,25,134),36,2.7)
      cataract(st,v(11,6,129),38,-2.95,53,91)
      colony(st,v(74,22,103),11,31,rng,6)
      cataract(st,v(74,22,103),11,-2.61,71,765)
    },12)
  }
  *parts(){
    for(const build of this.queue){
      build()
      yield
    }
    this.queue.length=0
  }
  clear(){this.queue.length=this.sectors.length=0}
  update(camera:T.PerspectiveCamera,quality:Quality){
    const threshold=quality==='low'?65:quality==='medium'?146:270
    for(const {p,near,far} of this.sectors){
      const distance=camera.position.distanceTo(p)
      near.visible=distance<threshold
      // Far sectors retain the skyline right out to the fog plane. Frustum
      // culling rejects the sectors behind the camera.
      far.visible=!near.visible
    }
  }
}
