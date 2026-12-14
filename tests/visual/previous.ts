import * as T from 'three'
import {approach,clamp,floorAt,toward,turn,wrap} from '../../src/sim/geometry'
import {OBSTACLES} from '../../src/world/obstacles'
import type {Simulation} from '../../src/sim/types'
import type {LightPreset} from '../../src/render/light'

const ease=(t:number)=>{const d=clamp(t,0,1);return d*d*(3-2*d)}
const vec=()=>new T.Vector3()
export type FilmShot={focus:number;lens:number;blur:number;flash:number;night:number}

export class Director {
  readonly camera=new T.PerspectiveCamera(44,1,.065,740)
  readonly focus=vec()
  readonly subject=vec()
  readonly shot:FilmShot={focus:4.2,lens:2,blur:0,flash:0,night:0}
  readonly pose = {yaw:Math.PI,pitch:-.175,distance:4.28}
  readonly viewer = {yaw:-.29,pitch:.01,zoom:.68,pose:0,light:0}
  readonly photo = {yaw:0,pitch:0,distance:4.28,fov:43,height:1.17,aperture:1}
  title={yaw:-.48,distance:1.17,offset:.219,x:36,y:35,z:-48}
  yaw=Math.PI
  pitch=-.175
  offset=0
  private aim=vec()
  private eye=vec()
  private delta=vec()
  private safe=vec()
  private radius=4.28
  private obstruction=4.28
  private fov=45
  private portraitYaw=0
  private portraitPitch=0
  private portraitZoom=.74
  private recoil=0
  private cold=true
  private lockAge=0
  private grace=0
  private kick=0
  private cut=false
  private introTime=8
  private flashTime=0
  private currentScene=''
  private centreShift=0
  private roll=0
  private flyingBlend=0

