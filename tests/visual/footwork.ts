/**
 * Ground truth is a horizontal plane at y=0. Evaluate the original boot
 * pattern on its 59-joint rig, with the same stride and IK as the app.
 * These are fixed timestep pose samples, never a rendering benchmark.
 * npx tsx tests/visual/footwork.ts
 */
import {bootRig} from './poseGauges.ts'
import {gaitSpeed,strideLength,sideWalk} from '../../src/stride.ts'
import {Animation} from '../../src/hero/motion.ts'
import type {Action,Motion} from '../../src/hero/types.ts'
import assert from 'node:assert/strict'
const dt=1/120
const frameCount=360
const {b,r,sample,bake,feet}=bootRig()
const data={
  secondsPerStep:dt, secondsPerGait:dt*frameCount, joints:b.bones.length,
  candidatesPerFoot:0, contactMaxMm:8, units:'millimetres, metres per second, degrees, seconds'
}
data.candidatesPerFoot=feet[0].length
function animate(anim:Animation,m:Motion,time:number){
  anim.update(dt,time,m)
  bake()
}
const base:Motion={action:'idle',phase:0,speed:0,vy:0,turn:0,viewer:false,pose:0,combat:false,tier:0,lookX:0,lookY:0}
const round=(x:number)=>+x.toFixed(4)
const mm=(x:number)=>round(x*1000)
const stats=(list:number[])=>{
  assert(list.length>0)
  const s=list.slice().sort((a,b)=>a-b)
  return {n:s.length,min:mm(s[0]),p50:mm(s[Math.floor(s.length*.5)]),p95:mm(s[Math.floor(s.length*.95)]),max:mm(s.at(-1)!)}
}
function gait(action:Action,speed:number,degrees:number){
  const anim=new Animation(r)
  const moveAngle=degrees*Math.PI/180
  const pattern=gaitSpeed(speed,action==='guard')
  const stride=strideLength(pattern,sideWalk(pattern,Math.abs(Math.sin(moveAngle))))
  const m={...base,action,speed,moveAngle}
  const minimum:number[]=[], ground:number[]=[], motion:number[]=[]
  let travel=0, planted=0, airSamples=0, worstGap=0
  for(let i=0;i<=frameCount;i++){
    const t=i*dt, distance=speed*t
    m.phase=distance/stride%1
    animate(anim,m,t)
    let floor=Infinity
    for(let side=0;side<2;side++){
      const low=sample(side,Math.sin(moveAngle)*distance,Math.cos(moveAngle)*distance)
      if(!i)continue
      floor=Math.min(floor,low)
      minimum.push(low)
      if(low>.008)continue
      ground.push(low)
      // Horizontal displacement of one and the same vertex, in both
      // samples within 8 mm of the floor. Average by frame, then by stance.
      let n=0,sum=0
      for(const {now:a,prev:c} of feet[side]){
        if(a.y>.008||c.y>.008)continue
        sum+=Math.hypot(a.x-c.x,a.z-c.z)
        n++
      }
      if(n){
        motion.push(sum/n)
        travel+=sum/n
        planted+=speed*dt
      }
    }
    if(i){
      if(floor>.008)airSamples++
      worstGap=Math.max(worstGap,floor)
    }
  }
  return {action,speed,stride,angle:degrees,samples:minimum.length,airSamples,worstGapMm:mm(worstGap),
    low:stats(minimum),onGround:stats(ground),driftPerStep:stats(motion),driftAsPercentOfTravel:round(100*travel/planted)}
}
function pose(action:Action,display=-1){
  const anim=new Animation(r)
  const m={...base,action,viewer:display>=0,pose:Math.max(display,0)}
  const heights:number[]=[]
  for(let i=0;i<=120;i++){
    m.phase=i/120
    animate(anim,m,i*dt)
    heights.push(sample(0,0,0),sample(1,0,0))
  }
  return {action,display,low:stats(heights)}
}
const strides:[Action,number][]=[['walk',1.8],['run',5.6],['sprint',8.1],['guard',2.1]]
const actions:Action[]=['idle','land','dodge','attack1','attack2','attack3','guard','q','e','r','hit','death','victory']
const result={...data,gaits:strides.flatMap(args=>[0,30,45,90,120,135,150,180,-45,-90,-135].map(n=>gait(...args,n))),
  poses:[...actions.map(a=>pose(a)),...[0,1,2,3].map(n=>pose('idle',n))]}
console.log(JSON.stringify(result,null,2))
if(process.argv.includes('--strict')){
  for(const p of [...result.gaits,...result.poses])assert(p.low.min>=-.2,p.action)
  for(const g of result.gaits){
    assert(g.driftAsPercentOfTravel<5,g.action+' drift at '+g.angle)
    if(g.action==='walk'||g.action==='guard')assert.equal(g.airSamples,0,'support at '+g.angle)
  }
}

