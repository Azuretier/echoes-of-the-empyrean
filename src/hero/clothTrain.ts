import * as T from 'three'
import {Loom,V,PI,max,min,abs,sin,cos,pow,sat,smooth,lerp,ramp,pair,raised,traced,bezier,edge,sides,type Bind,type Surface} from './bodyLoom'
import {torso} from './armorBodice'
import {gold,old,edgeGold,white,dark,star,jewel,studs,leaf,taper,mixShade,drivenCurve} from './regalia'
import {type Rig,type Limb} from './bodyRig'

/** Segmented outer faulds. The rear opens into two independently animated trains. */
export function trains(b:Loom,r:Rig){
  const {pelvis}=r
  const waistband:Surface=(a,t)=>{
    const y=1.005+.068*t+.019*abs(sin(a))-.025*max(0,cos(a))**5+.012*sin(a)
    return raised(torso,a,y,.006+.006*t+.003*cos(t*2*PI))
  }
  b.grid('leather',pelvis,(_a,t)=>mixShade(0x513b41,0x241d32,.38-.31*sin(PI*t)),ramp(50,-PI,PI),9,waistband,{width:.89,length:.071,wrap:true})
  for (const t of [0,.126,.845,1])b.cord('gold',pelvis,t===0||t===1?gold:old,edge(waistband,-PI,PI,t),t===0||t===1?.0031:.0012,52,6,true)
  for(const s of sides){
    for(let i=0;i<5;i++){
      const a0=.37+i*.476
      const plate:Surface=(u,v)=>{
        const a=s*(a0+.436*u+.094*(v-.5))
        const t=.05+.87*v+.083*(1-u)*sin(PI*v)
        return raised(waistband,a,t,.003+.003*sin(u*PI),1)
      }
      b.grid('steel',pelvis,(u,_v)=>mixShade(0x474361,dark,.427-.34*sin(PI*u)),7,4,plate,{width:.075,length:.049,flip:s<0})
      b.cord('gold',pelvis,gold,t=>plate(.055,t),.0021,7,5)
      b.cord('gold',pelvis,old,t=>plate(.956,t),.00173,7,5)
      jewel(b,pelvis,plate(.509,.464),V(s*sin(a0+.214),0,cos(a0+.214)),.0046,.009,.0036)
    }
  }
  const crystal=raised(waistband,0,.504,.011)
  star(b,pelvis,crystal,V(0,.263,.965),.061,.063,.009,true,false)
  jewel(b,pelvis,crystal.add(V(0,.004,.008)),V(0,.263,.965),.015,.022,.013,0,-.074,true)
  star(b,pelvis,raised(waistband,PI,.41,.012),V(0,.24,-.971),.052,.057,.008,true,true)

  // Short pleated battle skirt closes over the split between leg and pelvis.
  for(const limb of r.sides){
    const {s,thigh}=limb
    const hipBind:Bind=(p,_u)=>{
      const w=smooth(.997,.834,p.y)
      const t=(1-smooth(.034,.155,abs(p.x)))*smooth(.035,.106,p.z)
      if(w<.001)return pelvis
      return [pelvis,thigh,w*(1-t),r.mantle,w*t]
    }
    const apron:Surface=(u,v)=>{
      const a=s*(u*PI)
      const low=.84-.028*sin(PI*u)**2-.039*max(0,sin(a)*s)**2
      const y=lerp(low,1.04,v)
      const p=raised(torso,a,max(.903,y),.008)
      const fall=smooth(1.008,.774,y)
      const folds=sin(u*9*PI)*.006*fall
      p.x+=s*sin(PI*u)*(.034*fall+folds)
      p.y=y
      p.z+=cos(a)*(.035*fall+folds)+.016*max(0,cos(a))*fall
      return p
    }
    b.grid('cloth',hipBind,(u,v)=>mixShade(0xebeefb,0x595d76,.73*v+.28*sin(9*PI*u)),32,13,apron,{width:.524,length:.226,flip:s<0})
    for (const t of [0,.048])b.cord('gold',hipBind,t?old:gold,edge(apron,0,1,t),t?.00118:.00269,34,5)
    const layers:Surface=(u,v)=>{
      const angle=.182+.569*u+.17*v
      const a=s*angle
      const y=lerp(.772+.142*abs(u-.52),.994+.036*u,v)
      const p=raised(torso,a,max(y,.905),.016)
      const flare=smooth(.99,.763,y)*.075
      p.x+=sin(a)*flare*.69
      p.y=y
      p.z+=cos(a)*flare
      return p
    }
    b.grid('satin',hipBind,(u,v)=>mixShade(white,0x887578,.25+.63*v+.22*cos(PI*3*u)),16,19,layers,{width:.124,length:.217,flip:s<0})
    for (const u of [0,1])b.cord('gold',hipBind,old,t=>layers(u,t),.0021,17,5)
    b.cord('gold',hipBind,gold,edge(layers,0,1,0),.0034,16,6)
    b.cord('gold',hipBind,old,edge(layers,0,1,.071),.0011,16,5)
    for (const j of [0,1]){
      const line=drivenCurve(layers,[[.52,.072],[j?.72:.269,.27],[j?.72:.169,.49],[j?.907:.143,.766]])
      b.cord('gold',hipBind,old,line,t=>.00155*taper(t),18,5)
    }

    // Fluted hip plates in three overlapping tiers, swept away from the leg.
    for(let i=0;i<3;i++){
      const plate:Surface=(u,t)=>{
        const a=s*(.815+.966*u+.226*(1-t)+.109*i)
        const y0=.773+.065*i+.073*(1-u)+.059*abs(u-.54)
        const y1=.936+.042*i+.027*(1-u)
        const y=lerp(y0,y1,t)
        const o=.016+.006*i+.019*(1-abs(2*u-1))+.049*smooth(1,.735,y)
        const p=raised(torso,a,max(y,.925),o)
        p.y=y
        return p
      }
      const color=(u:number,t:number)=>mixShade(i===1?0x45517c:white,i===1?0x182237:0x594e5e,.137+.66*t+.11*cos(2*PI*u))
      b.grid(i===1?'steel':'pearl',hipBind,color,14,12,plate,{flip:s<0,width:.201,length:.131})
      b.cord('gold',hipBind,gold,edge(plate,0,1,0),.00357,16,6)
      b.cord('gold',hipBind,i===1?gold:old,edge(plate,0,1,.082),.00137,16,5)
      for(const j of [0,1])b.cord('gold',hipBind,old,t=>plate(j,t),.0031,13,5)
    }
    const edgePt=waistband(s*1.051,.483).add(V(s*.024,-.014,.013))
    star(b,pelvis,edgePt,V(s*.802,.19,.567),.032,.045,.007,true,true)
    const cord=bezier([crystal.clone().add(V(.02*s,0,-.006)),V(.083*s,.935,.169),V(.151*s,.917,.15),edgePt])
    b.cord('gold',pelvis,old,cord,.0018,24,5)
    studs(b,pelvis,cord,22,.0025,gold)
    b.cord('gold',pelvis,edgeGold,t=>cord(t).add(V(0,.028*sin(PI*t),.001)),.00117,22,5)
    train(b,limb)
  }
  const panel:Surface=(u,v)=>{
    const width=.034+.029*v+.024*sin(PI*v)
    const y=lerp(.653+.064*abs(u),1.01-.019*abs(u),v)
    const ruffle=.0075*cos(PI*u*1.38)*(1-v)
    const z=.199-.038*v-.054*smooth(.788,1,v)-.012*u*u+.014*sin(PI*v)+ruffle
    return V(width*u,y,z)
  }
  const panelBind:Bind=p=>pair(pelvis,r.mantle,smooth(1.016,.922,p.y))
  b.grid('cloth',panelBind,(u,v)=>mixShade(0xffffff,0x787a9a,.55*v+.23*cos(PI*2*u)),ramp(19,-1,1),23,panel,{width:.156,length:.352})
  for(const j of [-1,1]){
    const line:Surface=(u,v)=>panel(j*u,v)
    b.cord('gold',panelBind,edgeGold,t=>line(1,t),.00224,20,6)
    b.cord('gold',panelBind,gold,t=>line(.887,t),.00145,21,5)
    b.cord('gold',panelBind,gold,t=>line(t,.009),.00277,12,6)
    b.cord('gold',panelBind,edgeGold,t=>line(t,.082),.0011,12,5)
    const plume=traced(line,[[.065,.099],[.437,.235],[.615,.369],[.48,.517],[.162,.721],[.06,.919]])
    b.cord('gold',panelBind,gold,plume,t=>.00225*taper(t),21,5)
    for(let i=0;i<3;i++){
      const v=i*.131
      const radiance=drivenCurve(line,[[.099,.179+v],[.397,.385+v],[.656,.398+v],[.76,.599+v]])
      leaf(b,panelBind,'gold',i<1?old:edgeGold,radiance,V(0,0,1),.0029,.0012,13)
    }
  }
  star(b,panelBind,panel(0,.574).add(V(0,0,.004)),V(0,.085,.997),.026,.051,.005,true,true)
  jewel(b,panelBind,panel(0,.121).add(V(0,0,.001)),V(0,0,1),.009,.018,.005)
}

