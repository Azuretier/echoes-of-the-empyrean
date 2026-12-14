// The choreography is specified in root-space metres. Phase comes from the
// fixed-step simulation so a low frame rate never shifts the contact point.
import {V,PI,TAU,abs,max,min,sin,cos,pow,sat,lerp,smooth,bell,profile} from './bodyLoom'
import {gaitSpeed,sideWalk,strideLength} from '../stride'
import type {Motion} from './types'

class Side {
  foot=V()
  toe=V()
  hand=V()
  palm=V()
  clavicle=V()
  controls=V() // hand closure, elbow flare, foot pole
  vectors=[this.foot,this.toe,this.hand,this.palm,this.clavicle,this.controls]
  s:number
  constructor(s:number){this.s=s}
}

/** A persistent pose buffer, shared by all base and additive animation layers. */
export class Pose {
  root=V()
  hips=V()
  spine=V()
  chest=V()
  neck=V()
  head=V()
  prop=V()
  props=V() // prop visibility, wing opening, bank
  extra=V() // skirt, left hand flourish, arm lift
  right=new Side(-1)
  left=new Side(1)
  limbs=[this.right,this.left]
  vectors=[this.root,this.hips,this.spine,this.chest,this.neck,this.head,this.prop,this.props,this.extra,...this.right.vectors,...this.left.vectors]
  copy(other:Pose){for(let i=0;i<this.vectors.length;i++)this.vectors[i].copy(other.vectors[i])}
  mix(other:Pose,w:number){for(let i=0;i<this.vectors.length;i++)this.vectors[i].lerp(other.vectors[i],w)}
}

export function ankleY(pitch:number){
  // Advance the heel over the toe on takeoff. Sole clearance is computed at
  // the front or the back of the last according to its contact edge.
  const c=cos(pitch),h=sin(pitch)
  const flex=-.235*smooth(.143,.628,pitch)
  const ball=.058*c+.1*h
  const y=max(.099*c-.048*h,.1*c+.103*h,ball+.037*cos(pitch+flex)+.088*sin(pitch+flex),ball+.04*cos(pitch+flex)+.05*sin(pitch+flex))
  return y+.0023
}
function plant(s:Side,x:number,z:number,yaw=0,pitch=0,lift=0){
  const c=cos(pitch),h=sin(pitch)
  const roll=(.099*h+(1-c)*(pitch>0?.167:-.048))*(1-smooth(.142,.258,lift))
  s.foot.set(x+sin(yaw)*roll,ankleY(pitch)+lift,z+cos(yaw)*roll)
  s.toe.set(pitch,yaw,0)
}

function gaze(p:Pose,yaw:number,pitch:number,roll:number){
  p.neck.set(pitch*.35,yaw*.43,roll*.48)
  p.head.set(pitch*.65,yaw*.57,roll*.52)
}

function aim(p:Pose,yaw:number,pitch:number){
  p.prop.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
}

