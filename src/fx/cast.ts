import { Vector3, type Group } from 'three'
import { light } from './batch'
import { mount, type Effigy, type Statue } from './forge'
import { sculpt } from './seraph'
import { blend, interrupt, pose } from './pose'
import { type Fields, smooth } from './fields'
import type { Quality } from '../level'
import type { Enemy, EnemyKind } from '../sim/types'

const pWard=new Vector3()
interface Actor {
  model:Effigy
  key:string
  kind:EnemyKind
  walk:number
  seen:boolean
  state:Enemy['state']
  held:ReturnType<typeof interrupt>
}

export class Cast {
  private readonly library=new Map<string,Statue>()
  private readonly actors=new Map<number,Actor>()
  // Reuse the full rig across waves and distance changes. Releasing the last
  // material per wave would also force a fresh shader compile on its return.
  private readonly waiting=new Map<string,Effigy[]>()
  private readonly p=new Vector3()
  private readonly q=new Vector3()
  private closed=false
  constructor(private parent:Group){}
  private template(key:string,kind:EnemyKind,detail:boolean) {
    let template=this.library.get(key)
    if(!template){
      template=sculpt(kind,detail)
      this.library.set(key,template)
    }
    return template
  }
  /** Sculpt both distance levels before entering the world. Yield between
   * models so text and loading animations can update. GPU buffers are only
   * allocated on first draw. The same cache works if a scene renders early. */
  async prepare(){
    for(const kind of ['warden','watcher','herald','boss'] as const){
      for(const detail of [false,true]){
        await new Promise<void>(resolve=>setTimeout(resolve,0))
        if(this.closed)return
        const key=kind+(detail?'':'-far')
        if(this.library.has(key))continue
        const template=this.template(key,kind,detail)
        this.waiting.set(key,[mount(template)])
      }
    }
  }
  private retire(actor:Actor){
    const model=actor.model
    model.mesh.removeFromParent()
    let pool=this.waiting.get(actor.key)
    if(!pool)this.waiting.set(actor.key,pool=[])
    if(pool.length<3)pool.push(model)
    else model.dispose()
  }
  private figure(e:Enemy, detail:boolean){
    let a=this.actors.get(e.id)
    const key=e.kind+(detail?'':'-far')
    if(a?.key!==key) {
      const same=a?.kind===e.kind?a:undefined
      const walk=same?.walk??0
      if(a)this.retire(a)
      const model=this.waiting.get(key)?.pop()??mount(this.template(key,e.kind,detail))
      model.mesh.name=e.name
      this.parent.add(model.mesh)
      a={model,walk,key,kind:e.kind,seen:true,state:e.state,held:same?.held}
      this.actors.set(e.id,a)
    }
    return a
  }
  draw(enemies:readonly Enemy[],fx:Fields,camera:Vector3,t:number,dt:number,quality:Quality){
    for(const a of this.actors.values())a.seen=false
    const {ink}=fx
    for(const e of enemies){
      if(e.state==='death'&&e.phase>=1)continue
      const boss=e.kind==='boss', herald=e.kind==='herald', bird=e.kind==='watcher'
      const dist=camera.distanceToSquared(e.pos)
      const prior=this.actors.get(e.id)
      if(prior&&prior.state!==e.state){
        prior.held=interrupt(prior.model,e)
        prior.state=e.state
      }
      const boundary=(boss?37:21)+(prior?.key===e.kind?3:0)
      const detail=dist<boundary*boundary&&(quality!=='low'||(boss&&dist<168))
      const a=this.figure(e,detail)
      const {mesh,bones}=a.model
      a.seen=true
      a.walk+=((e.state==='chase'?1:0)-a.walk)*(1-Math.exp(-dt*10))
      mesh.position.copy(e.pos);mesh.rotation.y=e.yaw
      mesh.castShadow=quality!=='low'&&(e.state!=='death'||e.phase<.34)
      mesh.receiveShadow=quality!=='low'
      pose(a.model,e,t,a.walk)
      if(a.held&&!blend(a.model,e,a.held))a.held=undefined
      mesh.updateMatrixWorld(true)
      const size=boss?1:bird?.32:herald?.356:.296
      const fade=e.state==='death'?1-smooth(e.phase*1.4):1
      const h=herald||e.stage===2?light.rose:light.violet
      const q=this.q.copy(e.pos);q.y+=.057
      ink.shadow(q,5.23*size,.36*fade)
      ink.shadow(q,2.41*size,.42*fade)
      if(e.barrier && e.barrier>0) {
        const b=e.barrier
        ink.seal(q,1.61*e.radius,light.violet,.48+b*.19,t*.45)
        ink.wave(q,1.65*e.radius,light.lilac,.86,.059)
        pWard.copy(e.pos);pWard.y+=e.height*.876
        ink.ward(pWard,e.height*1.105,light.violet,.59+.22*b,e.yaw+.14*Math.sin(t*1.33),t*.467)
        const y=e.height*.71
        for(let j=0;j<2;j++){
          const a=t*(j?1.49:-1.213)+j*3.34
          fx.arc(e.pos,0,e.radius*(j?1.35:1.47),y*(j?.893:1.23),
            j?.34:-.42,a,a+4.82,boss?.178:.083,light.violet,.632+.293*b,t*.63,0,.32)
        }
        fx.whirl(q,t*.53,16,e.radius*1.72,e.height*1.49,.102,light.lilac,.53+b*.33,-1,.55)
      }
      if(e.state==='spawn'){
        const u=e.phase
        const r=e.radius*1.96
        ink.seal(q,r*(.73+.27*u),h,Math.sin(u*Math.PI)*.87,t*.55)
        ink.wave(q,r*(1.38-u),light.lilac,.79*(1-u),.045)
        ink.pillar(q,r*.7,e.height*2,h,.41*(1-u))
        fx.whirl(q,t*.69,17,r*.73,e.height*1.6,.12,h,1-u)
      }
      const p=bird?this.p.set(0,-.071,.488):this.p.set(0,1.362*size,1.197*size)
      p.applyMatrix4(bones.chest.matrixWorld)
      const power=e.state==='windup'?smooth(e.phase):e.state==='awaken'?1:0
      ink.glow(p,(1.41+power*.81)*size,h,(.32+.24*power)*fade,.041)
      ink.spark(p,(.74+power*.29)*size,light.lilac,(.64+.27*power)*fade,t*.18,.74,19)
      if(power>.025) {
        ink.glow(p,.58*size,light.fire,.71*power,.32)
        fx.whirl(q,t*.61,14,e.radius*1.65,e.height*1.12,.103,light.rose,power*.87,1,.43)
      }else if(boss&&e.hp>0){
        fx.whirl(q,t*.374,22,3.86,6.8,.184,h,.77,1,.54)
      }
    }
    for(const [k,a] of this.actors) {
      if(!a.seen){this.retire(a);this.actors.delete(k)}
    }
  }
  clear(){
    for(const a of this.actors.values())this.retire(a)
    this.actors.clear()
  }
  dispose(){
    this.closed=true
    this.clear()
    for(const pool of this.waiting.values())for(const model of pool)model.dispose()
    this.waiting.clear()
    for(const m of this.library.values())m.geometry.dispose()
    this.library.clear()
  }
}
