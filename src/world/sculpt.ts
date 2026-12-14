/** Geometry artisans for the sanctuary. Indexed triangles are grouped by
 * district and material before upload, never by the individual ornament. */
import * as T from 'three'
import type { Surface, Palette } from './surfaces'

export type V = T.Vector3
export type Tone = T.Color|number
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const Y=v(0,1,0), X=v(1,0,0), Z=v(0,0,1)
export const {PI,cos,sin,sqrt,abs,hypot,min,max}=Math, turn=PI*2
export const rad=(a:number,r=1,y=0)=>v(sin(a)*r,y,cos(a)*r)
export const plus=(p:V,dx=0,dy=0,dz=0)=>v(p.x+dx,p.y+dy,p.z+dz)
export const offset=(p:V,a:number,r:number,y=0)=>plus(p,sin(a)*r,y,cos(a)*r)
export const mid=(a:V,b:V,t=.5)=>a.clone().lerp(b,t)
export const move=(p:V,n:V,t:number)=>p.clone().addScaledVector(n,t)
export const clamp=(n:number,lo=0,hi=1)=>min(hi,max(lo,n))
export function random(seed:number){
  return (lo=0,hi=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return lo+(hi-lo)*seed/4294967296
  }
}
export type Rng=ReturnType<typeof random>
const swatch=new Map<number,T.Color>()
function ink(c:Tone){
  if(typeof c!=='number')return c
  let cache=swatch.get(c)
  if(!cache)swatch.set(c,cache=new T.Color(c))
  return cache
}
export const shade=(c:Tone,k:number)=>ink(c).clone().multiplyScalar(k)
export const mix=(a:Tone,b:Tone,t=.5)=>ink(a).clone().lerp(ink(b),t)