function rest(p:Pose,time:number,m:Motion){
  const relaxed=m.viewer||!m.combat
  const breath=sin(time*1.522-.37)*.86+sin(time*.788+.94)*.14
  const sway=sin(time*.973)
  const shift=relaxed?1:0
  p.root.set(-.024*shift+.006*sway,.912+.019*shift+.0028*breath,.006)
  p.hips.set(.006,-.14*shift-.041,-.041*shift-.011*sway)
  p.spine.set(-.019-.017*breath,.059*shift+.041*sway,.093*shift+.012*sway)
  p.chest.set(-.018-.019*breath,.145*shift-.064,-.057*shift+.019*sway)
  p.props.set(relaxed?0:1,0,0)
  plant(p.right,-.093-(1-shift)*.108,.033+.121*(1-shift),-.096)
  plant(p.left,.142+(1-shift)*.065,-.09-.093*(1-shift),.267)
  for(const a of p.limbs){
    const s=a.s
    a.hand.set(s*(.273+.007*sway),.903+.012*breath+.004*s,.051+s*.033+.01*sway)
    a.palm.set(-.093+.031*sway,s*.132,-.054*s)
    a.clavicle.set(.018,0,s*(-.008+.013*breath))
    a.controls.set(.16+.031*sway,.305,0)
  }
  p.extra.set(0,0,0)
  aim(p,-1.928,-.624)
  if(!relaxed){
    p.chest.y=-.245
    p.right.hand.set(-.375,.97,.157)
    p.right.controls.x=1
    p.left.hand.set(.289,1.09,.268)
    p.left.palm.x=-.347
    p.left.controls.x=.36
    p.spine.x=.034
  }
  if(m.viewer){
    p.left.hand.set(.17+.004*sway,1.035+.008*breath,.141)
    p.left.controls.y=.902
    p.left.palm.set(.13,-.035,-.279)
    p.left.controls.x=.139
    p.right.hand.set(-.293,.916+.01*breath,.03+.007*sway)
    p.chest.y=.176
  }
  gaze(p,
    .27*m.lookX+.036*sin(time*.839)-.7*(p.chest.y+p.spine.y+p.hips.y),
    -.139*m.lookY+.012*sway-.82*(p.spine.x+p.chest.x)+.012,
    .023*sin(time*.692)-.012)
}

export const guardStep=(m:Motion)=>m.action==='guard'&&m.speed>.16&&!m.airborne&&abs(m.vy)<.05

