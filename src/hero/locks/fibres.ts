/**
 * Groom tools. Guide and comb dimensions are in millimetres, converted to
 * world metres only when the meshes are packed. All randomness is authored
 * from a stable seed so saved styles reproduce exactly.
 */
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

export type Point = [number, number, number]
export type Key = [number, number, number, number, ...number[]]
export const point = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const clamp = (t: number) => Math.min(1, Math.max(0, t))
export const smooth = (t: number) => { t = clamp(t); return t*t*(3-2*t) }
export const mix = (a: number, b: number, t: number) => a*(1-t)+b*t
export const pi = Math.PI

export function seedStream(seed: number) {
  return (a=0, b=1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(a, b, seed / 4294967296)
  }
}

function cubic(a:number, b:number, c:number, d:number, t:number) {
  return b + .5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)))
}

/** Cardinal interpolation with endpoint extension for overlapping cards. */
export function curve(keys: number[][], t: number): number[] {
  const m=keys.length-1, s=t*m, j=Math.max(0,Math.min(m-1,Math.floor(s)))
  const b=keys[j], c=keys[j+1], a=keys[j-1]||b, d=keys[j+2]||c
  return b.map((value,i)=>cubic(a[i],value,c[i],d[i],s-j))
}

export type Row = {
  position:(u:number)=>Vector3
  /** optional broad-lobe normal */
  normal?:(u:number)=>Vector3
  density?:number
  tone?:number
  highlight?:number
  sway?:number
}

export interface Attributes {
  /** semi-transparent outer hairs */
  fine?:boolean
  /** width mapped to fibre atlas, in mm. Defaults to physical width at the widest point. */
  gauge?:number
  density?:number
  tone?:number
  highlight?:number
  phase?:number
  /** attenuation width for tips, from 0 to 1 */
  fade?:number
  /** fade at the root */
  emerge?:number
  /** Mask individual strands at the edge. Only disabled for the underlay. */
  edge?:boolean
  /** normal mix with guide. 0 = geometrical normals */
  polish?:number
  /** Retain the original spacing for the distance mesh when adding portrait samples. */
  portraitRate?:number
  /** number of subdivisions across the lock */
  cuts?:number
}

export interface Lock extends Attributes {
  /** horizontal facing angle, 0 = +Z */
  angle?:number
  /** cross-section convexity */
  lift?:number
  /** clockwise curl about guide over length */
  twist?:number
  /** number of lengthwise segments */
  steps?:number
  /** taper the silver lustre towards the roots */
  shaded?:number
  /** extra offset along normal */
  raised?:number
}

class BufferSet {
  p:number[]=[]
  n:number[]=[]
  flow:number[]=[]
  dye:number[]=[]
  uv:number[]=[]
  tris:number[]=[]
  far:number[]=[]

  pack(){
    const g = new BufferGeometry()
    g.setIndex(this.tris)
    for(const [name,array,count] of [
      ['position',this.p,3], ['normal',this.n,3], ['flow',this.flow,4],
      ['dye',this.dye,4], ['uv',this.uv,2],
    ] as const) g.setAttribute(name,new Float32BufferAttribute(array,count))
    g.computeBoundingSphere()
    if(g.boundingSphere) g.boundingSphere.radius += .40
    return g
  }
}

/** Staggered layers are batched, never submitted as individual strands. */
export class Groom {
  readonly rand:ReturnType<typeof seedStream>

  constructor(seed:number,readonly opaque=new BufferSet(),readonly wisps=new BufferSet()) {
    this.rand=seedStream(seed)
  }

  /** Add an independently seeded dressing without moving existing locks. */
  branch(seed:number) {
    return new Groom(seed,this.opaque,this.wisps)
  }

