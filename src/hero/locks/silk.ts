import * as T from 'three'
import { clamp, mix, pi, seedStream } from './fibres'

/**
 * A tile of grooming data, packed in linear space. R controls pigment,
 * G offsets the scattering cone, B breaks the silhouette into filaments,
 * and A adds fine independent fibre highlights. The warp is periodic in
 * both directions so trimmed/extended guides share the same atlas.
 */
export function spindle() {
  const width=1024, height=256
  const data=new Uint8Array(width*height*4)
  const rand=seedStream(3319541)
  const noise=(n:number) => {
    const a=Float32Array.from({length:n},()=>rand(-1,1))
    return (u:number) => {
      const p=u*n/width, i=Math.floor(p), f=p-i
      return mix(a[i&(n-1)],a[(i+1)&(n-1)],f*f*(3-2*f))
    }
  }
  const tuft=noise(32), fine=noise(512), dye=noise(1024), shine=noise(512)
  const fibres=noise(256), gaps=noise(1024), turn=noise(8)
  const wave=(k:number, l:number, n:number)=>Float32Array.from({length:width},
    (_,i)=>k*Math.sin(2*pi*(i/width*l+n)))
  const warp1=wave(5.2,6,0),warp2=wave(2.15,14,.153),warp3=wave(.84,39,.811)
  for(let y=0;y<height;y++){
    const v=y*2*pi/height
    const a=Math.sin(v),b=Math.cos(v*2+.7),c=Math.sin(v*4-.312)
    const w=Math.sin(v+.4)
    for(let x=0;x<width;x++){
      const i=(x+y*width)*4
      const u=x+a*warp1[x]+b*warp2[x]+c*warp3[x]+w*turn(x)*6.3
      const t=tuft(u), f=fibres(u), m=fine(u), glint=dye(u+.65*c)
      data[i  ]=clamp(.5+.19*t+.245*f+.157*m+.233*glint)*255
      data[i+1]=clamp(.5+.16*t+.23*f+.21*shine(u)+.04*a)*255
      data[i+2]=clamp(.56+.42*gaps(u)+.22*f+.11*m)*255
      data[i+3]=clamp(.5+.22*m+.45*shine(u+.11)) *255
    }
  }
  const tex=new T.DataTexture(data,width,height,T.RGBAFormat)
  tex.name='Silk • fibre tilt, pigment and density'
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=2
  tex.needsUpdate=true
  return tex
}

/** Uniforms are shared by colour and shadow passes. */
export function silkUniforms(){
  return {
    atlas:{value:spindle()},
    chestFromHead:{value:new T.Matrix4()},
    drift0:{value:new T.Vector2()},
    drift1:{value:new T.Vector2()},
    drift2:{value:new T.Vector2()},
    silkTime:{value:0},
    gust:{value:0},
    wingLift:{value:0},
  }
}

const bendCode = /* glsl */`
attribute vec4 flow;
attribute vec4 dye;
uniform mat4 chestFromHead;
uniform float silkTime;
uniform float gust;
uniform float wingLift;
uniform vec2 drift0;
uniform vec2 drift1;
uniform vec2 drift2;
varying vec4 vDye;
varying vec3 vFibre;
varying vec2 vSilk;
mat3 curl(float forward, float side){
  float f=cos(forward),g=sin(forward),h=cos(side),i=sin(side);
  return mat3(h,i,0.,-f*i,f*h,g,g*i,-g*h,f);
}
`

