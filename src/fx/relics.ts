import { Color, Frustum, InstancedMesh, Matrix4, Object3D, Sphere, Vector3, type Group, type PerspectiveCamera } from 'three'
import { Forge, enamel, lacquer, TAU } from './forge'
import { light, type Ink, type Hue } from './batch'
import {smooth} from './fields'
import type { Pickup, PickupKind } from '../sim/types'
import type { Quality } from '../level'

const {sin,cos,PI}=Math
const {sable,indigo,gold,gilt,tarnish,pewter,pearl,milk,azure,aqua,ember,soul,ruby,iris,amethyst,dawn}=enamel
const tones:Record<PickupKind,Hue>={
  seal:light.jade,treasure:light.honey,shard:light.petal,potion:light.jade,resonance:light.frost,ring:light.frost,
}
const heights:Record<PickupKind,number>={seal:.53,treasure:.04,shard:1.16,potion:.83,resonance:1.51,ring:0}
const aquaStone=[azure,aqua,aqua,milk]
const amberStone=[tarnish,gold,ember,dawn]

function coffer(f:Forge){
  // A six-lobed reliquary with a shell-like lid.
  f.stack([
    [.0,.36,.274,tarnish],[.061,.44,.337,gilt],[.092,.439,.339,gold],
    [.108,.407,.318,indigo],[.278,.438,.351,sable],[.304,.467,.366,gold],
    [.329,.469,.373,gilt],[.36,.45,.355,sable],[.388,.466,.369,gilt],
    [.417,.451,.367,gold],[.443,.427,.35,pewter],[.502,.391,.309,pearl],
    [.579,.291,.224,milk],[.612,.162,.135,gilt],[.639,.121,.091,tarnish],[.648,.006,.006,tarnish],
  ],12)
  for(let i=0;i<6;i++){
    const t=i*TAU/6
    f.frameAt([0,0,0],[1,1,.792],[0,t,0],()=>{
      f.blade([[0,.047,.413,.102,.047],[0,.172,.434,.056,.047],[0,.336,.451,.113,.062],[0,.518,.376,.084,.039],[0,.646,.109,.031,.025]],'gold',5)
      f.star([0,.334,.528],.111,.165,.054,gold,gilt,.326)
      f.gem([0,.337,.574],.043,.077,.031,aquaStone)
      f.blade([[.117,.332,.455,.009,.011],[.206,.215,.391,.062,.047],[.321,.332,.338,.006,.015]],'scroll',5)
    })
  }
  f.gem([0,.719,0],.093,.147,.091,amberStone)
  f.star([0,.74,.102],.104,.146,.027,ember,dawn)
}
function flower(f:Forge){
  for(let i=0;i<6;i++){
    f.frameAt([0,0,0],1,[0,0,i*TAU/6],()=>{
      f.blade([[0,.015,0,.03,.024],[0,.121,.027,.076,.069],[0,.236,.039,.096,.038],[0,.328,-.011,.039,.036],[0,.359,-.083,.004,.009]],
        [[-1,0,gold],[-.84,.19,gilt],[-.76,.32,ruby],[0,1,soul],[.75,.35,iris],[.85,.18,gilt],[1,0,gold],[0,-.76,amethyst],[-1,0,gold]],5)
      f.blade([[.067,.116,-.057,.007,.016],[.119,.215,-.067,.052,.026],[.177,.292,-.145,.005,.011]],'gold',5)
    })
  }
  f.arc([0,0,-.126],.303,.303,.012,.012,undefined,'scroll',32)
  f.star([0,0,.119],.157,.236,.043,gold,dawn)
  f.gem([0,0,.151],.067,.093,.048,amberStone)
}

function flask(f:Forge){
  f.stack([
    [-.257,.012,.014,gold],[-.197,.11,.115,gilt],[-.177,.119,.129,azure],
    [-.092,.163,.168,aqua],[.012,.165,.167,aqua],[.104,.122,.126,azure],
    [.14,.081,.081,gold],[.18,.082,.084,gilt],[.19,.061,.06,tarnish],
    [.231,.081,.081,gold],[.246,.083,.082,gilt],[.262,.008,.009,tarnish],
  ],10)
  for(let i=0;i<6;i++){
    f.frameAt([0,0,0],1,[0,i*TAU/6,0],()=>{
      f.blade([[0,-.214,.093,.039,.02],[0,-.052,.173,.024,.018],[0,.085,.138,.013,.014],[0,.146,.079,.035,.014]],'scroll',5)
      f.star([0,-.072,.179],.051,.077,.022,gold,gilt)
    })
  }
  f.gem([0,.286,0],.049,.099,.049,aquaStone)
}

