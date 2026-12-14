import * as T from 'three'
import {dress} from './bodyMesh'
import {skinResponse} from './skinResponse'
import {rig} from './bodyRig'
import {materials,disposeMaterials} from './clothMaterials'
import {Loom,type Topology} from './bodyLoom'
import {Aura} from './regaliaAura'
import {Animation} from './motion'
import type {Look,Motion} from './types'

// In Three r180, shadow and colour passes can stamp the skeleton with
// consecutive frame numbers. A frame that drops shadows could otherwise
// skip the fresh bone palette once. Publish it after world matrices settle.
class CharacterRoot extends T.Group {
  rig?:T.Skeleton
  override updateMatrixWorld(force?:boolean){
    super.updateMatrixWorld(force)
    this.rig?.update()
  }
}

export class Body {
  readonly root=new CharacterRoot()
  readonly head:T.Group
  readonly shoulders:T.Group
  private readonly rig
  private readonly palette=materials()
  private readonly skeleton:T.Skeleton
  private readonly topology:Topology[]=[]
  private close=true
  private readonly anim:Animation
  private readonly aura:Aura
  private readonly prop=new T.Group()
  private readonly plumes=new T.Group()
  constructor(look:Look) {
    const b=new Loom(),r=rig(b)
    this.rig=r
    this.head=r.head
    this.shoulders=r.shoulders
    this.root.add(r.pelvis,this.prop,this.plumes)
    r.pelvis.updateWorldMatrix(true,true)
    this.skeleton=new T.Skeleton(b.bones)
    this.root.rig=this.skeleton
    this.topology=dress([this.root,this.prop,this.plumes],this.palette,this.skeleton)
    this.aura=new Aura(this.palette,this.prop)
    this.prop.visible=this.plumes.visible=false
    this.anim=new Animation(r)
    this.setLook(look)
  }
  get throat(){return this.palette.skin as T.MeshPhysicalMaterial}
  setDetail(close:boolean){
    if(this.close===close)return
    this.close=close
    for(const {mesh,near,far} of this.topology)mesh.geometry=close?near:far
  }
  setLook(look:Look) {
    const cloth=this.palette.cloth as T.MeshStandardMaterial
    const skin=this.throat
    cloth.color.set(look.cloth)
    cloth.color.r*=1.19
    cloth.color.g*=1.08
    cloth.color.b*=.94
    skin.color.set(look.skin)
    skinResponse(skin,skin.color,true)
    skin.color.r*=.792
    skin.color.g*=.814
    skin.color.b*=.805
  }
  update(dt:number,time:number,motion:Motion){
    this.anim.update(dt,time,motion)
    this.aura.update(motion,time,this.rig.bloom)
    this.prop.visible=this.anim.propScale>.026
    this.plumes.visible=this.anim.wingScale>.042
  }
  dispose(){
    for(const {near,far} of this.topology){near.dispose();far.dispose()}
    this.root.rig=undefined
    this.skeleton.dispose()
    this.aura.dispose()
    disposeMaterials(this.palette)
    this.root.removeFromParent()
  }
}
