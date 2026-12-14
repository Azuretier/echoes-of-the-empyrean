/**
 * Compare local joint rotations, anatomical clearance and boot support on
 * a full input/camera path. No rendering, and no writes to a player's save.
 * npx tsx tests/visual/transitions.ts 60 234 --strict
 */
import {Matrix4,Quaternion} from 'three'
import assert from 'node:assert/strict'
import {Game} from '../../src/sim/index.ts'
import {floorAt,wrap} from '../../src/sim/geometry.ts'
import {Director} from '../../src/render/director.ts'
import {replay} from '../quest/shotplan.mjs'
import {V,Loom,type Joint} from '../../src/hero/bodyLoom.ts'
import {rig} from '../../src/hero/bodyRig.ts'
import {Animation} from '../../src/hero/motion.ts'
import {face} from '../../src/hero/facing.ts'
import type {Action,Motion} from '../../src/hero/types.ts'
import {bootRig,spheres} from './poseGauges.ts'

const rate=Number(process.argv[2]||60)
const order=process.argv[3]||'234'
assert(rate>=15&&rate<=180&&order.split('').sort().join('')==='234')
const g=new (class extends Game {override save(){return false}})()
const director=new Director()
director.resize(16/9)
director.reset(g.player.pos,g.player.yaw,true)
const pilot=replay(g,director,{dt:1/rate,route:order.split('').map(Number)})
const {r,bake,baking,sample,feet}=bootRig()
const animation=new Animation(r)
const legs=spheres(r)
// A separate fresh frame from the authored pose is the reference for
// command timing. Discard arm inertia and transition history for that frame.
const reference=rig(new Loom())
const ideal=new Animation(reference)
const impact:Partial<Record<Action,number>>={attack1:.42,attack2:.46,attack3:.56,q:.45,e:.55,r:.64}
const proxies=([
  [r.cranium,0,.058,0,.090,'head'],[r.cranium,0,.005,.063,.052,'head'],
  [r.chest,0,.035,.036,.117,'chest'],[r.chest,0,.136,.014,.112,'chest'],
  [r.spine,0,.07,.016,.105,'waist'],[r.pelvis,0,.033,.02,.126,'belt'],
  [r.right.thigh,-.017,-.11,.015,.079,'leg'],[r.left.thigh,.017,-.11,.015,.079,'leg']
] as [Joint,number,number,number,number,string][]).map(([joint,x,y,z,radius,name])=>({
  joint,p:V(x,y,z),center:V(),radius,name
}))
const hand=V(),elbow=V(),shoulder=V(),upper=V(),fore=V(),point=V()
const prior=r.sides.map(()=>({elbow:V(),upper:new Quaternion(),lower:new Quaternion(),body:new Quaternion()}))
const rotation=new Quaternion(),matrix=new Matrix4()
const degrees=180/Math.PI
const rnd=(n:number)=>+n.toFixed(4)
type Row={n:number,previous:string,action:Action,phase:number,speed:number,tick:number}
type Metric={values:number[],maximum:number,at?:Row&{part:string}}
const metrics:Record<string,Metric>={}
const sampleCount:Record<string,number>={}
let frames=0,steps=0,lastYaw=g.player.yaw,lastTime=0,previous='',phase=0
let legsFlagged=0,bootBelow=0,armsFlagged=0,overTwist=0,hitCount=0
let row:Row
function add(name:string,value:number,part=''){
  assert(Number.isFinite(value),name)
  const entry=metrics[name]??={values:[],maximum:-Infinity}
  entry.values.push(value)
  if(entry.maximum<value){entry.maximum=value;entry.at={...row,part}}
}
function summary({values,at}:Metric){
  const a=values.sort((a,b)=>a-b)
  const value=(pct:number)=>rnd(a[Math.floor(pct*(a.length-1))])
  return {count:a.length,minimum:value(0),median:value(.5),p95:value(.95),p99:value(.99),max:value(1),at}
}
function arms(){
  for(const t of proxies)t.center.copy(t.p).applyMatrix4(t.joint.matrixWorld)
  let depth=-Infinity,pair=''
  for(const [i,l] of r.sides.entries()){
    const last=prior[i]
    shoulder.setFromMatrixPosition(l.arm.matrixWorld)
    elbow.setFromMatrixPosition(l.forearm.matrixWorld)
    hand.setFromMatrixPosition(l.hand.matrixWorld)
    upper.copy(elbow).sub(shoulder)
    fore.copy(hand).sub(elbow)
    add('elbowFlexDeg',degrees*upper.angleTo(fore),l.forearm.name)
    rotation.setFromRotationMatrix(matrix.extractRotation(l.forearm.matrixWorld))
    if(frames>1){
      const twist=degrees*last.lower.angleTo(l.forearm.quaternion)
      add('elbowTravelMm',1000*last.elbow.distanceTo(elbow),l.forearm.name)
      add('upperArmLocalDeg',degrees*last.upper.angleTo(l.arm.quaternion),l.arm.name)
      add('forearmLocalDeg',twist,l.forearm.name)
      add('forearmBodyDeg',degrees*last.body.angleTo(rotation),l.forearm.name)
      if(twist>90)overTwist++
    }
    last.elbow.copy(elbow)
    last.upper.copy(l.arm.quaternion)
    last.lower.copy(l.forearm.quaternion)
    last.body.copy(rotation)
    for(const t of proxies){
      // The outer 75% of the upper arm starts clear of the shoulder joint.
      for(const segment of [0,1]){
        const start=segment?elbow:shoulder
        const axis=segment?fore:upper
        const weight=Math.min(1,Math.max(segment?0:.25,point.copy(t.center).sub(start).dot(axis)/axis.lengthSq()))
        const distance=point.copy(start).addScaledVector(axis,weight).distanceTo(t.center)
        const overlap=t.radius+(segment?.039:.037)-distance
        if(overlap>depth){
          depth=overlap
          pair=(segment?l.forearm:l.arm).name+'-'+t.name
        }
      }
    }
  }
  if(depth>.003)armsFlagged++
  add('armProxyOverlapMm',depth*1000,pair)
}
function footCheck(){
  for(const side of legs)for(const s of side)s.q.copy(s.p).applyMatrix4(baking[s.joint.index])
  let depth=-Infinity,pair=''
  for(const a of legs[0])for(const c of legs[1]){
    const overlap=a.radius+c.radius-a.q.distanceTo(c.q)
    if(overlap>depth){depth=overlap;pair=a.name+'-'+c.name}
  }
  if(depth>0)legsFlagged++
  add('legProxyOverlapMm',depth*1000,pair)
  const y=g.player.pos.y-floorAt(g.player.pos)
  if(!Number.isFinite(y))return
  const height=Math.min(sample(0,0,0),sample(1,0,0))+y
  if(height<-.001)bootBelow++
  add('bootPenetrationMm',-height*1000)
}
while(g.elapsed<720&&g.state!=='ending'&&g.state!=='dead'){
  pilot.advance();pilot.skip()
  const p=g.player,tick=Math.min(.25,Math.max(0,g.time-lastTime))
  if(g.events.some(e=>e.type==='respawn'))lastYaw=p.yaw
  const yaw=face(lastYaw,p.yaw,tick)
  const m:Motion={
    action:p.action,phase:p.phase,speed:p.speed,vy:p.vel.y,viewer:false,pose:0,
    airborne:p.flying||p.gliding,combat:g.combat,lookX:0,lookY:0,blade:p.equipped.blade,
    tier:p.equipped.blade==='wake'?0:p.equipped.blade==='dawn'?1:p.equipped.blade==='bell'?3:2,
    moveAngle:p.speed>.02?wrap(Math.atan2(p.vel.x,p.vel.z)-yaw):0,
    turn:tick>.0001?Math.max(-6,Math.min(6,wrap(yaw-lastYaw)/tick)):0
  }
  row={n:++frames,previous,action:p.action,phase:rnd(p.phase),speed:rnd(p.speed),tick:rnd(tick)}
  sampleCount[m.action]=(sampleCount[m.action]||0)+1
  if(previous!==p.action){steps++;phase=0}
  animation.update(tick,g.time,m)
  bake()
  add('headingChangeDeg',degrees*Math.abs(wrap(yaw-lastYaw)))
  arms();footCheck()
  const time=impact[p.action]
  if(time!==undefined&&phase<time&&m.phase>=time){
    hitCount++
    ideal.update(.32,g.time,m)
    reference.pelvis.updateMatrixWorld(true)
    add('rightWristErrorAtContactMm',1000*point.setFromMatrixPosition(r.right.hand.matrixWorld)
      .distanceTo(hand.setFromMatrixPosition(reference.right.hand.matrixWorld)))
    add('headingErrorAtContactDeg',degrees*Math.abs(wrap(p.yaw-yaw)))
  }
  previous=m.action;phase=m.phase;lastTime=g.time;lastYaw=yaw
}
const results=Object.fromEntries(Object.entries(metrics).map(([name,metric])=>[name,summary(metric)]))
console.log(JSON.stringify({
  order,rate,frames,state:g.state,actionStarts:steps,sampleCount,hitCount,
  verticesPerSole:feet[0].length,thresholdsMm:{boot:1,leg:0,arm:3},
  flagged:{bootBelow,legsFlagged,armsFlagged,forearmChangesOver90Degrees:overTwist},results
},null,2))
assert.equal(g.state,'ending')
if(process.argv.includes('--strict')){
  assert.equal(bootBelow,0)
  assert.equal(legsFlagged,0)
  assert.equal(armsFlagged,0)
  assert.equal(overTwist,0)
  assert(results.headingChangeDeg.max<degrees*20/rate+.001)
  assert(results.headingErrorAtContactDeg.max<.1)
  assert(results.rightWristErrorAtContactMm.max<30)
}
