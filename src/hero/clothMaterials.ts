import * as T from 'three'
import {PI,TAU,sin,cos, type Palette} from './bodyLoom'

/** Seamless silk, burnished metal and calfskin relief. Inputs are in metres. */
function relief(finish:'metal'|'hide'|'silk'){
  const n=128
  const data=new Uint8Array(4*n*n)
  const height=new Float32Array(n*n)
  let seed=11987
  const random=()=>{ seed=(Math.imul(seed,16807)+31)>>>0;return seed/4294967296 }
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
    const x=TAU*u/n,y=TAU*v/n
    height[u+n*v]=finish==='silk'
      ?.16*(sin(x*18)*cos(y*18)+.44*cos((x+y)*18))+.048*random()
      :finish==='metal'
        ?.07*(random()+sin(x*3+.6*sin(y)+y*20)*.37+sin(x*8+3*y))
        :.28*(random()+.4*cos(sin(x*5-y*8)*3+.6+y*5)+.4*sin(y*14-8*x))
  }
  const H=(u:number,v:number)=>height[((u+n)%n)+n*((v+n)%n)]
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
    const i=4*(u+v*n), x=H(u-1,v)-H(u+1,v), y=H(u,v-1)-H(u,v+1)
    const inv=126/Math.hypot(x,y,1)
    data[i]=128+x*inv; data[i+1]=128+y*inv; data[i+2]=128+inv; data[i+3]=255
  }
  const t=new T.DataTexture(data,n,n)
  t.name='Relief '+finish
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.repeat.setScalar(finish==='silk'?15:finish==='hide'?9:5)
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

