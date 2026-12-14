/**
 * Joint-space clearance gauges, sampled after the IK pass.
 * A row of spheres approximates the heel, tread, cap, greave and knee.
 * Proxy overlap flags poses for visual inspection, it is not a triangle
 * intersection test. Ground clearance is measured separately in footwork.ts.
 * Run with npx tsx tests/visual/clearance.ts
 */
import {Loom} from '../../src/hero/bodyLoom.ts'
import {rig} from '../../src/hero/bodyRig.ts'
import {Animation} from '../../src/hero/motion.ts'
import type {Motion} from '../../src/hero/types.ts'
import {spheres} from './poseGauges.ts'
import {Skeleton} from 'three'
import assert from 'node:assert/strict'

const b=new Loom(), r=rig(b)
r.pelvis.updateWorldMatrix(true,true)
const skeleton=new Skeleton(b.bones)
const gauges=spheres(r)
const samples=120
const guard=process.argv.includes('--guard')
const speeds=guard?[.4,1.2,1.8,2.1,2.6,3,3.7,5.6,8.1]:[.4,1.2,1.8,2,2.3,2.6,3,3.3,3.7,4.5,5.6,6.9,8.1]
const angles=Array.from({length:120},(_,i)=>-180+3*i)
const names=['shoe','lowerLeg','kneeAndUpperLeg']
const mm=(v:number)=>Math.round(v*10000)/10
const readings=()=>names.map(area=>({
  area,min:Infinity,flagged:0,at:{speed:0,angle:0,frame:0,pair:''}
}))
const total=readings()
let affected=0
const data=speeds.map(speed=>{
  const perSpeed=readings(),anim=new Animation(r)
  const m:Motion={action:guard?'guard':speed<2.61?'walk':speed<6.701?'run':'sprint',phase:0,
    speed,vy:0,turn:0,viewer:false,pose:0,combat:true,tier:0,lookX:0,lookY:0}
  let flagged=0
  const lowest=[1,1,1], pair=['','','']
  for(const angle of angles){
    m.moveAngle=angle*Math.PI/180
    for(let f=0;f<samples;f++){
      m.phase=f/samples
      anim.update(1/samples,m.phase,m)
      r.pelvis.updateMatrixWorld(true)
      for(const side of gauges)for(const {q,p,m,joint} of side){
        m.multiplyMatrices(joint.matrixWorld,skeleton.boneInverses[joint.index])
        q.copy(p).applyMatrix4(m)
      }
      lowest.fill(Infinity)
      for(let i=0;i<gauges[0].length;i++){
        const a=gauges[0][i]
        for(let j=0;j<gauges[1].length;j++){
          const c=gauges[1][j]
          const d=a.q.distanceTo(c.q)-a.radius-c.radius
          const limb=Math.max(i,j), k=limb<9?0:limb<17?1:2
          if(d<lowest[k]){
            lowest[k]=d
            pair[k]=a.name+'-'+c.name
          }
        }
      }
      if(Math.min(...lowest)<0)flagged++
      for(let area=0;area<3;area++){
        const d=lowest[area]
        assert(Number.isFinite(d))
        for(const sample of [perSpeed[area],total[area]]){
          if(d<0)sample.flagged++
          if(d<sample.min){
            sample.min=d
            sample.at={speed,angle,frame:f,pair:pair[area]}
          }
        }
      }
    }
  }
  affected+=flagged
  return {speed,flagged,clearanceMm:perSpeed.map(x=>mm(x.min))}
})
const results={guard,method:'Spheres attached to the animated skeleton, constant gaits only',
  spheresPerLeg:gauges[0].length,velocityUnit:'m/s',angles:[angles[0],angles.at(-1)],
  incrementDegrees:3,samplesPerCycle:samples,cases:speeds.length*angles.length*samples,
  affected,minima:total.map(({min,...v})=>({...v,clearanceMm:mm(min)})),data}
console.log(JSON.stringify(results,null,2))
if(process.argv.includes('--strict'))assert.equal(affected,0)