const sweep = /* glsl */`
// Blend into the moving shoulder frame below the nape. A short front
// drape is pinned to the outside of the cuirass, beyond its raised rim.
vec3 P = position;
float fall = smoothstep(0.025,0.185,-P.y);
float back = 1.-smoothstep(-.022,.05,P.z);
float t = clamp((-P.y-.071)*1.91,0.,1.);
vec2 swing = mix(mix(drift0,drift1,t),mix(drift1,drift2,t),t);
float phase = flow.w*mix(.19,1.,smoothstep(.087,.404,-P.y));
float wind = sin(2.05*silkTime-6.2*t+phase)*.008
           + sin(3.5*silkTime-5.1*t+phase*.34)*(.009+.014*gust);
float flutter = sin(2.6*silkTime-6.1*t+phase*1.3)*(.012+.013*gust);
float side = fall*(swing.x + wind) * mix(.29,1.,back);
float aft = fall*mix(-.014-.07*abs(swing.y)+.5*flutter,swing.y+flutter,back);
mat3 Q = curl(aft,side);
vec3 pivot = vec3(0.,-.075,mix(.116,-.161,back));
vec3 B = Q*(P-pivot) + pivot;
// The cuirass shields the locks that drape in front. Their free ends
// lift around the edge of its pauldron, with a gentler independent sway.
float veil = smoothstep(.026,.062,P.z)*smoothstep(.087,.395,-P.y);
float loosen = veil*gust;
B.x += sign(P.x)*loosen*(.084+.013*gust+.63*wind)+veil*.13*flutter;
B.y += loosen*(.033+.017*gust+.33*flutter);
B.z -= loosen*(.047+.28*wind);
// The shoulder feathers lift as they open. Keep the long lower layers
// behind their raised edge without moving the roots or the jewellery.
float mantle=wingLift*back*smoothstep(.047,.226,-P.y);
B.z -= mantle*(.024+.015*smoothstep(.047,.168,abs(P.x)));
B.x *= 1.-.052*mantle;
B.y += mantle*(.003+.006*abs(swing.y));
B.x += (1.-back)*smoothstep(.005,.088,-P.y)*(.064*wind);
mat3 rot = mat3(chestFromHead);
float attachment = smoothstep(.008,mix(.205,.344,back),-P.y);
vec3 carried=(chestFromHead*vec4(B,1.)).xyz;
// Counter the rise of the shoulder attachment. At the steepest bank
// a second correction keeps the moving shaft from folding over itself.
float rise=(chestFromHead*vec4(0.,-.07,-.146,1.)).y+.07;
float pull=back*max(0.,rise);
carried.y-=(.67+.74*wingLift)*pull;
carried.z-=.59*wingLift*pull;
P = mix(B,carried,attachment);
mat3 strandTransform = (mat3(1.)*(1.-attachment)+rot*attachment)*Q;
vFibre = normalMatrix * strandTransform * flow.xyz;
vDye = dye;
vSilk = uv;
`

const common = /* glsl */`
varying vec4 vDye;
varying vec3 vFibre;
varying vec2 vSilk;
uniform sampler2D atlas;
vec4 filament;
vec3 hairT;
`

const sample = /* glsl */`
filament = texture2D(atlas,vSilk);
float d = abs(vDye.x);
float strandCoverage = 1.-smoothstep(.49,1.,d);
float alpha = vDye.y * strandCoverage * (.36+1.10*filament.b);
#ifdef TRANSLUCENT_SILK
  alpha = mix(vDye.y * strandCoverage,alpha,.56);
  if (alpha < .029) discard;
  diffuseColor.a = min(1.,alpha * (.13+.86*alpha));
#elif defined(ALPHA_TO_COVERAGE)
  // Vary the sample mask across a strand's boundary. Keep the same
  // threshold for the centre, and leave translucent flyaways independent.
  float halfEdge = clamp(.58*fwidth(alpha),.064,.353);
  diffuseColor.a = smoothstep(.405-halfEdge,.405+halfEdge,alpha);
  if (diffuseColor.a <= 0.) discard;
#else
  if (alpha < .405) discard;
#endif
float dyeLight = smoothstep(.04,.75,dot(diffuseColor.rgb,vec3(.299,.587,.114)));
float pigment = (.098+.96*filament.r+1.445*filament.r*filament.r) * (1.-.47*d*d);
vec3 pearl=mix(vec3(.83,.84,.85),vec3(.328,.363,.434),dyeLight);
vec3 root=mix(vec3(.71,.757,.90),vec3(1.),smoothstep(.37,.89,vDye.z));
diffuseColor.rgb *= pearl * root * max(.028,pow(vDye.z,1.59) * pigment);
hairT = normalize(vFibre);
`