function shrine(f:Forge) {
  f.arc([0,0,-.081],.529,.695,.031,.028,undefined,'gold',36)
  f.star([0,0,-.072],.664,1.166,.139,gold,gilt)
  f.pair(()=>{
    f.blade([[.009,-1.188,-.058,.004,.006],[.21,-.731,.084,.083,.066],[.37,-.297,.115,.129,.079],[.419,.126,.057,.083,.071],[.314,.611,-.055,.028,.033],[.012,.875,-.138,.005,.008]],'ivory',10)
    f.blade([[.14,-.679,.179,.003,.008],[.376,-.313,.191,.067,.049],[.567,-.055,.109,.056,.063],[.772,.249,-.129,.005,.012]],'gold',8)
    f.blade([[.371,.024,.114,.004,.004],[.558,.124,.075,.032,.042],[.724,.488,-.027,.079,.061],[.683,.776,-.139,.005,.008]],'plume',7)
    f.gem([.529,.024,.141],.044,.093,.037,amberStone)
  })
  f.gem([0,.022,.106],.292,.709,.21,aquaStone,10,.59)
  f.star([0,.023,.327],.209,.484,.069,aqua,dawn,.196)
  f.gem([0,.823,.046],.067,.13,.048,amberStone)
  f.gem([0,-.813,.046],.071,.131,.048,amberStone)
}

function hoop(f:Forge) {
  f.arc([0,0,0],1.032,1.032,.021,.027,undefined,'gold',60)
  f.arc([0,0,0],1.086,1.086,.008,.01,undefined,'scroll',60)
  for(let i=0;i<8;i++){
    f.frameAt([0,0,0],1,[0,0,i*PI/4],()=>{
      const main=i%2===0
      f.star([0,1.06,.029],main?.127:.072,main?.216:.11,.04,gold,gilt,.296)
      f.gem([0,1.06,.058],main?.044:.027,main?.083:.044,.023,aquaStone,6)
      if(main){
        f.pair(()=>{
          f.blade([[.029,1.075,0,.018,.019],[.14,1.127,.019,.044,.034],[.242,1.129,.026,.021,.026],[.326,1.166,.012,.001,.003]],'plume',5)
          f.wire([[.118,1.031,0],[.253,1.028,.003],[.408,.954,.006]],.009,gilt,4)
        })
      }
    })
  }
}

function seal(f:Forge){
  f.frameAt([0,0,0],1,[PI/2,0,0],()=>{
    f.star([0,0,0],.54,.54,.088,gold,gilt,.304)
    f.arc([0,0,0],.324,.324,.026,.031,undefined,'gold',20)
    for(let i=0;i<4;i++){
      f.frameAt([0,0,0],1,[0,0,PI/2*i],()=>{
        f.star([0,.491,0],.081,.143,.062,tarnish,gilt,.372)
      })
    }
  })
  f.gem([0,.13,0],.176,.416,.181,aquaStone)
  f.star([0,.134,.164],.089,.191,.038,aqua,dawn)
}
const craft:Record<PickupKind,(f:Forge)=>void>={
  seal,
  treasure:coffer,shard:flower,potion:flask,resonance:shrine,ring:hoop,
}
const white=new Color(1,1,1), dim=new Color(.383,.376,.489)