  open(scene:string,snap=false){
    if(this.currentScene!==scene||snap){
      this.currentScene=scene
      this.cut=true
    }
  }
  reset(p:T.Vector3,heading=Math.PI,arrival=false){
    this.yaw=this.pose.yaw=heading
    this.pitch=this.pose.pitch=-.113
    this.pose.distance=this.radius=4.28
    this.obstruction=4.28
    this.fov=45
    this.cold=true
    this.lockAge=this.recoil=this.kick=this.roll=this.centreShift=0
    this.flyingBlend=0
    this.introTime=arrival?0:8
    this.focus.copy(p).y+=1.19
    this.grace=0
  }
  aimAt(yaw:number,pitch=-.146){
    this.pose.yaw=this.yaw=yaw
    this.pose.pitch=this.pitch=pitch
    this.grace=0
  }
  frame(dt:number){
    this.flashTime=Math.max(0,this.flashTime-dt)
    this.shot.flash=this.flashTime*.95
    this.shot.night=0
    this.shot.blur=0
    this.offset=0
  }
  event(k:string,magnitude=1){
    if(k==='r'||k==='perfect'||k==='victory'||k==='resonance'){
      this.flashTime=k==='victory'?.67:k==='r'?.14:.087
    }
    if(k==='attack'||k==='hit'||k==='e'||k==='q'){
      this.kick=Math.min(1,this.kick+.29*magnitude)
      this.recoil=Math.min(.27,this.recoil+.061*magnitude)
    }
    if(k==='boss')this.grace=0
  }
  resize(aspect:number){
    this.camera.aspect=aspect
    this.camera.updateProjectionMatrix()
  }
  private compose(eye:T.Vector3,aim:T.Vector3,fov:number,shift=0,roll=0){
    const cam=this.camera
    cam.near=fov<33?.017:.075
    cam.fov=fov
    cam.position.copy(eye)
    cam.up.set(0,1,0)
    cam.lookAt(aim)
    cam.rotateZ(roll)
    cam.updateProjectionMatrix()
    this.offset=shift
    cam.projectionMatrix.elements[8]-=shift*2
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld(true)
    this.shot.focus=eye.distanceTo(aim)
    this.cut=false
  }
  titlePose(time:number){
    const v=this.title
    const yaw=.107+.029*Math.sin(.19*time)
    const p=this.subject.set(v.x,v.y,v.z)
    this.aim.copy(p)
    this.aim.y+=1.513+.008*Math.sin(time*.4)
    const radius=v.distance+Math.cos(.24*time)*.044
    this.eye.set(Math.sin(yaw)*radius,.048,Math.cos(yaw)*radius).add(this.aim)
    this.compose(this.eye,this.aim,this.camera.aspect>=1.32?28:32,v.offset,.009*Math.sin(.12*time))
    this.shot.lens=.31
    this.shot.blur=8.2
    return v.yaw+.045*Math.sin(.37*time)
  }
  gallery(dt:number,_time:number,mode:'viewer'|'inventory'|'solo'): {rotation:number;lighting:LightPreset}{
    const v=this.viewer,inventory=mode==='inventory'
    const follow=dt*(this.cut?400:1)
    this.portraitYaw=turn(this.portraitYaw,v.yaw,19,follow)
    this.portraitPitch=approach(this.portraitPitch,v.pitch,20,follow)
    this.portraitZoom=approach(this.portraitZoom,inventory?0:v.zoom,15,follow)
    const z=this.portraitZoom
    const wings=v.pose===2&&!inventory?1:0
    const upright=v.pose===1||inventory?1:0
    const widthAdjustment=mode==='solo'?1:Math.max(1,1.68/this.camera.aspect)
    const radius=(5.70+(mode==='solo'?3.35:4.88)*wings*widthAdjustment+(inventory?1.07:.97)*upright*(1-z))*Math.pow(.137,z)
    const h=.90+.724*(1-Math.pow(Math.max(0,1-z),2.15)) +(.359*wings+.096*upright)*(1-z)
    const a=this.portraitPitch+.066*(1-z)
    this.subject.set(0,0,0)
    this.aim.set(0,h,.012*Math.sin(this.portraitYaw)**2)
    this.eye.set(0,h+radius*Math.sin(a),radius*Math.cos(a))
    const offset=mode==='solo'?0:inventory?-.213:-.147
    this.compose(this.eye,this.aim,22.35,offset)
    this.shot.blur=2.6-1.55*z
    this.shot.lens=.24+(1-z)*.54
    this.shot.night=1
    return {rotation:this.portraitYaw,lighting:(['gallery','sunset','moon'] as const)[inventory?0:v.light]}
  }
  drag(dx:number,dy:number,type:'field'|'photo'|'viewer',scale=1){
    if(type==='viewer'){
      this.viewer.yaw+=dx*.0098
      this.viewer.pitch=clamp(this.viewer.pitch+dy*.005,-.46,.52)
    }else if(type==='photo'){
      this.photo.yaw-=dx*.005
      this.photo.pitch=clamp(this.photo.pitch-dy*.004,-1.42,.95)
    }else{
      this.pose.yaw=wrap(this.pose.yaw-dx*.0033*scale)
      this.pose.pitch=clamp(this.pose.pitch-dy*.00255*scale,-1.14,.74)
      this.grace=2.1
    }
  }
  wheel(amount:number,type:'field'|'photo'|'viewer'){
    if(type==='viewer')this.viewer.zoom=clamp(this.viewer.zoom-amount*.00089,0,1.10)
    else if(type==='photo')this.photo.distance=clamp(this.photo.distance*Math.exp(amount*.00124),.37,16.5)
    else this.pose.distance=clamp(this.pose.distance*Math.exp(amount*.00102),2.08,8.36)
  }
  private direction(yaw:number,pitch:number){
    const h=Math.cos(pitch)
    return this.delta.set(-Math.sin(yaw)*h,-Math.sin(pitch),-Math.cos(yaw)*h)
  }
  // Sweep a small sphere along the desired boom in the same proxy volumes
  // used by player collision. Pull in immediately, ease out after clearance.
  private unblocked(aim:T.Vector3,d:T.Vector3,max:number,dt:number,min=.635){
    let reach=max
    for(const o of OBSTACLES){
      const x=aim.x-o.x,z=aim.z-o.z
      if(Math.abs(x)>o.r+max+.32||Math.abs(z)>o.r+max+.32)continue
      const a=d.x*d.x+d.z*d.z,b=d.x*x+d.z*z,c=x*x+z*z-(o.r+.225)**2
      const disc=b*b-a*c
      if(disc<=0||a<.00001)continue
      const t=Math.max(.01,(-b-Math.sqrt(disc))/a)
      if(t>=reach||b>=0)continue
      const y=aim.y+d.y*t
      if(y>o.y-.34&&y<o.y+o.h+.16)reach=t
    }
    const step=Math.max(.1,reach/24)
    for(let i=step;i<reach;i+=step){
      this.safe.copy(aim).addScaledVector(d,i)
      const ground=floorAt(this.safe,.06)
      if(this.safe.y<=ground+.18&&this.safe.y>ground-30){
        reach=i-step*.6
        break
      }
    }
    const dst=Math.max(min,reach)
    this.obstruction=dst<this.obstruction||this.cold||this.cut?dst:approach(this.obstruction,dst,9,dt)
    return this.obstruction
  }
  play(dt:number,game:Simulation,shakeOn:boolean,forceInput=false){
    const p=game.player,lock=game.lock
    const s=this.pose
    const speed=p.speed
    if(this.cold||this.focus.distanceToSquared(p.pos)>240)this.reset(p.pos,p.yaw,this.introTime===0)
    this.grace=Math.max(0,this.grace-dt)
    this.introTime+=dt
    const glide=this.flyingBlend=approach(this.flyingBlend,p.flying||p.gliding?1:0,4,dt)
    const flight=p.flying||p.gliding
    const combat=game.combat
    const run=clamp((speed-4)/4.5,0,1)
    const boss=!!game.boss
    const look=lock??(boss&&game.boss?.state==='awaken'?game.boss:null)
    let height=1.212+glide*.03
    let shift=-.048
    if(look){
      this.lockAge+=dt
      const dist=Math.hypot(p.pos.x-look.pos.x,p.pos.z-look.pos.z)
      const desired=toward(p.pos,look.pos)
      const dy=look.pos.y+look.height-p.pos.y-height
      const tilt=clamp(Math.atan2(dy,Math.max(3,dist+3)),-.35,.3)
      // At melee distance, separate silhouettes across the frame.
      const flank=(boss?.27:.38)*clamp(1-(dist-2.2)/12,.23,1)
      s.yaw=turn(s.yaw,desired+.088+flank,dist<2?5.75:9.8,dt)
      s.pitch=approach(s.pitch,tilt-(boss?.171:.263),7,dt)
      shift=boss?-.105:-.087
      height+=boss?.34:.14
    }else{
      this.lockAge=0
      if(!this.grace&&p.speed>1.3&&Math.abs(wrap(p.yaw-s.yaw))<1.07){
        s.yaw=turn(s.yaw,p.yaw,flight?.69:.36,dt)
        if(Math.abs(s.pitch+.17)>.36)s.pitch=approach(s.pitch,flight?-.22:-.17,.45,dt)
      }
    }
    this.yaw=forceInput?s.yaw:turn(this.yaw,s.yaw,24,dt)
    this.pitch=forceInput?s.pitch:approach(this.pitch,s.pitch,19,dt)
    const fx=this.focus
    const damp=this.cold?1000:1
    const lag=dt*damp
    fx.x=approach(fx.x,p.pos.x,14,lag)
    fx.z=approach(fx.z,p.pos.z,14,lag)
    fx.y=approach(fx.y,p.pos.y+height,flight?9:p.grounded?13:5.8,lag)
    const blend=1-ease(this.introTime/1.85)
    this.recoil=approach(this.recoil,0,12,dt)
    this.kick=approach(this.kick,0,8,dt)
    this.radius=approach(this.radius,s.distance+(boss?1.56:combat?.55:0)+glide*1.13+run*.32,6,lag)
    this.fov=approach(this.fov,45.4+glide*8+run*3.82+(boss?8.5:combat?4.5:0)-this.kick*2.1,6.5,lag)
    this.centreShift=approach(this.centreShift,shift,5,dt)
    this.roll=approach(this.roll,glide*.023*Math.sin(p.yaw-this.yaw),4.6,dt)
    const d=this.direction(this.yaw+blend*.094,this.pitch-.022*blend)
    const length=this.unblocked(fx,d,this.radius+blend*1.84-this.recoil,dt)
    this.eye.copy(fx).addScaledVector(d,length)
    this.aim.copy(fx)
    const amp=shakeOn?Math.min(.105,game.shake):0
    this.aim.x+=Math.sin(game.time*181.74)*amp
    this.aim.y+=Math.cos(game.time*145.46)*amp*.83
    this.compose(this.eye,this.aim,this.fov,this.centreShift,this.roll)
    this.cold=false
    this.subject.copy(p.pos)
    return p.yaw
  }

  freezePhoto(){
    Object.assign(this.photo,{yaw:this.yaw,pitch:this.pitch,distance:this.radius,fov:this.fov,height:1.11,aperture:1})
  }
  shoot(dt:number,p:T.Vector3){
    const shot=this.photo
    this.aim.copy(p)
    this.aim.y+=shot.height
    const d=this.direction(shot.yaw,shot.pitch)
    this.eye.copy(this.aim).addScaledVector(d,this.unblocked(this.aim,d,shot.distance,dt,.34))
    this.compose(this.eye,this.aim,shot.fov)
    this.shot.lens=.29+shot.distance*.18
    this.shot.blur=[0,4.2,11.8][shot.aperture]
    this.subject.copy(p)
  }
  ending(t:number){
    const a=ease(t/11),b=ease((t-11)/21)
    this.eye.set(6-14*a+18*b,17+13*a+7*b,-183+24*a+32*b)
    this.aim.set(0,23.5-1.7*a,-205+a*6+b*12)
    this.subject.set(0,11,-185)
    this.compose(this.eye,this.aim,35+6*a)
    this.shot.lens=18
    this.shot.blur=2.4
    this.shot.flash=.78*(1-ease(t/2))
  }
}