function gait(p:Pose,m:Motion){
  const braced=m.action==='guard'
  const speed=gaitSpeed(m.speed,braced), u=m.phase
  const run=sat((speed-1.8)/3.8),sprint=sat((speed-5.6)/2.5)
  const angle=m.moveAngle??0
  const side=sin(angle),forward=cos(angle)
  const cycle=TAU*u, lift=cos((u-.318)*TAU*2)
  const turn=Math.max(-1,Math.min(1,m.turn*.205))
  const lean=(.068+.157*run+.139*sprint)*(.39+.61*forward)
  const signed=cos(cycle+.349)
  const lateral=abs(side)
  const stance=lerp(.485,.245,run)-.051*sprint
  const retreat=max(0,-forward)
  // Keep the support foot fixed while moving around a locked target. At
  // walking speed, limit travel by reach and leave time to roll off the toe.
  const toeLift=(1-smooth(1.8,3.6,speed))*smooth(.02,.543,Math.max(lateral,retreat))
  const shuffle=sideWalk(speed,lateral)
  const stride=strideLength(speed,shuffle)
  const sideStep=smooth(.041,.437,retreat)*smooth(.26,.615,lateral)
  const baseline=lerp(stance,(.361+.034*run)/stride,lateral)*(1-.14*retreat)
  const reach=.425+.25*(1-lateral)+.1*(1-lateral)**2
  const contact=lerp(baseline,min(.49,reach/stride),toeLift)
  const kneeOut=.107*smooth(.22,.69,retreat)*smooth(.16,.39,lateral)
  const slow=sat(speed/1.8)
  const upper=signed*(.129+.142*run+.064*sprint)
  if(braced){
    // Keep the hands together and the chest square to the seal. The legs
    // still follow world motion, even while holding the parry stance.
    p.root.set(-.025*sin(cycle+.218)*slow,.844+.012*lift,.034)
    p.hips.set(.061,-.127+.19*side+.096*signed*forward,-.04*sin(cycle))
    p.spine.y-=.14*side+.073*signed*forward
  }else{
    p.root.set(-.031*sin(cycle+.218)*slow*(1-run*.6),.914-.015*run-.008*sprint+(.015+.019*run+.006*sprint)*lift,0)
    p.hips.set(lean*.186,signed*.141*forward+.318*side,-.054*sin(cycle)*slow-.02*turn)
    p.spine.set(lean*.473,-upper*.687*forward-.215*side,-.031*turn-.031*side-.018*sin(cycle))
    p.chest.set(lean*.382,-upper*.745*forward-.104*side,-.039*turn-.06*side+.039*sin(cycle))
    gaze(p,-(p.hips.y+p.spine.y+p.chest.y)*.749+.14*turn+m.lookX*.085,
      -.947*lean+.022*lift-.087*m.lookY,.046*side+.011*sin(cycle))
  }
  for(const a of p.limbs){
    const s=a.s
    const t=(u+(s>0?.5:0))%1
    const k=sat((t-contact)/(1-contact))
    const start=(.389+.111*min(1,lateral+retreat))*contact*stride, end=start-contact*stride
    let z=start-stride*t
    if(t>contact){
      const q=k*k*(3-2*k)
      // Hermite end tangents match the stance velocity. Local damping keeps
      // the heel from overshooting its reach during high-speed swing.
      const tangent=stride*(1-contact)*Math.exp(-16*k*(1-k))
      z=lerp(end,start,q)-tangent*k*(1-k)*(1-2*k)
    }
    const swing=max(0,sin(PI*k))
    const arc=swing*(.084+.271*run+.113*sprint)*(.773+.327*cos(PI*k))
    const lift=arc+toeLift*swing*(.034-.02*cos(PI*k))
    const push=.387+.363*run+.135*sprint
    const kick=lerp(-.095,push,smooth(.045,contact,t))
    const pitch=t<=contact?kick:lerp(push,-.095,smooth(.297,1,k))+.261*run*sin(TAU*k)*swing
    const spread=.107+lateral*.074+(.029*lateral-.014)*sin(PI*k)
    // Bias each moving foot out, leaving the other one on its own track.
    // A slight stagger lets the leading boot pass the opposing ankle.
    const extra=sideStep*(.03+.058*swing)+shuffle*(.048+.025*sideStep)
    const width=s*(spread+extra)+side*z
    const dz=forward*z-(.093+.019*shuffle)*s*side
    const footPitch=pitch*(forward<0?.38*forward:forward)+lateral*(.021+.097*sin(PI*k))
    plant(a,width,dz,side*(.437-.026*shuffle)+s*.074,footPitch,lift*(1-.33*lateral))
    a.controls.z=side*.542+s*kneeOut
    if(braced)continue
    const pump=cos(t*TAU+.467)
    const raised=lerp(smooth(-1,.92,-pump),pow(smooth(-.412,.975,-pump),1.24),run)
    const armRange=.196+.104*run+.058*sprint
    const x=s*(.274+.008*run-(.031+.069*run+.025*sprint)*raised)+.012*side
    a.hand.set(x,.919+.064*run+.032*sprint+raised*(.063+.258*run+.064*sprint)+.023*run*sin(t*TAU+.467),.064+.073*run+.059*sprint-armRange*pump)
    a.controls.x=.234+.468*run+.187*sprint
    a.controls.y=.214+.048*run
    a.palm.set(-.075-.29*raised,.194*s,-.045*s)
    a.clavicle.set(.012,s*.049*pump,s*(.018*raised-.018))
    if(m.combat&&s<0){
      a.hand.set(-.357-.021*raised,.963+.06*run+.024*pump,-.084-.11*pump)
      a.controls.x=1
      aim(p,-2.527+.148*pump,-.373-.073*pump)
    }
  }
  p.extra.x=.027+.12*run+.169*sprint
  if(!braced)p.extra.z=.429+.571*run
}

function ready(p:Pose,t:number){
  const breath=sin(t*1.711)
  p.root.set(.026,.884+.006*breath,.047)
  p.hips.set(.072,.245,.009)
  p.spine.set(.028,.18,.034)
  p.chest.set(.007-.017*breath,.124,-.063)
  gaze(p,-.485,.002,.036)
  plant(p.right,-.171,.288,-.138)
  plant(p.left,.174,-.243,.338,.113)
  p.props.x=1
  p.right.hand.set(-.31,1.099+.014*breath,.469)
  p.right.controls.set(1,.348,0)
  p.left.hand.set(.416,1.006,-.115)
  p.left.palm.set(-.235,-.244,.126)
  aim(p,-.594,.789+.041*breath)
}

