/** Horizontal boot datum and geometry proxies for rig tests only. */
import {Loom,V,type Joint} from '../../src/hero/bodyLoom.ts'
import {rig,type Rig} from '../../src/hero/bodyRig.ts'
import {boots} from '../../src/hero/armorBoots.ts'
import {Matrix4,Skeleton} from 'three'
import assert from 'node:assert/strict'

export function spheres(r:Rig){
  return r.sides.map(({s,foot,shin,thigh,toe})=>{
    const dot=(joint:Joint,y:number,z:number,radius:number,name:string)=>({
      p:V((.106-.006*y/.54)*s,y,z),q:V(),m:new Matrix4(),joint,radius,name
    })
    return [
      dot(foot,.055,-.028,.034,'heel'),dot(foot,.024,-.032,.023,'heel'),
      dot(foot,.06,.015,.04,'foot'),dot(foot,.037,.056,.041,'arch'),
      dot(foot,.030,.092,.044,'instep'),dot(toe,.026,.119,.045,'toe'),
      dot(toe,.023,.149,.036,'toe'),dot(toe,.021,.165,.024,'toe'),
      dot(foot,.097,-.006,.046,'ankle'),dot(shin,.144,-.008,.045,'ankle'),
      dot(shin,.185,-.006,.044,'ankle'),dot(shin,.24,-.006,.049,'shin'),
      dot(shin,.3,-.006,.056,'shin'),dot(shin,.35,-.006,.062,'calf'),
      dot(shin,.395,.003,.064,'calf'),dot(shin,.445,.009,.060,'calf'),
      dot(shin,.49,.018,.066,'greave'),dot(shin,.534,.026,.070,'knee'),
      dot(thigh,.58,.023,.066,'knee'),dot(thigh,.625,.025,.064,'thigh'),
      dot(thigh,.668,.02,.073,'thigh'),dot(thigh,.72,.022,.08,'thigh')
    ]
  })
}

export function bootRig(){
  const b=new Loom(),r=rig(b)
  for(const l of r.sides)boots(b,l)
  r.pelvis.updateWorldMatrix(true,true)
  const skeleton=new Skeleton(b.bones)
  const baking=b.bones.map(()=>new Matrix4())

  // Sole, tread, heel and piping from the same boot pattern. Use rest positions
  // before mesh compression. Store the four weights of each vertex.
  function shoe(side:number){
    const verts=[]
    for(const bolt of b.bolts.values())for(let i=0;i<bolt.p.length/3;i++){
      const p=V().fromArray(bolt.p,3*i)
      if(p.x*side<=0 || p.y>.045)continue
      const weights=bolt.bw.slice(4*i,4*i+4)
        .map((w,j)=>({w,m:baking[bolt.bi[4*i+j]]})).filter(q=>q.w>0)
      verts.push({p,weights,now:V(),prev:V()})
    }
    return verts
  }
  const feet=r.sides.map(l=>shoe(l.s))
  assert(feet[0].length===feet[1].length&&feet[0].length>100)

  const vec=V()
  function sample(side:number,x:number,z:number){
    let low=Infinity
    const vertices=feet[side]
    for(const q of vertices){
      q.prev.copy(q.now)
      q.now.set(x,0,z)
      for(const {w,m} of q.weights){
        q.now.addScaledVector(vec.copy(q.p).applyMatrix4(m),w)
      }
      low=Math.min(low,q.now.y)
    }
    assert(Number.isFinite(low))
    return low
  }
  function bake(){
    r.pelvis.updateMatrixWorld(true)
    b.bones.forEach((j,i)=>{
      assert(j.matrixWorld.elements.every(Number.isFinite),j.name)
      baking[i].multiplyMatrices(j.matrixWorld,skeleton.boneInverses[i])
    })
  }
  return {b,r,baking,feet,sample,bake}
}
