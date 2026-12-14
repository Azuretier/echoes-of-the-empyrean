import * as T from 'three'
import type {Palette,Joint} from './bodyLoom'
import type {Motion} from './types'

const rings={
  wake:    {glow:0x92dfff,edge:0xe1fbff,hilt:0xdceaff,width:.81,gain:.52},
  dawn:    {glow:0xffbd49,edge:0xffeca6,hilt:0xffd598,width:1.04,gain:.85},
  heart:   {glow:0x4bdfb1,edge:0xcbffc3,hilt:0xffdfb4,width:1.22,gain:.59},
  mirror:  {glow:0x488ef7,edge:0xa8f6ff,hilt:0xd0eaff,width:.74,gain:.79},
  polaris: {glow:0xc693ff,edge:0xfcdcff,hilt:0xffdae4,width:1.13,gain:.96},
  bell:    {glow:0x60e9ff,edge:0xfffcda,hilt:0xfff7d7,width:1.25,gain:1.18},
}
type Ring=keyof typeof rings
const byTier:Ring[]=['wake','dawn','mirror','bell']

/** Chime finishes stay separate from the costume's shared crystal palette. */
export class Aura {
  private glow:T.MeshStandardMaterial
  private enamel:T.MeshStandardMaterial
  private gold:T.MeshStandardMaterial
  private light:T.MeshBasicMaterial
  private current?:Ring
  constructor(p:Palette,parts:T.Group){
    this.glow=(p.glow as T.MeshStandardMaterial).clone()
    this.enamel=(p.enamel as T.MeshStandardMaterial).clone()
    this.gold=(p.gold as T.MeshStandardMaterial).clone()
    this.light=(p.light as T.MeshBasicMaterial).clone()
    this.light.vertexColors=false
    this.light.forceSinglePass=true
    for(const mat of [this.glow,this.enamel,this.gold]){
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #ifdef USE_COLOR
            float refractionBand=dot(vColor.rgb,vec3(.193,.695,.112));
            diffuseColor.rgb*=.14+refractionBand;
          #endif
        `)
      }
      mat.customProgramCacheKey=()=> 'lucia.chime.v1'
    }
    for(const mesh of parts.children){
      if(!(mesh instanceof T.Mesh))continue
      for(const name of ['glow','enamel','gold','light'] as const)if(mesh.material===p[name])mesh.material=this[name]
    }
  }
  update(m:Motion,time:number,bloom:Joint){
    const key=m.blade&&Object.hasOwn(rings,m.blade)?m.blade as Ring:byTier[m.tier]??'wake'
    const color=rings[key]
    if(this.current!==key){
      this.current=key
      this.gold.color.set(color.hilt)
      this.glow.color.set(color.glow)
      this.glow.emissive.set(color.glow)
      this.enamel.color.set(color.glow)
      this.enamel.emissive.set(color.glow)
      this.enamel.emissiveIntensity=.137
      this.light.color.set(color.edge)
    }
    const pulse=Math.sin(time*2.736)
    this.glow.emissiveIntensity=color.gain*(1+.089*pulse)
    this.light.opacity=.817+.169*pulse
    bloom.scale.y=color.width
  }
  dispose(){
    this.gold.dispose()
    this.glow.dispose()
    this.enamel.dispose()
    this.light.dispose()
  }
}