// A rectangular drafting plane with right-handed axes.
export class Frame{
  constructor(readonly o:V,readonly x=X,readonly y=Y,readonly z=Z){}
  p(x:number,y:number,z=0){return this.o.clone().addScaledVector(this.x,x).addScaledVector(this.y,y).addScaledVector(this.z,z)}
  n(x:number,y:number,z=0){return v().addScaledVector(this.x,x).addScaledVector(this.y,y).addScaledVector(this.z,z)}
  shift(x:number,y:number,z=0){return new Frame(this.p(x,y,z),this.x,this.y,this.z)}
}
export function face(p:V,angle=0){return new Frame(p,rad(angle+PI*.5),Y,rad(angle))}
export function between(a:V,b:V){
  const x=b.clone().sub(a).normalize()
  return new Frame(mid(a,b),x,Y,v().crossVectors(x,Y).normalize())
}
export function upright(p:V,up:V){
  const x=v().crossVectors(up,abs(up.z)>.98?X:Z).normalize()
  return new Frame(p,x,up,v().crossVectors(x,up))
}
// Positions, normals, colour and UV share one static vertex buffer. Keep
// the temporary stream in float32 from the first write to reduce GC during
// assembly and issue one vertex upload per district material.
const first=v(),second=v()
const faceNormal=(p:V,q:V,r:V)=>first.subVectors(q,p).cross(second.subVectors(r,p)).normalize()
export class Clay{
  private stream=new Float32Array(11*96)
  private indices:Uint16Array|Uint32Array=new Uint16Array(192)
  private size=0
  private used=0
  get count(){return this.size}
  add(p:V,n:V,c:Tone,u=0,w=0,a=1){
    const k=this.size++,t=ink(c)
    const offset=k*11
    if(offset>=this.stream.length){
      const next=new Float32Array(this.stream.length*2)
      next.set(this.stream)
      this.stream=next
    }
    const data=this.stream
    data[offset]=p.x;data[offset+1]=p.y;data[offset+2]=p.z
    data[offset+3]=n.x;data[offset+4]=n.y;data[offset+5]=n.z
    data[offset+6]=t.r*a;data[offset+7]=t.g*a;data[offset+8]=t.b*a
    data[offset+9]=u;data[offset+10]=w
    return k
  }
  /** Paint local illumination into a completed run of linear vertex colours. */
  illuminate(start:number,at:(x:number,y:number,z:number,gain:T.Color)=>void){
    const data=this.stream,light=new T.Color()
    for(let i=start*11;i<this.size*11;i+=11){
      at(data[i],data[i+1],data[i+2],light)
      data[i+6]*=light.r;data[i+7]*=light.g;data[i+8]*=light.b
    }
  }
  join(a:number,b:number,c:number,d?:number){
    const wide=this.size>=65535||Math.max(a,b,c,d??0)>=65535
    if(this.used+6>this.indices.length||wide&&this.indices instanceof Uint16Array){
      const Ctor=wide?Uint32Array:Uint16Array
      const next=new Ctor(this.indices.length*2)
      next.set(this.indices)
      this.indices=next
    }
    const dst=this.indices
    let k=this.used
    dst[k++]=a;dst[k++]=b;dst[k++]=c
    if(d!==undefined){dst[k++]=c;dst[k++]=d;dst[k++]=a}
    this.used=k
  }
  tri(a:V,b:V,c:V,tone:Tone,k=1){
    const n=faceNormal(a,b,c)
    if(n.lengthSq()<.5)return
    const i=this.add(a,n,tone,0,0,k)
    this.add(b,n,tone,b.distanceTo(a)*.4,0,k)
    this.add(c,n,tone,0,c.distanceTo(a)*.4,k)
    this.join(i,i+1,i+2)
  }
  quad(a:V,b:V,c:V,d:V,tone:Tone,k=1,u?:number,w?:number){
    // Chased spires end in a point. Converting a collapsed edge into a
    // triangle avoids a zero normal and undefined shading on those facets.
    if(a.equals(b)||b.equals(c))return this.tri(a,c,d,tone,k)
    if(c.equals(d)||d.equals(a))return this.tri(a,b,c,tone,k)
    const n=faceNormal(a,b,d)
    u??=b.distanceTo(a)*.4
    w??=d.distanceTo(a)*.4
    const i=this.add(a,n,tone,0,0,k)
    this.add(b,n,tone,u,0,k)
    this.add(c,n,tone,u,w,k)
    this.add(d,n,tone,0,w,k)
    this.join(i,i+1,i+2,i+3)
  }
  build(){
    const g=new T.BufferGeometry()
    const data=new T.InterleavedBuffer(this.stream.slice(0,this.size*11),11)
    g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
    g.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3))
    g.setAttribute('color',new T.InterleavedBufferAttribute(data,3,6))
    g.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,9))
    g.setIndex(new T.BufferAttribute(this.indices.slice(0,this.used),1))
    g.computeBoundingSphere()
    this.size=this.used=0
    return g
  }
}
export class Studio{
  constructor(readonly simplified=false){}
  private readonly clay=new Map<Surface,Clay>()
  at(kind:Surface):Clay{
    let piece=this.clay.get(kind)
    if(!piece)this.clay.set(kind,piece=new Clay())
    return piece
  }
  get stone(){return this.at('stone')}
  get gold(){return this.at('gold')}
  get gem(){return this.at('gem')}
  get far(){return this.at('far')}
  get grove(){return this.at('grove')}
  mount(parent:T.Object3D,palette:Palette,shadows=true){
    for(const [key,s] of this.clay){
      if(!s.count)continue
      const mesh=new T.Mesh(s.build(),palette.material[key])
      mesh.name=key
      mesh.castShadow=shadows&&['stone','basalt','bark','gem','grove','cloth'].includes(key)
      mesh.receiveShadow=shadows&&!['water','fall','glow','shade','far','grove','cloth'].includes(key)
      mesh.matrixAutoUpdate=false
      mesh.updateMatrix()
      if(key==='dial')mesh.renderOrder=-3
      if(key==='shade')mesh.renderOrder=-2
      parent.add(mesh)
    }
    this.clay.clear()
  }
}

/** Body of revolution, with per-ring bevel occlusion. Profiles rise from the
 * bottom toward the crown. A zero radius closes a cut end. */
