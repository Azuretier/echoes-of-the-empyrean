import * as T from 'three'
import albedo from './lucia.png'
import {skinResponse} from './skinResponse'
import type {Look} from './types'
import {initialLook} from './types'

let portrait:T.Texture | undefined
export async function loadSkin(){
  if(!portrait) {
    portrait=await new T.TextureLoader().loadAsync(albedo)
    portrait.colorSpace=T.SRGBColorSpace
    portrait.anisotropy=4
    portrait.name='Lucia • complexion'
  }
  return portrait
}
// Packed, seamless procedural microrelief. The shader attenuates it at
// distance via the mip chain. R G slope, B roughness, A pigment variation.
function pores(){
  const n=256
  const bytes=new Uint8Array(n*n*4)
  let seed=51
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const field=Float32Array.from({length:n*n},()=>random()*.13)
  const id=(x:number,y:number)=>(x&(n-1))+(y&(n-1))*n
  for(let i=0;i<3400;i++){
    const x=random()*n,y=random()*n,r=.6+random()*2,amp=.1+random()*.65
    for(let v=Math.floor(y-4);v<y+4;v++)
      for(let u=Math.floor(x-4);u<x+4;u++){
        const t=((x-u)**2+(y-v)**2)/(r*r)
        field[id(u,v)]+=amp*(-Math.exp(-t*1.8)+.25*Math.exp(-t*.6))
      }
  }
  for(let i=0;i<n*n;i++){
    const x=i%n,y=i>>8
    const h=(dx:number,dy:number)=>field[id(x+dx,y+dy)]
    bytes[i*4]=T.MathUtils.clamp(128+155*(h(1,0)-h(-1,0)),0,255)
    bytes[i*4+1]=T.MathUtils.clamp(128+155*(h(0,1)-h(0,-1)),0,255)
    bytes[i*4+2]=T.MathUtils.clamp(125+field[i]*128+random()*20,0,255)
    bytes[i*4+3]=random()*255
  }
  const t=new T.DataTexture(bytes,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}
const texture=pores()
let skinOwners=0
const warmDiffusion=T.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `// Vary the angular spread per colour channel. Red diffuses farthest.
    float nlSkin = dot(geometryNormal, directLight.direction);
    vec3 scatter = saturate((vec3(nlSkin)+vec3(.39,.195,.115))/vec3(1.39,1.195,1.115));
    vec3 warm = mix(vec3(dotNL),scatter,.74)*directLight.color;
    reflectedLight.directDiffuse += warm * BRDF_Lambert( material.diffuseColor );`
)
export function makeSkin(look:Look){
  const tint={value:new T.Color(look.skin)}
  const style={value:look.hairStyle}
  const mat=new T.MeshPhysicalMaterial({
    map:portrait,roughness: .54,metalness:0,specularIntensity:.36,envMapIntensity:.58,
    sheen:.045, sheenColor:0xe8baa0, sheenRoughness:.84
  })
  mat.name='Lucia • skin diffusion'
  // The export tool can temporarily have both the live face and a second
  // baking material. Retire the shared GPU maps when the last user leaves.
  ++skinOwners
  const release=()=>{
    mat.removeEventListener('dispose',release)
    if(--skinOwners===0){
      portrait?.dispose()
      texture.dispose()
    }
  }
  mat.addEventListener('dispose',release)
  mat.onBeforeCompile=(shader)=>{
    shader.uniforms.uTone=tint
    shader.uniforms.uStyle=style
    shader.uniforms.uPores={value:texture}
    shader.vertexShader='varying vec3 vRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position;')
    shader.fragmentShader='varying vec3 vRest; uniform float uStyle; uniform vec3 uTone; uniform sampler2D uPores;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>',warmDiffusion)
      .replace('#include <map_fragment>',`
        vec2 loc=vec2(abs(vRest.x),vRest.y);
        vec4 grain=texture2D(uPores, vMapUv*8.);
        // The hairline, rear vault and underside of the jaw are continuously
        // shaded. The albedo contributes only within the facial features.
        float temple=1.-smoothstep(55.,70.,loc.x+max(0.,loc.y-18.)*.44);
        float border=(1.-smoothstep(53.,65.,loc.y))*smoothstep(-114.7,-106.,loc.y);
        float jawLine=(1.-smoothstep(51.,62.,loc.x+max(0.,-loc.y-66.)*.72));
        float faceWeight=temple*border*smoothstep(16.,55.,vRest.z)*mix(1.,jawLine,smoothstep(53.,76.,-loc.y));
        vec2 coord=clamp(vMapUv,vec2(.04,.01),vec2(.96,.985));
        vec3 lifted=texture2D(map,coord).rgb;
        vec3 corrected=pow(max(lifted,vec3(.00001)),vec3(1.03,1.04,1.03))*vec3(1.04,1.055,1.085);
        float mandible=smoothstep(-115.,-47.,loc.y);
        vec3 base=vec3(.836,.805,.792)*(.91+.09*mandible);
        float subaural=1.-smoothstep(5.,38.,length(vec2((vRest.z-3.)*.94,loc.y+34.)));
        base*=mix(vec3(1.),vec3(.874,.796,.822),subaural*smoothstep(40.,61.,loc.x));
        float xH=vRest.x;
        float heightAO=63.-.0106*xH*xH;
        if(uStyle<.5)heightAO=min(heightAO,55.-.75*xH+.002*xH*xH);
        if(uStyle>1.5)heightAO=min(heightAO,59.-abs(xH)*.71);
        float tempBlur=smoothstep(heightAO-28.,heightAO+7.,loc.y);
        float templeAO=.48*smoothstep(26.,78.,loc.y+.56*loc.x)+.63*smoothstep(38.,73.,loc.x)*smoothstep(-64.,30.,loc.y)+tempBlur*.76;
        // Soft hairline occlusion, chin bounce and pigment below the brow.
        float under=smoothstep(68.,112.,-loc.y)*(1.-smoothstep(28.,69.,vRest.z));
        vec3 hue=corrected/vec3(1.,.716,.578);
        vec3 albedo=mix(base,hue,faceWeight)*uTone;
        // Blood-rich tissue at the lips and cheeks.
        vec2 lips=(loc-vec2(0.,-72.7))/vec2(24.,10.5);
        float lip=(1.-smoothstep(.72,1.10,length(lips)))*smoothstep(.09,.25,lifted.r-lifted.g);
        vec2 blush=(loc-vec2(37.,-24.))/vec2(19.,13.);
        albedo*=mix(vec3(1.),vec3(1.04,.895,.92),exp(-dot(blush,blush)));
        albedo*=mix(vec3(1.),vec3(.98,.78,.83),lip);
        float brow=exp(-pow(abs(loc.y-14.)/6.6,2.))*smoothstep(6.,20.,loc.x)*(1.-smoothstep(50.,65.,loc.x));
        albedo*=mix(vec3(1.),vec3(.79,.75,.72),brow*smoothstep(21.,63.,vRest.z));
        albedo*=1.-min(.45,templeAO*.33+under*.26);
        albedo*=1.-.077*(1.-smoothstep(0.,3.6,abs(loc.y+72.23)))*(1.-smoothstep(12.,25.,loc.x));
        diffuseColor.rgb=albedo*(.719+.045*grain.a);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=mix(.584,.345,lip)+(grain.b-.52)*.18;
        roughnessFactor-=.082*exp(-loc.x*loc.x*.0045)*smoothstep(-56.,-40.,loc.y);
      `)
      .replace('#include <normal_fragment_maps>',`
        // Microscopic slopes are resolved on the continuously moving surface.
        vec3 N0=normal;
        vec3 tx=normalize(cross(vec3(0.,1.,.001),N0));
        normal=normalize(N0+(tx*(grain.x-.5)+cross(N0,tx)*(grain.y-.5))*(.135+.075*faceWeight));
      `)
      .replace('#include <opaque_fragment>',`
        float peach=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        outgoingLight += diffuseColor.rgb*vec3(.11,.053,.032)*peach;
        #include <opaque_fragment>
      `)
  }
  mat.customProgramCacheKey=()=> 'lucia.skin.v1'
  function update(l:Look){
    tint.value.set(l.skin)
    style.value=l.hairStyle
    skinResponse(mat,tint.value)
  }
  update(look)
  return {mat,update}
}