function guard(p:Pose,t:number){
  ready(p,t)
  p.root.y=.804
  p.root.z=.047
  p.hips.y=-.181
  p.spine.set(.151,-.167,.062)
  p.chest.set(.098,-.052,-.021)
  p.right.hand.set(-.189,1.073,.427)
  p.left.hand.set(.113,1.163,.437)
  p.left.controls.x=.592
  p.left.palm.set(-.845,-.16,-.47)
  aim(p,.931,1.091)
  gaze(p,.351,-.214,-.046)
}

function air(p:Pose,t:number,m:Motion){
  const display=m.viewer
  const glide=m.action==='glide'
  const run=display?0:sat(m.speed/11.5)
  const lean=display?0:(glide?.683:.153+.559*run)-m.vy*.016
  const bank=display?0:sat(.5+.086*m.turn+.276*sin(m.moveAngle??0))-.5
  const flap=sin(t*(glide?2.41:4.79))
  p.props.set(0,1,bank)
  p.hips.set(lean*.541,.071,-bank*.23)
  p.spine.set(lean*.308-.038,-.072,-bank*.27)
  p.chest.set(lean*.16-.019-.018*flap,.012,-bank*.063)
  gaze(p,.128*bank-m.lookX*.126,-min(.561,.81*lean)-.071-.084*m.lookY,.273*bank)
  for(const a of p.limbs){
    const s=a.s
    const reach=display?.479:glide?.696:.496+.066*run
    const y=display?1.088+.024*flap:(glide?1.376:1.229)+.073*flap-.157*bank*s
    a.hand.set(s*reach,y,display?.123:glide?.004:-.19-.122*run)
    a.clavicle.z=s*(.073+.04*flap)
    a.controls.set(.079,.36,0)
    a.palm.set(-.374,.617*s,.191*s)
    if(!display){
      const trail=.209+.362*run+.119*s+.057*flap
      const lift=.18+.183*run+(s>0?.139:0)+.052*flap
      a.foot.set(s*(.142+.047*run),lift,-trail)
      a.toe.set(.79+.21*s+.088*flap,.139*s,-.11*s)
    }
  }
  if(!display)p.root.set(0,1.014+.028*flap,0)
  p.extra.x=display?.036:.274
}

function jump(p:Pose,m:Motion){
  const t=m.phase
  const peak=sin(t*PI)
  const rising=1-smooth(.12,.833,t)
  p.root.set(.024, .94+.071*peak,.032)
  p.hips.set(.156*rising,.178+.068*rising,-.081)
  p.spine.set(.121*rising+.056,-.189,.024)
  p.chest.set(.057*rising,-.247*rising,.073)
  gaze(p,.153*rising,-.279*rising+.087*(1-rising),-.09)
  p.right.foot.set(-.154,.155+.308*peak,.127+.087*peak)
  p.right.toe.set(.417+.325*peak,-.081,0)
  p.left.foot.set(.124,.147+.264*peak,-.165-.32*peak)
  p.left.toe.set(.322+.712*peak,.111,0)
  p.right.hand.set(-.38-.163*peak,1.004+.224*peak,-.147-.119*peak)
  p.left.hand.set(.374+.184*peak,1.222+.337*rising,.186+.177*rising)
  p.left.palm.x=-.382
  p.left.clavicle.z=.128
  aim(p,-2.48,-.435)
  p.extra.x=.184+.117*peak
}

