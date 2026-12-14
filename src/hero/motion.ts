import * as T from 'three'
import {V,sin,cos,sat,abs,max,min,sqrt,atan2,smooth,type Pt,type Joint} from './bodyLoom'
import {Pose,pose,guardStep,ankleY} from './motionPoses'
import type {Rig,Limb} from './bodyRig'
import type {Motion} from './types'

const Q=()=>new T.Quaternion()
const clamp=(x:number,a:number,b:number)=>min(b,max(a,x))
// Soft unilateral contact avoids a velocity cusp as a knee or elbow unbends.
const release=(d:number,w:number)=>d<=-w?0:d>=w?d:(w+d)*(w+d)/(4*w)

/** Body-local transforms. A world-space parent may be moving or banking independently. */
class Space {
  p=V()
  q=Q()
  set(j:Joint,parent?:Space){
    this.p.copy(j.position)
    this.q.copy(j.quaternion)
    if(parent){
      this.p.applyQuaternion(parent.q).add(parent.p)
      this.q.premultiply(parent.q)
    }
  }
}

/** An analytic two-bone chain. The constrained target and pole define a triangle,
 * solved without changing either bone's length. */
class Chain {
  upper=new Space()
  lower=new Space()
  tip=new Space()
  knee=V()
  axis=V()
  pole=V()
  bind=V()
  scratch=V()
  inv=Q()
  align(from:Joint,to:Joint,space:Space,parent:Space,dir:Pt){
    this.inv.copy(parent.q).invert()
    this.bind.copy(to.rest).normalize()
    this.scratch.copy(dir).applyQuaternion(this.inv).normalize()
    from.quaternion.setFromUnitVectors(this.bind,this.scratch)
    space.set(from,parent)
  }
  solve(parent:Space,a:Joint,b:Joint,c:Joint,target:Pt,soft=false){
    const l1=b.rest.length(),l2=c.rest.length()
    this.upper.set(a,parent)
    const axis=this.axis.copy(target).sub(this.upper.p)
    const length=axis.length(),reach=l1+l2-.0034
    const d=clamp(soft?length-release(length-reach,.034):length,abs(l1-l2)+.001,l1+l2-.00036)
    axis.normalize()
    const plane=this.pole.addScaledVector(axis,-this.pole.dot(axis)).normalize()
    const proj=(l1*l1-l2*l2+d*d)/(2*d)
    const height=sqrt(max(.00001,l1*l1-proj*proj))
    const bend=this.knee.copy(axis).multiplyScalar(proj).addScaledVector(plane,height)
    this.align(a,b,this.upper,parent,bend)
    this.align(b,c,this.lower,this.upper,axis.multiplyScalar(d).sub(bend))
    this.tip.set(c,this.lower)
  }
}

/** Timestep-independent damped spring with a bounded substep for large frame gaps. */
class Spring {
  x=0
  v=0
  follow(target:number,w:number,dt:number,d=.78){
    if(dt>=.28){this.x=target;this.v=0;return this.x}
    const n=max(1,Math.ceil(dt*85)), h=dt/n
    for(let i=0;i<n;i++){
      this.v+=((target-this.x)*w*w-2*w*d*this.v)*h
      this.x+=this.v*h
    }
    return this.x
  }
  min(bound:number){
    if(this.x<bound){
      this.x=bound
      this.v=max(0,this.v)
    }
  }
}

// Rate-limit the visible rotation in torso space. Filtering only the
// wrist or elbow in its parent space compounds the rotations up the chain.
function track(q:T.Quaternion,goal:T.Quaternion,step:number){
  const angle=q.angleTo(goal)
  if(angle<.00001||angle<=.68*step)q.copy(goal)
  else if(step>0)q.slerp(goal,1-release(angle-step,.32*step)/angle)
}

class Half {
  upper=Q()
  lower=Q()
  arm=new Chain()
  leg=new Chain()
  clavicle=new Space()
  train=new Spring()
  middle=new Spring()
  hem=new Spring()
  twist=new Spring()
  wave=new Spring()
  constructor(public limb:Limb){}
}

export class Animation {
  private r:Rig
  private last=new Pose()
  private source=new Pose()
  private target=new Pose()
  private previous=''
  private phase=0
  private elapsed=0
  private blend=.12
  private hip=new Space()
  private spine=new Space()
  private chest=new Space()
  private halves:Half[]
  private front=new Spring()
  private waist=new Spring()
  private visibility=new Spring()
  private fan=new Spring()
  private rotation=Q()
  private wrist=Q()
  private held=Q()
  private axis=V(1,0,0)
  private secondary=Q()
  private v=V()
  private euler=new T.Euler(0,0,0,'YXZ')
  private aim=V()
  private up=V()
  private cross=V()
  private basis=new T.Matrix4()
  private ready=false
  private bank=new Spring()
  private flapPhase=0
  /** Whether the detachable parts should be submitted to the renderer. */
  propScale=0
  wingScale=0

