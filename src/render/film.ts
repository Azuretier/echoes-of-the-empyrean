import * as T from 'three'
import type {Quality} from '../level'

const vertex=`
varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
// Local four-tap contrast, with two extra samples along the detected edge.
// During low-preset gameplay this path skips depth reads, blur and bloom.
// Only the title uses the small, depth-tested lens pass.
const fastResolve=`
uniform sampler2D picture;
uniform vec2 px;
uniform float flash;
uniform float strength;
uniform sampler2D depth;
varying vec2 vUv;
const vec3 luma=vec3(.2126,.7152,.0722);
void main(){
 vec3 nw=texture2D(picture,vUv-px*.5).rgb;
 vec3 se=texture2D(picture,vUv+px*.5).rgb;
 vec3 ne=texture2D(picture,vUv+px*vec2(.5,-.5)).rgb;
 vec3 sw=texture2D(picture,vUv+px*vec2(-.5,.5)).rgb;
 vec3 c=texture2D(picture,vUv).rgb;
 vec3 avg=(nw+ne+sw+se)*.25;
 vec2 gradient=vec2(dot(ne+se-sw-nw,luma), dot(sw+se-nw-ne,luma));
 float lum=dot(avg,luma);
 float contrast=smoothstep(.035,.39,(abs(dot(avg-c,luma))+.103*length(gradient))/(lum+.145));
 vec2 t=vec2(-gradient.y,gradient.x)*px*.776/max(.002,length(gradient));
 vec3 corrected=(texture2D(picture,vUv-t).rgb+texture2D(picture,vUv+t).rgb)*.5;
 c=mix(c,mix(avg,corrected,.64),contrast*.706);
 if(strength>1.92&&texture2D(depth,vUv).r>.994){
   vec3 b=c;
   float n=1.;
   for(int i=0;i<9;i++){
     float j=float(i);
     vec2 u=vUv+vec2(cos(j*2.39996),sin(j*2.39996))*px*sqrt(.115+.071*j)*strength;
     float w=smoothstep(.943,.994,texture2D(depth,u).r);
     b+=texture2D(picture,u).rgb*w;
     n+=w;
   }
   c=b/n;
 }
 c=mix(vec3(dot(c,luma)),c,1.045);
 vec2 vign=vUv-.5;
 c*=1.-.37*pow(dot(vign,vign)*1.6,2.);
 c+=vec3(1.,.896,.71)*flash;
 gl_FragColor=vec4(clamp(c,vec3(0.),vec3(32.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const bright=`
varying vec2 vUv;
uniform sampler2D picture;
uniform vec2 px;
void main(){
 vec3 c=vec3(0.);
 for(int j=0;j<3;j++)for(int i=0;i<3;i++){
  vec3 s=texture2D(picture,vUv+vec2(float(i-1),float(j-1))*px*1.68).rgb;
  float lum=dot(s,vec3(.22,.67,.11));
  c+=min(s,vec3(6.))*(1.-1.14/max(lum,1.14));
 }
 gl_FragColor=vec4(c/9.,1.);
}`

// Disc sampling for lens blur and short-range depth occlusion.
// Midtones are protected during the grade so gold and skin remain distinct.
const film=`
uniform sampler2D picture,glow,depth;
uniform vec2 px;
uniform vec2 shift;
uniform float lens,strength,focus,farZ,nearZ,tanFov,night,flash,grain;
uniform bool ambientOcclusion;
varying vec2 vUv;
const vec3 Y=vec3(.2126,.7152,.0722);
float distanceZ(vec2 p){
 float d=texture2D(depth,p).r;
 return (nearZ*farZ)/(farZ-d*(farZ-nearZ));
}
vec3 viewPos(vec2 uv,float z){
 return vec3((uv*2.-1.+shift)*tanFov*vec2(px.y/px.x,1.)*z,-z);
}
float occlusion(float z,vec3 N,vec3 P,float rotation){
 float ao=0.;
 float radius=clamp(z*.085,.038,1.12);
 float span=clamp(radius/(2.*tanFov*z),px.y*2.,.044);
 for(int j=0;j<9;j++){
  float i=float(j);
  float angle=2.39996*i+rotation;
  vec2 u=vUv+vec2(cos(angle)*px.x/px.y,sin(angle))*(.085+.10*i)*span;
  vec3 D=viewPos(u,distanceZ(u))-P;
  float l=length(D);
  ao+=max(dot(N,D)/max(.00014,l)-.12,0.)*(1.-smoothstep(.025*radius,1.05*radius,l));
 }
 return min(.34,ao*.119);
}
vec3 trail(vec2 uv){
 vec2 t=1./vec2(textureSize(glow,0));
 vec3 halo=texture2D(glow,uv).rgb*1.6;
 for(int j=0;j<10;j++){
  float i=float(j);
  vec2 d=vec2(cos(2.39996*i),sin(2.39996*i))*(1.4+.48*i)*t;
  halo+=texture2D(glow,uv+d).rgb;
 }
 return halo/11.6;
}
vec3 antiAlias(vec2 uv,vec3 c){
 vec3 e=texture2D(picture,uv+vec2(px.x,0.)).rgb;
 vec3 w=texture2D(picture,uv-vec2(px.x,0.)).rgb;
 vec3 s=texture2D(picture,uv-vec2(0.,px.y)).rgb;
 vec3 n=texture2D(picture,uv+vec2(0.,px.y)).rgb;
 float l=dot(c,Y);
 float m=dot((e+w+s+n)*.25,Y);
 float edge=smoothstep(.09,.62,abs(l-m)/(m+.2));
 vec2 d=vec2(dot(n-s,Y),-dot(e-w,Y));
 vec2 span=d/max(length(d),.0001)*px*.52;
 vec3 f=(texture2D(picture,uv+span).rgb+texture2D(picture,uv-span).rgb)*.5;
 return mix(c,f,.59*edge);
}
void main(){
 float z=distanceZ(vUv);
 vec3 P=viewPos(vUv,z);
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 float r=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float angle=r*6.283185;
 vec3 c=texture2D(picture,vUv).rgb;
 if(ambientOcclusion&&z<58.){
   float occ=occlusion(z,N,P,angle);
   c*=1.-occ*vec3(.93,1.,1.);
 }
 c=antiAlias(vUv,c);
 float blur=smoothstep(lens,lens+max(.22,focus*.48),abs(focus-z))*strength;
 if(blur>.22){
   float total=1.;
   for(int j=0;j<15;j++){
     float i=float(j);
     vec2 o=vec2(cos(angle+2.39996*i),sin(angle+2.39996*i))*px*blur*sqrt((1.+i)/15.);
     float bz=distanceZ(vUv+o);
     float weight=smoothstep(lens*.55,lens+.038,abs(focus-bz));
     vec3 s=texture2D(picture,vUv+o).rgb;
     weight*=1.+min(2.6,dot(s,Y)*.46);
     c+=s*weight;
     total+=weight;
   }
   c/=total;
 }
 c+=trail(vUv)*.124;
 c+=vec3(1.,.896,.71)*flash;
 float lum=dot(c,Y);
 c=mix(vec3(lum),c,1.062);
 c=clamp(c,vec3(0.),vec3(32.));
 vec2 vign=(vUv-.5)*1.56;
 c*=1.-pow(dot(vign,vign)*.71,1.75)*(.275+.15*night);
 c=mix(c,c*vec3(1.02,.968,.96)+vec3(.002,.002,.007),.52);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb+=vec3((r-.5)*.0039*grain);
 #include <colorspace_fragment>
}
`

export class Film{
  private scene=new T.Scene()
  private plane=new T.PlaneGeometry(2,2)
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private quad:T.Mesh
  private hdr=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
  private flare=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  private uniforms={
    picture:{value:this.hdr.texture},glow:{value:this.flare.texture},depth:{value:this.hdr.depthTexture},
    px:{value:new T.Vector2()},shift:{value:new T.Vector2()}, nearZ:{value:.025},farZ:{value:600},tanFov:{value:1},focus:{value:3},
    lens:{value:1},strength:{value:0},night:{value:0},ambientOcclusion:{value:false},
    flash:{value:0},grain:{value:1}
  }
  private extract=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:bright,uniforms:{picture:this.uniforms.picture,px:this.uniforms.px},depthTest:false,depthWrite:false})
  private speed=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fastResolve,uniforms:this.uniforms,depthTest:false,depthWrite:false})
  private resolve=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:film,uniforms:this.uniforms,depthTest:false,depthWrite:false})
  private supported=false
  private size=new T.Vector2()
  private samples=-1
  private highSamples=0
  constructor(private gl:T.WebGLRenderer){
    this.supported=gl.extensions.has('EXT_color_buffer_float')
    // A WebGL 2 implementation can advertise 4x MSAA but restrict
    // half-float color attachments to fewer samples than RGBA8.
    if(this.supported){
      const ctx=gl.getContext() as WebGL2RenderingContext
      const available=ctx.getInternalformatParameter(ctx.RENDERBUFFER,ctx.RGBA16F,ctx.SAMPLES) as Int32Array|null
      this.highSamples=available?.find(n=>n<=4&&n>=2)??0
    }
    this.quad=new T.Mesh(this.plane,this.extract)
    this.quad.frustumCulled=false
    this.scene.add(this.quad)
    gl.toneMapping=T.ACESFilmicToneMapping
    gl.toneMappingExposure=1.03
    gl.info.autoReset=false
  }
  usesSampleMask(quality:Quality){
    return quality==='high'&&this.supported&&this.highSamples>1
  }
  draw(scene:T.Scene,camera:T.PerspectiveCamera,quality:Quality,settings:{focus?:number;lens?:number;blur?:number;flash?:number;night?:number}={}){
    const {gl,hdr,flare,quad,uniforms:u}=this
    gl.info.reset()
    if(!this.supported){
      gl.setRenderTarget(null)
      gl.render(scene,camera)
      return
    }
    const {x:w,y:h}=gl.getDrawingBufferSize(this.size)
    const msaa=quality==='high'?this.highSamples:0
    if(msaa!==this.samples){
      this.samples=msaa
      hdr.dispose()
      hdr.samples=msaa
    }
    hdr.setSize(w,h)
    flare.setSize(Math.max(1,w>>2),Math.max(1,h>>2))
    u.px.value.set(1/w,1/h)
    u.shift.value.set(camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9])
    u.nearZ.value=camera.near
    u.farZ.value=camera.far
    u.tanFov.value=Math.tan(camera.fov*Math.PI/360)
    u.ambientOcclusion.value=quality==='high'
    u.flash.value=settings.flash||0
    u.lens.value=settings.lens??1.5
    u.focus.value=settings.focus??4.8
    u.night.value=settings.night??0
    u.strength.value=quality==='low'&&settings.night?0:(settings.blur??0)*h/1080
    gl.setRenderTarget(hdr)
    gl.render(scene,camera)
    if(quality==='low'){
      quad.material=this.speed
      gl.setRenderTarget(null)
      gl.render(this.scene,this.camera)
      return
    }
    quad.material=this.extract
    gl.setRenderTarget(flare)
    gl.render(this.scene,this.camera)
    quad.material=this.resolve
    gl.setRenderTarget(null)
    gl.render(this.scene,this.camera)
  }
  dispose(){
    this.hdr.dispose()
    this.flare.dispose()
    this.extract.dispose()
    this.speed.dispose()
    this.resolve.dispose()
    this.plane.dispose()
  }
}
