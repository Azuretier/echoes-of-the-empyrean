import {Loom,PI,V,sin,cos,smooth,max,bell,pair,fitted,raised,ramp,spline,type Bind,type Surface} from './bodyLoom'
import {gold,edgeGold,old,star} from './regalia'
import {type Limb} from './bodyRig'

export function gloves(b:Loom,l:Limb) {
  const {hand,s,fingers,armBind}=l
  const base=fitted([
    [.778,.006,.018,.25,.023,.81],[.788,.011,.031,.25,.021,.767],
    [.796,.015,.037,.25,.02,.738],[.807,.016,.038,.25,.021,.759],
    [.821,.016,.035,.249,.021,.797],[.84,.02,.032,.246,.019,.799],
    [.85,.02,.03,.247,.017,.861],[.865,.018,.026,.249,.014,.937],[.886,.022,.026,.248,.009,1]
  ],s,(p,a,y)=>{
    p.x-=.007*bell(a,-.68,.72)*bell(y,.83,.018)
    p.z+=.003*bell(a,-.73,.46)*bell(y,.829,.035)
  })
  b.coat('leather',armBind,0x25263c,base,.781,.884,19,12,s,.183)
  const gauntlet:Surface=(u,v)=>raised(base,1.57+u*(1.123-.29*v),.789+.018*u*u+v*(.067-.009*u*u),.003+.004*(1-u*u),s)
  b.grid('steel',hand,0x435178,ramp(12,-1,1),9,gauntlet,{width:.069,length:.081,flip:s<0})
  for(const j of [-1,1]){
    b.cord('gold',hand,gold,t=>gauntlet(j,t),.00177,8,5)
    b.cord('gold',hand,gold,t=>gauntlet(j*t,0),.00156,8,5)
  }
  star(b,hand,gauntlet(0,.515),V(s,0,0),.019,.025,.004,false,true)
  for(const [i,f] of fingers.entries()){
    const thumb=i===4
    const diameter=[.0187,.0193,.0181,.0159,.0226][i]
    const k=f.first.origin,q=f.second.origin
    const tip=k.clone().add(V(s*(thumb?-.027:-.008),-f.length,thumb?.027:(1.4-i)*.003))
    const finger=spline([k.clone().add(V(s*.001,.017,thumb?-.01:0)),k,q,tip.clone().lerp(q,.339),tip])
    const bind:Bind=p=>p.y>k.y-.01?pair(hand,f.first,smooth(k.y+.01,k.y-.01,p.y)):pair(f.first,f.second,smooth(q.y+.009,q.y-.009,p.y))
    const r=diameter*.5
    const size=(t:number)=>r*(1.01-.16*t+.071*bell(t,.24,.06)+.082*bell(t,.56,.031)+.05*bell(t,.787,.027))*Math.sqrt(max(.0001,1-smooth(.894,1,t)**2))
    b.cord('leather',bind,0x242437,finger,size,13,8,false,1.03)
    const bend:Surface=(a,v)=>{
      const t=.14+v*.36
      return finger(t).add(V(s*cos(a)*size(t)*1.19,0,-sin(a)*size(t)*1.17))
    }
    b.grid('steel',bind,0x637391,ramp(6,-1.33,1.33),4,bend,{flip:s>0,width:.033,length:.028})
    for(const t of [.46,.765]){
      const joint=finger(t)
      const radius=size(t)+.00041
      b.cord('gold',bind,i===2?edgeGold:old,u=>joint.clone().add(V(s*cos(u*2*PI)*radius,.0014*sin(u*2*PI),sin(u*2*PI)*radius)),.00126,9,4,true)
    }
  }
}
