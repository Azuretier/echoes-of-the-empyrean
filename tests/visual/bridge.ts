// Screen-space separation of two fixed probes in the first jump, measured
// through the real camera. Does not assume either point is a visible pixel.
import {Vector3} from 'three'
import {Game} from '../../src/sim/index.ts'
import {Director} from '../../src/render/director.ts'
import {replay} from '../quest/shotplan.mjs'
import {createHash} from 'node:crypto'
class Route extends Game {override save(){return false}}
const round=(x:number)=>+x.toFixed(5)
function test(hz:number){
  const dt=1/hz,g=new Route(),d=new Director()
  g.restart()
  d.resize(16/9)
  d.reset(g.player.pos,g.player.yaw,true)
  const pilot=replay(g,d,{dt,route:[2,3,4]})
  const y=(p:Vector3)=>.5-.5*p.project(d.camera).y
  const v=new Vector3(),hash=createHash('sha256')
  let minHead=1,maxFoot=0,minGroundHead=1,seen=0,total=0,firstZ:number|null=null,lastZ:number|null=null
  let previous=0,peakRate=0,maxSeparation=-1,maxTilt=0,maxPhotoError=0
  const frames=[]
  let jumped=false,crossed=false
  while(pilot.n<6*hz){
    pilot.advance();pilot.skip()
    const p=g.player,z=p.pos.z
    const pitch=Math.asin(d.camera.getWorldDirection(v).y)
    const head=y(v.copy(p.pos).setY(p.pos.y+1.83)),feet=y(v.copy(p.pos))
    const near=y(v.set(1.7,0,-12)),far=y(v.set(1.7,0,-14.6)),drop=y(v.set(1.7,-.79,-14.6))
    hash.update(JSON.stringify([p.pos.toArray(),p.yaw,p.action,p.grounded,d.pitch,d.yaw,g.state]))
    if(z<3&&z>-20){
      maxTilt=Math.max(maxTilt,d.pitch-pitch)
      minHead=Math.min(minHead,head)
      maxFoot=Math.max(maxFoot,feet)
      peakRate=Math.max(peakRate,Math.abs((pitch-previous)*hz))
      if(p.grounded)minGroundHead=Math.min(minGroundHead,head)
      if(p.grounded&&z<-3&&z>-12){
        total++
        if(near>drop&&near<.91){
          if(firstZ===null)firstZ=round(z)
          lastZ=round(z)
          seen++
        }
        maxSeparation=Math.max(maxSeparation,near-drop)
        d.freezePhoto()
        maxPhotoError=Math.max(maxPhotoError,Math.abs(pitch-d.photo.pitch))
      }
      if(!p.grounded&&z<-10)jumped=true
      if(p.grounded&&z<-14.60)crossed=true
    }
    previous=pitch
    if(hz===24&&[63,77,88,101,113].includes(pilot.n)){
      frames.push({n:pilot.n,z:round(z),pitch:round(pitch),head:round(head),foot:round(feet),
        span:round(near-far),gap:round(near-drop)})
    }
  }
  if(!jumped||!crossed||minHead<.12||maxFoot>.86||!total)throw Error('bridge framing')
  return {hz,seen,total,firstZ,lastZ,visibleSeconds:round(seen/hz),maxSeparation:round(maxSeparation),
    minHead:round(minHead),maxFoot:round(maxFoot),minGroundHead:round(minGroundHead),
    maxTiltDegrees:round(maxTilt*180/Math.PI),peakDegreesPerSecond:round(peakRate*180/Math.PI),
    maxPhotoError:round(maxPhotoError),jumped,crossed,poseAndInput:hash.digest('hex'),frames}
}
console.log(JSON.stringify([24,60,120].map(test),null,2))