  constructor(r:Rig){
    this.r=r
    this.halves=r.sides.map(l=>new Half(l))
  }
  private choose(dt:number,t:number,m:Motion){
    pose(this.target,t,m)
    const gait=m.action==='walk'||m.action==='run'||m.action==='sprint'
    const track=gait?'gait':guardStep(m)?'guardWalk':m.action
    // Defeating the last enemy can clear combat at the exact hit time.
    // Finish the current strike before relaxing the arms.
    const stance=m.combat&&!m.action.startsWith('attack')&&m.action!=='q'&&m.action!=='r'
    const name=m.viewer?'pose'+m.pose:track+(stance?'ready':'')+(m.airborne?'air':'')
    const repeat=(m.action.startsWith('attack')||m.action==='hit')&&m.phase+.25<this.phase
    if(name!==this.previous||repeat){
      this.blend=m.viewer?.292:m.action==='death'?.117:m.action==='flight'?.186:
        m.action==='land'?.072:m.action==='hit'?.066:m.action==='idle'?.159:gait?.149:
        m.action==='dodge'?0.139:m.action.startsWith('attack')||m.action==='q'?0.146:.094
      this.elapsed=this.ready?0:this.blend
      this.source.copy(this.last)
      this.previous=name
    }
    this.elapsed+=dt
    this.last.copy(this.target)
    if(this.elapsed<this.blend){
      const w=1-smooth(0,this.blend,this.elapsed)
      this.last.mix(this.source,w)
      for(let i=0;i<2;i++){
        const a=this.last.limbs[i],delta=this.target.limbs[i].hand.distanceTo(this.source.limbs[i].hand)
        const arc=4*w*(1-w)*smooth(.355,.759,delta)
        a.foot.y=max(a.foot.y,ankleY(a.toe.x))
        a.hand.x+=a.s*0.104*arc
        a.hand.z+=0.254*arc
      }
    }
    this.phase=m.phase
    return this.last
  }
  private ground(p:Pose){
    const r=this.r,root=r.pelvis
    root.rotation.set(p.hips.x,p.hips.y,p.hips.z)
    root.position.copy(p.root)
    this.hip.set(root)
    for(let i=0;i<2;i++){
      const half=this.halves[i]
      const {thigh,shin,foot}=half.limb
      const target=p.limbs[i].foot
      const v=this.v.copy(thigh.rest).applyQuaternion(this.hip.q).add(root.position)
      const length=shin.rest.length()+foot.rest.length()-.0023
      const dh=(v.x-target.x)**2+(v.z-target.z)**2
      const ceiling=target.y+sqrt(max(.01,length*length-dh))
      root.position.y-=release(v.y-ceiling,.019)
    }
    this.hip.set(root)
    r.spine.rotation.set(p.spine.x,p.spine.y,p.spine.z)
    this.spine.set(r.spine,this.hip)
    r.chest.rotation.set(p.chest.x,p.chest.y,p.chest.z)
    this.chest.set(r.chest,this.spine)
    r.neck.rotation.set(p.neck.x,p.neck.y,p.neck.z)
    r.cranium.rotation.set(p.head.x,p.head.y,p.head.z)
    for(let i=0;i<2;i++){
      const {leg,limb:l}=this.halves[i]
      const {thigh,shin,foot}=l
      const a=p.limbs[i]
      leg.pole.set(.129*l.s+a.controls.z,.139,1)
      leg.solve(this.hip,thigh,shin,foot,a.foot)
      const toe=a.toe
      this.rotation.setFromEuler(this.euler.set(toe.x,toe.y,toe.z))
      foot.quaternion.copy(leg.lower.q).invert().multiply(this.rotation)
      l.toe.rotation.x=-.235*smooth(.143,.628,toe.x)*smooth(.301,.192,a.foot.y)
    }
  }
  private arms(p:Pose,dt:number,m:Motion){
    // Leave speed for the authored strike. Contact is keyed to the active
    // phase, while raising, changing stance and recovering are gentler.
    const drive=m.action==='q'||m.action.startsWith('attack')?
      smooth(.19,.35,m.phase)*(1-smooth(.60,.762,m.phase)):0
    for(let i=0;i<2;i++){
      const {arm:ik,limb:l,clavicle}=this.halves[i]
      const a=p.limbs[i]
      l.clavicle.rotation.set(a.clavicle.x,a.clavicle.y,a.clavicle.z)
      clavicle.set(l.clavicle,this.chest)
      const elbow=a.controls.y
      ik.pole.set(l.s*elbow,-.419,-.854+.318*elbow).applyQuaternion(this.chest.q)
      if(p.extra.z>.0001){
        const axis=this.v.copy(l.arm.rest).applyQuaternion(clavicle.q).add(clavicle.p).sub(a.hand).normalize()
        this.up.set(l.s*(.169+.162*abs(axis.x)),axis.z,-axis.y).normalize()
        ik.pole.lerp(this.up,p.extra.z)
      }
      ik.solve(clavicle,l.arm,l.forearm,l.hand,a.hand,true)
      const state=this.halves[i]
      track(state.upper,ik.upper.q,dt*(20+18*drive))
      track(state.lower,ik.lower.q,dt*(26+19*drive))
      // An interrupted reach can fold an arm back against itself. Fade in
      // the anatomical limit rather than forcing a sudden change of angle.
      const upper=this.up.copy(l.forearm.rest).normalize().applyQuaternion(state.upper)
      const fore=this.v.copy(l.hand.rest).normalize().applyQuaternion(state.lower)
      if(upper.dot(fore)<-.77){
        const adjust=release(upper.angleTo(fore)-2.56,.125)
        if(adjust>0){
          const hinge=this.cross.crossVectors(fore,upper).normalize()
          if(hinge.lengthSq()>.5)state.lower.premultiply(this.rotation.setFromAxisAngle(hinge,adjust))
        }
      }
      l.arm.quaternion.copy(clavicle.q).invert().multiply(state.upper)
      ik.upper.set(l.arm,clavicle)
      l.forearm.quaternion.copy(ik.upper.q).invert().multiply(state.lower)
      ik.lower.set(l.forearm,ik.upper)
      const grip=a.controls.x
      l.hand.rotation.set(a.palm.x,a.palm.y,a.palm.z)
      if(l.s<0 && p.props.x>.002){
        // Solve flexion and deviation in forearm space with finite travel.
        // The wrist cannot flip when the chime is vertical or parallel to the arm.
        const d=this.aim.copy(p.prop).normalize()
        const local=this.v.copy(d).applyQuaternion(this.rotation.copy(ik.lower.q).invert())
        const flex=-.984*local.y
        const turn=atan2(local.x,max(.339,local.z))
        this.secondary.setFromEuler(this.euler.set(flex,turn,-.133*local.x))
        l.hand.quaternion.slerp(this.secondary,min(.938,p.props.x))
      }
      if(l.s<0){
        if(this.ready){
          this.wrist.rotateTowards(l.hand.quaternion,dt*17.2)
          l.hand.quaternion.copy(this.wrist)
        }else this.wrist.copy(l.hand.quaternion)
      }
      if(l.s<0&&p.props.x>.002){
        ik.tip.set(l.hand,ik.lower)
        const d=this.aim
        // Parallel transport the prop's roll axis through the hand rotation.
        const candidate=this.cross.set(1,0,0).applyQuaternion(ik.tip.q)
        candidate.addScaledVector(d,-candidate.dot(d))
        const trust=smooth(.019,.31,candidate.lengthSq())
        candidate.normalize()
        const x=this.axis
        if(!this.ready||this.propScale<.11)x.copy(candidate)
        x.addScaledVector(d,-x.dot(d))
        if(x.lengthSq()<.0001)x.set(abs(d.x)<.74?1:0,abs(d.x)<.74?0:1,0).addScaledVector(d,-x.dot(d))
        x.normalize()
        if(candidate.dot(x)<0)candidate.negate()
        x.lerp(candidate,trust*(1-Math.exp(-dt*21))).normalize()
        this.up.crossVectors(d,x).normalize()
        this.basis.makeBasis(x,this.up,d)
        this.rotation.setFromRotationMatrix(this.basis).normalize()
        if(!this.ready||this.propScale<.11)this.held.copy(this.rotation)
        else track(this.held,this.rotation,dt*(34+10*drive))
        this.r.grip.quaternion.copy(ik.tip.q).invert().multiply(this.held)
      }
      for(let j=0;j<5;j++){
        const f=l.fingers[j]
        const h=grip
        if(j===4){
          f.first.rotation.set(-.13+.33*h,.19*l.s,-.091*l.s+.14*l.s*h)
          f.second.rotation.set(.129+.631*h,0,.028*l.s)
        }else{
          const bend=grip*(1+.029*j)
          f.first.rotation.set((j-1.421)*(.072-.055*h),.031*l.s,-l.s*(.065+1.217*bend))
          f.second.rotation.set(.024,0,-l.s*(.074+1.497*bend))
        }
      }
    }
  }
  private secondaryMotion(dt:number,t:number,m:Motion,p:Pose){
    const r=this.r
    const h=this.hip.p.y
    const turn=clamp(m.turn,-5,5)
    const yaw=p.hips.y+p.chest.y+p.spine.y
    const fanOpen=this.wingScale
    let high=0
    const speed=sat(m.speed/8.1)
    const flight=(m.action==='flight'||Boolean(m.airborne&&m.action!=='glide'))&&!m.viewer
    const glide=m.action==='glide'&&!m.viewer
    const frequency=flight?4.79:glide?2.41:1.427
    this.flapPhase+=frequency*min(.25,dt)
    const bank=this.bank.follow(turn*.047+p.props.z*.541,8,dt)
    for(const half of this.halves){
      const {leg,limb:l}=half,s=l.s
      // Derive swing from the solved femur, independent of the stride model.
      const dir=this.v.copy(leg.lower.p).sub(leg.upper.p).applyQuaternion(this.rotation.copy(this.hip.q).invert()).normalize()
      const angle=atan2(dir.z,-dir.y)
      high=max(high,angle)
      const rear=max(0,-angle)
      const ground=sqrt(max(0,.856-h)*1.88)
      const trail=clamp(.036+p.extra.x+speed*.138+.6*rear,0,1.316)
      const wind=.049*sin(t*2.423+s)+.021*cos(t*3.117)
      const collision=clamp(max(ground,rear-.198),0,1.39)
      half.train.follow(max(collision,trail)+wind*.34,17,dt)
      half.train.min(collision*.855)
      const mid=half.middle.follow(.082+.63*trail+wind-.351*half.train.x,11.3,dt,.693)
      const hem=half.hem.follow(.31*trail+.127*sin(t*2.85-1+s*.457)-.343*mid,8.7,dt,.63)
      const twist=half.twist.follow(.032*turn+.082*yaw-.05*sin(t*1.718),8.7,dt)
      const flare=half.wave.follow(.036*speed+.042*abs(turn)/5+.022*cos(t*2.189+s),10,dt)
      l.tail.rotation.set(half.train.x,twist*.38,s*flare)
      l.middle.rotation.set(mid,twist*.62,s*flare*.469)
      l.ends.rotation.set(hem,twist*.71,s*.061*sin(t*2.34-.836*s))
      const phase=this.flapPhase
      const sweep=flight?.413:glide?.157:.096
      const up=sin(phase)*sweep
      const fold=1-fanOpen
      const bend=flight&&m.speed>1?.42:glide?.51:.021
      const pivot=.077+.069*cos(phase)-.131*speed
      l.plume.scale.setScalar(max(.0001,fanOpen))
      l.plume.rotation.set(-bend*.755,s*(.113+.179*speed+fold*.625),s*(up+fold*.839)-bank*.32)
      l.pinion.rotation.set(.117*pivot,s*(.043+.061*speed),s*(-.043+sin(phase-.72)*sweep*.485-fold*.516))
      l.quill.rotation.set(.084*cos(phase-.64),s*pivot,s*(.037+sin(phase-1.143)*sweep*.488))
      l.fan.rotation.set(.041*cos(phase-1),s*speed*.09,s*.122*sin(phase-1.384))
    }
    const frontAngle=min(1.454,max(0,high-.066))
    this.front.follow(frontAngle+.037*sin(t*2.141),21,dt)
    this.front.min(frontAngle-.046)
    const sway=this.waist.follow(.019*turn+.027*yaw+.023*sin(t*1.74),12.4,dt)
    r.mantle.rotation.set(-this.front.x,sway,.117*sway)
    r.pendant.rotation.set(-.152*this.front.x,0,sway*1.83)
    r.grip.scale.setScalar(max(.0001,this.propScale))
    const pulse=smooth(.027,.952,this.propScale)
    r.bloom.scale.set(1,1,.091+.909*pulse)
  }
  update(dt:number,time:number,m:Motion){
    const p=this.choose(dt,time,m)
    const step=this.ready?dt:.32
    this.wingScale=sat(this.fan.follow(p.props.y,18,step,.752))
    this.propScale=sat(this.visibility.follow(p.props.x,51,step,.841))
    this.ground(p)
    this.arms(p,step,m)
    this.secondaryMotion(step,time,m,p)
    this.ready=true
  }
}
