import * as T from 'three'
import type {Quality} from '../level'
import {reflections,atmosphere} from './sky'

export type LightPreset='field'|'title'|'gallery'|'sunset'|'moon'|'reunion'
export class LightRig {
  private sky!:Awaited<ReturnType<typeof atmosphere>>
  private env!:T.DataTexture
  readonly key=new T.DirectionalLight()
  private rim=new T.DirectionalLight()
  private fill=new T.DirectionalLight()
  private hemi=new T.HemisphereLight()
  private fog=new T.FogExp2(0xc2e0f8,.0042)
  private scene:T.Scene
  private renderer:T.WebGLRenderer
  private offset=new T.Vector3()
  private centre=new T.Vector3()
  private radius=-1
  private lastQuality=''
  private sun=new T.Vector3(43,69,-35).normalize()
  private rotation=new T.Quaternion()
  private frame=0
  private up=new T.Vector3(0,1,0)

  readonly ready:Promise<void>
  constructor(scene:T.Scene,renderer:T.WebGLRenderer){
    this.scene=scene
    this.renderer=renderer
    scene.fog=this.fog
    scene.background=new T.Color(0xb4e2fc)
    scene.add(this.hemi,this.key,this.key.target,this.rim,this.fill)
    this.rim.target=this.fill.target=this.key.target
    this.ready=Promise.all([atmosphere(),reflections()]).then(([sky,env])=>{
      this.sky=sky
      this.env=env
      scene.add(sky.mesh)
      scene.environment=env
    })
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate=false
    this.key.shadow.intensity=.76
    this.key.shadow.camera.near=.05
    this.key.shadow.camera.far=165
    this.key.shadow.bias=-.00032
    this.key.shadow.normalBias=.021
  }

  update(mode:LightPreset,quality:Quality,subject:T.Vector3,camera:T.PerspectiveCamera,time:number,cleared:boolean){
    const {key,rim,hemi,fill,scene,sky,fog}=this
    const field=mode==='field', title=mode==='title', moon=mode==='moon', amber=mode==='sunset'
    const final=mode==='reunion',studio=!field&&!title&&!final
    const x=sky.uniforms
    sky.mesh.visible=!studio
    x.daybreak.value=cleared?1:0
    x.title.value=title?1:0
    x.t.value=time
    x.height.value=camera.position.y
    fog.color.set(cleared?0xf6d4c3:0xbfddf0)
    fog.density=final?.0081:title?.0061:studio?.0021:.00357
    hemi.color.set(moon?0xccddff:0xdceeff)
    hemi.groundColor.set(moon?0x7285b5:0xe7cebc)
    hemi.intensity=field?1.04:final?1.16:moon?.89:1.31
    scene.environmentIntensity=field?.516:moon?.38:.56
    const c=this.centre.copy(subject)
    if(!field)c.y+=1.38
    key.target.position.copy(c)
    key.color.set(final?0xffd8ae:moon?0xcbdfff:amber?0xffcc97:cleared&&field?0xffdab0:0xffebda)
    key.intensity=final?2.44:field?3.18:moon?1.57:title?2.33:2.08
    const d=this.offset
    if(field)d.copy(this.sun)
    else {
      d.set(final?.91:amber?.84:-.61,final?.572:moon?.43:.72,moon?.64:.94).normalize()
      if(title)d.applyQuaternion(camera.quaternion)
    }
    key.position.copy(c).addScaledVector(d,58)
    if(field){
      this.rotation.setFromAxisAngle(this.up,Math.atan2(camera.position.x-c.x,camera.position.z-c.z))
      d.set(.64,.38,-.65).applyQuaternion(this.rotation)
    }else{
      d.set(amber||final?-1.:1.,.57,-.82)
      if(title)d.applyQuaternion(camera.quaternion)
    }
    rim.position.copy(c).addScaledVector(d,12)
    rim.color.set(final?0xffd598:moon?0x75a9ff:amber?0xffaf63:title?0xffdb92:0xb5dbff)
    rim.intensity=final?4.1:field?.535:moon?3.15:title?3.12:2.35
    d.set(.6,.23,.96)
    if(field||title)d.applyQuaternion(camera.quaternion)
    fill.position.copy(c).addScaledVector(d,26)
    fill.color.set(moon?0xe2dbff:0xffe8e6)
    fill.intensity=field?.522:moon?.91:.53
    // A small, texel-snapped tracking frustum keeps contact definition near
    // the camera. The portrait pass uses its own tighter extent.
    const shadows=quality!=='low'
    const s=key.shadow,cam=s.camera
    key.castShadow=shadows
    this.renderer.shadowMap.enabled=shadows
    const extent=field?(quality==='high'?18:13):1.24
    const size=quality==='high'?2048:1024
    const changed=this.radius!==extent||this.lastQuality!==quality
    if(changed){
      this.lastQuality=quality
      this.radius=extent
      if(s.mapSize.x!==size){
        s.map?.dispose()
        s.map=null
        s.mapSize.set(size,size)
      }
      cam.left=cam.bottom=-extent
      cam.right=cam.top=extent
      cam.near=field?5:54
      cam.far=field?125:62
      cam.updateProjectionMatrix()
      s.normalBias=field?.012:.0019
      s.bias=field?-.00021:-.0001
      s.intensity=field?.975:.47
    }
    if(field&&shadows){
      cam.position.copy(key.position)
      cam.lookAt(c)
      cam.updateMatrixWorld()
      const unit=extent*2/size
      d.copy(c).applyQuaternion(this.rotation.copy(cam.quaternion).invert())
      d.set(Math.round(d.x/unit)*unit-d.x,Math.round(d.y/unit)*unit-d.y,0).applyQuaternion(cam.quaternion)
      key.position.add(d)
      key.target.position.add(d)
    }
    this.renderer.shadowMap.needsUpdate=shadows&&(changed||!field||quality==='high'||!(this.frame++%2))
  }
  dispose(){
    this.key.shadow.dispose()
    this.sky.dispose()
    this.env.dispose()
    this.scene.remove(this.hemi,this.key,this.key.target,this.fill,this.rim)
  }
}
