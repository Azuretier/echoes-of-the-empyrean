import {Loom, V, type Joint, type Pt, type Bind, type Weights, pair, smooth} from './bodyLoom'

const labels=['fore','heart','ring','little','thumb']

function limb(b:Loom,s:number,pelvis:Joint,chest:Joint) {
  const tag=s<0?'R':'L'
  const make=(name:string,x:number,y:number,z:number,parent:Joint)=>b.joint(name+'.'+tag,V(s*x,y,z),parent)
  const thigh=make('thigh',.085,.94,.004,pelvis)
  const shin=make('shin',.101,.538,.026,thigh)
  const foot=make('foot',.106,.1,-.006,shin)
  const toe=make('toe',.106,.042,.094,foot)
  const clavicle=make('clavicle',.057,1.428,-.004,chest)
  const arm=make('brachium',.181,1.435,.0,clavicle)
  const forearm=make('forearm',.225,1.125,-.034,arm)
  const hand=make('palm',.249,.873,.01,forearm)
  const fingers=labels.map((name,i)=>{
    const thumb=i===4
    const y=[.795,.79,.792,.8,.846][i], z=[.047,.028,.009,-.009,.045][i]
    const x=[.248,.251,.251,.249,.229][i]
    const length=[.076,.085,.079,.06,.062][i]
    const first=make(name,x,y,z,hand)
    const second=make(name+'Tip',x-(thumb?.014:.001),y-length*.519,z+(thumb?.017:(1-i)*.001),first)
    return {first,second,length}
  })
  const tail=make('trains',.115,.968,-.082,pelvis)
  const middle=make('trainsMid',.171,.706,-.163,tail)
  const ends=make('trainsEnds',.212,.415,-.212,middle)
  const plume=make('wing',.082,1.355,-.127,chest)
  const pinion=make('wingJoint',.63,1.568,-.27,plume)
  const quill=make('wingTip',1.21,1.826,-.375,pinion)
  const fan=make('wingFan',1.53,1.87,-.418,quill)
  const armBind:Bind=(p:Pt)=>{
    const y=p.y
    if(y>1.26) return pair(clavicle,arm,smooth(1.475,1.385,y))
    if(y>.96) return pair(arm,forearm,smooth(1.175,1.069,y))
    return pair(forearm,hand,smooth(.91,.836,y))
  }
  const legBind:Bind=(p:Pt)=>{
    const y=p.y
    if(y>.747) return pair(pelvis,thigh,smooth(.986,.857,y))
    if(y>.35) return pair(thigh,shin,smooth(.615,.462,y))
    if(y>.092) return pair(shin,foot,smooth(.175,.088,y))
    return pair(foot,toe,smooth(.076,.126,p.z))
  }
  const trainBind:Bind=(p:Pt)=>{
    const y=p.y
    if(y>.803) return pair(pelvis,tail,smooth(1.016,.91,y))
    if(y>.527) return pair(tail,middle,smooth(.794,.591,y))
    return pair(middle,ends,smooth(.51,.335,y))
  }
  return {s,thigh,shin,foot,toe,clavicle,arm,forearm,hand,fingers,tail,middle,ends,plume,pinion,quill,fan,armBind,legBind,trainBind}
}
export function rig(b:Loom){
  const pelvis=b.joint('hips',V(0,.94,0),null)
  const spine=b.joint('spine',V(0,1.069,0),pelvis)
  const chest=b.joint('sternum',V(0,1.228,.001),spine)
  const neck=b.joint('neck',V(0,1.467,.002),chest)
  const cranium=b.joint('head',V(0,1.58,.006),neck)
  const shoulders=chest.socket(V(0,1.42,0),'shoulders')
  const head=cranium.socket(V(0,1.64,.012),'face')
  const right=limb(b,-1,pelvis,chest)
  const left=limb(b,1,pelvis,chest)
  const mantle=b.joint('tasset',V(0,1.013,.127),pelvis)
  const pendant=b.joint('pendant',V(0,1.045,.142),pelvis)
  const grip=b.joint('chime',V(-.216,.789,.023),right.hand)
  const bloom=b.joint('chimeLight',V(-.216,.789,.14),grip)
  const bodyBind=(p:Pt):Weights=>{
    if(p.y<1.154)return pair(pelvis,spine,smooth(1.002,1.145,p.y))
    if(p.y<1.352)return pair(spine,chest,smooth(1.159,1.302,p.y))
    const clav=p.x<0?right.clavicle:left.clavicle
    const t=smooth(1.36,1.427,p.y)*smooth(.086,.17,Math.abs(p.x))
    return pair(chest,clav,t)
  }
  return {pelvis,spine,chest,neck,cranium,head,shoulders,left,right,sides:[right,left],mantle,pendant,grip,bloom,bodyBind}
}
export type Rig=ReturnType<typeof rig>
export type Limb=Rig['left']