function train(b:Loom,l:Limb){
  const {s,trainBind}=l
  const drape:Surface=(u,v)=>{
    const lower=.119+.332*(1-u)**2+.093*abs(.776-u)+.072*abs(sin(2*PI*(u-.814)))
    const upper=1.016+.019*cos(u*PI)
    const y=lerp(lower,upper,v)
    const long=smooth(.992,.175,y)
    const theta=1.144+u*1.999+.047*sin(v*4.71)
    const pleat=.014*sin(PI*u*6.56+.32*v)+.009*sin(PI*u*12.7-v*1.8)
    const fall=sin(PI*(.91*v+.11))
    const r=.197+.13*long+.035*fall+pleat*(.58+long*.96)
    const x=s*(r*sin(theta)+(.054+.041*u)*long-.015*v*v)
    const z=(r-.022)*cos(theta)-.104*long-.023-.04*pow(1-v,2.1)
    return V(x,y,z)
  }
  // The embroidered paths follow the indexed cloth surface, including pleats.
  // Exact interpolation keeps a thin metallic thread from sinking into a fold.
  const left=ramp(7,0,.129),center=ramp(36,.129,.865),right=ramp(7,.865,1)
  const horizontal=[...left,...center.slice(1),...right.slice(1)],vertical=ramp(28)
  const points=vertical.map(v=>horizontal.map(u=>drape(u,v)))
  const surface:Surface=(u,v)=>{
    u=sat(u);v=sat(v)
    const x=u<.129?u*7/.129:u>.865?43+(u-.865)*7/.135:7+(u-.129)*36/.736
    const y=v*28
    const i=min(49,Math.floor(x)),j=min(27,Math.floor(y)),a=x-i,c=y-j
    const p=points[j][i].clone().multiplyScalar(1-max(a,c))
    p.addScaledVector(a>c?points[j][i+1]:points[j+1][i],abs(a-c))
    p.addScaledVector(points[j+1][i+1],min(a,c))
    p.x+=s*.0041*sin((1-u)*1.91)
    p.z-=.0041*cos((1-u)*1.91)
    return p
  }
  const base=(u:number,v:number)=>{
    const shadow=.895+.19*sin(PI*u*6.56+.32*v)+.073*sin(PI*u*12.7-v*1.8)-.45*smooth(.61,1,v)
    return new T.Color(shadow*(1.18+1.49*(1-v)),shadow*(1.196+1.15*(1-v)),shadow*(.872+.4*(1-v)))
  }
  b.grid('cloth',trainBind,base,center,vertical,drape,{width:.461,length:.843,flip:s<0})
  for(const uv of [left,right]){
    const from=uv[0],to=uv[uv.length-1]
    b.grid('satin',trainBind,(u,v)=>mixShade(white,0x625e70,.145+.63*v+.16*sin(PI*9*u)),uv,vertical,drape,{width:.082,length:.888,flip:s<0})
    for(const u of [from,to]){
      b.cord('gold',trainBind,old,t=>surface(u,t),.00246,28,5)
      b.cord('gold',trainBind,gold,t=>surface(u===from?u+.0162:u-.0162,t),.00136,28,5)
    }
  }
  // Storm-blue silk reverse, shadowed beneath the apron.
  const reverse:Surface=(u,v)=>{
    const p=drape(u,v)
    p.x-=s*.004*sin((1-u)*1.91)
    p.z+=.004*cos((1-u)*1.91)
    return p
  }
  b.grid('satin',trainBind,(u,v)=>mixShade(0x697792,0x171a30,.42+.48*v+.102*cos(u*22.5)),horizontal,vertical,reverse,
    {width:.614,length:.843,flip:s>0})
  for(const u of [0,1])b.cord('gold',trainBind,old,t=>drape(u,t),.0037,28,6)
  b.cord('gold',trainBind,gold,edge(drape,0,1,0),.0035,50,6)
  for(const v of [.003,.053,.072])b.cord('gold',trainBind,v===.053?old:gold,edge(surface,0,1,v),v===.003?.00325:.00169,48,6)
  // Embroidered wing curls wrap to the rear, readable at gameplay distance.
  const pen=(line:number[][],w:number,col:number=gold,n=28)=>{
    const path=traced(surface,line)
    b.cord('gold',trainBind,col,path,t=>w*taper(t),Math.ceil(n*1.29),5)
  }
  pen([[.157,.134],[.265,.161],[.373,.245],[.621,.239],[.741,.376],[.799,.565],[.641,.811],[.71,.987]],.00345)
  pen([[.163,.179],[.284,.215],[.428,.312],[.587,.275],[.69,.367],[.653,.417],[.59,.393],[.61,.336]],.00204,edgeGold)
  pen([[.749,.089],[.792,.253],[.821,.404],[.799,.565],[.727,.704],[.747,.849],[.832,.927]],.0025)
  pen([[.219,.246],[.268,.355],[.464,.45],[.526,.596],[.439,.663],[.345,.639],[.329,.581],[.375,.561],[.394,.589]],.00212,edgeGold)
  pen([[.134,.314],[.274,.46],[.332,.55],[.267,.687],[.296,.779],[.5,.883],[.503,.967]],.00287)
  for(let i=0;i<3;i++){
    const x=.273+.095*i
    pen([[x,.146],[x+.063,.181],[x+.136,.169],[x+.2,.123],[x+.232,.145]],.00189+(.00036*i),i===2?gold:edgeGold,17)
    const y=.328+i*.117
    pen([[.171,y],[.217,y+.04],[.253,y+.069],[.267,y+.147]],.00229,edgeGold,14)
  }
  // The crest is worked directly in panel coordinates to stay flush when flexed.
  const uc=.592,vc=.526
  for(const sign of [-1,1]){
    const points=[[uc,vc+.218],[uc+.044*sign,vc+.084],[uc+.139*sign,vc],[uc+.041*sign,vc-.041],[uc,vc-.178]]
    pen(points,.0036,gold,24)
    pen([[uc+.033*sign,vc+.123],[uc+.126*sign,vc+.072],[uc+.127*sign,vc+.029]],.00212,edgeGold,14)
  }
  const gem=surface(uc,vc)
  jewel(b,trainBind,gem,V(.571*s,0,-.821),.019,.047,.007,0,.156,true)
  const droplet=surface(.792,.007)
  star(b,trainBind,droplet,V(.389*s,0,-.921),.025,.046,.007,false,true)
}
