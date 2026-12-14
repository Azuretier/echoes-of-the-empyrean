import * as T from 'three'
import { Frame, Studio, X, Z, PI, azurite, band, block, bronze, cos, face, gem, gild, goldLight, lathe, rad, sin, smooth, star, strand, turn, v } from './sculpt'
import type { Tone } from './sculpt'
import { blade,crystal,corona } from './arcade'
import type { Palette } from './surfaces'

const vertical=new Frame(v(),X,Z,v(0,-1))
function dial(st:Studio,r:number,c:Tone,n:number,solid=true){
  const thickness=r*.017
  const g=st.gold
  band(g,vertical,r,thickness,thickness,c,64)
  if(solid)band(g,vertical,r*.951,thickness*.4,thickness*.35,bronze,64)
  for(let i=0;i<n;i++){
    const a=i*turn/n,height=i%4===0?r*.096:r*.04
    const axis=v(sin(a),cos(a))
    const f=new Frame(axis.clone().multiplyScalar(r),v(cos(a),-sin(a)),axis,Z)
    if(i%4===0)star(g,f,height*.47,height,height*.26,goldLight)
    else block(g,f.shift(0,height*.24),thickness*.71,height,thickness*.83,c)
    if(i%8===0)star(st.gem,f.shift(0,0,height*.27),height*.27,height*.51,height*.12,gem)
  }
}

/** The bell is a hollow turning with separate rim, sound bow, ribs and
 * striker. The four arched handles are aligned with its suspension point. */
function castBell(st:Studio){
  const body=st.at('enamel'),gold=st.gold,p=v(),dark=0x1d4658
  lathe(body,p,[[-3.14,3.36],[-2.91,3.29],[-2.47,2.87],[-2.13,2.68],[-1.76,2.47],[-.78,2.18],
    [.31,2.016],[1.51,1.88],[1.88,1.79],[2.17,1.67],[2.49,1.37],[2.7,.74],[2.74,0]],dark,40)
  lathe(body,p,[[2.29,0,.44],[2.1,1.19,.37],[1.18,1.61,.41],[-1.29,1.95,.58],[-2.39,2.47,.7],[-3.2,2.93,.8]],dark,40)
  lathe(gold,p,[[-3.15,2.92,.61],[-3.3,2.99],[-3.32,3.39],[-3.19,3.54],[-3.03,3.51],[-2.91,3.3],[-2.87,3.1]],gild,40)
  lathe(gold,p,[[1.58,1.84],[1.61,1.99],[1.81,1.95],[1.94,1.79],[2.28,1.59],[2.55,1.38],[2.76,.8],[2.86,0]],bronze,36)
  for(const [height,r,thickness] of [[-2.86,3.27,.073],[-2.48,2.94,.061],[-2.18,2.74,.126],[-1.87,2.56,.069],[1.38,1.937,.078],[1.78,1.93,.084],[2.14,1.71,.121],[2.41,1.52,.074]]){
    lathe(gold,p,[[height-thickness*.56,r-.067],[height-thickness*.5,r+.047],[height+thickness*.5,r+.018],[height+thickness*.68,r-.1]],gild,32)
  }
  for(let i=0;i<12;i++){
    const a=i*turn/12,m=face(p,a)
    const f=m.shift(0,-.136,2.198)
    const keel=new Frame(f.o,m.x,m.n(0,.989,-.15),m.n(0,.15,.989))
    star(gold,keel,.473,1.283,.134,goldLight,.262)
    star(st.gem,keel.shift(0,0,.13),.238,.6,.073,gem)
    const angle=a+PI/12
    const path=[[3.29,-2.93],[2.77,-2.15],[2.51,-1.76],[2.19,-.78],[2.047,.35],[1.93,1.39],[1.93,1.81]].map(([r,y])=>rad(angle,r,y))
    strand(gold,path,[.143,.109,.086,.056,.061,.09,.116],gild,5)
    const relief=m.shift(0,-2.62,3.118)
    star(gold,relief,.35,.189,.12,goldLight)
    const lip=new Frame(m.p(0,-3.2,3.51),m.x,m.n(0,.92,-.39),m.n(0,.39,.92))
    blade(gold,lip,.256,.89,.066,gild)
    const shoulder=face(rad(a,1.694,2.294),a)
    blade(st.at('enamel'),new Frame(shoulder.o,m.x,m.n(0,.5,-.87),m.n(0,.87,.5)),.33,.89,.17,dark)
    if(i%3===0){
      const loop=smooth([m.p(0,2.36,1.28),m.p(0,3.03,1.25),m.p(0,3.6,.78),m.p(0,3.65,0)],14)
      strand(gold,loop,.185,gild,8)
    }
  }
  lathe(gold,p,[[2.67,.76],[3.02,.476],[3.16,.62],[3.47,.317],[4.27,.24]],gild,12)
}

