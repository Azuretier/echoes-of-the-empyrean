import {Loom,V,PI,abs,sin,cos,pow,min,max,ramp,smooth,lerp,bell,fitted,raised,pair,spline,traced,edge,sides,type Surface,type Bind,type Path} from './bodyLoom'
import {type Rig} from './bodyRig'
import {gold,old,edgeGold,dark,blue,white,star,jewel,studs,leaf,taper,mixShade,drivenCurve} from './regalia'

/** The shell and every overlay share the same shaped drafting block. */
export const torso=fitted([
  [.811,.143,.086,0,-.015],[.857,.166,.113,0,-.017],
  [.925,.175,.129,0,-.017],[.957,.17,.126,0,-.016],[1.016,.139,.106,0,-.007],
  [1.085,.117,.092,0,.003],[1.12,.118,.093,0,.003],[1.166,.13,.1,0,.001],
  [1.208,.14,.107,0,.002],[1.256,.151,.115,0,.005],[1.297,.158,.119,0,.008],
  [1.349,.157,.114,0,.005],[1.395,.167,.099,0,-.003],[1.423,.18,.087,0,-.006],
  [1.442,.17,.072,0,-.004],[1.455,.116,.063,0,-.002],[1.471,.068,.052,0,0],
  [1.495,.047,.048,0,.002]
],1,(p,a,y)=>{
  const h=abs(Math.atan2(sin(a),cos(a)))
  const breast=bell(y,1.286,.055)*(bell(h,.529,.458)+.38*bell(h,.45,.9))
  p.z+=.032*breast+.011*bell(y,1.338,.075)*bell(h,0,.82)
  p.x+=Math.sign(a)*.005*breast
  p.z-=.003*bell(y,1.09,.085)*bell(h,PI,.23)
  p.z-=.009*bell(y,1.349,.078)*bell(h,2.68,.37)
})

const neckBase=fitted([
  [1.345,.095,.11,0,.014],[1.389,.113,.095,0,.006],[1.42,.125,.083,0,.002],
  [1.448,.107,.069,0,0],[1.463,.078,.058,0,-.002],[1.481,.055,.049,0,-.002],
  [1.505,.046,.045,0,-.0015],[1.54,.042,.043,0,0],[1.569,.044,.046,0,.0015],
  [1.587,.045,.046,0,.003]
],1,(p,a,y)=>{
  const h=abs(a)
  const tendon=.0012*bell(h,.39+(y-1.478)*6.5,.18)*bell(y,1.517,.079)
  p.z+=tendon+.0011*bell(y,1.46,.012)*bell(h,.66,.3)
  p.x+=sin(a)*tendon
})

