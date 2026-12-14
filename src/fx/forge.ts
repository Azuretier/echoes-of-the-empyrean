// The sentinels are built in bind space. A molded profile can change metal,
// gloss and emission along every edge while remaining a single skinned draw.
import {
  Bone, BufferAttribute, BufferGeometry, Color, DoubleSide, Euler,
  Matrix4, MeshStandardMaterial, Skeleton, SkinnedMesh, Sphere,
  Vector3, Vector4,
} from 'three'

export type Point = [number, number, number]
type Section = [x: number, y: number, z: number, width: number, height: number, twist?: number]
type Metal = [r:number, g:number, b:number, metal:number, rough:number, lum:number]
function surface(hex:number, metal:number, rough:number, lum=0): Metal {
  const c=new Color(hex)
  return [c.r,c.g,c.b,metal,rough,lum]
}
export const enamel={
  pearl:surface(0xd6d2d2,.37,.26), milk:surface(0xfff8eb,.28,.2),
  pewter:surface(0x8491ad,.58,.30), tarnish:surface(0x794729,.78,.37),
  gold:surface(0xd6a054,.84,.26), gilt:surface(0xffdf98,.74,.22,.028),
  sable:surface(0x111027,.25,.46), indigo:surface(0x27204a,.48,.31),
  steel:surface(0x494064,.67,.29), silk:surface(0x342262,.10,.62),
  night:surface(0x1e133b,.08,.65), ruby:surface(0xc22268,.3,.23,.40),
  amethyst:surface(0x331490,.53,.19,.43), iris:surface(0x891fe9,.31,.16,1.15),
  soul:surface(0xeb61ff,.28,.25,2.1), spark:surface(0xffd2ff,.19,.22,3.7),
  ember:surface(0xffaa55,.34,.25,1.7), dawn:surface(0xfff1ca,.32,.26,1.46),
  aqua:surface(0x43e9ff,.18,.16,.86), azure:surface(0x2173ca,.32,.20,.5),
}
export const TAU=Math.PI*2
const {pearl, pewter, gold, gilt, sable, indigo, steel, milk, tarnish}=enamel
type Edge=[t:number, depth:number, material:Metal, shade?:number]
export const profiles:Record<string,Edge[]>={
  ivory:[[-1,-.27,tarnish],[-.94,.11,gilt],[-.81,.29,gold],[-.76,.19,tarnish],[-.72,.34,pearl,.65],[-.16,.91,pearl],[0,1.1,milk],[.16,.91,pearl],[.72,.34,pearl,.68],[.76,.19,tarnish],[.81,.29,gold],[.94,.11,gilt],[1,-.27,tarnish],[0,-.89,pewter],[-1,-.27,tarnish]],
  midnight:[[-1,-.18,tarnish],[-.94,.13,gilt],[-.80,.35,gold],[-.74,.23,sable],[-.26,.9,indigo],[0,1.15,steel],[.26,.9,indigo],[.74,.23,sable],[.80,.35,gold],[.94,.13,gilt],[1,-.18,tarnish],[0,-.89,sable],[-1,-.18,tarnish]],
  plume:[[-1,-.1,tarnish],[-.88,.21,gilt],[-.78,.18,pewter,.58],[-.28,.67,pearl],[-.12,.85,pewter],[0,1.16,gilt],[.061,.79,pewter],[.174,.67,milk],[.86,.21,pearl],[1,-.1,pewter],[0,-.55,pewter],[-1,-.1,tarnish]],
  quill:[[-1,0,gold],[-.77,.32,indigo],[-.08,.83,steel],[0,1.06,gold],[.078,.83,indigo],[.8,.21,indigo],[1,0,sable],[0,-.6,sable],[-1,0,gold]],
  jet:[[-1,0,sable],[-.15,.96,indigo],[0,1.12,steel],[.8,.42,indigo],[1,0,sable],[0,-.8,sable],[-1,0,sable]],
  gold:[[-1,0,tarnish],[-.75,.39,gold],[-.05,1,gilt],[.1,.92,gold],[1,0,tarnish],[0,-.8,gold],[-1,0,tarnish]],
  scroll:[[-1,0,tarnish],[-.13,1,gilt],[1,0,gold],[0,-.85,gold],[-1,0,tarnish]],
  silk:[[-1,0,gilt],[-.92,.12,gold],[-.88,.11,enamel.sable],[-.74,.44,enamel.silk],[-.48,-.8,enamel.night],[-.11,-.2,enamel.silk],[.17,.89,enamel.silk],[.55,.16,enamel.night],[.85,.87,enamel.silk],[.89,.8,sable],[.94,.74,gold],[1,.69,gilt]],
  flare:[[-1,0,enamel.amethyst],[-.72,.43,enamel.iris],[-.15,.84,enamel.soul],[0,1,enamel.spark],[.26,.79,enamel.soul],[1,0,enamel.amethyst],[0,-.95,enamel.iris],[-1,0,enamel.amethyst]],
}
type Profile=Edge[]|keyof typeof profiles
type Joint={name:string; pos:Vector3; parent:number}
export type Statue = {geometry:BufferGeometry; joints:Joint[]}
type Row=[y:number,rx:number,rz:number,mat:Metal,z?:number,x?:number,shade?:number]
const dusk = new Map<Metal,Metal>([
  [pearl,surface(0x44326f,.58,.29)],[milk,surface(0x9586bc,.49,.22)],
  [pewter,surface(0x211641,.67,.32)],[gold,surface(0xd88e63,.72,.28)],
  [gilt,surface(0xffda9d,.73,.26)],[indigo,surface(0x2e133e,.54,.36)],
  [enamel.amethyst,surface(0xb31462,.42,.18,.62)],
  [enamel.iris,surface(0xeb287c,.27,.24,1.21)],
  [enamel.soul,surface(0xff8e9b,.18,.18,2.09)],
])
const V=(p:Point)=>new Vector3(...p)
const FRONT:Point=[0,0,1]

