import * as T from 'three'
import type {Look, Motion} from './types'
import {cranium, smooth} from './anatomy'
import {ocular, lashes, ears, jewels} from './features'
import {loadSkin, makeSkin, makeEye} from './portraitMaterials'

export {loadSkin}
export class Head {
  root = new T.Group()
  private complexion:ReturnType<typeof makeSkin>
  private eye:ReturnType<typeof makeEye>
  private earMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,side:T.DoubleSide})
  readonly shapes:T.Mesh[]=[]
  private pendants=jewels()
  private readonly fine=cranium()
  private readonly far=cranium(true)
  constructor(head:T.Group, look:Look){
    this.root.scale.setScalar(.001)
    head.add(this.root)
    this.root.name='Lucia • portrait'
    this.complexion=makeSkin(look)
    this.eye=makeEye(look)
    const skin=new T.Mesh(this.fine,this.complexion.mat)
    skin.name='Lucia • head'
    skin.castShadow=true
    skin.receiveShadow=true
    const eyes=new T.Mesh(ocular(),this.eye.mat)
    eyes.name='Lucia • eyes'
    const mascara=new T.Mesh(lashes(),new T.MeshBasicMaterial({color:0x22100e,transparent:true,opacity:.544,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
    mascara.material.onBeforeCompile=s=>{
      s.vertexShader='varying float density;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          density=uv.y<0.? .52*(1.-.64*smoothstep(.37,1.04,-uv.y)) : 1.-.58*smoothstep(.66,1.,uv.y);
        `)
      s.fragmentShader='varying float density;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.a*=density;
        `)
    }
    mascara.renderOrder=1
    mascara.name='Lucia • eyelashes'
    this.shapes=[skin,eyes,mascara]
    this.root.add(...this.shapes,new T.Mesh(ears(),this.earMat), ...this.pendants)
    this.setLook(look)
  }
  setDetail(close:boolean) {
    this.shapes[0].geometry=close?this.fine:this.far
    this.shapes[2].visible=close
    for(const p of this.pendants)p.visible=close
  }
  setLook(l:Look){
    for(const m of this.shapes){
      const u=m.morphTargetInfluences!
      u[1]=l.jaw
      u[2]=l.eyeSize
      u[3]=l.nose
      u[m.morphTargetDictionary!.blinkEyes]=u[0]*u[2]
    }
    this.complexion.update(l)
    this.earMat.color.set(l.skin).multiplyScalar(.647)
    this.eye.update(l)
  }
  update(dt:number,time:number,m:Motion){
    const t=time%15.2
    const pulse=(x:number)=>smooth(0,.074,x)*(1-smooth(.086,.198,x))
    const closing=m.action==='death'?smooth(0,.45,m.phase):Math.max(pulse(t-3.5),pulse(t-7.29),pulse(t-7.61)*.72,pulse(t-13.1))
    const relief=m.viewer&&m.pose===3?.86+.09*Math.sin(time*1.43):
      m.action==='victory'?.84*smooth(.27,.82,m.phase):0
    const expression=this.shapes[0].morphTargetInfluences!
    expression[4]=T.MathUtils.damp(expression[4],relief,relief>0?4.8:9,dt)
    const travel=m.speed*.07
    const focus=m.combat?.16:1
    this.eye.pupil.value=.336+.011*Math.sin(time*1.45)+.005*Math.sin(3.2*time)-.021*(m.combat?1:0)
    this.eye.gaze.set(m.lookX*1.34+(.37*Math.tanh(6*Math.sin(time*1.31))+.16*Math.sin(time*.6))*focus,
      m.lookY*1.2+.17*Math.tanh(4*Math.sin(time*1.54))-.79*closing)
    for(const mesh of this.shapes){
      const weights=mesh.morphTargetInfluences!
      weights[0]=closing
      weights[mesh.morphTargetDictionary!.blinkEyes]=closing*weights[2]
    }
    for(let i=0;i<this.pendants.length;i++){
      const p=this.pendants[i],k=i?1:-1
      p.rotation.z=k*(.095+Math.sin(time*2.2+i)*.04)+Math.sin(time*8)*travel*.18+m.turn*.054
      p.rotation.x=(.16+Math.sin(time*2.73+i)*.09)*Math.min(1,travel)-.025
      p.rotation.y=.44*k+Math.sin(time*1.54)*.14
    }
  }
  dispose(){
    this.root.traverse(mesh=>{if(mesh instanceof T.Mesh){mesh.geometry.dispose();mesh.material.dispose()}})
    this.fine.dispose()
    this.far.dispose()
    this.root.removeFromParent()
  }
}