function cradle(st:Studio){
  const p=v(0,4.18,0)
  lathe(st.gold,p,[[-.16,.314],[.41,.469],[.59,.281],[3.04,.18],[3.17,.54],[3.4,.54],[3.89,.34],[8.24,.36],[8.47,1.27],[8.81,1.41],[9.04,.83]],gild,12)
  lathe(st.at('enamel'),p,[[5.36,.35],[5.47,.68],[6.82,.51],[6.97,.36]],azurite,12)
  for(const side of [-1,1]){
    const arch=smooth([v(0,4.46),v(side*3.46,5.46),v(side*5.58,7.81),v(side*6.7,9.22)],15)
    strand(st.gold,arch,[.37,.27,.24,.21,.191,.16,.15,.134,.119,.108,.101,.098,.094,.087,.084,.077],gild,6)
  }
}

export class Orrery{
  readonly root=new T.Group()
  readonly wheel=new T.Group()
  readonly equator=new T.Group()
  readonly axis=new T.Group()
  private readonly clapper=new T.Group()
  private readonly halo=new T.Group()
  private readonly wards:T.Group[]=[]
  constructor(group:T.Group,paint:Palette,readonly belfry:boolean){
    group.add(this.root)
    this.root.add(this.wheel,this.equator,this.axis,this.halo)
    const a=new Studio(),b=new Studio(),center=new Studio(),flare=new Studio()
    const r=belfry?6.71:7.36
    dial(a,r,gild,48)
    dial(b,r*1.076,gild,24,false)
    if(belfry){
      this.axis.position.y=4.1
      const bell=new T.Group()
      bell.position.y=-4.1
      this.axis.add(bell,this.clapper)
      castBell(center)
      center.mount(bell,paint)
      this.clapper.position.y=-2.05
      const head=new Studio()
      lathe(head.gold,v(),[[-5.81,0],[-5.47,.417],[-5.18,.55],[-4.83,.46],[-4.45,.122],[0,.104]],bronze,12)
      crystal(head,v(0,-5.75),.97,.265)
      head.mount(this.clapper,paint)
      const support=new Studio()
      cradle(support)
      support.mount(this.root,paint)
      for(let k=0;k<3;k++){
        const angle=k*turn/3
        const p=v(sin(angle)*r,cos(angle)*r,.072)
        const ward=new Studio(),holder=new T.Group()
        crystal(ward,v(),1.54,.39,goldLight)
        corona(ward,v(),1.71,0xffc468)
        ward.mount(holder,paint,false)
        this.wheel.add(holder)
        holder.position.copy(p)
        this.wards.push(holder)
      }
    }else{
      dial(center,4.35,goldLight,24,false)
      band(center.gold,new Frame(v()),5.13,.112,.097,gild,48)
      // The astronomical tower marks the fixed star at its centre.
      crystal(center,v(),5.94,1.17)
      corona(center,v(),3.12)
      center.mount(this.axis,paint,false)
    }
    // The stretched amber corolla follows the resonance.
    corona(flare,v(0,0,-1),r*1.86,0xffb370)
    for(let k=0;k<24;k++){
      const angle=k*turn/24
      const q=v(sin(angle)*r,cos(angle)*r,0)
      const f=new Frame(q,v(cos(angle),-sin(angle)),q.clone().normalize(),Z)
      star(flare.gold,f,.092,k%3===0?2.16:.65,.046,0xffc465)
    }
    flare.mount(this.halo,paint,false)
    this.halo.visible=false
    a.mount(this.wheel,paint,false)
    b.mount(this.equator,paint,false)
  }
  update(time:number,cleared:boolean,stones:number){
    this.wheel.rotation.z=time*(this.belfry?.027:.125)
    this.equator.rotation.z=-time*.077
    this.equator.rotation.y=this.belfry?.456+.24*sin(time*.148):time*.142
    this.equator.rotation.x=this.belfry?.38:.916
    this.halo.rotation.z=time*.186
    this.halo.visible=cleared
    this.halo.scale.setScalar(1.06+.046*sin(time*2))
    if(this.belfry){
      this.axis.rotation.z=sin(time*(cleared?1.53:.58))*(cleared?.29:.024)
      this.clapper.rotation.z=cleared?sin(time*1.53+.65)*.37:0
      this.wards.forEach((gem,i)=>{gem.visible=i<stones})
    }else{
      this.axis.rotation.y=time*.28
      this.axis.rotation.z=.42
    }
  }
}