/** Interpolated contour for sharp tapered flutes, claws and trailing folds. */
function sample(path:Section[], u:number) {
  const pos = (path.length-1)*u
  const end = path.length-1
  const k = Math.min(end-1,Math.floor(pos))
  const a=path[Math.max(0,k-1)], b=path[k], c=path[k+1], d=path[Math.min(end,k+2)]
  const t=pos-k, t2=t*t, t3=t2*t
  const x=.5*(-t+2*t2-t3), y=.5*(2-5*t2+3*t3)
  const z=.5*(t+4*t2-3*t3), w=.5*(-t2+t3)
  const p=new Vector3(
    a[0]*x+b[0]*y+c[0]*z+d[0]*w,
    a[1]*x+b[1]*y+c[1]*z+d[1]*w,
    a[2]*x+b[2]*y+c[2]*z+d[2]*w,
  )
  const width=Math.max(.0005,a[3]*x+b[3]*y+c[3]*z+d[3]*w)
  const depth=Math.max(.0005,a[4]*x+b[4]*y+c[4]*z+d[4]*w)
  const spin=(a[5]||0)*x+(b[5]||0)*y+(c[5]||0)*z+(d[5]||0)*w
  return {p,width,depth,spin}
}

export class Forge {
  private count=0
  private used=0
  private points=new Float32Array(3072*3)
  private colors=new Float32Array(3072*3)
  private finish=new Float32Array(3072*3)
  private indices:Uint16Array|Uint32Array=new Uint16Array(3072*6)
  private bones=new Uint8Array(3072*4)
  private frame=new Matrix4()
  private joints:Joint[]=[{name:'root',parent:-1,pos:new Vector3()}]
  private joint=0
  readonly detailed:boolean
  constructor(detailed=true,private eclipse=false){this.detailed=detailed}
  // Each section emits at most two triangles per point. Grow only the
  // current working set. Completed meshes retain exactly the used range.
  private grow(){
    const n=this.count*2
    const points=new Float32Array(n*3),colors=new Float32Array(n*3),finish=new Float32Array(n*3)
    const ids=new Uint8Array(n*4)
    const indices=n>65535?new Uint32Array(n*6):new Uint16Array(n*6)
    points.set(this.points);colors.set(this.colors);finish.set(this.finish)
    ids.set(this.bones);indices.set(this.indices)
    this.points=points;this.colors=colors;this.finish=finish
    this.bones=ids;this.indices=indices
  }
  private vert(p:Vector3,m:Metal,c=1){
    if(this.points.length===this.count*3)this.grow()
    const index=this.count++, i=index*3
    p.applyMatrix4(this.frame)
    this.points[i]=p.x;this.points[i+1]=p.y;this.points[i+2]=p.z
    if (this.eclipse) m=dusk.get(m)??m
    this.colors[i]=c*m[0];this.colors[i+1]=c*m[1];this.colors[i+2]=c*m[2]
    this.finish[i]=m[3];this.finish[i+1]=m[4];this.finish[i+2]=m[5]
    this.bones[index*4]=this.joint
    return index
  }
  private triangle(a:number,b:number,c:number){
    this.indices[this.used++]=a;this.indices[this.used++]=b;this.indices[this.used++]=c
  }
  private patch(base:number,n:number){
    for(let i=base+n;i<this.count;i+=n){
      for(let a=i+1;a<i+n;a++){
        this.triangle(a-n-1,a-n,a)
        this.triangle(a,a-1,a-n-1)
      }
    }
  }
  /** Local frame rotates X then Y then Z. Mirrored left/right share the same pattern. */
  frameAt(origin:Point, scale:number|Point, rotate:Point, sculpt:()=>void){
    const old=this.frame
    const s=typeof scale==='number'?new Vector3(scale,scale,scale):V(scale)
    const local=new Matrix4().makeRotationFromEuler(new Euler(...rotate,'ZYX')).scale(s).setPosition(...origin)
    this.frame=new Matrix4().multiplyMatrices(old,local)
    sculpt()
    this.frame=old
  }
  pair(sculpt:(sign:number)=>void){
    for (const sign of [-1,1]) this.frameAt([0,0,0],[sign,1,1],[0,0,0],()=>sculpt(sign))
  }
  part(name:string, origin:Point, sculpt:()=>void){
    const old=this.joint
    this.joint=this.joints.length
    this.joints.push({name,parent:old,pos:V(origin).applyMatrix4(this.frame)})
    sculpt()
    this.joint=old
  }
  // Horizontal armor courses. The optional deformation cuts a hand-shaped
  // hem into the plate without introducing coplanar decorative faces.
  stack(rows:Row[], steps=24, warp?:(p:Vector3,angle:number,row:number)=>void, range:[number,number]=[0,TAU]) {
    const base=this.count
    const n=this.detailed?steps:Math.max(6,Math.round(steps*.58))
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,m,z=0,x=0,shade=1]=rows[i]
      for(let j=0;j<=n;j++){
        const angle=range[0]+j/n*(range[1]-range[0])
        const p=new Vector3(x+rx*Math.sin(angle),y,z+rz*Math.cos(angle))
        if(warp) warp(p,angle,i)
        this.vert(p,m,shade)
      }
    }
    this.patch(base,n+1)
  }
  blade(path:Section[], profile:Profile, count=8, normal:Point=FRONT, baseShade=.56, tipShade=1.03){
    const n=this.detailed?count:Math.max(2,Math.round(count*.66))
    const edge=typeof profile==='string'?profiles[profile]:profile
    const curve=Array.from({length:n+1},(_,i)=>sample(path,i/n))
    const base=this.count
    let prior:Vector3|undefined
    for(let j=0;j<=n;j++){
      const u=j/n, {p,width,depth,spin}=curve[j]
      const tangent=curve[Math.min(n,j+1)].p.clone().sub(curve[Math.max(0,j-1)].p).normalize()
      const side=tangent.clone().cross(V(normal))
      if(side.lengthSq()<.002) {
        if (prior) side.copy(prior)
        else side.crossVectors(tangent,new Vector3(0,1,0))
      }
      side.normalize()
      if(prior&&prior.dot(side)<0)side.negate()
      prior=side.clone()
      const out=side.clone().cross(tangent).normalize()
      const a=Math.cos(spin), b=Math.sin(spin)
      for(const [x,y,m,c=1] of edge){
        const pt=p.clone().addScaledVector(side,x*width*a-y*depth*b).addScaledVector(out,y*depth*a+x*width*b)
        this.vert(pt,m,c*(baseShade+(tipShade-baseShade)*(1-(1-u)*(1-u))))
      }
    }
    this.patch(base,edge.length)
  }
  wire(path:Point[], radius:number, mat:Metal, count=8, end=1){
    const prof:Edge[]=[[-1,0,mat],[0,1,mat],[1,0,mat],[0,-1,mat],[-1,0,mat]]
    this.blade(path.map((p,i)=>{const r=radius*(1+(end-1)*i/(path.length-1));return [...p,r,r]}),prof,count,FRONT,.91,1.04)
  }
  // Elliptical arc in the local XY plane with beveled and chased edges.
  arc(at:Point, rx:number,ry:number, thickness:number,depth:number, range:[number,number]=[0,TAU], profile:Profile='scroll', count=48){
    const edge=typeof profile==='string'?profiles[profile]:profile
    const n=this.detailed?count:Math.max(6,Math.round(count*.58))
    const base=this.count
    for(let j=0;j<=n;j++){
      const angle=range[0]+j/n*(range[1]-range[0])
      for(const [x,y,m,c=1] of edge){
        const pt=new Vector3(at[0]+(rx+thickness*x)*Math.cos(angle),at[1]+(ry+thickness*x)*Math.sin(angle),at[2]+depth*y)
        this.vert(pt,m,c)
      }
    }
    this.patch(base,edge.length)
  }
  // High-cut cabochon with a scalloped girdle and explicitly flat facets.
  gem(at:Point,rx:number,ry:number,depth:number, palette:Metal[]=[enamel.amethyst,enamel.iris,enamel.soul,enamel.spark], n=8, pinch=.26){
    const pos=(angle:number,x:number,h:number)=>{
      const cx=Math.cos(angle), cy=Math.sin(angle)
      return new Vector3(at[0]+rx*cx*x*(1-pinch*Math.abs(cy)),at[1]+ry*cy*x*(1-pinch*Math.abs(cx)),at[2]+h*depth)
    }
    const tri=(a:Vector3,b:Vector3,c:Vector3,mat:Metal,lum=1)=>{
      const i=this.vert(a.clone(),mat,lum)
      this.vert(b.clone(),mat,lum*.72)
      this.vert(c.clone(),mat,lum*1.17)
      this.triangle(i,i+1,i+2)
    }
    const [deep,mid,light,white]=palette
    for(let i=0;i<n;i++) {
      const t=i*TAU/n, next=(i+1)*TAU/n
      const a=pos(t,1,0),b=pos(next,1,0),c=pos(next,.63,.75),d=pos(t,.63,.75)
      const shine=.84+.16*Math.cos(3*t+.2)
      tri(a,b,c,i%2?mid:deep,shine)
      tri(c,d,a,i%3?deep:light,shine)
      tri(d,c,pos(0,0,1),i%4?light:white,shine)
      tri(b,a,pos(0,0,-.68),i%2?deep:mid,.72)
    }
  }
  star(at:Point,rx:number,ry:number,depth:number,mat=gold,top=gilt,cut=.22){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=a+Math.PI/4
      const p=(v:number,size:number)=>new Vector3(at[0]+rx*Math.cos(v)*size,at[1]+ry*Math.sin(v)*size,at[2])
      const u=p(a,i%2?cut:1),v=p(b,i%2?1:cut)
      const j=this.vert(u.clone(),mat,i%2?.68:1)
      this.vert(v.clone(),mat,i%2?1:.68)
      this.vert(V(at).add(new Vector3(0,0,depth)),top,i%2?.84:1.18)
      this.vert(V(at).add(new Vector3(0,0,-depth)),mat,.75)
      this.triangle(j,j+1,j+2);this.triangle(j+1,j,j+3)
    }
  }
  finishModel():Statue{
    const geometry=new BufferGeometry()
    const n=this.count
    geometry.setAttribute('position',new BufferAttribute(this.points.slice(0,n*3),3))
    geometry.setAttribute('color',new BufferAttribute(this.colors.slice(0,n*3),3))
    geometry.setAttribute('finish',new BufferAttribute(this.finish.slice(0,n*3),3))
    if(this.joints.length>1){
      // Each individual plate follows one rigid joint. A literal, non-
      // normalized 1 is the entire weight. No floating-point mix is lost.
      const weights=new Uint8Array(n*4)
      for(let i=0;i<weights.length;i+=4)weights[i]=1
      geometry.setAttribute('skinIndex',new BufferAttribute(this.bones.slice(0,n*4),4))
      geometry.setAttribute('skinWeight',new BufferAttribute(weights,4))
    }
    geometry.setIndex(new BufferAttribute(this.indices.slice(0,this.used),1))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return {geometry,joints:this.joints}
  }
}