export function makeEye(look:Look){
  const iris = {value:new T.Color(look.eyes)}
  const gaze = {value:new T.Vector2()}
  const pupil={value:.337}
  const mat=new T.MeshPhysicalMaterial({
    roughness:.32,specularIntensity:.21,envMapIntensity:.36,
    clearcoat:.30,clearcoatRoughness:.126
  })
  mat.name='Lucia • cornea and iris'
  mat.onBeforeCompile=(s)=>{
    Object.assign(s.uniforms,{uIris:iris,uGaze:gaze,uPupil:pupil})
    s.vertexShader='varying vec3 vOrb;varying vec2 vLocalView;varying vec2 vLids;\n'+s.vertexShader
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vOrb=transformed;
      vec3 ray=normalize(-mvPosition.xyz);
      vLocalView=vec2(dot(ray,normalize(normalMatrix[0])),dot(ray,normalize(normalMatrix[1])));
      vLids=uv;
    `)
    s.fragmentShader=`
      varying vec3 vOrb;
      varying vec2 vLocalView;
      varying vec2 vLids;
      uniform vec3 uIris;
      uniform vec2 uGaze;
      uniform float uPupil;
      float randomValue(float u){return fract(sin(u)*43758.5453);}
      // Integer periods keep the angular seam closed at both sides of atan.
      float fiber(float phi,float cycles,float drift){
        float v=(phi*.15915494309+.5)*cycles+drift;
        float i=floor(v);
        return mix(randomValue(mod(i,cycles)),randomValue(mod(i+1.,cycles)),smoothstep(0.,1.,fract(v)));
      }
      float dotGlint(vec2 pos,vec2 origin, float s){vec2 p=(pos-origin)*s;return exp(-dot(p,p));}
    `+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      float side=sign(vOrb.x);
      vec2 surface=vec2(vOrb.x-side*32.06, vOrb.y+.63);
      // Offset the recessed iris by the refracted view through the curved cornea.
      vec2 local=(surface-uGaze)/6.64;
      vec2 recessed=local-vLocalView*.16*(1.-.46*min(length(local),1.));
      float r=length(recessed);
      float phi=atan(recessed.y,recessed.x);
      float e=smoothstep(.925,1.008,r);
      float penumbra=mix(.185,.894,smoothstep(.0,.785,1.-vLids.y));
      float caruncle=1.-smoothstep(.05,.145,vLids.x);
      float colliculus=mix(.29,.94,smoothstep(0.,.28,1.-vLids.x));
      vec3 sclera=mix(vec3(.242,.147,.156),vec3(.393,.39,.402),smoothstep(0.,.38,vLids.x));
      sclera=mix(sclera,vec3(.28,.085,.096),caruncle*.83);
      float cushion=smoothstep(.025,.22,1.-vLids.x)*smoothstep(.055,.30,vLids.x);
      sclera*=mix(vec3(.84,.66,.65),vec3(1.),cushion);
      // Soft occlusion of the wet globe under both lids. A few fine vessels
      // converge near the canthus and fade out well before the limbus.
      float scleraD=abs(vLids.y-.46);
      float depth=1.-.195*smoothstep(.07,.49,scleraD);
      float vessel=abs(sin(vLids.x*18.+sin(17.*vLids.y)+vLids.y*24.));
      float vein=(1.-smoothstep(.0,.17,vessel))*(1.-cushion)*smoothstep(.11,.31,vLids.y);
      sclera*=depth*mix(vec3(1.),vec3(1.,.89,.87),vein*.66);
      float offset=sin(phi*17.+r*6.);
      float fibres=fiber(phi,331.,offset*.64);
      float fine=fiber(phi,523.,offset*.49+sin(r*21.)*.82);
      float radial=fiber(phi,96.,offset*.59+.68*sin(11.*r));
      float inner=fiber(phi,44.,.5*offset);
      float striation=.275+.45*fibres+.375*radial+.139*fine;
      float arc=pow(max(0.,-recessed.y),1.25);
      vec3 stroma=uIris*(.394+.85*arc)*striation;
      float corona=uPupil+.155+.054*inner+.034*radial;
      float rim=(1.-smoothstep(.012,.115,abs(r-corona)));
      stroma+=vec3(.98,.632,.285)*(.163+.073*rim)*(1.-smoothstep(.30,.68,r))*(.31+inner);
      stroma+=vec3(.16,.392,.46)*(.118+.083*rim)*arc;
      stroma=mix(stroma,vec3(.018,.031,.046),smoothstep(.69,.994,r+striation*.035));
      stroma=mix(vec3(.003,.006,.013),stroma,smoothstep(uPupil,uPupil+.121,r+striation*.046));
      vec3 irisColour=mix(stroma,sclera*colliculus,e);
      irisColour*=.69+.31*smoothstep(0.,.145,vLids.y);
      float lowerLine=1.-smoothstep(.0,.049,vLids.y);
      float bead=smoothstep(.017,.029,vLids.y)*(1.-smoothstep(.03,.067,vLids.y));
      float glimmer=pow(.5+.5*cos(19.*vLids.x-4.*vLocalView.x+.5),4.);
      float crescent=exp(-dot(local-vec2(-.245,.332),local-vec2(-.245,.332))*6.5);
      totalEmissiveRadiance+=vec3(.21,.198,.171)*bead*(.29+.71*glimmer)*(.4+.6*cushion)
        + vec3(.040,.061,.092)*crescent*smoothstep(.0,.18,1.-vLids.y);
      irisColour=mix(irisColour,vec3(.53,.29,.26),.28*lowerLine);
      diffuseColor.rgb=irisColour*penumbra;
      // The bright reflection follows the camera at the air/cornea boundary.
      vec2 reflected=local-.41*vLocalView;
      float reflection=dotGlint(reflected,vec2(-.31,.285),11.)*1.84
                      + dotGlint(reflected,vec2(-.20,.34),15.)*.84
                      + dotGlint(reflected,vec2(.42,.125),19.)*.92
                      + dotGlint(reflected,vec2(.28,-.60),19.)*.13;
      totalEmissiveRadiance+=vec3(.91,.98,1.)*reflection*smoothstep(.0,.18,1.-vLids.y)
          +lowerLine*vec3(.13,.07,.07)+.095*stroma*(1.-e);
    `)
  }
  mat.customProgramCacheKey=()=> 'lucia.ocular.v2'
  return {mat,gaze:gaze.value,pupil,update:(l:Look)=>iris.value.set(l.eyes)}
}
export const neckReference=initialLook.skin