export function bodice(b:Loom,r:Rig){
  const bind=r.bodyBind
  const neckBind:Bind=p=>{
    if(p.y<1.5)return pair(r.chest,r.neck,smooth(1.43,1.504,p.y))
    return pair(r.neck,r.cranium,smooth(1.524,1.586,p.y))
  }
  b.coat('skin',neckBind,(a,y)=>{
    const ao=(.24+.58*max(0,cos(a)))*smooth(1.491,1.546,y)+.27*bell(y,1.496,.014)+.09*bell(abs(a),.71,.22)
    return mixShade(0xfff7f4,0xa77069,ao)
  },neckBase,1.394,1.587,40,19)

  // The high standing gorget flares at the nape and dips beneath the chin.
  const collar:Surface=(a,v)=>{
    const low=1.426-.045*max(0,cos(a))**2+.017*abs(sin(a))
    const high=1.496-.013*max(0,cos(a))+.013*max(0,-cos(a))
    const y=lerp(low,high,v)
    const o=.002+.003*abs(sin(a))+.006*v**5
    const p=raised(torso,a,min(y,1.495),o)
    p.y=y
    const neck=raised(neckBase,a,y,o+.002)
    return p.lerp(neck,smooth(1.444,1.48,y))
  }
  b.grid('cloth',bind,(_a,t)=>mixShade(0xffffff,0x7e818e,.6*bell(t,.0,.16)),ramp(48,-PI,PI),16,collar,{width:.51,length:.114,wrap:true})
  b.grid('gold',bind,(_u,t)=>t<.45?old:gold,ramp(48,-PI,PI),[0,.3,.73,1],(a,t)=>raised(collar,a,.86+.14*t,.0017+.0015*sin(t*PI)),{width:.43,length:.011,wrap:true})
  b.grid('steel',bind,dark,ramp(48,-PI,PI),3,(a,t)=>{
    const p=collar(a,1)
    const q=neckBase(a,p.y-.009)
    return p.lerp(q,t)
  },{width:.404,length:.019,wrap:true})
  b.cord('gold',bind,edgeGold,edge(collar,-PI,PI,1),.00125,48,6,true)
  b.cord('gold',bind,gold,edge(collar,-PI,PI,.035),.0021,56,6,true)
  b.cord('steel',bind,blue,edge(collar,-PI,PI,0),.003,56,6,true)
  for (const s of sides){
    const line=traced((a,v)=>raised(collar,s*a,v,.002),[[.02,.11],[.315,.453],[.55,.63],[.94,.709],[1.21,.862]])
    b.cord('gold',bind,edgeGold,line,.001,19,5)
    const fan=traced((a,v)=>raised(collar,s*a,v,.003),[[.22,.18],[.425,.48],[.759,.512],[1.217,.63],[1.55,.8]])
    b.cord('gold',bind,gold,fan,t=>.0017*taper(t),22,5)
  }

  b.coat('cloth',bind,(a,y)=>{
    const h=abs(a)
    return mixShade(0xffffff,0x727787,
      .74*bell(y,1.032,.047)+.53*bell(h,1.61,.32)+.24*bell(y,1.39,.071)+.22*bell(y,1.151,.08))
  },torso,.829,1.471,64,58,1,.89)

  // Broad ivory cuirass, divided into two chased and bevelled half-shells.
  for(const s of sides){
    const cuirass:Surface=(u,v)=>{
      const a=s*(.031+.077*(1-v)**2 + (1.229-.271*v)*u)
      const y0=1.162+.071*sin(u*2.62)+.037*u
      const y1=1.358+.067*pow(u,1.98)-.012*sin(u*PI)
      const y=lerp(y0,y1,v)
      const o=.007+.003*sin(u*PI)*sin(v*PI)
      return raised(torso,a,y,o)
    }
    const armorShade=(u:number,v:number)=>mixShade(0xfffdfa,0x847b75,
      .33*bell(u,0,.1)+.64*bell(v,0,.25)+.29*bell(u,1,.14)+.34*bell(v,1,.13))
    b.grid('pearl',bind,armorShade,28,28,cuirass,{width:.207,length:.178,flip:s<0})
    const hem:Path=t=>cuirass(t,0)
    const neckline:Path=t=>cuirass(t,1)
    const closing:Path=t=>cuirass(0,t)
    const side:Path=t=>cuirass(1,t)
    b.cord('steel',bind,dark,hem,.0081,29,8)
    b.cord('gold',bind,gold,t=>cuirass(t,.021),.0055,28,7)
    b.cord('gold',bind,old,t=>cuirass(t,.065),.0013,28,6)
    b.cord('gold',bind,edgeGold,t=>cuirass(t,.089),.001,30,6)
    b.cord('gold',bind,gold,closing,.0032,30,7)
    b.cord('gold',bind,gold,side,.0044,30,7)
    b.cord('steel',bind,blue,neckline,.0063,30,8)
    b.cord('gold',bind,edgeGold,t=>cuirass(t,.973),.0032,30,6)
    b.cord('gold',bind,old,t=>cuirass(t,.936),.00088,30,5)
    // A chased feather arches from the sternum to the arm guard.
    const f=(u:number,v:number)=>{
      const p=cuirass(u,v)
      p.x+=s*u*.002
      p.z+=.00145*(1-u*.5)
      return p
    }
    const n=(t:number)=>V(s*sin(t*.965),0,cos(t*.965))
    const arc=traced(f,[[.015,.386],[.18,.327],[.475,.346],[.831,.562],[.965,.922]])
    b.cord('gold',bind,old,arc,t=>.0037*taper(t),28,7)
    leaf(b,bind,'gold',edgeGold,arc,n,.0037,.0039,29)
    for(let i=0;i<3;i++){
      const t=i*.172
      const branch=drivenCurve(f,[[.082+t,.343-.032*i],[.25+t,.281-.016*i],[.449+t,.223],[.611+t,.381+.085*i]])
      leaf(b,bind,'gold',i===0?old:gold,branch,n,.0022,.0016,12)
    }
    const emboss=traced(f,[[.06,.769],[.23,.63],[.47,.59],[.578,.65],[.545,.736],[.47,.688],[.514,.663]])
    b.cord('gold',bind,gold,emboss,t=>.00176*taper(t),25,6)
    b.cord('gold',bind,edgeGold,traced(f,[[.022,.571],[.263,.521],[.532,.48],[.696,.566],[.896,.894]]),t=>.00133*taper(t),24,5)
    const tip=f(.694,.72)
    star(b,bind,tip,V(s*.59,.27,.76).normalize(),.009,.014,.002,false,false)

    // Backplate. Brocade ribs curve in from the shoulder blades.
    const back:Surface=(u,v)=>{
      const a=s*(PI-(1.15+.39*v)*u)
      const y=lerp(1.086+.15*u,1.442-.023*u,v)
      return raised(torso,a,y,.0045)
    }
    b.grid('steel',bind,(_u,v)=>mixShade(0x45526f,dark,abs(v-.64)*1.1),20,27,back,{flip:s>0,width:.231,length:.28})
    for(let j=0;j<3;j++){
      const line=traced(back,[[.01,.02+.17*j],[.155,.29+j*.146],[.633,.432+j*.147],[.991,.461+j*.162]])
      b.cord('gold',bind,gold,line,t=>.0038*taper(t),24,6)
    }
    const panel=drivenCurve(back,[[.027,.334],[.21,.81],[.51,.58],[.875,1]])
    leaf(b,bind,'pearl',white,panel,V(s*.329,0,-1).normalize(),.023,.005,22)
  }
  // Paired, swept ribs protect the floating waist.
  for(const s of sides){
    for(let j=0;j<3;j++){
      const underbust:Surface=(u,v)=>{
        const a=s*(.071+(.046*(1-v))+(1.821-.075*j)*u)
        const y=1.066+.035*j + (.10-.016*j)*sin(u*2.2)+v*(.039-.009*u)
        return raised(torso,a,y,.0055+.003*j+.002*cos(v*PI))
      }
      b.grid('steel',bind,(_u,v)=>mixShade(0x37476a,0x101222,v**2),20,5,underbust,{width:.261,length:.034,flip:s<0})
      b.cord('gold',bind,j===2?gold:old,edge(underbust,0,1,0),.0025,25,6)
      b.cord('gold',bind,gold,edge(underbust,0,1,.119),.00076,25,5)
    }
    const pillar:Surface=(u,v)=>{
      const width=.303*(1-v)**5+.044*bell(v,.33,.25)+.121*bell(v,.605,.14)+.008
      const a=s*(.019+width*u)
      const y=1.049+v*.231+.009*u*(1-v)
      return raised(torso,a,y,.015+.0078*(1-u*u)+.0031*bell(u,.79,.128))
    }
    b.grid('gold',bind,(u,_v)=>mixShade(edgeGold,old,abs(.72-u)*1.49),8,24,pillar,{width:.039,length:.221,flip:s<0})
    b.cord('gold',bind,edgeGold,t=>pillar(.799,t),t=>.00231*taper(t),24,6)
    b.cord('steel',bind,dark,t=>pillar(1,t),t=>.0022*taper(t),24,6)
    const sweep=spline([pillar(.481,.54),pillar(.879,.636),raised(torso,.222*s,1.209,.017),raised(torso,.315*s,1.228,.014)])
    leaf(b,bind,'gold',gold,sweep,V(.125*s,-.466,.875),.0052,.0025,14)
    const sidePanel:Surface=(u,v)=>raised(torso,s*(.641+.41*u+.19*sin(v*3)),1.049+.152*v+.051*u,.0155)
    b.grid('leather',bind,0x312942,9,17,sidePanel,{width:.07,length:.144,flip:s<0})
    for(const i of [0,1]){
      b.cord('gold',bind,old,t=>sidePanel(i,t),.0021,18,6)
      studs(b,bind,t=>sidePanel(i===0?.124:.876,t),6,.00177,edgeGold)
    }
  }

  // Focal points are repeated in decreasing size toward the belt.
  const center=(y:number,t:number)=>raised(torso,0,y,t)
  b.cord('steel',bind,blue,t=>center(1.058+t*.319,.0188),.0064,44,8)
  b.cord('gold',bind,edgeGold,t=>center(1.066+t*.303,.0245),.0023,44,6)
  const front=V(0,0,1)
  star(b,bind,center(1.196,.026),front,.026,.046,.0065,true,false)
  jewel(b,bind,center(1.196,.033),front,.009,.017,.006)
  const collarStar=collar(0,.62)
  collarStar.z+=.007
  star(b,bind,collarStar,V(0,.52,.854),.019,.022,.005,false,true)
  const icon=center(1.343,.0156)
  star(b,bind,icon,V(0,.27,.963),.0465,.064,.007,true,false)
  jewel(b,bind,icon.clone().add(V(0,.004,.008)),V(0,.27,.963),.015,.027,.012,0,.15,true)
  for (const s of sides){
    const link=spline([center(1.349,.018),center(1.365,.016).add(V(.035*s)),torso(.54*s,1.369).add(V(.009*s,0,.013)),torso(.926*s,1.413).add(V(.007*s,0,.01))])
    b.cord('gold',bind,old,link,.002,18,6)
    studs(b,bind,t=>link(t).add(V(0,.001,.0007)),15,.00257)
  }
  const spine=raised(torso,PI,1.33,.005)
  star(b,bind,spine,V(0,0,-1),.059,.071,.012,true,true)
}
