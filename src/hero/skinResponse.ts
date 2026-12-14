import {MathUtils,type MeshPhysicalMaterial,type Color} from 'three'

// The portrait is shaded in linear RGB. On low-albedo areas a little more
// reflected light keeps the nose, cheeks and lip readable in open shade.
// Keep hue and scene exposure fixed. Use the same lift on either side of
// the jawline, before the neck's separate vertex-colour compensation.
export function skinResponse(material:MeshPhysicalMaterial, pigment:Color, neck=false){
  const y=.2126*pigment.r+.7152*pigment.g+.0722*pigment.b
  const lift=1-MathUtils.smoothstep(y,.07,.29)
  material.specularIntensity=(neck?.364:.36)+.4*lift
  material.envMapIntensity=(neck?.59:.58)+.16*lift
  material.sheen=(neck?.047:.045)+.055*lift
}
