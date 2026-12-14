import { Quaternion } from 'three'
import type { Effigy } from './forge'
import type { Enemy } from '../sim/types'

const {sin,cos,max,min,PI}=Math
const sat=(t:number)=>min(1,max(0,t))
function smooth(t:number){t=sat(t);return t*t*(3-2*t)}

const previousRotation=new Quaternion()

/** A counter or a phase change can interrupt the middle of a sweep. Keep the
 * last displayed joint rotations, including a half-completed transition.
 * Rig order is identical at both LODs. Keep time tied to the incoming state
 * so photo mode and hitstop do not progress this blend. */
export function interrupt(model:Effigy,e:Enemy){
  const length=e.state==='awaken'?.276:e.state==='death'?(e.kind==='boss'?.32:.226):e.state==='hit'?.172:0
  if(!length||e.phase*e.duration>=length)return
  const joints=model.mesh.skeleton.bones
  const rotations=new Float32Array(4*joints.length)
  for(let i=0;i<joints.length;i++)joints[i].quaternion.toArray(rotations,4*i)
  const {position,scale}=model.bones.root
  return {rotations,length,y:position.y,scale:scale.y}
}
type HeldPose=NonNullable<ReturnType<typeof interrupt>>
export function blend(model:Effigy,e:Enemy,from:HeldPose){
  const u=e.phase*e.duration/from.length
  if(u>=1)return false
  const remain=1-smooth(u)
  const {root}=model.bones
  root.position.y+=remain*(from.y-root.position.y)
  root.scale.setScalar(root.scale.y+remain*(from.scale-root.scale.y))
  const joints=model.mesh.skeleton.bones
  for(let i=0;i<joints.length;i++){
    previousRotation.fromArray(from.rotations,4*i).normalize()
    joints[i].quaternion.slerp(previousRotation,remain)
  }
  return true
}

/**
 * Evaluate in game time, including hitstop. All joint offsets are absolute
 * so a pause, camera cut or newly re-created distant LOD is pose invariant.
 */
