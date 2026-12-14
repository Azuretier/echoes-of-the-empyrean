import { Vector3 } from 'three'
import { Pose, pose } from '../hero/motionPoses'
import type { Motion } from '../hero/types'
import type { Player } from '../sim/types'
import { at, coin, sat, smooth, type Fields } from './fields'
import { light } from './batch'

type Cut='attack1'|'attack2'|'attack3'|'q'
const STEPS=96
const curves=new Map<Cut,Float32Array>()
const {sin,min,max,floor,PI}=Math
const tip=new Vector3(), inside=new Vector3(), outside=new Vector3()
const innerLast=new Vector3(),outerLast=new Vector3()
const mote=new Vector3(),tail=new Vector3()

// Bake the same wrist keys as the rig, before IK. The trail remains smooth
// at low frame rates and a stopped clock preserves the exact arc in photos.
function curve(action:Cut){
  let keys=curves.get(action)
  if(keys) return keys
  keys=new Float32Array((STEPS+1)*6)
  const p=new Pose()
  const m:Motion={action,phase:0,speed:0,vy:0,turn:0,viewer:false,pose:0,combat:true,tier:0,lookX:0,lookY:0}
  for(let k=0;k<=STEPS;k++){
    m.phase=k/STEPS
    pose(p,k/STEPS,m)
    const wrist=p.right.hand,axis=p.prop
    keys[k*6]=wrist.x;keys[k*6+1]=wrist.y-.023;keys[k*6+2]=wrist.z
    keys[k*6+3]=axis.x;keys[k*6+4]=axis.y;keys[k*6+5]=axis.z
  }
  curves.set(action,keys)
  return keys
}

function sample(result:Vector3,p:Player,key:Float32Array,t:number,length:number,offset:number){
  const k=t*STEPS
  const base=min(STEPS-1,max(0,floor(k))),i=base*6
  const b=sat(k-base),a=1-b
  const x=key[i]*a+key[i+6]*b+length*(key[i+3]*a+key[i+9]*b)
  const y=key[i+1]*a+key[i+7]*b+length*(key[i+4]*a+key[i+10]*b)
  const z=key[i+2]*a+key[i+8]*b+length*(key[i+5]*a+key[i+11]*b)
  return at(result,p.pos,p.yaw,x,max(.067,y+offset),z)
}

export function swing(f:Fields,p:Player,cut:Cut){
  const {ink}=f
  const u=p.phase
  const third=cut==='attack3',q=cut==='q',b=cut==='attack2'
  const point=third?.56:q?.45:b?.46:.42
  const start=point-(third?.159:.237),end=point+(third?.137:.232)
  const last=max(start,u-(third?.264:.372)),front=min(end,u+.02)
  if(last>=front) return
  const opacity=smooth((u-start)*7.36)*(1-smooth((u-point-.09)*3.041))
  if(opacity<.012)return
  const key=curve(cut), hue=third?light.gold:q?light.frost:light.ice
  const n=max(8,Math.ceil((front-last)*77))
  for(let layer=0;layer<3;layer++){
    const width=layer===0?(third?1.181:1.119):layer===1?.243:.109
    const distance=layer===0?1.025:layer===1?1.286:.748
    const off=layer===0?0:layer===1?.042:-.038
    const a=opacity*(layer===0?1:.83)
    for(let j=0;j<=n;j++){
      const ratio=j/n,t=last+(front-last)*ratio
      const breadth=width*(.34+.66*sin(PI*ratio)**.644)
      sample(inside,p,key,t,distance-.64*breadth,off)
      sample(outside,p,key,t,distance+.36*breadth,off)
      if(j){
        ink.segment(innerLast,inside,outside,outerLast,(j-1)/n,ratio,
          layer===0?hue:layer===1?light.frost:light.honey,a,.32,u*4.68)
      }
      innerLast.copy(inside);outerLast.copy(outside)
    }
  }
  // Narrow screen-facing accents preserve a crescent even when it is seen
  // almost edge-on. Both follow the original three-dimensional choreography.
  for(let j=0;j<6;j++){
    const t0=last+(front-last)*(j/6),t1=last+(front-last)*((j+1)/6)
    sample(mote,p,key,t0,1.051,.007)
    sample(tail,p,key,t1,1.051,.007)
    ink.trace(mote,tail,.115,hue,opacity*.78)
    ink.glow(mote,.232,hue,opacity*.521,.16)
  }
  sample(tip,p,key,front,1.052,0)
  f.flare(tip,third?.493:.397,third?light.honey:light.frost,opacity*.851,u*1.34)
  const nSparks=Math.ceil(23*f.density)
  for(let j=0;j<nSparks;j++){
    const t=last+(front-last)*coin(j+.47)
    const radius=.375+coin(j+.285)
    const delay=(front-t)*.69
    const lift=(coin(j+.08)-.41)*delay*1.88
    sample(mote,p,key,t,radius,lift)
    sample(tail,p,key,t,radius-.205,lift*.58)
    const h=j%3===0?light.honey:hue
    if(j%2)ink.trace(tail,mote,.041,h,opacity*.81)
    ink.spark(mote,.054+coin(j+2.587)*.109,h,opacity,2*t,.718,3)
  }
}