/** A repeating two-pass brocade. Warp threads and scrolling feather knots. */
function damask(){
  const c=document.createElement('canvas')
  c.width=512
  c.height=512
  const g=c.getContext('2d')!
  g.fillStyle='#b8b8bd'
  g.fillRect(0,0,512,512)
  for(let i=0;i<512;i++){
    g.fillStyle='rgba(255,255,255,'+(.18+.08*cos(i*PI*.5))+')'
    g.fillRect(i,0,1,512)
  }
  for(let j=-1;j<=3;j++)for(let i=-1;i<=2;i++){
    g.save()
    g.translate(i*256+(j%2)*128,j*256)
    g.scale(.8,1.08)
    for(let s=0;s<2;s++){
      g.scale(-1,1)
      g.fillStyle='#eeeeee'
      const outer=new Path2D('M0 -164 C80 -67 92 -18 50 48 C74 -34 43 -83 0 -120 M0 -112 C67 -53 51 16 13 38 C42 -30 19 -74 0 -75 M4 82 C86 28 35 -39 112 -61 C73 -28 123 29 4 82 M16 -18 C18 20 8 56 0 61 L0 -59 Z')
      g.fill(outer)
      g.strokeStyle='#f2f2f2'
      g.lineWidth=3
      g.stroke(new Path2D('M0 52 C90 -8 99 -62 80 -83 C65 -95 63 -67 89 -73 C146 -87 129 50 61 60 C33 61 16 89 7 111'))
      g.fillStyle='#fafafa'
      g.fill(new Path2D('M0 54 Q12 90 28 97 Q10 110 0 162 M98 76 Q105 96 115 97 Q104 102 98 127 Q90 100 76 96 Q91 91 98 76'))
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(c)
  tex.name='Silverwing jacquard'
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(5.5,4.5)
  tex.anisotropy=4
  return tex
}

function woven(mat:T.MeshStandardMaterial,gain:number){
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float velvet = 1.0 - max(dot(normal, normalize(vViewPosition)),0.0);
      outgoingLight += vec3(0.61,0.78,1.0) * velvet*velvet*velvet * ${gain.toFixed(4)} * (0.45 + sqrt(max(diffuseColor.rgb,vec3(0.0))));
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'silk'+gain
  return mat
}

/** The interior facet return changes with viewpoint, separately from the
 * polished PBR surface. Opaque proxy behind the cut avoids sorting errors. */
function crystal(mat:T.MeshStandardMaterial) {
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewGem=normalize(vViewPosition);
      vec3 rayGem=refract(-viewGem,normal,0.61);
      vec3 catchGem=reflect(rayGem,normal);
      float rimGem=1.0-clamp(dot(viewGem,normal),0.0,1.0);
      float fireGem=pow(abs(dot(catchGem,vec3(-.4364,.8729,.2182))),8.0);
      float facetGem=sin(29.*catchGem.y+11.*catchGem.x)*sin(22.*rayGem.x+3.1);
      vec3 innerGem=vec3(.12,.68,.673)*(.084+.91*fireGem)*(.879+.57*facetGem);
      outgoingLight=outgoingLight*(.62+.284*rimGem+.124*facetGem)+innerGem;
      outgoingLight+=vec3(.729,.991,1.04)*(rimGem*rimGem*.485+1.89*smoothstep(.954,.997,dot(catchGem,vec3(.174,.696,.696))));
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'lucia.crystal.v1'
}

function feather(mat:T.MeshStandardMaterial) {
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 plumeUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plumeUV=uv;')
    shader.fragmentShader='varying vec2 plumeUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rib=abs(plumeUV.x-.5)*2.;
      float vane=plumeUV.y;
      float w=(vane-.149*pow(max(.001,rib),1.21)+.036*sin(8.*vane)*rib)*86.;
      float visibility=1.-smoothstep(.126,.64,fwidth(w));
      float barbs=(.047*cos(w*6.283)+.019*sin(w*12.07))*visibility;
      float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
      float shaft=1.-smoothstep(.004,.041+fwidth(rib),rib);
      outgoingLight=outgoingLight*(.955+barbs)+vec3(.376,.749,.95)*(.17*shaft+.085*rim+.063*pow(vane,3.));
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'lucia.feathers.v1'
}

export function materials():Palette {
  const silk=relief('silk'),hide=relief('hide'),metal=relief('metal'),brocade=damask()
  const pbr=(name:string,roughness:number,metalness:number,normal?:T.Texture,normalScale=.5,map?:T.Texture)=>{
    const m=new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true,side:T.DoubleSide,
      normalMap:normal??null,normalScale:new T.Vector2(normalScale,normalScale),map:map??null,
      envMapIntensity:metalness>.55?1.15:.78})
    return m
  }
  const gold=pbr('Electrum',.265,.83,metal,.42)
  const steel=pbr('Blued steel',.28,.75,metal,.55)
  const pearl=pbr('Moonstone enamel',.255,.42,metal,.46)
  const enamel=pbr('Chrysocolla',.108,.47)
  enamel.emissive.set(0x007d95)
  enamel.emissiveIntensity=.27
  enamel.envMapIntensity=1.93
  crystal(enamel)
  const glow=pbr('Aether',.13,.34)
  glow.emissive.set(0x2fd4ff)
  glow.emissiveIntensity=.36
  crystal(glow)
  const wing=pbr('Alicorn',.285,.36,silk,.24)
  wing.emissive.set(0x7ebbc9)
  wing.emissiveIntensity=.18
  feather(wing)
  const skin=new T.MeshPhysicalMaterial({name:'Throat',roughness:.577,metalness:0,specularIntensity:.364,
    envMapIntensity:.59,sheen:.047,sheenColor:0xe8baa0,sheenRoughness:.84,
    vertexColors:true,normalMap:hide,normalScale:new T.Vector2(.082,.082),side:T.DoubleSide})
  const light=new T.MeshBasicMaterial({name:'Halo',vertexColors:true,blending:T.AdditiveBlending,
    transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide})
  light.forceSinglePass=true
  return {
    cloth:woven(pbr('Astral brocade',.58,.12,silk,.51,brocade),.085),
    satin:woven(pbr('Pearlescent lamé',.44,.15,silk,.39,brocade),.125),
    leather:pbr('Kidskin',.445,.08,hide,.78),
    skin,
    gold,steel,pearl,enamel,glow,wing,light,
  }
}

export function disposeMaterials(m:Palette) {
  const maps=new Set<T.Texture>()
  Object.values(m).forEach(v=>{
    if(v instanceof T.MeshStandardMaterial){
      if(v.map)maps.add(v.map)
      if(v.normalMap)maps.add(v.normalMap)
    }
    v.dispose()
  })
  maps.forEach(v=>v.dispose())
}