export class Relics {
  private readonly piles=new Map<PickupKind,InstancedMesh>()
  private readonly metal=lacquer()
  private readonly pivot=new Object3D()
  private readonly clip=new Matrix4()
  private readonly frustum=new Frustum()
  private readonly bounds=new Sphere()
  private readonly p=new Vector3()
  private readonly q=new Vector3()
  constructor(private parent:Group){}
  private pile(kind:PickupKind){
    let mesh=this.piles.get(kind)
    if(!mesh){
      const f=new Forge()
      craft[kind](f)
      const geo=f.finishModel().geometry
      mesh=new InstancedMesh(geo,this.metal.material,24)
      mesh.name='Resonance · '+kind
      mesh.count=0
      mesh.frustumCulled=false
      this.piles.set(kind,mesh)
      this.parent.add(mesh)
    }
    return mesh
  }
  clear(){
    for(const mesh of this.piles.values())mesh.count=0
  }
  draw(items:readonly Pickup[],t:number,ink:Ink,camera:PerspectiveCamera,quality:Quality,player:Vector3){
    this.clear()
    this.metal.pulse.x=.84+.12*sin(t*3.04)
    const low=quality==='low'
    const cameraPos=camera.position
    this.clip.makeRotationFromQuaternion(camera.quaternion).setPosition(cameraPos).invert().premultiply(camera.projectionMatrix)
    this.frustum.setFromProjectionMatrix(this.clip)
    for(const item of items){
      const {kind,pos,radius,yaw,active,id}=item
      const well=kind==='seal', ring=kind==='ring', shrine=kind==='resonance', box=kind==='treasure'
      const dist=pos.distanceToSquared(cameraPos)
      const far=well?72:ring||shrine?(low?62:95):(low?37:59)
      if(dist>far*far)continue
      this.bounds.center.copy(pos)
      if(!ring)this.bounds.center.y+=shrine?2.49:1.11
      this.bounds.radius=shrine?5.97:ring?radius*1.39:well?radius+2.16:2.36
      if(!this.frustum.intersectsSphere(this.bounds))continue
      const mesh=this.pile(kind)
      const n=mesh.count
      if(n>=24) continue
      const tone=tones[kind], blink=t*2.29+id*.784
      const phase=.5+.5*sin(blink)
      const pivot=this.pivot, center=pivot.position
      center.copy(pos)
      center.y+=heights[kind]+(ring||box?0:.107*sin(blink))
      pivot.scale.setScalar(ring?radius:box?1.28:1)
      const face=Math.atan2(cameraPos.x-pos.x,cameraPos.z-pos.z)
      if(well){
        const nearby=1-smooth((pos.distanceTo(player)-.44)/1.051)
        const lower=Math.max(nearby,smooth((item.charge??0)/.338))
        pivot.scale.y=1-.93*lower
        center.y+=(pos.y+.061-center.y)*lower
        pivot.rotation.set(.021,t*.69,0)
      }
      else if(ring)pivot.rotation.set(0,yaw,t*.115,'YXZ')
      else if(box)pivot.rotation.set(0,id*2.426,0)
      else if(shrine||kind==='shard')pivot.rotation.set(.06*cos(blink),face+.49*sin(t*.997),.116*sin(t*1.146),'YXZ')
      else pivot.rotation.set(.09*cos(blink),t*1.15,.12*sin(blink),'YXZ')
      pivot.updateMatrix()
      mesh.setMatrixAt(n,pivot.matrix)
      mesh.setColorAt(n,active?white:dim)
      mesh.count++
      const p=this.p,q=this.q
      if(well) {
        const charge=item.charge??0
        p.copy(pos);p.y+=.064
        ink.shadow(p,radius*1.08,.353)
        ink.seal(p,radius,active?light.ice:light.cloud,active?.968:.635,t*.21)
        ink.dial(p,radius,active?light.honey:light.cloud,active?.986:.611,charge)
        if(active) {
          ink.wave(p,radius,light.ice,.94,.043)
          ink.wave(p,radius*.672,tone,.76,.018)
          ink.pillar(p,.449+charge*.489,2.9+charge*1.6,tone,.39+.093*phase)
          ink.spark(center,.449+.172*phase,light.white,.91,t*.22)
          q.set(pos.x+sin(TAU*charge)*radius*.927,p.y+.08,pos.z-cos(TAU*charge)*radius*.927)
          ink.glow(q,.39,light.gold,.76)
          ink.spark(q,.27,light.honey,.91,t*.52)
          for(let j=0;j<12;j++){
            const a=t*.61+TAU*j/12
            q.set(pos.x+cos(a)*radius*.891,p.y+.194+.275*(1+sin(blink+j)),pos.z+sin(a)*radius*.891)
            ink.spark(q,.099+.085*charge,j%3?tone:light.honey,.78,a*.16,.45)
          }
        }
      } else if(ring) {
        if(!active){
          ink.wave(center,radius,light.ice,.32,.031,yaw)
          continue
        }
        ink.current(center,radius,yaw,t)
        const phase=t*.71%1
        ink.wave(center,radius*(1-phase*.45),light.honey,.81*(1-phase),.054,yaw)
        const steps=low?8:12
        for(let j=0;j<steps;j++){
          const a=t*1.024+TAU*j/steps
          const hook=j%(steps/4)===0
          const r=radius*(hook?.923:1.129)
          p.set(cos(a)*r,sin(a)*r,0).applyAxisAngle(Y_AXIS,yaw).add(center)
          if(hook){
            ink.glow(p,.62,light.frost,.789,.44)
            ink.spark(p,.617,light.white,.992,a*.32,.69,8)
          }else ink.spark(p,.31+.12*sin(blink+j*4.17),light.honey,.93,a*.32)
        }
      }else{
        p.copy(pos);p.y+=.056
        ink.shadow(p,box?1.02:shrine?1.44:.624,box?.47:.28)
        if(shrine) {
          ink.seal(p,2.141,light.ice,.928,t*.36)
          ink.wave(p,2.171,light.honey,.77,.035)
          ink.pillar(p,.878,6.52,tone,.362)
        }
        q.copy(center)
        if(box)q.y+=.973
        ink.pillar(q,shrine?.394:box?.283:.219,shrine?5.4:box?2.015:1.438,box?light.gold:tone,.69+.19*phase)
        const local=(box?.53:shrine?.92:.45)*(.92+.21*phase)
        ink.glow(q,local,tone,.66,.065)
        p.copy(q)
        p.y+=box?.031:shrine?1.157:.331
        ink.spark(p,shrine?.54:.24+.069*phase,box?light.white:tone,.91,t*.28)
        if(dist<725){
          for(let j=0;j<(low?4:8);j++){
            const a=j*2.617+t*.843, u=(j*.618+t*.49)%1
            const r=(shrine?.72:box?.51:.35)*(.727+.27*cos(a))
            p.set(cos(a)*r,(shrine?2.05:1.173)*u-.29,sin(a)*r).add(q)
            ink.spark(p,.044+.08*u,j%2?tone:light.white,.93*sin(u*PI),a,.51,4)
          }
        }
      }
    }
    for(const mesh of this.piles.values()) {
      mesh.visible=mesh.count>0
      if(mesh.visible) {
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
      }
    }
  }
  dispose(){
    for (const mesh of this.piles.values()){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()
    }
    this.piles.clear()
    this.metal.material.dispose()
  }
}
const Y_AXIS=new Vector3(0,1,0)