export function lacquer() {
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide})
  const pulse=new Vector4(1,0,0,0)
  material.customProgramCacheKey=()=>'nocturne-enamel-01'
  material.onBeforeCompile=shader=>{
    shader.uniforms.uSentinel={value:pulse}
    shader.vertexShader='attribute vec3 finish; varying vec3 vFinish; varying vec3 vForge;\n'+shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvFinish=finish;vForge=position;')
    shader.fragmentShader='uniform vec4 uSentinel; varying vec3 vFinish; varying vec3 vForge;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        float etch = dot(vForge,vec3(12.0,156.0,8.0));
        float brush = sin(etch)*sin(etch*0.43) * (1.-smoothstep(.4,3.,fwidth(etch)));
        float mark = dot(vForge,vec3(-7.7,4.54,8.869));
        float stain = .47+.22*sin(mark)*cos(etch*.089)+.21*sin(etch*.343)*cos(mark*2.);
        float detail = 1.-smoothstep(.2,1.9,fwidth(mark));
        diffuseColor.rgb *= 1.-(.135*stain+.078*brush)*detail;
        float roughnessFactor = vFinish.y + brush*.059 + stain*.051*detail;`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = vFinish.x;')
      .replace('#include <emissivemap_fragment>',`
        vec3 lightHue = mix(diffuseColor.rgb, vec3(1.0,.062,.016)*max(.34,diffuseColor.b), uSentinel.y);
        float silkRim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        totalEmissiveRadiance += vFinish.z * lightHue * uSentinel.x;
        totalEmissiveRadiance += silkRim*vec3(.066,.042,.145)*(1.-vFinish.x*.62);
        // Preserve dark enamel on hit. Concentrate the flash on the trim and grazing edges.
        totalEmissiveRadiance += uSentinel.z*(vec3(.62,.27,.13)*(.28+.62*vFinish.x)+silkRim*vec3(2.1,1.48,.71));
        if(uSentinel.w>0.){
          float cut = dot(vForge,vec3(.1,.31,-.14))+.07*sin(12.*vForge.x)*sin(vForge.z*8.);
          if(cut<uSentinel.w-.4) discard;
          totalEmissiveRadiance += vec3(1.65,.66,2.)*(1.-smoothstep(0.,.046,cut-uSentinel.w+.4));
        }`)
  }
  return {material,pulse}
}

export function mount(statue:Statue) {
  const {material,pulse}=lacquer()
  const mesh=new SkinnedMesh(statue.geometry,material)
  const bones:Record<string,Bone>={}
  const rig:Bone[]=[]
  for (const {name,pos,parent} of statue.joints){
    const b=new Bone()
    b.name=name
    b.position.copy(pos)
    if(parent===-1) mesh.add(b)
    else {b.position.sub(statue.joints[parent].pos);rig[parent].add(b)}
    rig.push(b)
    bones[name]=b
  }
  mesh.bind(new Skeleton(rig))
  // A conservative sphere includes extension of the animated wings and arms.
  const sphere=statue.geometry.boundingSphere!
  mesh.boundingSphere=new Sphere(sphere.center.clone(),sphere.radius*1.38)
  mesh.castShadow=true
  mesh.receiveShadow=true
  return {mesh,bones,pulse,dispose(){
    mesh.removeFromParent()
    mesh.skeleton.dispose()
    material.dispose()
  }}
}
export type Effigy=ReturnType<typeof mount>
