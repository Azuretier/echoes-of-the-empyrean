import {Loom,TAU,V,cos,sin,lerp,spline,sides} from './bodyLoom'
import {gold,old,edgeGold,blue,white,cyan,jewel,taper} from './regalia'
import type {Rig} from './bodyRig'

/** A floating crystal chime and its aureoles. +Z is the anthem's axis. */
export function chime(b:Loom,r:Rig){
  const {grip,bloom}=r
  const p=(z:number,y=0,x=0)=>grip.origin.clone().add(V(x,y,z))
  const filament=(a:number,c:number,radius:number,color:number,mat:'gold'|'leather'|'steel'|'glow')=>
    b.cord(mat,grip,color,t=>p(lerp(a,c,t)),radius,2,10)
  filament(-.149,.114,.0148,blue,'leather')
  for(let i=0;i<9;i++){
    const z=-.142+.028*i
    b.cord('gold',grip,i%2?old:gold,t=>p(z+.012*t,.0142*cos(t*TAU),.0142*sin(t*TAU)),.00196,12,4)
  }
  filament(-.174,-.139,.022,old,'gold')
  filament(-.162,-.151,.024,gold,'gold')
  filament(.075,.118,.024,gold,'gold')
  b.bead('gold',grip,gold,p(-.179),V(.024,.025,.032),9,6)
  b.bead('glow',grip,cyan,p(-.207),V(.014,.017,.025),9,5)
  const center=p(.18)
  for(const s of sides){
    const arm=spline([p(.086,.016*s),p(.138,.049*s),p(.151,.098*s),p(.198,.144*s),p(.281,.164*s)])
    b.cord('gold',grip,gold,arm,t=>.0155*(1-t*t)+.001,19,7,false,.61,V(1))
    const inset=spline([p(.116,.024*s),p(.156,.068*s),p(.176,.099*s),p(.217,.128*s),p(.264,.136*s)])
    b.cord('pearl',grip,white,inset,t=>.012*taper(t),14,6,false,.66,V(1))
    b.cord('gold',grip,edgeGold,spline([p(.104,.025*s),p(.085,.055*s),p(.129,.098*s),p(.179,.119*s)]),t=>.0058*taper(t),15,6)
    const arc=spline([p(.124,.028*s),p(.214,.072*s),p(.294,.048*s),p(.362,.022*s),p(.43,.027*s)])
    b.cord('gold',grip,gold,arc,t=>.0058*taper(t),16,6)
    const crown=spline([p(.198,.053*s),p(.32,.073*s),p(.454,.039*s),p(.606,.032*s)])
    b.cord('gold',bloom,old,crown,t=>.0081*taper(t),17,6,false,.72,V(1))
    b.cord('gold',bloom,edgeGold,t=>crown(t).add(V(0,.0061*s,0)),t=>.003*taper(t),17,5)
    const n=V(s)
    jewel(b,grip,p(.18,.0,s*.018),n,.037,.018,.015,0,0,true)
    jewel(b,grip,p(.151,.091,.008*s),n,.017,.011,.009)
    jewel(b,grip,p(.151,-.091,.008*s),n,.017,.011,.009)
  }
  b.cord('gold',grip,edgeGold,t=>p(.179+.076*sin(t*TAU),.073*cos(t*TAU),0),.005,28,6,true)
  b.bead('glow',grip,0x8ef3ff,center,V(.021,.028,.052),8,6)
  // Two fluted prisms leave open space for the bright thread of light.
  const sections=[[.191,.0,.008,.012],[.337,.063,.011,.014],[.469,.048,.01,.009],[.806,.032,.005,.006],[1.049,0,0,.0004]]
  for(const s of sides){
    for(let i=0;i<sections.length-1;i++){
      const a=sections[i], c=sections[i+1]
      for(const j of sides){
        const shape=(o:number[],t:number)=>p(o[0],s*lerp(o[2],o[1],t),j*o[3]*(t===.4?1:.08))
        b.face('glow',bloom,j*s<0?0x88f9ff:0x2fa2dc,[shape(a,.4),shape(a,1),shape(c,1),shape(c,.4)],j*s<0)
        b.face('enamel',bloom,j*s<0?0x105fba:0x3974bf,[shape(a,0),shape(a,.4),shape(c,.4),shape(c,0)],j*s<0)
      }
      b.cord('light',bloom,0xabf9ff,t=>p(lerp(a[0],c[0],t),s*lerp(a[1],c[1],t)),.00284,1,4)
    }
  }
  b.cord('light',bloom,0xa5faff,t=>p(lerp(.184,1.069,t)),.0034,3,6)
}
