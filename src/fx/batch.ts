import {
  BufferGeometry, DoubleSide, DynamicDrawUsage, InterleavedBuffer,
  InterleavedBufferAttribute, Mesh, ShaderMaterial, Vector3,
  type Group, type PerspectiveCamera,
} from 'three'
import {sigilTexture} from './sigils'
import type {Telegraph} from '../sim/types'

export type Hue=readonly [number,number,number]
export const light={
  ice:[.043,.50,1.70], frost:[.19,1.04,1.88], white:[2.19,2.43,2.42],
  sapphire:[.012,.163,.93], gold:[1.72,.65,.118], amber:[1.41,.298,.029],
  honey:[2.47,1.54,.535], rose:[1.58,.134,.395], petal:[1.80,.317,.836],
  violet:[.553,.07,1.48], plum:[.179,.022,.52], lilac:[1.31,.49,1.98],
  jade:[.039,1.38,.73], spring:[.38,2.08,1.29], red:[1.6,.044,.034],
  fire:[2.15,.166,.032], cloud:[.66,.78,.89], shadow:[.016,.014,.037],
} as const
const {sin,cos,min,max}=Math
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0)
const STRIDE=13, CAPACITY=2304
const vs=/* glsl */`
  attribute vec4 fx;
  attribute vec4 tint;
  varying vec2 vUv;
  varying vec4 vData;
  varying vec4 vTint;
  void main(){
    vUv=uv;
    vData=fx;
    vTint=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fs=/* glsl */`
  varying vec2 vUv;
  varying vec4 vData;
  varying vec4 vTint;
  uniform sampler2D uSeal;
  float sat(float x){return clamp(x,0.,1.);}
  float fold(float x){return 1.-abs(fract(x)*2.-1.);}
  float line(float d,float r,float aa){return 1.-smoothstep(max(0.,r-aa),r+aa,abs(d));}
  void main(){
    vec2 p=vUv*2.-1.;
    float kind=vData.x;
    float u=vData.y;
    float l=vData.z;
    float w=vData.w;
    float r=length(p);
    vec3 rgb=vTint.rgb;
    float a=vTint.a;
    if(kind<.5){
      // Hovering contact shadow.
      float m=sat(1.-r*r);
      a*=m*m;
    } else if(kind<1.5){
      float ink=texture2D(uSeal,vUv).a;
      float aa=min(.02,fwidth(r));
      float rim=line(r-.938,.025,aa);
      float plate=(1.-smoothstep(.931,.969,r))*(.277+.266*smoothstep(.32,.78,r));
      float glyph=sat((ink-.05)*1.43);
      vec3 bed=vec3(.008,.012,.044)+rgb*.021;
      rgb=mix(bed,rgb*.94+vec3(.072,.052,.037),glyph);
      a*=sat(plate+ink*1.23+rim*.34);
    } else if(kind<2.5){
      // Shockfront, with a narrow bright lip and a long soft falloff.
      float d=r-.893;
      float aa=min(.04,fwidth(r));
      float core=line(d,l,aa);
      float haze=1.-smoothstep(.0,max(.002,w),abs(d));
      float lip=line(d,l*.51,aa);
      a*=sat(core*1.11+.57*haze*haze);
      rgb=mix(rgb*.068,rgb*.311,core);
      rgb+=lip*(rgb*3.12+vec3(.135,.113,.089));
    } else if(kind<3.5){
      // Soft flares with a colored rim. Stretched aspect ratios become streaks.
      float m=sat(1.-r);
      float bloom=m*m*(.22+m*.88);
      float core=1.-smoothstep(0.,l,r);
      a*=sat(bloom*.98+core*u);
      rgb=mix(rgb,rgb*1.38+vec3(.61,.53,.49),core*u);
    } else if(kind<4.5){
      vec2 q=abs(p);
      float k=q.x+q.y+q.x*q.y*l;
      float core=1.-smoothstep(.045,.94,k);
      float glow=1.-smoothstep(.04,.91,r);
      a*=sat(core*1.81+.29*glow*glow);
      rgb+=sat(1.-k*1.44)*vec3(.93,.86,.78);
    } else if(kind<5.5){
      // A light column is wide at its foot, tapering out of the scene.
      float core=1.-smoothstep(.0,l,abs(p.x));
      float width=1.-smoothstep(.0,1.,abs(p.x));
      float fall=pow(sat(1.-vUv.y),w);
      a*=sat(core*.88+width*width*.81)*fall;
      rgb=rgb*(.34+core*.88)+core*vec3(.41,.37,.36);
    } else if(kind<6.5){
      // Arc-length interpolated trail. The leading edge and outer hairline
      // are drawn on the same ribbon as the inner translucent wash.
      float blade=p.y-.28;
      float aa=min(.094,fwidth(blade));
      float core=line(blade,.052,aa);
      float haze=1.-smoothstep(.0,.717,abs(blade));
      float body=smoothstep(-1.,.19,p.y)*(1.-smoothstep(.42,.777,p.y));
      float fine=line(blade-.393,.014,aa);
      float fiber=pow(fold(11.*p.y+vUv.x*u),7.);
      float edge=smoothstep(.0,.18,vUv.x)*(1.-smoothstep(.894,1.,vUv.x));
      float flow=mix(1.,vUv.x,l);
      a*=edge*flow*sat(.547*body+core*.93+haze*haze*.62+fine*.91+.21*fiber*body);
      rgb=mix(rgb*.083,rgb*1.24+vec3(.81,.72,.57),sat(core+.37*haze*haze+fine*.62));
    } else if(kind<7.5){
      float q=abs(p.y);
      float core=1.-smoothstep(.0,.23,q);
      float fall=(1.-smoothstep(.0,1.,q));
      a*=sat(core*.74+fall*fall*.51)*smoothstep(.0,.139,vUv.x)*(1.-smoothstep(.784,1.,vUv.x));
      rgb+=core*vec3(.39,.37,.26);
    } else if(kind>13.5) {
      // Air currents turning inside the next hoop. Color and motion stay
      // readable against either the bright cloud layer or the shaded cliffs.
      float d=r*1.28;
      float angle=atan(p.x,p.y+1.e-7);
      float aa=clamp(fwidth(d),.001,.039);
      float pulse=sin(4.08*u)*.5+.5;
      float mist=1.-smoothstep(.0,.235,abs(d-.974));
      float crest=fract((angle+1.024*u)*.63661977+.592);
      float fall=smoothstep(.0,.13,crest)*(1.-smoothstep(.45,.93,crest));
      float stream=line(d-.977+.119*crest*crest,.008+.019*fall,aa)*fall;
      float sub=line(d-.932+.178*crest*crest,.009,aa)*fall;
      float rim=line(d-.987,.021,aa);
      float outside=line(d-1.131-.012*pulse,.009,aa);
      float spokes=smoothstep(.72,.978,fold(angle*1.27323954-u*.319));
      float ticks=line(d-1.143,.017,aa)*spokes;
      float gleam=sat(rim+stream+sub);
      rgb=mix(vec3(.002,.061,.226),vec3(.021,.574,1.57),mist);
      rgb+=gleam*vec3(.293,1.273,1.267)+vec3(2.74,1.606,.221)*(outside+ticks);
      a*=sat(.566*mist*mist+.97*gleam+.619*outside+.989*ticks);
    } else if(kind>12.5) {
      float angle=atan(p.x,p.y+1.e-7);
      float turn=angle+u;
      float aa=min(.031,fwidth(r));
      float blade=pow(.5+.5*cos(turn*4.),2.);
      float reach=.743+.145*blade;
      float body=1.-smoothstep(.01,.096,abs(r-reach));
      float scroll=pow(fold((turn-.13)*3.81971863),8.);
      float edge=line(r-reach,.005+blade*.009,aa);
      float trace=line(r-reach-.036,.005,aa)*blade;
      float crown=line(r-.84,.072,aa)*scroll*blade;
      float border=line(r-.922,.007,aa)*smoothstep(.07,.36,blade);
      float dash=smoothstep(.66,.81,fold((angle-.3*u)*11.4591559));
      float filigree=line(r-.937,.014,aa)*dash;
      float accent=sat(edge+trace+crown+border+filigree);
      rgb=mix(rgb*.27,rgb*1.28+vec3(.25,.12,.29),accent);
      a*=sat(.255*body+accent+.097*smoothstep(.45,.838,r)*(1.-smoothstep(.882,.926,r)));
    } else if(kind>11.5) {
      float arc=atan(p.x,-p.y)/6.2831853;
      float angle=fract(arc+1.);
      float aa=min(.031,fwidth(r));
      float band=line(r-.927,.028,aa);
      float glow=1.-smoothstep(.0,.068,abs(r-.927));
      float advance=step(angle,u);
      rgb=mix(rgb*.033,rgb*1.68+vec3(.227,.139,.046),advance);
      a*=sat(band+.36*glow)*(.79+.21*advance);
    } else {
      // Enemy glyphs use the same radius and aperture as the hit test. The
      // strip of light reaches the boundary exactly as the attack resolves.
      bool beam=kind>9.5 && kind<10.5;
      bool cone=kind>8.5 && kind<9.5;
      bool annulus=kind>10.5;
      float inner=annulus?l:0.;
      float angle=atan(p.x,p.y+1.e-6);
      float d=1.-r;
      float f=(r-inner)/max(.001,1.-inner);
      float ticks=angle*12.7323954;
      if (beam){
        d=min((1.-abs(p.x))*l,1.-abs(p.y));
        f=vUv.y;
        ticks=vUv.y*17.;
      } else if(cone){
        d=min(d,(l-abs(angle))*r);
      } else if(annulus){
        d=min(d,r-inner);
      }
      float aa=clamp(fwidth(d),.00038,.048);
      float frontDist=f-u;
      float band=line(d-w*.58,w*.42,aa);
      float guard=line(d-w*1.71,w*.11,aa);
      float extent=smoothstep(-aa,aa,d);
      float flash=smoothstep(.79,.999,u);
      float dial=line(d-2.91*w,1.06*w,aa)*smoothstep(.67,.92,fold(ticks));
      float front=line(frontDist,w*.65,aa);
      float filled=smoothstep(-.018,.013,-frontDist);
      float nearEdge=1.-smoothstep(.0,w*7.,d);
      float hatch=smoothstep(.82,.987,fold((p.x+p.y)*8.7))*.064;
      vec3 base=vec3(.217,.003,.012);
      vec3 warn=vec3(1.69,.018,.005);
      float intensity=band+.79*front+guard*.72+dial*.93;
      float rim=line(d-w*1.08,w*.15,aa);
      rgb=mix(base,warn,sat(.32*filled+.11*nearEdge+.64*intensity+.28*flash));
      rgb+=vec3(1.63,.457,.037)*sat(front*.57+guard*.91+rim*.96+dial*.82+flash*.44*intensity);
      a*=extent*sat(.431+.19*filled+.173*nearEdge+.86*intensity+flash*.19+hatch);
    }
    if(a<.003)discard;
    gl_FragColor=vec4(rgb,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/**
 * All transparent combat ink is written into one preallocated dynamic stream.
 * Ribbons use shared edge coordinates. Rects support world or view-space axes.
 */
export class Ink {
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  private count=0
  private readonly texture=sigilTexture()
  private readonly data=new Float32Array(STRIDE*4*CAPACITY)
  private readonly stream=new InterleavedBuffer(this.data,STRIDE).setUsage(DynamicDrawUsage)
  private readonly right=new Vector3()
  private readonly up=new Vector3()
  private readonly view=new Vector3()
  private readonly a=new Vector3()
  private readonly b=new Vector3()
  private readonly c=new Vector3()
  constructor(parent:Group) {
    const geo=new BufferGeometry()
    geo.setAttribute('position', new InterleavedBufferAttribute(this.stream,3,0))
    geo.setAttribute('uv',new InterleavedBufferAttribute(this.stream,2,3))
    geo.setAttribute('fx',new InterleavedBufferAttribute(this.stream,4,5))
    geo.setAttribute('tint',new InterleavedBufferAttribute(this.stream,4,9))
    const indices:number[]=[]
    for(let i=0;i<CAPACITY;i++){
      const j=i*4
      indices.push(j,j+1,j+2,j+2,j+3,j)
    }
    geo.setIndex(indices)
    geo.setDrawRange(0,0)
    this.mesh=new Mesh(geo,new ShaderMaterial({
      uniforms:{uSeal:{value:this.texture}},vertexShader:vs,fragmentShader:fs,
      transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
    }))
    this.mesh.name='Starlight · ink'
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=4
    parent.add(this.mesh)
  }
  start(camera:PerspectiveCamera){
    this.count=0
    this.right.copy(X).applyQuaternion(camera.quaternion)
    this.up.copy(Y).applyQuaternion(camera.quaternion)
    this.view.crossVectors(this.right,this.up)
  }
  private point(offset:number,x:number,y:number,z:number,s:number,t:number,k:number,u:number,l:number,w:number,h:Hue,alpha:number){
    let i=offset
    const d=this.data
    d[i++]=x;d[i++]=y;d[i++]=z
    d[i++]=s;d[i++]=t
    d[i++]=k;d[i++]=u;d[i++]=l;d[i++]=w
    d[i++]=h[0];d[i++]=h[1];d[i++]=h[2];d[i]=alpha
  }
  private quad(k:number,p:Vector3,x:Vector3,y:Vector3,h:Hue,alpha:number,u=0,l=0,w=0){
    if(this.count>=CAPACITY||alpha<.005)return
    const i=this.count++*STRIDE*4
    this.point(i,p.x-x.x-y.x,p.y-x.y-y.y,p.z-x.z-y.z,0,0,k,u,l,w,h,alpha)
    this.point(i+STRIDE,p.x+x.x-y.x,p.y+x.y-y.y,p.z+x.z-y.z,1,0,k,u,l,w,h,alpha)
    this.point(i+STRIDE*2,p.x+x.x+y.x,p.y+x.y+y.y,p.z+x.z+y.z,1,1,k,u,l,w,h,alpha)
    this.point(i+STRIDE*3,p.x-x.x+y.x,p.y-x.y+y.y,p.z-x.z+y.z,0,1,k,u,l,w,h,alpha)
  }
  finish(){
    this.mesh.visible=this.count>0
    this.mesh.geometry.setDrawRange(0,this.count*6)
    this.stream.clearUpdateRanges()
    if(this.count>0){
      this.stream.addUpdateRange(0,this.count*4*STRIDE)
      this.stream.needsUpdate=true
    }
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.texture.dispose()
  }
  shadow(p:Vector3,r:number,alpha:number){
    this.quad(0,p,this.a.set(r,0,0),this.b.set(0,0,r),light.shadow,alpha)
  }
  seal(p:Vector3,r:number,h:Hue,alpha:number,spin=0,facing?:number){
    const c=cos(spin)*r,s=sin(spin)*r
    if(facing===undefined)this.quad(1,p,this.a.set(c,0,-s),this.b.set(s,0,c),h,alpha)
    else {
      const x=cos(facing),z=-sin(facing)
      this.quad(1,p,this.a.set(c*x,s,c*z),this.b.set(-s*x,c,-s*z),h,alpha)
    }
  }
  wave(p:Vector3,r:number,h:Hue,alpha:number,width=.035,facing?:number){
    if(r<=.001)return
    const len=r/.893
    const x=facing===undefined?this.a.set(len,0,0):this.a.set(cos(facing)*len,0,-sin(facing)*len)
    const y=facing===undefined?this.b.set(0,0,len):this.b.set(0,len,0)
    this.quad(2,p,x,y,h,alpha,0,min(.058,width/len),min(.145,width*5/len))
  }
  glow(p:Vector3,r:number,h:Hue,alpha:number,star=.35,aspect=1){
    this.quad(3,p,this.a.copy(this.right).multiplyScalar(r*aspect),this.b.copy(this.up).multiplyScalar(r),h,alpha,star,.235)
  }
  spark(p:Vector3,r:number,h:Hue,alpha:number,spin=0,aspect=.67,pinch=9){
    const c=cos(spin)*r,s=sin(spin)*r
    const a=this.a.copy(this.right).multiplyScalar(c*aspect).addScaledVector(this.up,s*aspect)
    const b=this.b.copy(this.right).multiplyScalar(-s).addScaledVector(this.up,c)
    this.quad(4,p,a,b,h,alpha,0,pinch)
  }
  pillar(p:Vector3,r:number,height:number,h:Hue,alpha:number,core=.178,fall=.8){
    const x=this.a.copy(this.right).multiplyScalar(r)
    const y=this.b.set(0,height/2,0)
    this.quad(5,this.c.copy(p).add(y),x,y,h,alpha,0,core,fall)
  }
  trace(p:Vector3,q:Vector3,r:number,h:Hue,alpha:number){
    if(alpha<.005||r<.0001)return
    const x=this.a.subVectors(q,p).multiplyScalar(.5)
    const y=this.b.crossVectors(this.view,x).normalize().multiplyScalar(r)
    this.quad(7,this.c.copy(p).add(x),x,y,h,alpha)
  }
  segment(a:Vector3,b:Vector3,c:Vector3,d:Vector3,s:number,t:number,h:Hue,alpha:number,flow=.58,drift=0) {
    if(this.count>=CAPACITY||alpha<.005)return
    const i=this.count++*STRIDE*4
    this.point(i,a.x,a.y,a.z,s,0,6,drift,flow,0,h,alpha)
    this.point(i+STRIDE,b.x,b.y,b.z,t,0,6,drift,flow,0,h,alpha)
    this.point(i+STRIDE*2,c.x,c.y,c.z,t,1,6,drift,flow,0,h,alpha)
    this.point(i+STRIDE*3,d.x,d.y,d.z,s,1,6,drift,flow,0,h,alpha)
  }
  ward(p:Vector3,r:number,h:Hue,alpha:number,yaw:number,spin:number){
    const x=this.a.set(cos(yaw)*r,0,-sin(yaw)*r)
    this.quad(13,p,x,this.b.set(0,r,0),h,alpha,spin)
  }
  current(p:Vector3,r:number,yaw:number,t:number) {
    const span=r*1.28
    const x=this.a.set(cos(yaw)*span,0,-sin(yaw)*span)
    this.quad(14,p,x,this.b.set(0,span,0),light.frost,.989,t)
  }
  dial(p:Vector3,r:number,h:Hue,alpha:number,u:number) {
    this.quad(12,p,this.a.set(r,0,0),this.b.set(0,0,r),h,alpha,u)
  }
  warning(m:Telegraph){
    const {pos,yaw,radius,width,angle,shape,progress}=m
    const x=sin(yaw),z=cos(yaw)
    const beam=shape==='beam'
    const w=beam?width/2:radius, l=beam?radius/2:radius
    const k=shape==='circle'?8:shape==='cone'?9:beam?10:11
    const center=this.c.copy(pos)
    center.y+=.065
    if(beam){center.x+=x*l;center.z+=z*l}
    const a=this.a.set(w*z,0,-x*w), b=this.b.set(l*x,0,l*z)
    const size=beam?w/l:shape==='ring'?max(0,1-width/radius):angle/2
    this.quad(k,center,a,b,light.fire,.994,progress,size,max(.013,min(.062,.124/l)))
  }
}
