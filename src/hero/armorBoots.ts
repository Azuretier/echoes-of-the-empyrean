import {Loom,V,PI,abs,sin,cos,max,lerp,smooth,bell,ramp,fitted,pair,raised,traced,edge,type Surface,type Bind,type Path} from './bodyLoom'
import {type Limb} from './bodyRig'
import {gold,edgeGold,old,white,blue,dark,star,jewel,leaf,taper,mixShade} from './regalia'

export function boots(b:Loom,l:Limb){
  const {s,legBind,thigh,shin,foot}=l
  const leg=fitted([
    [.074,.033,.048,.106,-.006],[.099,.036,.051,.106,-.005],
    [.131,.034,.045,.106,-.005],[.172,.032,.041,.105,-.003],
    [.216,.035,.044,.104,-.003],[.31,.048,.059,.105,-.006],
    [.362,.055,.063,.105,-.003],[.396,.055,.062,.104,.002],
    [.454,.048,.058,.103,.009],[.499,.046,.053,.101,.016],
    [.527,.052,.057,.101,.02],[.553,.053,.057,.1,.023],
    [.58,.053,.057,.1,.024],[.619,.058,.064,.1,.025],
    [.698,.068,.077,.099,.023],[.766,.077,.092,.096,.016],
    [.825,.082,.1,.092,.009],[.88,.085,.104,.09,-.002],
    [.926,.081,.102,.085,-.007],[.961,.064,.079,.082,-.001],
    [.986,.037,.061,.078,.002]
  ],s,(p,a,y)=>{
    p.x+=.004*bell(y,.655,.065)*bell(a,.46,.68)
    p.x-=.005*bell(y,.619,.055)*bell(a,-.69,.56)
    p.z+=.0045*bell(y,.625,.028)*bell(a,.45,.56)
    p.z-=.009*bell(y,.43,.068)*bell(abs(a),PI,.53)
    p.z+=.006*bell(y,.534,.031)*bell(a,0,.57)
    p.z-=.003*bell(y,.741,.105)*bell(a,-.72,.37)
  })
  const shade=(a:number,y:number)=>mixShade(0x38374a,0x070a18,.27+.43*bell(a,-1.28,.72)+.68*bell(y,.84,.129)+.44*bell(y,.507,.093))
  b.coat('leather',legBind,shade,leg,.077,.985,26,49,s,.4)
  const overlay=(a:number,y:number,z:number)=>raised(leg,a,y,z,s)
  const pipe=(f:Surface,u:number,col:number,r:number,n=32)=>b.cord('gold',legBind,col,edge(f,-PI,PI,u),r,n,6,true)
  // Ivory cuisse under a dark folded cuff with a diamond catch.
  const top:Surface=(a,t)=>{
    const y0=.596+.034*cos(a-.33)
    const y1=.748+.027*cos(a-.32)+.014*max(0,cos(a))**7
    return overlay(a,lerp(y0,y1,t),.004+.003*sin(t*PI)+.006*smooth(.75,1,t))
  }
  b.grid('steel',legBind,(a,v)=>mixShade(0x4c6082,0x191e31,.61-.3*cos(2*a)+.32*v*v),ramp(26,-PI,PI),15,top,{width:.464,length:.132,wrap:true,flip:s<0})
  const uPlate:Surface=(u,t)=>{
    const a=.325+u*(.405+.661*t)
    return raised(top,a,t,.0027+.0042*max(0,1-abs(u)),s)
  }
  b.grid('pearl',legBind,(_u,t)=>mixShade(white,0x625e6b,.107+.53*bell(t,.99,.26)+.21*bell(t,.012,.21)),ramp(16,-1,1),14,uPlate,{width:.151,length:.16,flip:s<0})
  for(const i of [-1,1])b.cord('gold',legBind,gold,t=>uPlate(i,t),.0027,23,6)
  for(const side of [-1,1]){
    const arc=traced(uPlate,[[.01,.037],[.306*side,.299],[.32*side,.621],[.84*side,.898]])
    b.cord('gold',legBind,old,arc,t=>.0013*taper(t),16,5)
  }
  pipe(top,1,old,.005)
  pipe(top,.968,edgeGold,.0027)
  pipe(top,.898,old,.0014)
  pipe(top,0,gold,.0036)
  const medallion=top(.277,.957).add(V(s*.003,0,.006))
  star(b,legBind,medallion,V(s*.285,0,.958),.026,.032,.005,false,true)
  const strap:Surface=(a,v)=>overlay(a,.799+.018*sin(a+.36)+v*.013,.0025)
  b.grid('leather',legBind,0x37293c,ramp(26,-PI,PI),3,strap,{width:.514,length:.012,wrap:true,flip:s<0})
  pipe(strap,0,gold,.0016)
  pipe(strap,1,old,.0012)
  const buckle=strap(1.19,.45)
  jewel(b,thigh,buckle,V(s*.94,0,.345),.008,.011,.005)
  // Double-edged greave, fitted to the gastrocnemius.
  const lower:Surface=(a,v)=>{
    const y0=.123-.033*cos(a)
    const y1=.482+.021*abs(sin(a))+.027*cos(a)
    const y=lerp(y0,y1,v)
    const w=.004+.003*bell(v,.94,.093)+.0023*sin(v*PI)
    return overlay(a,y,w)
  }
  b.grid('steel',legBind,(_a,v)=>mixShade(blue,dark,.24+.42*v),ramp(25,-PI,PI),19,lower,{width:.352,length:.398,flip:s<0,wrap:true})
  for(const v of [0,.073,.87,.904,1])pipe(lower,v,v===.904||!v?old:gold,v===1||v===0?.0038:.00176)
  const shield:Surface=(u,v)=>{
    const a=u*(.93+.35*v-.29*cos(v*5.1))
    const d=.004+.007*(1-abs(u))+.003*max(0,1-abs(u)*4)
    return raised(lower,a,v,d,s)
  }
  b.grid('pearl',legBind,(u,v)=>mixShade(white,0x706975,.19*abs(u)+.55*bell(v,1,.18)+.31*bell(v,0,.129)),ramp(20,-1,1),26,shield,{width:.14,length:.4,flip:s<0})
  for(const j of [-1,1]){
    b.cord('gold',legBind,gold,t=>shield(j,t),.0024,27,6)
    b.cord('gold',legBind,old,t=>shield(j*.884,t),.001,27,5)
    const path=traced(shield,[[0,.093],[.51*j,.325],[.394*j,.552],[.338*j,.72],[.752*j,.94]])
    b.cord('gold',legBind,gold,path,t=>.002*taper(t),28,6)
    const branch=traced(shield,[[0,.326],[j*.209,.542],[j*.155,.714],[j*.646,.885]])
    b.cord('gold',legBind,old,branch,t=>.00123*taper(t),22,5)
  }
  b.cord('gold',legBind,edgeGold,t=>shield(0,t),.00144,26,6)
  for(const v of [.14,.74]){
    const strap:Surface=(a,t)=>raised(lower,a,v+t*.035,.0024,s)
    b.grid('leather',legBind,0x302831,ramp(18,1.14,5.08),2,strap,{width:.23,length:.016,flip:s<0})
    const p=strap(1.91,.45)
    jewel(b,legBind,p,V(s*.955,0,-.296),.006,.009,.005)
  }
  // Scalloped poleyn. Upper corners are not bound rigidly to the shin.
  const kneeBind:Bind=p=>pair(thigh,shin,smooth(.595,.489,p.y))
  const knee:Surface=(u,v)=>{
    const a=u*(.386+.754*sin(PI*v))
    const y=lerp(.445+.046*abs(u),.636-.042*abs(u),v)
    return overlay(a,y,.010+.010*(1-abs(u))+.003*sin(PI*v))
  }
  b.grid('steel',kneeBind,(u,_v)=>mixShade(0x45567d,dark,.34+.53*u*u),ramp(16,-1,1),18,knee,{width:.136,length:.201,flip:s<0})
  for(const j of [-1,1]){
    b.grid('steel',kneeBind,0x19223a,2,16,(u,v)=>{
      const p=knee(j,v)
      return p.lerp(V(s*.101,p.y,.016),u*.26)
    },{width:.015,length:.115,flip:j*s<0})
    b.cord('gold',kneeBind,gold,t=>knee(j,t),.0035,18,7)
    b.cord('gold',kneeBind,gold,t=>knee(j*t,0),.0029,12,6)
    b.cord('gold',kneeBind,gold,t=>knee(j*t,1),.0031,12,6)
    b.cord('gold',kneeBind,edgeGold,t=>knee(j*(.766-.24*sin(PI*t)),t),.0015,18,6)
    const flare=traced(knee,[[.19*j,.203],[.23*j,.55],[.674*j,.83],[.73*j,1]])
    leaf(b,kneeBind,'pearl',white,flare,V(s*j*.46,.05,.888),.0062,.005,14)
  }
  star(b,kneeBind,knee(0,.564),V(0,0,1),.024,.047,.008,true,true)
  // The shoe is drafted as a last, with a pitched arch and separate heel.
  const sole=fitted([
    [0,.043,.124,.106,.058,.73],[.007,.044,.125,.106,.058,.72],
    [.015,.0445,.124,.106,.058,.76],[.027,.044,.121,.106,.056,.8],
    [.039,.043,.113,.106,.049,.847],[.057,.041,.084,.106,.023,.866],
    [.079,.037,.065,.106,.002,.907],[.109,.035,.053,.106,-.004,.98],
    [.126,.033,.044,.106,-.006,1]
  ],s,(p,a,y)=>{
    const z=p.z
    const outer=sin(a)
    p.x+=.003*bell(z,.116,.042)*outer
    p.x-=.009*bell(z,.026,.055)*outer
    p.x-=.005*bell(z,.131,.049)
    p.x-=.009*smooth(.132,.186,z)*outer
    p.y+=(.042*smooth(.087,-.025,z)+.005*smooth(.107,.18,z))*smooth(.088,.025,y)
  })
  const heel=fitted([
    [.001,.019,.022,.106,-.032,.73],[.007,.02,.023,.106,-.032,.73],
    [.032,.021,.025,.106,-.031,.78],[.044,.03,.035,.106,-.024,.79],
    [.052,.035,.041,.106,-.02,.82],[.065,.034,.04,.106,-.014,.83]
  ],s)
  b.coat('leather',foot,0x251e2a,heel,.001,.063,18,9,s,.2)
  b.coat('gold',foot,old,heel,.008,.015,18,2,s,.2)
  b.coat('leather',legBind,dark,sole,0,.123,34,[0,.004,.008,.012,.018,.024,.03,.037,.044,.053,.064,.079,.092,.109,.123],s,.58)
  b.coat('gold',legBind,old,sole,.01,.015,34,2,s,.58)
  b.cord('gold',legBind,gold,edge(sole,-PI,PI,.016),.0014,36,6,true)
  // Ruled soles retain the arch and toe flexure when seen in flight.
  b.grid('leather',legBind,0x211b27,ramp(17,0,PI),4,(u,v)=>sole(-u,0).lerp(sole(u,0),v),{width:.249,length:.087,flip:s<0})
  b.grid('leather',foot,0x211b27,ramp(9,0,PI),3,(u,v)=>heel(-u,.001).lerp(heel(u,.001),v),{width:.044,length:.038,flip:s<0})
  for(let i=0;i<4;i++){
    const a=.535+i*.212
    b.cord('leather',legBind,0x38303b,t=>sole(-a,0).lerp(sole(a,0),.137+t*.726),.00131,4,5)
  }
  // Raised toe cap, flexure plates, and instep ridges.
  const toe:Surface=(u,v)=>{
    const p=sole(u,.017+v*(.033+.011*cos(1.46*u)))
    return p.add(V(.003*s*sin(u),.003*sin(v*PI*.5),.0026*cos(u)))
  }
  b.grid('pearl',legBind,white,ramp(18,-1.34,1.34),9,toe,{flip:s<0,width:.261,length:.052})
  b.cord('gold',legBind,gold,edge(toe,-1.34,1.34,1),.0033,22,7)
  b.cord('gold',legBind,old,edge(toe,-1.34,1.34,.852),.0014,22,6)
  for(const y of [.068,.081,.094]){
    const f:Path=t=>{
      const a=lerp(-1.647,1.647,t),p=sole(a,y-.0035*cos(a))
      return p.add(V(s*.0024*sin(a),.0014,.0031*cos(a)))
    }
    b.cord('steel',legBind,0x455878,f,.0062,16,6)
    b.cord('gold',legBind,gold,f,.0036,16,6)
  }
  jewel(b,legBind,sole(0,.064).add(V(0,.003,.008)),V(0,.866,.5),.013,.019,.004)
}