function dodge(p:Pose,m:Motion){
  const t=m.phase
  const peak=pow(max(0,sin(PI*t)),.612)
  const drive=smooth(.02,.652,t)
  p.root.set(.039*peak,.846-.218*peak,.031+.04*peak)
  p.hips.set(.237*peak,-.29+.635*drive,-.084*peak)
  p.spine.set(.357*peak,-.24+.31*drive,.148*peak)
  p.chest.set(.269*peak,-.16+.21*drive,.132*peak)
  gaze(p,-(p.hips.y+p.spine.y+p.chest.y)*.73,-.53*peak,-.111*peak)
  plant(p.right,-.185,.239+.222*peak,-.13,.159,.167*peak*(1-drive))
  plant(p.left,.231,-.183-.278*peak,.338,.537,.121*peak)
  p.right.hand.set(-.426,.871-.182*peak,-.18)
  p.left.hand.set(.211+0.13*drive,1.084-.28*peak,.529)
  p.left.controls.y+=.49*drive
  p.left.palm.x=-.623
  aim(p,-2.39,-.217)
  p.extra.x=.419*peak
}

function landing(p:Pose,m:Motion){
  const pulse=sin(PI*pow(m.phase,.722))
  p.root.set(-.02,.907-.177*pulse,.051*pulse)
  p.hips.set(.11*pulse,.051,.02)
  p.spine.set(.27*pulse,.09,-.033)
  p.chest.set(.136*pulse,-.087,.083)
  for(const a of p.limbs){
    plant(a,a.s*.147,-a.s*.149,a.s*.133)
    a.hand.set(.343*a.s,.932-.146*pulse,-.092*pulse)
  }
  gaze(p,-.041,-.367*pulse,-.064)
  p.extra.x=.163*pulse
}

function arcStrike(p:Pose,m:Motion){
  const q=m.action==='q', back=m.action==='attack2'
  const t=m.phase
  const hit=q?.45:back?.46:.42
  const widthInTime=q?0.317:.242
  const strike=smooth(hit-widthInTime,hit+widthInTime,t)
  const recovery=smooth(.736,1,t)
  const drive=smooth(.18,hit+.031,t)*(1-.42*recovery)
  const windDown=smooth(0.722,1,t)
  const arc=(back?1-2*strike:2*strike-1)*(1-windDown*(back?.13:q?0.502:.274))
  const pulse=sin(strike*PI)
  const width=q?1.24:back?1.362:1.458
  const pitch=q?-.569+1.579*strike:back?.084-.188*strike:.813-1.418*strike
  const lean=(q?.423:back?.174:.269)+pulse*(back?.152:.236)
  p.root.set(arc*.059,.879-(back?.042:.086)*drive-(q?.081:0)+.053*recovery,.122*drive)
  p.hips.set(lean*.212,.288*arc+.219,-.059*pulse)
  p.spine.set(lean*.469,.369*arc+.069,-.087*arc)
  p.chest.set(lean*.319,.321*arc+.043,-.084*arc)
  gaze(p,-(p.hips.y+p.spine.y+p.chest.y)*.613,-.751*lean,.11*arc)
  const lunge=(q?.124:.051)*drive
  plant(p.right,-.213,.197+.141*drive+lunge,-.144,.014,.039*bell(t,.258,.109))
  plant(p.left,.235,-.226-lunge,.356,.214+.317*drive)
  const yaw=arc*width
  const handY=q?.823+1.016*strike:back?1.13+.144*strike:1.624-.821*strike
  p.right.hand.set(-.104+.416*sin(yaw),handY+.051*recovery+(q?-.346:back?0:.133)*windDown,.239+.421*cos(yaw))
  p.left.hand.set(.445-.092*arc,1.17-.245*drive+(back?.161:0)*pulse,-.146-.159*arc)
  p.right.controls.set(1,.439,0)
  p.left.controls.set(.236,.395,0)
  p.right.clavicle.set(-.08,-.106*arc,-.107*max(0,pitch))
  p.left.palm.x=-.217
  p.right.palm.y=-.127*arc
  p.props.x=1
  aim(p,yaw,pitch+.163*recovery)
  p.extra.x=.135+.174*drive
}