const scattering = /* glsl */`
varying vec3 vViewPosition;

struct LambertMaterial {
  vec3 diffuseColor;
  float specularStrength;
};

void RE_Direct_Lambert(const in IncidentLight light, const in vec3 p,
                        const in vec3 N,const in vec3 view,const in vec3 Nc,
                        const in LambertMaterial material, inout ReflectedLight sum){
  vec3 L = light.direction;
  float nl = dot(N,L);
  float front = clamp(nl*.7+.30,.0,1.);
  float cylindrical = sqrt(max(0.,1.-pow2(dot(hairT,L))));
  float translucency = max(-nl,.0)*(.09+.23*abs(vDye.x));
  vec3 pigment = material.diffuseColor;
  sum.directDiffuse += light.color * (front*.84+.11+translucency)
                  * mix(.58,1.,cylindrical) * pigment * RECIPROCAL_PI;

  // Shifted, anisotropic reflection and through-fibre scattering lobes.
  // The surface normal steers the cuticle tilt. Individual fibres sample
  // different offsets so the highlight breaks into fine moving strands.
  vec3 H=normalize(view+L);
  float B=dot(hairT,H);
  float W=dot(N,H);
  float variation=(filament.g-.5)*.31;
  float primary = exp2(-158. * pow2(B + W*(variation+.074)));
  float secondary = exp2(-48. * pow2(B + W*(variation-.19)));
  float glint=clamp((filament.a-.5)*1.75+.91,.12,1.65);
  float response = (.16+.84*front) * glint * vDye.w * smoothstep(.0,.74,vDye.z);
  response *= mix(.74,1.42,smoothstep(.036,.46,dot(diffuse,vec3(.3,.5,.2))));
  vec3 lobe = vec3(.127,.133,.161)*primary
            + (vec3(.023,.020,.017)+pigment*.157)*secondary;
  sum.directSpecular += light.color * response * lobe;
}

void RE_IndirectDiffuse_Lambert(const in vec3 irradiance, const in vec3 p,
                                 const in vec3 N,const in vec3 view,const in vec3 Nc,
                                 const in LambertMaterial material, inout ReflectedLight sum){
  vec3 tint=vec3(.94,.972,1.085);
  sum.indirectDiffuse += irradiance * RECIPROCAL_PI * material.diffuseColor * .71 * tint;
  float fresnel = pow2(1.-abs(dot(N,view)));
  float film = exp2(-5.5*pow2(dot(hairT,view)+.16));
  sum.indirectSpecular += irradiance * tint * (.004+.027*fresnel) * film
                       * (.3+filament.a) * vDye.w;
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`

/** Reuse Three's light lists, shadow sampling, fog and display transform. */
export function hairMaterials(links:ReturnType<typeof silkUniforms>){
  function compile<TMat extends T.Material>(m:TMat,pass:'colour'|'fine'|'shadow'){
    m.customProgramCacheKey=()=> 'silk-v3-'+pass
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,links)
      shader.vertexShader = bendCode + shader.vertexShader
        .replace('#include <uv_vertex>',sweep)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = strandTransform * normal;')
        .replace('#include <begin_vertex>', 'vec3 transformed=P;')
      shader.fragmentShader=(pass==='fine'?'#define TRANSLUCENT_SILK\n':'') + common + shader.fragmentShader
        .replace('#include <map_fragment>',sample)
        .replace('#include <lights_lambert_pars_fragment>',scattering)
        .replace('#include <normal_fragment_begin>',`
          vec3 normal=normalize(vNormal);
          normal *= dot(normal,vViewPosition)<.0 ? -1. : 1.;
        `)

        .replace('#include <envmap_fragment>',`
          outgoingLight += reflectedLight.directSpecular + reflectedLight.indirectSpecular;
        `)
    }
    return m
  }
  const core = compile(new T.MeshLambertMaterial({side:T.DoubleSide}), 'colour')
  const fine = compile(new T.MeshLambertMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}), 'fine')
  fine.forceSinglePass = true
  const shadow = compile(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}), 'shadow')
  core.name='Moonlit silk • strands'
  fine.name='Moonlit silk • filaments'
  return {core,fine,shadow}
}