// Jaw and neck move on two different bone sets. Reconcile their diffuse term
// and normal in head space just under the ear, preserving the sharper shadow
// where the chin overlaps the throat. Lengths below are in millimetres.
export function blendThroat(socket:T.Group,face:T.MeshPhysicalMaterial,neck:T.MeshPhysicalMaterial){
  const fromWorld={value:new T.Matrix4()}
  for(const mat of [face,neck]){
    const original=mat.onBeforeCompile
    const throat=mat===neck
    mat.customProgramCacheKey=()=>throat?'lucia.throat.v2':'lucia.skin.v2'
    mat.onBeforeRender=()=>{fromWorld.value.copy(socket.matrixWorld).invert()}
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer)
      shader.uniforms.throatFromWorld=fromWorld
      shader.vertexShader='uniform mat4 throatFromWorld; varying vec3 vThroat;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`
          #include <project_vertex>
          vThroat=(throatFromWorld * modelMatrix * vec4(transformed,1.)).xyz * 1000.;
        `)
      shader.fragmentShader='uniform mat4 throatFromWorld; varying vec3 vThroat;\n'+shader.fragmentShader
        .replace('#include <lights_physical_pars_fragment>',warmDiffusion)
        .replace('#include <alphamap_fragment>',`
          #include <alphamap_fragment>
          vec3 q=vThroat;
          float throatRadius=length(vec2(q.x,q.z+12.));
          float edgeY=-96.+.47*(10.-q.z)+.0048*q.x*q.x;
          float collar=(1.-smoothstep(43.,62.,throatRadius))*(1.-smoothstep(5.,26.,abs(q.y-edgeY)));
          collar*=1.-smoothstep(6.,32.,q.z);
          vec3 transitionSkin=${throat?'diffuse / vec3(.792,.814,.805)':'uTone'}*vec3(.464,.418,.393);
          diffuseColor.rgb=mix(diffuseColor.rgb,transitionSkin,collar);
        `)
        .replace('#include <clearcoat_normal_fragment_begin>',`
          vec3 along=normalize(mat3(viewMatrix)*transpose(mat3(throatFromWorld))*vec3(q.x,-16.,q.z+12.));
          normal=normalize(mix(normal,along,.95*collar));
          #include <clearcoat_normal_fragment_begin>
        `)
    }
  }
}