  strip(rows:Row[], opts: Attributes={}){
    const {
      fine=false,density=1,tone=1,highlight=1,phase=this.rand(0,pi*2),
      edge=true,fade=.14,emerge=.03,polish=.26,cuts=4,
    }=opts
    const buffers=fine?this.wisps:this.opaque
    const base=buffers.p.length/3, last=rows.length-1, stride=cuts+1
    // The distance mesh reuses the very same authored positions and UVs.
    // Weld every second cross-section, retaining the tips and hard edges.
    const nx=cuts<3?cuts:Math.ceil(cuts*.5)
    const rate=opts.portraitRate||1
    const ny=Math.max(4,Math.round(last/rate*.46))
    const index=(x:number,y:number)=>base+stride*rate*Math.round(y*last/ny/rate)+Math.round(x*cuts/nx)
    if(!fine||cuts>1)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const a=index(x,y),b=index(x+1,y),c=index(x,y+1),d=index(x+1,y+1)
      buffers.far.push(a,b,c,c,b,d)
    }
    const U=(k:number)=>2*k/cuts-1
    const points=rows.map(row=>Array.from({length:stride},(_,k)=>row.position(U(k))))
    const widest=opts.gauge ?? Math.max(...points.map(row=>row[0].distanceTo(row[cuts])))
    const offsetU=this.rand(), offsetV=this.rand(), textureScale=widest*.0051
    let distance=0
    const mid=Math.round(cuts/2)
    for(let i=0;i<=last;i++) {
      const row=rows[i], here=points[i], next=points[Math.min(last,i+1)], prev=points[Math.max(0,i-1)]
      if(i>0) distance += prev[mid].distanceTo(here[mid])
      const t=i/last
      const coverage=(fade?smooth((1-t)/fade):1)*(emerge?smooth(t/emerge):1)
      for(let k=0;k<=cuts;k++){
        const u=U(k), v=here[k]
        const tangent=next[k].clone().sub(prev[k]).normalize()
        const across=here[Math.min(cuts,k+1)].clone().sub(here[Math.max(0,k-1)])
        const n=across.cross(tangent).normalize()
        if(row.normal){
          const guide=row.normal(u).normalize()
          if(n.dot(guide)<0) n.negate()
          n.lerp(guide,polish).normalize()
        }
        if(n.lengthSq()<.1) n.copy(row.normal?.(u)||point(0,1,0))
        buffers.p.push(v.x*.001,v.y*.001,v.z*.001)
        buffers.n.push(n.x,n.y,n.z)
        buffers.flow.push(tangent.x,tangent.y,tangent.z,phase+(row.sway||0))
        // The shader evaluates the side taper after interpolation.
        buffers.dye.push(edge?u:0, coverage*density*(row.density??1),
          tone*(row.tone??1),highlight*(row.highlight??1))
        buffers.uv.push(offsetU+u*textureScale,offsetV+distance*.0022)
        if(k<cuts && i<last) {
          const a=base+i*stride+k,b=a+stride
          buffers.tris.push(a,a+1,b,b,a+1,b+1)
        }
      }
    }
  }

  /** A lock with roll following guide normals or an implicit facing angle. */
  lock(keys:Key[], opts:Lock={}){
    const {
      angle=0,lift=.31,twist=0,steps:baseSteps=Math.max(12,(keys.length-1)*4),
      shaded=.15,raised=0,
    }=opts
    const portraitRate=keys[0][1]>35&&keys[0][2]>-90?2:1
    const steps=baseSteps*portraitRate
    const frames=Array.from({length:steps+1},(_,i)=>curve(keys,i/steps))
    const p=frames.map(f=>point(f[0],f[1],f[2]))
    let lastB:Vector3|undefined
    const rows:Row[]=frames.map((f,i)=>{
      const t=i/steps, a=angle+twist*t, center=p[i], r=Math.max(.04,f[3])
      const T=p[Math.min(steps,i+1)].clone().sub(p[Math.max(0,i-1)]).normalize()
      const reference=f.length>=7?point(f[4],f[5],f[6]):point(Math.sin(a),0,Math.cos(a))
      let B=T.clone().cross(reference)
      if(B.lengthSq()<.008) B.copy(lastB||point(1,0,0))
      B.normalize()
      if(lastB&&lastB.dot(B)<0) B.negate()
      lastB=B
      const N=B.clone().cross(T).normalize()
      const height=(u:number)=>(1-u*u)*r*lift+raised
      return {
        position:u=>center.clone().addScaledVector(B,u*r).addScaledVector(N,height(u)),
        normal:()=>N.clone(),
        tone:1-shaded*(1-smooth(t*3.8)),
        highlight:1-shaded*(1-smooth(t*3.8)),
      }
    })
    this.strip(rows,{...opts,portraitRate})
  }

  /** Soft, irregular tufts escaping from the outline. */
  fly(keys:Key[],opts:Lock={}){
    this.lock(keys,{cuts:1,lift:0,density:.75,emerge:.13,fade:.29,fine:true,shaded:.08,...opts})
  }
}
