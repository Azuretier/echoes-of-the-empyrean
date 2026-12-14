import * as T from 'three'
import skyURL from '../sky.png'
import radianceURL from '../art/sky.pmrem?url'

/** PMREM stored in split bytes to avoid a slow cubemap convolution on launch.
 * Precomputation is reproducible with tools/reflections.py.
 */
export async function reflections(){
  const response=await fetch(radianceURL)
  const bytes=new Uint8Array(await new Response(
    response.body!.pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer())
  const size=384*512
  const px=new Uint16Array(size*4)
  for(let i=0;i<size;i++){
    for(let c=0;c<3;c++)px[4*i+c]=(bytes[c*size+i]<<8)|bytes[(c+3)*size+i]
    px[4*i+3]=15360
  }
  const t=new T.DataTexture(px,384,512,T.RGBAFormat,T.HalfFloatType)
  t.mapping=T.CubeUVReflectionMapping
  t.minFilter=t.magFilter=T.LinearFilter
  t.name='Alabaster • prefiltered sky'
  t.needsUpdate=true
  return t
}
export async function atmosphere(){
  const tex=await new T.TextureLoader().loadAsync(skyURL)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const uniforms={
    pano:{value:tex},t:{value:0},daybreak:{value:0},dusk:{value:0}, title:{value:0}, height:{value:0}
  }
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:true,
    uniforms,
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vRay=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }
    `,
    fragmentShader:`
      varying vec3 vRay;
      uniform float t,daybreak,dusk,title,height;
      uniform sampler2D pano;
      float noise(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1371);
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      vec3 sky(vec3 d){
        float angle=atan(d.x,-d.z);
        float x=fract(.248+angle*.15915494);
        float y=.511+asin(clamp(d.y,-1.,1.))*.382;
        x+=.00072*sin(t*.043+angle*2.+y*4.)*smoothstep(.47,.8,y);
        // Blend two continuations across the longitude seam. Keep a pole
        // gradient for looking straight up while airborne.
        float u=.032+.936*x;
        vec2 uv=vec2(u,y);
        vec3 c=textureLod(pano,uv,0.).rgb;
        if(x<.026)c=mix(textureLod(pano,vec2(u+.936,y),0.).rgb,c,.5+.5*smoothstep(.0,.026,x));
        if(x>.974)c=mix(textureLod(pano,vec2(u-.936,y),0.).rgb,c,.5+.5*(1.-smoothstep(.974,1.,x)));
        c=mix(c,vec3(.017,.088,.238),smoothstep(.837,1.,d.y));
        c=mix(c,vec3(.68,.792,.91),smoothstep(.795,1.,-d.y));
        return c;
      }
      void main(){
        vec3 d=normalize(vRay);
        vec3 c=sky(d);
        vec3 sunVec=normalize(vec3(.763,.344,-.636));
        float a=max(0.,dot(sunVec,d));
        float bloom=pow(a,25.)*.142+pow(a,580.)*.76;
        vec3 warm=vec3(1.,.69,.344);
        float rays=sin(atan(d.x-sunVec.x,d.y-sunVec.y)*47.+.07*t)*.5+.5;
        c=c*vec3(.765,.899,1.06)*.90+warm*(bloom+.037*rays*pow(a,6.));
        // The sea below the islands has a separate translation from the sky.
        float below=smoothstep(.025,.28,-d.y);
        if(below>.0){
          vec3 parallax=normalize(d*(99.+height)+vec3(sin(cameraPosition.x*.006)*32.,0.,sin(cameraPosition.z*.006)*32.));
          vec3 low=sky(normalize(parallax+vec3(sin(.0044*t),0.,sin(.00307*t))*.17));
          c=mix(c,low*vec3(.84,.93,1.03),.56*below);
        }
        vec3 amber=vec3(1.13,.63,.51)*pow(max(c,vec3(0.)),vec3(.89,.84,.70));
        c=mix(c,amber,daybreak*.55);
        // Moonlit viewing stage.
        c=mix(c,vec3(.015,.039,.087)+c*vec3(.048,.10,.245),dusk);
        c+=dusk*vec3(.47,.68,1.)*step(.9987,noise(floor(d.xy*447.+d.z*17.)));
        c+=.016*title;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const mesh=new T.Mesh(new T.BoxGeometry(3,3,3),mat)
  mesh.frustumCulled=false
  mesh.name='Above the cloud sea'
  mesh.renderOrder=3000
  return {mesh,uniforms,dispose:()=>{mesh.removeFromParent();mesh.geometry.dispose();mat.dispose();tex.dispose()}}
}
