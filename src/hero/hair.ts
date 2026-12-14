import * as T from 'three'
import type { Look,Motion } from './types'
import { clamp, Groom } from './locks/fibres'
import { crown } from './locks/crown'
import { frame } from './locks/bangs'
import { braid, train } from './locks/train'
import { ornaments, combMaterials } from './locks/comb'
import { hairMaterials, silkUniforms } from './locks/silk'

/** A chain of damped angles for the nape, mid-length and free ends. */
class Swing {
  x=0; y=0; dx=0; dy=0
  constructor(readonly rate:number, readonly damp:number){}
  to(x:number,y:number,dt:number) {
    const k=this.rate*this.rate
    const d=1/(1+this.rate*this.damp*dt)
    this.dx=(this.dx+k*(x-this.x)*dt)*d
    this.dy=(this.dy+k*(y-this.y)*dt)*d
    this.x+=this.dx*dt
    this.y+=this.dy*dt
  }
}

type Layer = {mesh:T.Mesh,near:T.BufferGeometry,far:T.BufferGeometry}

export class Hair {
  readonly root=new T.Group()
  private style=-1
  private close=true
  private levels:Layer[]=[]
  // The fitting room can revisit any style without generating it twice.
  private styles=new Map<number,Layer[]>()
  private links=silkUniforms()
  private materials={...hairMaterials(this.links),...combMaterials()}
  private shoulderOffset=new T.Matrix4().makeTranslation(0,.220,.012)
  private relative=new T.Quaternion()
  private previous=new T.Quaternion()
  private change=new T.Quaternion()
  private cold=true
  private a=new Swing(16,1.68)
  private b=new Swing(13,1.54)
  private c=new Swing(11,1.33)

  constructor(private head:T.Group,private shoulders:T.Group,look:Look){
    this.root.name='Lucia • moonlit silk'
    this.head.add(this.root)
    this.setLook(look)
  }

  private clear(){
    for(const layers of this.styles.values()) for(const {near,far} of layers){
      near.dispose()
      if(near!==far) far.dispose()
    }
    this.styles.clear()
    this.levels=[]
    this.root.clear()
  }

  private attach(mesh:T.Mesh,indices?:number[]){
    const near=mesh.geometry
    let far=near
    if(indices){
      far=new T.BufferGeometry()
      for(const name in near.attributes) far.setAttribute(name,near.attributes[name])
      far.setIndex(indices)
      far.boundingSphere=near.boundingSphere
      if(!this.close) mesh.geometry=far
    }
    this.levels.push({mesh,near,far})
    this.root.add(mesh)
  }

  /** Keep the full coiffure in portraits, photo mode and close gameplay. */
  setDetail(close:boolean){
    if(this.close===close) return
    this.close=close
    for(const {mesh,near,far} of this.levels) mesh.geometry=close?near:far
  }

  sampleMask(enabled:boolean){
    const mat=this.materials.core
    if(mat.alphaToCoverage===enabled)return
    mat.alphaToCoverage=enabled
    mat.needsUpdate=true
  }

  setLook(look:Look){
    const { core,fine,shadow }=this.materials
    core.color.set(look.hair)
    fine.color.copy(core.color)
    const style=look.hairStyle===1||look.hairStyle===2?look.hairStyle:0
    if(style===this.style) return
    this.style=style
    this.root.clear()
    const cached=this.styles.get(style)
    if(cached){
      this.levels=cached
      for(const {mesh,near,far} of cached){
        mesh.geometry=this.close?near:far
        this.root.add(mesh)
      }
      return
    }
    this.levels=[]
    this.styles.set(style,this.levels)
    const g=new Groom(11530924+style)
    for(const side of [-1,1]){
      crown(g,side,style)
      frame(g,side,style)
      if(style===2) braid(g,side)
    }
    train(g,style)
    const hair=new T.Mesh(g.opaque.pack(),core)
    hair.name='Lucia • combed strands'
    hair.castShadow=hair.receiveShadow=true
    hair.customDepthMaterial=shadow
    const filaments=new T.Mesh(g.wisps.pack(),fine)
    filaments.name='Lucia • flyaways'
    filaments.receiveShadow=true
    const jewels=ornaments(style)
    const gold=new T.Mesh(jewels.gold,this.materials.gold)
    const gems=new T.Mesh(jewels.gems,this.materials.gems)
    gold.name='Lucia • wing combs'
    gems.name='Lucia • diadem'
    this.attach(hair,g.opaque.far)
    this.attach(filaments,g.wisps.far)
    this.attach(gold,jewels.far)
    this.attach(gems)
  }

  update(dt:number,time:number,motion:Motion) {
    const u=this.links
    this.head.updateWorldMatrix(true,false)
    this.shoulders.updateWorldMatrix(true,false)
    const m=u.chestFromHead.value.copy(this.head.matrixWorld).invert()
      .multiply(this.shoulders.matrixWorld).multiply(this.shoulderOffset)
    // Relative head motion filters out camera and whole-body rotation.
    this.relative.setFromRotationMatrix(m).normalize()
    if(this.cold) this.previous.copy(this.relative)
    this.cold=false
    this.change.copy(this.previous).invert().multiply(this.relative)
    this.previous.copy(this.relative)
    const rate=2/Math.max(.01,dt)
    const yaw=T.MathUtils.clamp(this.change.y*rate,-4,4)
    const nod=T.MathUtils.clamp(this.change.x*rate,-4,4)
    const flying=motion.action==='flight'||motion.action==='glide'
    const sweep=flying?.695:.523
    const e=this.shoulders.matrixWorld.elements
    // Keep the desired fall in gravity space even during a banking glide.
    const lean=T.MathUtils.clamp(Math.atan2(-e[9],e[5]),0,.94)
    const v=clamp(Math.abs(motion.speed)/8)
    const wind=v*(.47+.53*Math.max(0,Math.cos(motion.moveAngle??0)))
    const turn=T.MathUtils.clamp(motion.turn*.053,-.35,.35)
    const sway=Math.sin(time*1.34)*.045+Math.sin(time*2.02+.98)*.023
    const x=turn-.063*yaw+sway-.19*v*Math.sin(motion.moveAngle||0)
    const y=T.MathUtils.clamp(.026+.033*Math.sin(time*1.67+.21)+.032*nod
      +sweep*wind + (flying?.129:0) - motion.vy*.024 - .86*lean,-.024,.65)
    let remainder=Math.min(.16,dt)
    while(remainder>0) {
      const step=Math.min(1/90,remainder)
      this.a.to(.65*x,.7*y,step)
      this.b.to(this.a.x*1.28+.21*x,this.a.y*1.21+.13*y,step)
      this.c.to(this.b.x*1.24,this.b.y*1.1,step)
      remainder-=step
    }
    u.drift0.value.set(this.a.x,Math.max(-.02,this.a.y))
    u.drift1.value.set(this.b.x,Math.max(-.05,this.b.y))
    u.drift2.value.set(this.c.x,Math.max(-.09,this.c.y))
    u.silkTime.value=time
    const wings=flying||motion.airborne||motion.viewer&&motion.pose===2?1:0
    u.wingLift.value += (wings-u.wingLift.value)*(1-Math.exp(-Math.min(dt,.16)*12))
    u.gust.value += (wind-u.gust.value)*(1-Math.exp(-Math.min(dt,.16)*6.1))
  }

  dispose() {
    this.clear()
    this.links.atlas.value.dispose()
    Object.values(this.materials).forEach(m=>m.dispose())
    this.root.removeFromParent()
  }
}