// x,y,z of the right wrist, axial elevation, forward bend and centre height.
const overhand=profile([
  [0,-.432,1.138,.364,.282,.231,.866],
  [.239,-.276,1.81,.044,1.724,-.112,.937],
  [.39,-.189,1.882,.226,1.494,-.137,.927],
  [.47,-.122,1.661,.469,.998,.133,.856],
  [.56,-.083,1.209,.672,-.036,.589,.764],
  [.687,-.101,.688,.641,-.501,.888,.636],
  [.779,-.143,.701,.61,-.496,.841,.667],
  [1,-.357,.988,.229,-.371,.33,.837]
])

function finale(p:Pose,m:Motion){
  const t=m.phase
  const [x,y,z,angle,bend,height]=overhand(t)
  const q=smooth(.318,.613,t)
  p.root.set(-.029,height,.141*q)
  p.hips.set(bend*.32,.168*q-.035,-.066*q)
  p.spine.set(bend*.416,.189*q,.059*q)
  p.chest.set(bend*.264,.14*q-.122,.052)
  plant(p.right,-.152,.179+.257*q,-.076,0,.137*bell(t,.409,.147))
  plant(p.left,.194,-.194-.171*q,.172,.494*q)
  p.right.hand.set(x,y,z)
  p.left.hand.set(.384-q*.068,1.41-.566*q,.113-.191*q)
  p.right.controls.x=1
  p.right.clavicle.z=-.244*smooth(1.341,1.795,y)
  p.left.palm.z=-.392
  p.props.x=1
  p.extra.x=.319*q
  aim(p,-.044-.429*smooth(.822,1,t),angle)
  gaze(p,.086-.36*q,-.462*bend,.115)
}

function cast(p:Pose,m:Motion){
  const t=m.phase
  const invoke=m.action==='r'
  const lift=smooth(.016,invoke?.476:.366,t)
  const burst=smooth(invoke?.561:.424,invoke?.693:.628,t)
  const strength=lift*(1-smooth(.731,1,t))
  const hold=lift*(1-smooth(.847,1,t))
  const pulse=sin(burst*PI)
  p.props.x=invoke||m.combat?1:0
  p.root.set(.021*strength,.887+.048*strength-.056*pulse,.031*strength)
  p.hips.set(.018,-.176*strength,-.036*hold)
  p.spine.set(-.078*strength+.149*pulse,-.154*strength,.107*strength)
  p.chest.set(-.062*hold,.123*hold,-.02*strength)
  plant(p.right,-.148,-.126,-.282,.084)
  plant(p.left,.147,.153,.157)
  if(invoke){
    p.right.hand.set(-.341+.111*hold,1.018+.921*hold,.119+.057*hold)
    p.right.clavicle.z=-.192*hold
    p.left.hand.set(.183+.369*strength,1.026+.193*hold,.123+.084*strength)
    p.right.controls.x=1
    aim(p,-.58,1.516*hold+.046)
  }else{
    p.right.hand.set(-.304-.225*strength,1.036+.157*hold,.077-.116*hold)
    p.left.hand.set(.193-.122*hold+.163*burst,1.113+.24*hold,.24+.31*burst)
    p.left.palm.set(-1.175*hold,.61*hold,-.313*hold)
    p.left.controls.x=.049
    aim(p,-1.88,-.314)
  }
  gaze(p,.226*strength,(invoke?-.247:.151)*strength,.014*hold)
}

