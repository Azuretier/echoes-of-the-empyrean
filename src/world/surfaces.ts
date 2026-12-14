import * as T from 'three'
import stone from './tile/travertine.webp'
import stoneN from './tile/travertine-n.webp'
import pavers from './tile/flagstone.webp'
import paversN from './tile/flagstone-n.webp'
import cliff from './tile/basalt.webp'
import cliffN from './tile/basalt-n.webp'
import bark from './tile/cedar.webp'
import barkN from './tile/cedar-n.webp'
import grass from './tile/meadow.webp'
import grove from './tile/leaves.webp'
import silk from './tile/pennant.webp'
import spray from './tile/spray.webp'
import { inlay, lancet } from './inlay'

export type Surface = 'stone'|'gold'|'gem'|'far'|'grove'|'cloth'|'glow'|'shade'|'basalt'|'bark'|'water'|'fall'|'paver'|'dial'|'soil'|'enamel'|'window'
type Clock = { value: number }

function drift(mat:T.Material, clock:Clock, kind:'grove'|'cloth'){
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=shader=>{
    shader.uniforms.aerieTime=clock
    const deform=kind==='cloth'?`
      float hang = 1.-uv.y;
      float phase = 4.5 * position.y + 2.8 * uv.x + aerieTime*2.2;
      transformed.x += hang * (.24 + .14*sin(phase*.4));
      transformed.z += hang * (.17 + .093*cos(phase*.8 - 2.*uv.x));
    `:`
      float base = floor((1.-uv.y)*3.);
      float leaf = 1.-fract((1.-uv.y)*3.);
      float sway = (base<.5 ? .067 : base>1.5 && uv.x>.5 ? .064*(1.-leaf) : .092*leaf*leaf);
      float wind = (position.x*1.7 + position.y*.42 - position.z*.87);
      transformed.x += sway * (sin(aerieTime*1.7 - wind*.33)+.42*cos(wind*1.6 - 2.71*aerieTime));
      transformed.z += sway * (.41*sin(wind*.78 - 1.97*aerieTime));
    `
    shader.vertexShader='uniform float aerieTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+deform)
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      #ifdef ALPHA_TO_COVERAGE
        float hi=clamp(.56*fwidth(diffuseColor.a),.063,.37);
        diffuseColor.a=smoothstep(max(.01,alphaTest-hi),alphaTest+hi,diffuseColor.a);
        if(diffuseColor.a<=0.)discard;
      #else
        #include <alphatest_fragment>
      #endif
    `)
    if(kind==='grove')shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`
        bool floret=(vMapUv.y>.333 && vMapUv.y<.667 && vMapUv.x>.5)
          || (vMapUv.y<.333 && vMapUv.x<.5);
        float stem=floret?smoothstep(.015,.11,diffuseColor.g-diffuseColor.r):0.;
        diffuseColor.rgb*=mix(vColor,vec3(.86,.95,.97),stem);
      `)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace('#include <opaque_fragment>','outgoingLight += diffuseColor.rgb * vec3(.14,.14,.125);\n#include <opaque_fragment>')
  }
  return mat
}
function cascade(map:T.Texture,clock:Clock,fall:boolean){
  const m=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=>fall?'waterfall':'pool'
  m.onBeforeCompile=shader=>{
    shader.uniforms.aerieTime=clock
    shader.vertexShader='varying vec3 stWP;\n'+shader.vertexShader.replace('#include <project_vertex>','stWP = (modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    shader.fragmentShader='varying vec3 stWP;\nuniform float aerieTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',fall?`
      vec2 q=vMapUv;
      vec2 thead=vec2(q.x,q.y*3.4+aerieTime*.77);
      float streams = texture2D(map,thead).r;
      float lace=texture2D(map, vec2(q.x*.55, q.y*1.54 + aerieTime*.42)).g;
      float mask=abs(2.*q.x-1.);
      float index=streams*.51+lace*.49;
      float d=1.-smoothstep(.84,1.08,mask-.23*(index-.44));
      float foam=smoothstep(.88,1.,q.y+index*.075);
      diffuseColor.rgb=mix(vec3(.07,.48,.66),vec3(.72,.98,1.35),smoothstep(.19,.88,index)+foam*.42);
      diffuseColor.a=d*(.27+.74*index)*smoothstep(.007,.48,q.y);
    `:`
      float depth=smoothstep(.03,3.8,vMapUv.x);
      vec2 a=stWP.xz*.077;
      vec3 vl=normalize(cameraPosition-stWP);
      vec3 p1=texture2D(map,a+vec2(aerieTime*.012,-aerieTime*.042)).rgb;
      vec3 p2=texture2D(map,a.yx*.85+vec2(aerieTime*.012,aerieTime*.038)).rgb;
      vec2 n=p1.rg+p2.gr-1.;
      vec3 nc=normalize(vec3(n.x*.27,1.,n.y*.27));
      vec3 refl=reflect(-vl,nc);
      float rim=pow(1.-clamp(dot(vl,nc),0.,1.),3.);
      float caustic=pow(1.-abs(p1.b+p2.b-1.),21.);
      float glint=pow(max(dot(refl,normalize(vec3(-46.,63.,-33.))),0.),1024.);
      float foam=1.-smoothstep(.1,.33,vMapUv.x-p2.b*.11+.068*p1.b);
      vec3 pool=mix(vec3(.011,.28,.313),vec3(.005,.109,.214),depth);
      vec3 reflection=mix(vec3(.06,.28,.39),vec3(.72,1.,1.34),smoothstep(-.27,.5,refl.y));
      reflection*=.71+.48*p2.b;
      diffuseColor.rgb=mix(pool,reflection,min(.87,.074+rim*.89))
        +vec3(.49,.92,.92)*((.17-.11*depth)*caustic+.29*foam)+glint*4.8;
      diffuseColor.a=.735+.14*rim+.097*p1.b+.064*depth;
    `)
  }
  return m
}
// Cool scattering builds from the cloud sea upward, separate from camera
// fog. Compute at vertices; this pass adds no offscreen targets.
function blueDistance(mat:T.Material,cliff=false){
  const current=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'|aerieTint'+(cliff?'1':'0')
  mat.onBeforeCompile=(shader,renderer)=>{
    current.call(mat,shader,renderer)
    shader.vertexShader='varying vec2 valley;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 loc=(modelMatrix*vec4(transformed,1.)).xyz;
      vec3 sight=loc-cameraPosition;
      float farField=smoothstep(8.,150.,length(sight));
      float low=1.-smoothstep(-31.,12.,loc.y);
      float sun=max(0.,dot(normalize(sight),vec3(-.819,.245,-.546)));
      valley=vec2(0.15*farField+low*(.13+.42*farField)+.16*(1.-smoothstep(-27.,-14.,loc.y)),
         farField*sun*sun*sun*sun*sun*sun);
    `)
    shader.fragmentShader='varying vec2 valley;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
      #include <fog_fragment>
      #ifdef USE_FOG
        vec3 haze=mix(fogColor*vec3(.91,.963,1.02),vec3(1.,.84,.68),valley.y*.64);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,min(.761,valley.x+valley.y*.15));
      #endif
    `)
  }
}

function penumbra():T.Texture{
  const w=128, data=new Uint8Array(w*w*4)
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const d=Math.hypot((i+.5)*2/w-1,(j+.5)*2/w-1),t=1-Math.min(1,d)
    const k=(j*w+i)*4
    data[k]=data[k+1]=data[k+2]=255
    data[k+3]=Math.round(255*t*t*(3-2*t))
  }
  const tex=new T.DataTexture(data,w,w)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}

export class Palette {
  readonly material:Record<Surface,T.Material>
  readonly clock:Clock={value:0}
  readonly maps:T.Texture[]=[]
  readonly ready:Promise<void>
  constructor(){
    const loader=new T.TextureLoader(), pending:Promise<void>[]=[]
    const tex=(url:string,normal=false,repeat=true,aniso=2)=>{
      let done!:(value:void)=>void
      pending.push(new Promise<void>(resolve=>{done=resolve}))
      const t=loader.load(url,()=>done(),undefined,()=>done())
      if(!normal)t.colorSpace=T.SRGBColorSpace
      if(repeat)t.wrapT=t.wrapS=T.RepeatWrapping
      t.anisotropy=aniso
      this.maps.push(t)
      return t
    }
    const shadow=penumbra(),veins=tex(stone),stoneNormal=tex(stoneN,true),
      flagstone=tex(pavers,false,true,8),flagstoneNormal=tex(paversN,true,true,8),
      water=tex(spray,true),dialMap=inlay()
    const windowMap=lancet()
    this.maps.push(shadow,dialMap,windowMap)
    const standard=(params:T.MeshStandardMaterialParameters)=>new T.MeshStandardMaterial({vertexColors:true,...params})
    const lambert=(params:T.MeshLambertMaterialParameters)=>new T.MeshLambertMaterial({vertexColors:true,...params})
    this.material={
      stone:standard({map:veins,normalMap:stoneNormal,roughness:.66,metalness:.04}),
      paver:standard({map:flagstone,normalMap:flagstoneNormal,normalScale:new T.Vector2(.9,.9),roughness:.53,metalness:.055,color:0xe4e9eb}),
      // The map already contains subpixel coverage for the engraved circles.
      dial:standard({map:dialMap,transparent:true,depthWrite:false,alphaTest:.015,metalness:.61,roughness:.38,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),
      gold:standard({metalness:.77,roughness:.285,envMapIntensity:1.2}),
      gem:standard({metalness:.45,roughness:.11,emissive:0x0f6e91,envMapIntensity:1.6}),
      enamel:standard({metalness:.37,roughness:.255,envMapIntensity:1.2}),
      bark:lambert({map:tex(bark),normalMap:tex(barkN,true)}),
      basalt:lambert({map:tex(cliff),normalMap:tex(cliffN,true),normalScale:new T.Vector2(.76,.76)}),
      soil:lambert({map:tex(grass),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
      far:lambert({map:veins}),
      window:lambert({map:windowMap}),
      grove:drift(lambert({map:tex(grove,false,false),alphaTest:.285,side:T.DoubleSide}),this.clock,'grove'),
      cloth:drift(lambert({map:tex(silk,false,false,4),alphaTest:.39,side:T.DoubleSide}),this.clock,'cloth'),
      glow:new T.MeshBasicMaterial({map:shadow,blending:T.AdditiveBlending,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}),
      shade:new T.MeshBasicMaterial({map:shadow,color:0x213454,opacity:.58,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}),
      water:cascade(water,this.clock,false),fall:cascade(water,this.clock,true)
    }
    for(const key of ['stone','far','window','basalt','bark','grove','gold','gem','enamel','fall','cloth'] as Surface[]){
      blueDistance(this.material[key])
    }
    this.ready=Promise.all(pending).then(()=>{})
  }
  sampleMask(enabled:boolean){
    if(this.material.grove.alphaToCoverage===enabled)return
    for(const kind of ['grove','cloth','soil'] as const){
      const m=this.material[kind]
      m.alphaToCoverage=enabled
      m.needsUpdate=true
    }
  }
  dispose(){
    for(const m of Object.values(this.material))m.dispose()
    for(const map of this.maps)map.dispose()
  }
}
