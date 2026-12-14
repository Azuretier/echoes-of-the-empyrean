import {Loom,V,PI,sin,cos,abs,pow,bell,max,smooth,lerp,ramp,fitted,pair,traced,raised,edge,type Bind,type Surface} from './bodyLoom'
import {gold,edgeGold,old,white,blue,dark,star,jewel,taper,mixShade} from './regalia'
import {type Limb} from './bodyRig'

export function sleeves(b:Loom,l:Limb){
  const {s,clavicle,arm}=l
  // Use the same skinning field under and over the plate. Otherwise a raised
  // upper arm pulls the underlayer through the inner edge of the pauldron.
  const armBind:Bind=(p,u,v)=>{
    if(p.y<1.247)return l.armBind(p,u,v)
    const transfer=.14+.71*smooth(.126,.26,abs(p.x))+.125*smooth(1.441,1.332,p.y)
    return pair(clavicle,arm,lerp(smooth(1.475,1.296,p.y),transfer,.78*smooth(1.253,1.345,p.y)))
  }
  const block=fitted([
    [.844,.022,.027,.25,.014],[.876,.022,.028,.249,.009],[.909,.022,.027,.246,.003],
    [.967,.029,.032,.24,-.006],[1.026,.039,.037,.235,-.018],
    [1.079,.04,.041,.23,-.026],[1.126,.033,.039,.225,-.034],
    [1.16,.031,.036,.222,-.029],[1.217,.039,.046,.212,-.017],
    [1.252,.042,.05,.208,-.015],[1.31,.045,.054,.201,-.01],
    [1.37,.049,.059,.19,-.001],[1.403,.052,.061,.185,-.001],
    // Taper the sleeve below the inward sweep of the upper cap. Even in
    // the neutral pose the old tailoring showed through when viewed from above.
    [1.434,.049,.055,.176,-.003],[1.461,.031,.032,.171,-.003],[1.474,.005,.007,.17,-.003]
  ],s,(p,a,y)=>{
    const seam=.0027*bell(y,1.129,.051)*sin(y*219+2.6*sin(a))+.0012*bell(y,1.275,.072)*sin(y*145-2*cos(a))
    p.x+=seam*sin(a)
    p.z+=seam*cos(a)
    p.z-=.004*bell(abs(a),PI,.59)*bell(y,1.238,.094)
    p.z-=.006*bell(abs(a),PI,.76)*bell(y,1.127,.029)
    p.z+=.004*bell(a,.47,.73)*bell(y,1.253,.063)
  })
  b.coat('cloth',armBind,(a,y)=>mixShade(0xffffff,0x696681,.75*bell(a,-1.49,.89)+.61*bell(y,1.35,.059)+.2*bell(y,1.107,.052)),block,.867,1.474,21,40,s,.298)
  // A flexible upper armoured sleeve. Bound to upper arm only up to the underarm.
  const upper:Surface=(a,t)=>raised(block,a,1.199+.094*t-.021*cos(a-.41),.003+.003*t,s)
  b.grid('steel',armBind,(_a,t)=>mixShade(0x314b72,0x14172c,t),ramp(20,-PI,PI),8,upper,{flip:s<0,wrap:true,width:.301,length:.093})
  for(const t of [0,.085,.84,1])b.cord('gold',armBind,t===.085||t===1?old:gold,edge(upper,-PI,PI,t),t===0||t===1?.00254:.001,23,5,true)
  for(const j of [-1,1]){
    const path=traced(upper,[[.44,.11],[.45+j*.41,.61],[.45+j*.89,.423],[.45+j*1.28,.75]])
    b.cord('gold',armBind,gold,path,t=>.00177*taper(t),14,5)
  }
  const clasp=upper(.412,.404)
  star(b,armBind,clasp,V(s*.4,.18,.899),.0197,.028,.005,false,true)
  // Floating elbow cap and wrist guard.
  const fore:Surface=(a,v)=>{
    const y0=.852+.031*cos(a-.23)
    const y1=1.057-.015*cos(a)+.062*max(0,sin(a))**4
    const o=.004+.008*bell(v,.89,.18)+.0036*bell(v,0,.12)
    return raised(block,a,lerp(y0,y1,v),o,s)
  }
  b.grid('steel',armBind,(a,v)=>mixShade(0x3d5076,0x14172c,v*.77+.26*cos(a)),ramp(20,-PI,PI),13,fore,{flip:s<0,wrap:true,width:.236,length:.218})
  const panel:Surface=(u,v)=>{
    const a=1.201+u*(.799+.622*v)
    return raised(fore,a,v,.004+.006*(1-abs(u)),s)
  }
  b.grid('pearl',armBind,(u,v)=>mixShade(white,0x514e5b,.24*abs(u)+.36*bell(v,1,.12)),ramp(14,-1,1),18,panel,{flip:s<0,width:.11,length:.238})
  for(const j of [-1,1]){
    b.cord('gold',armBind,gold,t=>panel(j,t),.00237,16,6)
    b.cord('gold',armBind,old,t=>panel(j*.89,t),.001,16,5)
    const wave=traced(panel,[[.12*j,.15],[.29*j,.413],[.307*j,.565],[.74*j,.916]])
    b.cord('gold',armBind,gold,wave,t=>.0029*taper(t),21,5)
  }
  for(const t of [0,.108,.883,1]){
    b.cord('gold',armBind,t===1?gold:old,edge(fore,-PI,PI,t),t===1||t===0?.00355:.00158,22,6,true)
    b.cord('gold',armBind,edgeGold,edge(panel,-1,1,t),t===1||t===0?.0032:.00124,14,6)
  }
  const ridge=panel(0,.59)
  star(b,armBind,ridge,V(.93*s,-.126,.335),.021,.043,.006,true,true)
  const cuff:Surface=(a,t)=>raised(block,a,.857-.012*sin(a)+.031*t,.0075+.003*sin(t*PI),s)
  b.grid('leather',armBind,0x3b2d37,ramp(19,-PI,PI),5,cuff,{flip:s<0,wrap:true,width:.216,length:.029})
  for(let i=0;i<=1;i++)b.cord('gold',armBind,gold,edge(cuff,-PI,PI,i),.0023,20,6,true)
  const catchPt=cuff(.262,.43)
  jewel(b,armBind,catchPt,V(s*.26,.04,.963),.008,.014,.005)
  // Swept, three-part shoulder cap. The inner lip stays on the clavicle.
  const capBind=armBind
  for(let i=0;i<3;i++){
    const fn:Surface=(a,t)=>{
      // a=0 at the outside of the arm. +a sweeps to the back.
      const sweep=pow(abs(sin(a*.5)),1.34)
      const lower=1.261+.038*i+.084*sweep+.007*max(0,-sin(a))
      const upper=1.41+.04*i-.014*sweep
      const y=lerp(lower,upper,t)
      const rx=.061+.005*i+.003*sin(t*PI)-.045*smooth(.485,1,t)
      const rz=.070+.007*i+.007*sin(t*PI)-.059*smooth(.579,1,t)
      const x=.198+.003*i+cos(a)*rx-.044*t*t
      const z=-sin(a)*rz-.003-.0015*i*(1-t)
      return V(s*x,y,z)
    }
    const bound=2.552+.063*i
    const metal=i===1?'steel':'pearl'
    const lip:Surface=(u,v)=>{
      const p=fn(u,0)
      return p.lerp(V(s*.19,p.y+.033,-.002),v*.329)
    }
    b.grid('steel',capBind,(_a,t)=>mixShade(blue,dark,t),ramp(30,-bound,bound),3,lip,{flip:s>0,width:.318,length:.026})
    const color=(_a:number,t:number)=>mixShade(i===1?0x42567b:white,i===1?dark:0x615e6c,i===2?.22+.25*t:.08+.75*smooth(.09,.6,t))
    b.grid(metal,capBind,color,ramp(30,-bound,bound),15,fn,{flip:s<0,width:.294,length:.136})
    b.cord('gold',capBind,gold,edge(fn,-bound,bound,0),.0031,30,6)
    b.cord('gold',capBind,i===1?gold:old,edge(fn,-bound,bound,.075),.00141,30,5)
    for(const sign of [-1,1])b.cord('gold',capBind,gold,t=>fn(sign*bound,t),.003,14,6)
    if(i===2){
      for(const j of [-1,1]){
        const line=traced(fn,[[.0,.089],[.379*j,.304],[.976*j,.376],[1.578*j,.736],[1.871*j,.904]])
        b.cord('gold',capBind,gold,line,t=>.00299*taper(t),19,6)
        const side=fn(1.293*j,.318)
        jewel(b,capBind,side,V(.27*s,.44,-j*.852),.007,.012,.005)
      }
      const p=fn(0,.438)
      star(b,capBind,p,V(.978*s,.199,-.012),.029,.039,.007,true,true)
      const cap:Surface=(a,t)=>{
        const p=fn(a,1)
        p.lerp(V(s*.073,1.45,-.001),t)
        p.y+=.004*(1-abs(cos(a)))*sin(t*PI)
        return p
      }
      b.grid('pearl',capBind,(_a,t)=>mixShade(white,0x767077,t*.42),ramp(22,-bound,bound),9,cap,{flip:s<0,width:.16,length:.146})
      b.cord('gold',capBind,gold,edge(cap,-bound,bound,0),.00286,23,6)
      for(const j of [-1,1])b.cord('gold',capBind,edgeGold,t=>cap(j*bound,t),.00288,13,6)
      const plume=traced(fn,[[-2.49,.105],[-1.56,.32],[-1,.39],[-.5,.628],[-.18,.89]])
      b.cord('gold',capBind,old,plume,t=>.0022*taper(t),26,6)
      const up=traced(fn,[[-2.61,.344],[-1.764,.569],[-1.127,.62],[-.697,.765],[-.329,.95]])
      b.cord('gold',capBind,gold,up,t=>.00164*taper(t),24,5)
    }
  }
}
