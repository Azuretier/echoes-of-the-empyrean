// All dimensions are bind-space metres. Each material ends up with one skinned draw.
// Curves are evaluated here, never sampled from a remote asset.
import * as T from 'three'

export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export type Pt = T.Vector3
export type Surface = (u:number,v:number) => Pt
export type Path = (u:number) => Pt
export const TAU = 2*Math.PI
export const {sin,cos,abs,sqrt,pow,PI,atan2,exp,max,min} = Math
export const lerp = (a:number,b:number,t:number) => a+(b-a)*t
export const sat = (x:number) => min(1,max(0,x))
export const smooth = (a:number,b:number,x:number) => { const t=sat((x-a)/(b-a)); return t*t*(3-2*t) }
export const bell = (a:number,c:number,w:number) => exp(-((a-c)*(a-c))/(w*w))
export const signedPow = (x:number,a:number) => Math.sign(x)*pow(abs(x),a)
export const seq = (n:number,f:(i:number)=>number) => Array.from({length:n},(_,i)=>f(i))
export const ramp = (n:number,a=0,b=1) => seq(n+1,i=>lerp(a,b,i/n))
export const range = (n:number|number[]) => Array.isArray(n)?n:ramp(n)
export const sides = [-1,1] as const

/** Shape-preserving C1 cubic, useful for fitted patterns and time curves. */
export function profile(rows:number[][]) {
  const n = rows.length-1, dims=rows[0].length-1
  const slopes=rows.slice(1).map((row,i)=>seq(dims,d=>(row[d+1]-rows[i][d+1])/(row[0]-rows[i][0])))
  const tangents=rows.map((_,i)=>seq(dims,d=>{
    if (i===0) return slopes[0][d]
    if (i===n) return slopes[n-1][d]
    const a=slopes[i-1][d], b=slopes[i][d]
    return a*b>0 ? 2*a*b/(a+b) : 0
  }))
  return (x:number)=>{
    let i=0
    while(i<n-1 && x>rows[i+1][0]) i++
    const a=rows[i],b=rows[i+1],h=b[0]-a[0], t=sat((x-a[0])/h), t2=t*t
    return seq(dims,d=> a[d+1]+(b[d+1]-a[d+1])*t2*(3-2*t)
      + h*t*(1-t)*((1-t)*tangents[i][d]-t*tangents[i+1][d]))
  }
}

/** y, radius x, radius z, centre x, centre z, optional superellipse power. */
export function fitted(rows:number[][], side=1, sculpt?:(p:Pt,a:number,y:number)=>void):Surface {
  const shape=profile(rows)
  return (a,y)=>{
    const [rx,rz,cx=0,cz=0,e=1]=shape(y)
    const p = V(cx+rx*signedPow(sin(a),e),y,cz+rz*signedPow(cos(a),e))
    if (sculpt) sculpt(p,a,y)
    p.x*=side
    return p
  }
}
export function at(f:Surface,a:number,y:number,offset=0) {
  const p=f(a,y)
  if (offset) {
    const du=f(a+.0001,y).sub(f(a-.0001,y)),dv=f(a,y+.00005).sub(f(a,y-.00005))
    const n=du.cross(dv).normalize()
    p.addScaledVector(n,offset)
  }
  return p
}
/** Radial shell thickness for a ring authoring surface. */
export function raised(f:Surface,a:number,y:number,offset=0,s=1) {
  const p=f(a,y)
  p.x+=s*sin(a)*offset
  p.z+=cos(a)*offset
  return p
}
export function bezier(points:Pt[]):Path {
  return t=>{
    const q=points.map(p=>p.clone())
    for(let j=q.length-1;j>0;j--) for(let k=0;k<j;k++) q[k].lerp(q[k+1],t)
    return q[0]
  }
}
export function spline(points:Pt[],loop=false):Path {
  const curve=new T.CatmullRomCurve3(points,loop)
  return t=>curve.getPoint(t)
}
/** Pattern coordinates along a smoothly interpolated line. */
export function traced(f:Surface,pairs:number[][],loop=false):Path {
  const p=spline(pairs.map(([x,y])=>V(x,y)),loop)
  return t=>{ const v=p(t); return f(v.x,v.y) }
}
export const edge = (f:Surface,a0:number,a1:number,y:number):Path=>t=>f(lerp(a0,a1,t),y)

export class Joint extends T.Bone {
  readonly origin:Pt
  readonly rest:Pt
  readonly index:number
  constructor(name:string, p:Pt, parent:Joint|null, index:number) {
    super()
    this.name=name
    this.origin=p
    this.rest=p.clone().sub(parent?parent.origin:V())
    this.position.copy(this.rest)
    this.index=index
    this.rotation.order='YXZ'
    if(parent) parent.add(this)
  }
  socket(p:Pt,name:string) {
    const g=new T.Group()
    g.position.copy(p).sub(this.origin)
    g.name=name
    this.add(g)
    return g
  }
}