function ending(p:Pose,t:number,m:Motion){
  const f=m.viewer?1:m.phase
  const settle=smooth(.065,.392,f)
  const rise=smooth(.32,.704,f)
  const breathe=.015*sin(t*1.71)
  p.root.set(-.023,.91+.026*settle,.049)
  p.hips.set(.041,-.149,-.055)
  p.spine.set(.077*settle-.139*rise,.127,.111)
  p.chest.set(-.036, .231,-.081)
  plant(p.right,-.126,.067,-.106)
  plant(p.left,.141,-.086,.281)
  p.right.hand.set(-.266+.191*settle,1.028+.271*settle+breathe,.241+.041*settle)
  p.right.controls.set(.37,.872,0)
  p.right.palm.set(-.892,-.132,.977)
  p.left.hand.set(.267+.162*rise,.995+.343*rise+breathe,.185+.152*rise)
  p.left.palm.set(-.582,-.693,.273)
  p.left.controls.x=.055
  if(m.viewer){
    p.left.hand.set(.32+.023*rise,1.031+.023*rise+.005*sin(t*1.38),.138+.025*rise)
    p.left.palm.set(-.175,-.112,.111)
    p.left.controls.set(.147,.493,0)
  }
  gaze(p,.212*rise-.119,.294*settle-(m.viewer?.34:.423)*rise,.042)
  p.props.set(0,m.viewer?0:smooth(.31,.7,f),0)
}

function response(p:Pose,m:Motion){
  const death=m.action==='death',t=m.phase
  if(death){
    const fall=smooth(.091,.557,t),sink=smooth(.386,.835,t)
    p.root.set(-.046,.886-.394*fall-.087*sink,-.05*fall)
    p.hips.set(.123*fall,.034,.068*fall)
    p.spine.set(.267*fall+.311*sink,.106,.248*sink)
    p.chest.set(.149*fall+.171*sink,.096,.102)
    plant(p.right,-.212,-.45,-.215,1.031*fall)
    p.right.controls.z=.31*fall
    plant(p.left,.197,.331,.164,.042)
    p.right.hand.set(-.334,.978-.866*sink,.386+.029*sink)
    p.left.hand.set(.297,1.073-.452*fall,.31-.088*sink)
    p.props.x=1-smooth(.077,.366,t)
    gaze(p,-.174,.489*sink,-.081)
  }else{
    const hit=sin(PI*pow(t,.658))
    p.root.z-=.125*hit
    p.root.y-=.113*hit
    p.hips.x-=.103*hit
    p.spine.x-=.169*hit
    p.chest.x-=.127*hit
    p.chest.y+=.317*hit
    p.right.hand.set(-.433,1.019+.117*hit,.138)
    p.left.hand.set(.153,1.086+.196*hit,.24)
    gaze(p,-.113*hit,.113*hit,-.174*hit)
  }
}

export function pose(p:Pose,t:number,m:Motion){
  rest(p,t,m)
  if(m.viewer){
    if(m.pose===1)ready(p,t)
    if(m.pose===2)air(p,t,m)
    if(m.pose===3)ending(p,t,m)
  }else switch(m.action){
    case 'walk':case 'run':case 'sprint':gait(p,m);break
    case 'jump':jump(p,m);break
    case 'land':landing(p,m);break
    case 'glide':case 'flight':air(p,t,m);break
    case 'dodge':dodge(p,m);break
    case 'attack1':case 'attack2':case 'q':arcStrike(p,m);break
    case 'attack3':finale(p,m);break
    case 'guard':
      guard(p,t)
      if(guardStep(m))gait(p,m)
      break
    case 'e':case 'r':cast(p,m);break
    case 'victory':ending(p,t,m);break
    case 'hit':case 'death':response(p,m);break
  }
  if(!m.viewer&&m.airborne&&m.action!=='glide'&&m.action!=='flight'&&m.action!=='death'&&m.action!=='victory'){
    const flap=sin(t*4.79),travel=sat(m.speed/11.5)
    p.props.y=1
    p.props.z=sat(.5+.086*m.turn+.276*sin(m.moveAngle??0))-.5
    p.root.y+=.063+.021*flap
    for(const a of p.limbs){
      a.foot.set(a.s*(.134+.063*travel),max(.201,p.root.y-.672+.069*a.s+.097*travel+.047*flap),-.188-.302*travel-.197*a.s+.069*flap)
      a.toe.set(.82+.169*a.s+.068*flap,.179*a.s,-.112*a.s)
    }
    p.extra.x=max(.241,p.extra.x)
  }
  if(p.props.x>.12)p.right.controls.x=1
}
