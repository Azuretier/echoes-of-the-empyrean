import * as T from 'three'
import { ISLANDS,type Quality } from '../level'
import { Orrery } from './orrery'
import { Horizon } from './city'
import { Air } from './air'
import { CloudRays } from './flight'
import { GroundLight } from './patina'
import { Studio } from './sculpt'
import { Palette } from './surfaces'
import { terraces,brokenBridge } from './islands'
import { distantIsland, distantOrrery, shelf } from './district'
import { arcade } from './arcade'
import { orchard } from './orchard'

export class Aerie {
  private readonly root = new T.Group()
  private readonly wheels:Orrery[]=[]
  private paint!:Palette
  private ground!:GroundLight
  private air!:Air
  private fauna!:CloudRays
  private horizon!:Horizon
  private disposed=false
  private assembled=false
  private readonly districts:{p:T.Vector3,basic:T.Group,trim:T.Group,far:T.Group,coast:T.Group,simple:T.Group,floor:T.Group}[]=[]
  readonly ready:Promise<void>
  constructor(parent:T.Group,progressive=false){
    this.ready=this.build(parent,progressive)
  }
  /** Yield between districts while another scene is active. Until the last
   * upload has been scheduled, the assembling scene stays off the graph. */
  private async build(parent:T.Group,progressive:boolean){
    const giveTime=()=>new Promise<void>(done=>setTimeout(done,0))
    if(progressive)await giveTime()
    if(this.disposed)return
    for(const _step of this.parts()){
      if(progressive)await giveTime()
      if(this.disposed)return
    }
    if(progressive){
      await this.paint.ready
      if(this.disposed)return
    }
    parent.add(this.root)
    this.assembled=true
    if(!progressive)await this.paint.ready
  }
  sampleMask(enabled:boolean){
    this.paint?.sampleMask(enabled)
  }
  private *parts(){
    this.paint=new Palette()
    yield
    this.ground=new GroundLight()
    this.paint.maps.push(this.ground.mask)
    yield
    this.air=new Air(this.root,(this.paint.material.fall as T.MeshBasicMaterial).map!)
    this.fauna=new CloudRays(this.root)
    for(const k of ['paver','soil','dial'] as const){
      this.ground.paint(this.paint.material[k] as T.MeshStandardMaterial|T.MeshLambertMaterial,k==='soil')
    }
    this.horizon=new Horizon(this.root,this.paint)
    yield* this.horizon.parts()
    for(let i=0;i<ISLANDS.length;i++){
      const {x,y,z,name}=ISLANDS[i]
      const anchor=new T.Group(),basic=new T.Group(),trim=new T.Group(),far=new T.Group()
      const coast=new T.Group(),simple=new T.Group(),floor=new T.Group()
      anchor.name=name
      anchor.position.set(x,y,z)
      anchor.add(basic,trim,far,coast,simple,floor);this.root.add(anchor)
      this.districts.push({p:anchor.position,basic,trim,far,coast,simple,floor})
      if(i===4||i===5){
        const orrery=new Orrery(basic,this.paint,i===5)
        orrery.root.position.set(0,i===5?12.5:12.7,i===5?-20:-8)
        this.wheels.push(orrery)
      }
      const base=new Studio(),fine=new Studio()
      terraces(i,base,fine)
      yield
      arcade(i,base,fine)
      yield
      orchard(i,base,fine)
      yield
      if(!i){
        const support=new T.Group()
        support.position.z=-z
        anchor.add(support)
        const broad=new Studio(),gems=new Studio()
        brokenBridge(broad,gems)
        broad.mount(support,this.paint)
        gems.mount(support,this.paint)
        this.ground.bind(support,-1)
      }
      const proxy=new Studio()
      distantIsland(i,proxy)
      if(i>=4)distantOrrery(i,proxy)
      proxy.mount(far,this.paint,false)
      far.visible=false
      const shelfLod=new Studio(true)
      shelf(i,shelfLod)
      shelfLod.mount(simple,this.paint,false)
      simple.visible=false
      yield
      base.mount(basic,this.paint)
      this.ground.bind(basic,i)
      fine.mount(trim,this.paint)
      // Keep the shelf, surface and water continuous through the LOD boundary.
      for(const part of basic.children.slice()){
        if(['paver','soil','dial'].includes(part.name))floor.add(part)
        else if(['basalt','fall','water','far'].includes(part.name))coast.add(part)
      }
      yield
    }
  }
  update(_dt:number,time:number,camera:T.PerspectiveCamera,quality:Quality,cleared:boolean,stones:number){
    if(!this.assembled)return
    this.paint.clock.value=time
    this.ground.strength.value=quality==='low'?.93:.19
    this.air.update(time,quality,cleared)
    this.fauna.update(time,quality)
    this.horizon.update(camera,quality)
    for(const ring of this.wheels)ring.update(time,cleared,stones)
    this.districts.forEach(({p,trim,basic,far,coast,simple,floor},i)=>{
      const d=camera.position.distanceTo(p)-ISLANDS[i].r
      trim.visible=d<(quality==='high'?35:quality==='medium'?24:10)
      basic.visible=d<(quality==='high'?68:quality==='medium'?49:23)
      far.visible=!basic.visible
      coast.visible=d<(quality==='high'?171:quality==='medium'?104:47)
      simple.visible=!coast.visible
      floor.visible=camera.position.y+.05>=p.y
    })
  }
  dispose(){
    if(this.disposed)return
    this.disposed=true
    this.assembled=false
    this.root.removeFromParent()
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    this.air?.dispose()
    this.fauna?.dispose()
    this.paint?.dispose()
    this.root.clear()
    this.wheels.length=this.districts.length=0
    this.horizon?.clear()
  }
}