export type Weights = Joint | [Joint,Joint,number] | [Joint,Joint,number,Joint,number] | [Joint,Joint,number,Joint,number,Joint,number]
export type Bind = Weights | ((p:Pt,u:number,v:number)=>Weights)
export const pair=(a:Joint,b:Joint,w:number):Weights=>w<=.00001?a:w>=.99999?b:[a,b,w]
export function chain(joints:Joint[],keys:number[],t:number):Weights {
  let i=0
  while(i<keys.length-2 && t>keys[i+1]) i++
  return pair(joints[i],joints[i+1],sat((t-keys[i])/(keys[i+1]-keys[i])))
}
export const kinds = ['cloth','satin','leather','steel','pearl','gold','enamel','skin','glow','wing','light'] as const
export type Kind=typeof kinds[number]
export type Palette=Record<Kind,T.Material>
export type ColorVal=number|T.Color
export type Shade=ColorVal|((u:number,v:number,p:Pt)=>ColorVal)
type Radius=number|((t:number)=>number)

class Bolt {
  p:number[]=[]
  c:number[]=[]
  uv:number[]=[]
  bi:number[]=[]
  bw:number[]=[]
  tri:number[]=[]
  far:number[]=[]
  seams:number[]=[]
  color=new T.Color()
  vertex(p:Pt,u:number,v:number,bind:Bind,shade:Shade,U=u,W=v) {
    this.p.push(p.x,p.y,p.z)
    this.uv.push(U,W)
    const col=typeof shade==='function'?shade(u,v,p):shade
    if(typeof col==='number') this.color.setHex(col)
    else this.color.copy(col)
    this.c.push(this.color.r,this.color.g,this.color.b)
    const b=typeof bind==='function'?bind(p,u,v):bind
    if (b instanceof Joint) {
      this.bi.push(b.index,0,0,0)
      this.bw.push(1,0,0,0)
    } else {
      const w=b[2],w2=b[4]??0,w3=b[6]??0
      this.bi.push(b[0].index,b[1].index,b[3]?.index??0,b[5]?.index??0)
      this.bw.push(1-w-w2-w3,w,w2,w3)
    }
  }
  quad(a:number,b:number,c:number,d:number,flip=false,list=this.tri) {
    if(flip) list.push(a,c,b,a,d,c)
    else list.push(a,b,c,a,c,d)
  }
  // Second topology samples the exact same vertices. Full-resolution normals,
  // bone weights and baked shading are shared, even across the material seams.
  coarse(start:number,w:number,h:number,flip=false,loop=false) {
    const rows=h>4?Math.ceil(h*.56):h
    const cols=w>5?Math.ceil(w*.52):w
    const pitch=loop?w:w+1
    for(let y=1;y<=rows;y++){
      const a=start+Math.round(h*(y-1)/rows)*pitch,b=start+Math.round(h*y/rows)*pitch
      for(let x=1;x<=cols;x++){
        const i=Math.round(w*(x-1)/cols), j=(loop&&x===cols)?0:Math.round(w*x/cols)
        this.quad(a+i,a+j,b+j,b+i,flip,this.far)
      }
    }
  }
  finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bi,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.bw,4))
    g.setIndex(this.tri)
    g.computeVertexNormals()
    const a=V(),b=V(), n=g.getAttribute('normal') as T.BufferAttribute
    for(let i=0;i<this.seams.length;i+=2) {
      const x=this.seams[i], y=this.seams[i+1]
      a.fromBufferAttribute(n,x).add(b.fromBufferAttribute(n,y)).normalize()
      n.setXYZ(x,a.x,a.y,a.z)
      n.setXYZ(y,a.x,a.y,a.z)
    }
    return g
  }
}