export type Profile=[height:number,radius:number,light?:number]
export function lathe(g:Clay,origin:V|Frame,profile:Profile[],c:Tone,n=16,start=0,sweep=turn,facet=false,uvScale=.42){
  const f=origin instanceof Frame?origin:new Frame(origin)
  const steps=profile.length-1
  const rings=Array.from({length:n+1},(_,i)=>{
    const a=start+sweep*i/n
    return f.n(sin(a),0,cos(a))
  })
  let t=0
  const point=v()
  for(let j=0; j<steps; j++){
    const [ya,ra,la=1]=profile[j], [yb,rb,lb=1]=profile[j+1]
    const dr=rb-ra, dy=yb-ya
    const len=hypot(dr,dy)
    if(len<1e-7||(!ra&&!rb))continue
    const ua=max(ra,rb)*sweep*uvScale/n
    const base=f.p(0,ya), cap=f.p(0,yb)
    const pair=(i:number,norm:V)=>{
      g.add(point.copy(base).addScaledVector(rings[i],ra),norm,c,i*ua,t,la)
      g.add(point.copy(cap).addScaledVector(rings[i],rb),norm,c,i*ua,t+len*uvScale,lb)
    }
    for(let i=0;i<=n;i++){
      if(facet&&i===n)break
      const norm=facet?mid(rings[i],rings[i+1]).normalize():rings[i].clone()
      norm.multiplyScalar(dy/len).addScaledVector(f.y,-dr/len)
      const k=g.count
      pair(i,norm)
      if(facet)pair(i+1,norm)
      if(i<n){
        if(!ra)g.join(k,k+3,k+1)
        else if(!rb)g.join(k,k+2,k+3)
        else g.join(k,k+2,k+3,k+1)
      }
    }
    t+=len*uvScale
  }
}

export function block(g:Clay,f:Frame,w:number,h:number,d:number,c:Tone,openBottom=false){
  const x=w*.5,y=h*.5,z=d*.5
  const a=f.p(-x,-y,z),b=f.p(x,-y,z),e=f.p(x,y,z),q=f.p(-x,y,z)
  const k=f.p(-x,-y,-z),l=f.p(x,-y,-z),m=f.p(x,y,-z),n=f.p(-x,y,-z)
  g.quad(a,b,e,q,c)
  g.quad(l,k,n,m,c)
  g.quad(b,l,m,e,c)
  g.quad(k,a,q,n,c)
  g.quad(q,e,m,n,c)
  if(!openBottom)g.quad(k,l,b,a,c,.81)
}

// A contour following a 3D line. Parallel transport avoids twist at kinks.
export function strand(g:Clay,ps:V[],r:number|number[],c:Tone,n=6,uv=.5,lights?:number[],rib=0){
  let x:V|undefined, length=0
  const tr=turn*(typeof r==='number'?r:r[0])*uv
  for(let j=0;j<ps.length;j++){
    const p=ps[j],y=ps[min(ps.length-1,j+1)].clone().sub(ps[max(0,j-1)]).normalize()
    if(j)length+=ps[j-1].distanceTo(p)
    if(!x)x=upright(p,y).x
    const z=v().crossVectors(x,y).normalize()
    x=v().crossVectors(y,z)
    const radius=typeof r==='number'?r:r[j]
    const light=lights?.[j]??1
    for(let i=0;i<=n;i++){
      const t=turn*i/n
      const normal=v().addScaledVector(z,cos(t)).addScaledVector(x,sin(t))
      const flute=1+rib*sin(5*t+.6*j)
      const k=g.add(move(p,normal,radius*flute),normal,c,tr*i/n,length*uv,light*(1+(flute-1)*.7))
      if(j&&i){
        if(!radius)g.join(k-n-2,k-n-1,k)
        else if(typeof r!=='number'&&!r[j-1])g.join(k-n-2,k,k-1)
        else g.join(k-n-2,k-n-1,k,k-1)
      }
    }
  }
}
export function smooth(points:V[],n:number){return new T.CatmullRomCurve3(points).getPoints(n)}
export function band(g:Clay,f:Frame,r:number,h:number,width:number,c:Tone,n=36,start=0,sweep=turn){
  const outer=r+width*.5, inner=r-width*.5
  lathe(g,f,[[-h*.5,inner],[-h*.5,outer],[h*.5,outer],[h*.5,inner],[-h*.5,inner]],c,n,start,sweep)
}

/** A sharp four-beamed star cut from two planes, set in the XY plane. */
export function star(g:Clay,f:Frame,a:number,b:number,d:number,c:Tone,s=.185){
  const center=f.p(0,0,d), base=f.p(0,0,-d)
  const boundary=[f.p(a,0),f.p(a*s,b*s),f.p(0,b),f.p(-a*s,b*s),f.p(-a,0),f.p(-a*s,-b*s),f.p(0,-b),f.p(a*s,-b*s)]
  for(let i=0;i<8;i++){
    const p=boundary[i],q=boundary[(i+1)%8]
    g.tri(center,p,q,c,i%2?.92:1.1)
    g.tri(base,q,p,c)
  }
}

export const ivory=0xf4f1e7, cream=0xf9ebd6, ash=0xb4c0c9, slate=0x455870,
  azurite=0x143c5c, gild=0xfbd182, bronze=0xc48a47, goldLight=0xffe5a4, gem=0x52e7ff