export function pose(model:Effigy, e:Enemy, t:number, walk=e.state==='chase'?1:0) {
  const {bones:b,pulse}=model
  const boss=e.kind==='boss', bird=e.kind==='watcher'
  const scale=boss?1:e.kind==='herald'?.356:bird?.32:.296
  const phase=e.phase
  const p=t*(boss?1.57:bird?3.35:2.29)+e.id*2.779
  const dead=e.state==='death'?smooth(phase):0
  const spawn=e.state==='spawn'?1-smooth(phase):0
  const hit=e.state==='hit'?sin(phase*PI):0
  const ritual=e.state==='awaken'?sin(phase*PI):0
  const fury=e.stage===2?1:0
  const swoop=e.attack==='dash'
  const cut=e.attack==='swing'
  const sky=e.attack==='meteor'||e.attack==='burst'
  // The release follows the warning frame immediately. Windup loads the
  // shoulder, then rolls into a held follow-through before the recovery.
  const wind=e.state==='windup'?smooth(phase*1.39):e.state==='strike'?1-smooth(phase*3.74):0
  const strike=e.state==='strike'?smooth(phase*3.74):e.state==='recover'?1-smooth(phase):0
  const impact=e.state==='strike'?sin(phase*PI):0
  // Keep the long back feathers and boot tips clear of the shallow water
  // even at the lowest beat. Recoil tilts the torso. The dying rig ascends
  // slightly as the outer feathers fold underneath the dissolving body.
  const crouch=wind*(sky?-.25:.124)+.045*hit-.302*ritual
  const hover=.17*sin(p)+.058*sin(2.3*p+.46)+.368
  b.root.position.set(0,scale*(hover-crouch+spawn*1.22+dead*1.358),0)
  b.root.rotation.set(.025*cos(p)+.18*walk+.29*hit-.54*dead,.029*sin(.83*p),.031*cos(.67*p)+.176*hit,'YXZ')
  b.root.scale.setScalar(1-.07*spawn-.19*dead)
  const lunge=(swoop?.564:sky?.117:.22)*strike-.205*wind
  const twist=cut?-.67*wind+.84*strike:.053*sin(p)
  b.chest.rotation.set(.037*cos(p+.84)+lunge-.223*ritual,twist,-.102*twist-.119*hit,'YXZ')
  b.head.rotation.set(.084+.046*cos(.741*p)-.13*walk-.68*lunge-.285*ritual+.323*dead,-.81*twist+.057*sin(.34*p),.058*sin(.43*p),'YXZ')
  const turn=t*(bird?.577:boss?.164:.242)
  if(b.orrery) b.orrery.rotation.set(.038*cos(.621*p),.071*sin(.542*p),turn+ritual*.4+dead*1.1)
  if(b.eclipse) b.eclipse.rotation.z=-turn*1.73
  if(bird) {
    b.tail.rotation.set(.25+.32*walk+.16*sin(p-1.52)+.28*wind,.11*sin(.644*p),.126*cos(.632*p))
  } else {
    b.sash.rotation.set(-.115-.081*cos(p)+.063*walk-.14*wind,.04*sin(p),.076*sin(.74*p))
    b.pelvis.rotation.set(-.041+.052*sin(p),-.18*twist+.024*cos(p),.021*cos(p))
  }
  for (const s of [-1,1]) {
    const cycle=p+s*1.57
    if(bird) {
      b['leg'+s].rotation.set(.238+.114*sin(cycle)+.475*walk+.343*wind,0,s*(.083+.112*strike))
    }else{
      b['thigh'+s].rotation.set((s===1?-.259:.058)+.143*walk-.126*wind+.068*sin(cycle)-.24*strike*s,.112*s,s*(.09+.04*cos(p)))
      b['knee'+s].rotation.set((s===1?.45:.14)+.209*walk+.157*wind+.091*sin(cycle-1.3)+.275*dead,.069*s,.027*s)
      b['tail'+s].rotation.set(.133+.22*walk+.14*(swoop?strike:0)+.136*sin(cycle-.817),s*(.082*sin(.75*p)-.107),s*(.099+.058*cos(cycle)))
      b['hip'+s].rotation.set((s===1?-.169:.052)+.063*walk+.028*cos(cycle)-.162*strike*s,.01*s,s*(.102+.043*sin(cycle-.553)+wind*.038))
      const swingHand=s===-1&&cut
      const loadX=swingHand?.411:sky?-1.139:swoop?.572:-.324
      const thrustX=swingHand?-1.01:sky?-.556:swoop?.889:-.295
      const draw=swingHand?.728:sky?.483:.847
      const throwOut=swingHand?-.821:swoop?.552:1.179
      const sweep=wind*draw+strike*throwOut
      const open=.098+.097*sin(p+.422)+.26*walk+.829*ritual
      b['arm'+s].rotation.set(.118+.094*sin(cycle)+.19*walk+loadX*wind+thrustX*strike-.291*ritual,
        s*(-.063+.153*hit+.092*wind+(swingHand?.627:-.141)*strike),s*(open+sweep-.19*dead),'YZX')
      b['plate'+s].rotation.set(-.137*wind+.221*strike,-.169*wind*s,-s*(.79*open+.67*sweep))
      b['elbow'+s].rotation.set(-.235+.123*sin(cycle-1.08)-.115*walk-(sky?.437:.318)*wind+(swingHand?.196:-.063)*strike-.216*ritual,
        s*(-.036+.061*sin(p)),s*(-.145-.088*cos(cycle)-.187*wind+.171*strike))
      b['palm'+s].rotation.set(.053+.147*cos(cycle-1.244)+.347*wind-.348*impact,-.2*s,s*(-.074+.113*sin(p)))
    }
    if(b['wing'+s]){
      const fold=bird?.413*sin(2.11*p):.126*sin(p+.45)
      const open=bird?.045:boss?.193:-.157
      b['wing'+s].rotation.set(.053*cos(p)+.17*walk,s*(.198+.082*sin(p-.638)+.419*walk+.173*dead-.147*strike),
        s*(open+fold+.196*wind-.335*strike+.102*fury+.43*ritual-.465*dead),'YXZ')
      b['fan'+s].rotation.set(.044*sin(.763*p),s*(.043+.168*sin(p-.592)+.224*walk+.163*wind),
        s*((bird?-.134:boss?.023:-.276)+(bird?.327*sin(2.11*p-1.02):.157*sin(p-.776))-.25*wind+.246*impact-.438*dead))
    }
  }
  pulse.set(
    .73+.16*sin(p*1.1)+.75*wind+.824*ritual+.483*dead,
    .668*fury+.31*wind+.117*strike,
    .457*sat(e.flash/.12)+.021*impact+.067*ritual,
    dead*(boss?3.91:1.82),
  )
}