type Grid = {flip?:boolean;wrap?:boolean;length?:number;width?:number;uv?:(u:number,v:number,p:Pt)=>[number,number]}
export class Loom {
  bolts=new Map<Kind,Bolt>()
  bones:Joint[]=[]
  cloth?:T.SkinnedMesh
  get(k:Kind) {
    let bolt=this.bolts.get(k)
    if(!bolt) this.bolts.set(k,bolt=new Bolt())
    return bolt
  }
  joint(name:string,p:Pt,parent:Joint|null) {
    const j=new Joint(name,p,parent,this.bones.length)
    this.bones.push(j)
    return j
  }
  grid(k:Kind, bind:Bind, color:Shade, U:number|number[], W:number|number[], fn:Surface, options:Grid={}) {
    const bolt=this.get(k), us=range(U), vs=range(W)
    const m=us.length, start=bolt.p.length/3
    for(let j=0;j<vs.length;j++) {
      const v=vs[j]
      for(let i=0;i<m;i++) {
        const u=us[i], p=fn(u,v)
        const uv=options.uv?.(u,v,p)
        bolt.vertex(p,u,v,bind,color,uv?uv[0]:i/(m-1)*(options.width??1),uv?uv[1]:j/(vs.length-1)*(options.length??1))
        if(i&&j) {
          const d=start+j*m+i
          bolt.quad(d-m-1,d-m,d,d-1,options.flip)
        }
      }
      if(options.wrap) bolt.seams.push(start+j*m,start+(j+1)*m-1)
    }
    bolt.coarse(start,m-1,vs.length-1,options.flip)
  }
  coat(k:Kind, bind:Bind, color:Shade, f:Surface, bottom:number, top:number, n:number, rings:number|number[], side=1, girth=.55){
    this.grid(k,bind,color,ramp(n,-PI,PI),typeof rings==='number'?ramp(rings,bottom,top):rings,f,{
      wrap:true,flip:side<0,uv:(a,y)=>[a/TAU*girth,y]
    })
  }
  /** Parallel-transported section for piping, edging, and fingers. */
  cord(k:Kind, bind:Bind, color:Shade, path:Path, rad:Radius, segments=20, facets=6, loop=false, squash=1, ref?:Pt){
    const bolt=this.get(k)
    const points=ramp(segments).map(path)
    let normal=ref?.clone()??V(0,0,1)
    let distance=0
    const start=bolt.p.length/3
    for(let i=0;i<points.length;i++){
      const t=i/segments, p=points[i],r=typeof rad==='number'?rad:rad(t)
      const next=points[i+1]??(loop?points[1]:p)
      const prev=points[i-1]??(loop?points[points.length-2]:p)
      const tan=next.clone().sub(prev).normalize()
      if(abs(normal.dot(tan))>.9995) normal=abs(tan.x)<.9?V(1):V(0,1)
      const bin=tan.clone().cross(normal).normalize()
      normal=bin.clone().cross(tan).normalize()
      if(i) distance+=p.distanceTo(prev)
      for(let j=0;j<facets;j++) {
        const a=j*TAU/facets
        const q=p.clone().addScaledVector(normal,r*cos(a)*squash).addScaledVector(bin,r*sin(a))
        bolt.vertex(q,t,a,bind,color,distance,a*r)
        if(i){
          const curr=start+i*facets, a=curr+j,b=curr+(j+1)%facets
          bolt.quad(a-facets,b-facets,b,a)
        }
      }
    }
    if(loop)for(let j=0;j<facets;j++)bolt.seams.push(start+j,start+segments*facets+j)
    const radius=typeof rad==='number'?rad:max(rad(.27),rad(.53),rad(.73))
    if(radius>=.00147 || k==='light')bolt.coarse(start,facets,segments,false,true)
  }
  bead(k:Kind,bind:Bind,color:Shade,center:Pt,scale:Pt,n=10,m=6,rotate?:T.Quaternion){
    const far=this.get(k).far, saved=far.length
    this.grid(k,bind,color,ramp(n,0,TAU),ramp(m,-PI*.5+.008,PI*.5-.008),(u,v)=>{
      const p=V(sin(u)*cos(v),sin(v),cos(u)*cos(v)).multiply(scale)
      if(rotate)p.applyQuaternion(rotate)
      return p.add(center)
    },{wrap:true,width:TAU*scale.x,length:PI*scale.y})
    if(max(scale.x,scale.y,scale.z)<.0031)far.length=saved
  }
  /** A hard-edged flat polygon (clockwise from outside when reversed). */
  face(k:Kind, bind:Bind, col:Shade, ps:Pt[],reverse=false) {
    const bolt=this.get(k), i=bolt.p.length/3
    for(let j=0;j<ps.length;j++) {
      const p=ps[j]
      bolt.vertex(p,j,0,bind,col,p.x,p.y)
      if(j>=2) {
        for(const list of [bolt.tri,bolt.far]){
          if(reverse)list.push(i,i+j,i+j-1)
          else list.push(i,i+j-1,i+j)
        }
      }
    }
  }
  sew(group:T.Group,materials:Palette,shadow=true,shared?:T.Skeleton){
    const root=this.bones[0]
    if(!shared){ group.add(root); root.updateWorldMatrix(true,true) }
    const skeleton=shared??new T.Skeleton(this.bones)
    const clothes=new Map<Kind,T.SkinnedMesh>(), topology:Topology[]=[]
    for(const [name,bolt] of this.bolts){
      const geo=bolt.finish()
      const mesh=new T.SkinnedMesh(geo,materials[name])
      const far=new T.BufferGeometry()
      for(const key of Object.keys(geo.attributes))far.setAttribute(key,geo.getAttribute(key))
      far.setIndex(bolt.far)
      topology.push({mesh,near:geo,far})
      mesh.name='Lyra • '+name
      mesh.bind(skeleton,new T.Matrix4())
      mesh.frustumCulled=false
      mesh.castShadow=shadow && !['enamel','glow','wing','light'].includes(name)
      mesh.receiveShadow=name!=='wing' && name!=='glow'
      group.add(mesh)
      clothes.set(name,mesh)
    }
    this.bolts.clear()
    return {skeleton,clothes,topology}
  }
}

export type Topology={mesh:T.SkinnedMesh,near:T.BufferGeometry,far:T.BufferGeometry}
