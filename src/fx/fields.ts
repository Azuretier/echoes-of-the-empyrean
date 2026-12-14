import { Vector3 } from 'three'
import { light, type Hue, type Ink } from './batch'
import { TAU } from './forge'
const {sin,cos,PI,max,min,pow}=Math

export const sat=(v:number)=>min(1,max(0,v))
export function smooth(u:number){u=sat(u);return u*u*(3-2*u)}
export function ease(u:number){return 1-(1-sat(u))**3}
export function coin(n:number){const h=sin(n*16.173)*21345.6159;return h-Math.floor(h)}

/** +Z is the forward direction of a yawed actor. */
export function at(q:Vector3, pos:Vector3, yaw:number, x:number,y:number,z:number){
  const c=cos(yaw),s=sin(yaw)
  return q.set(pos.x+c*x+s*z,pos.y+y,pos.z+c*z-s*x)
}

/** Analytical particle fields. A single event stores timing and pose only.
 * Evaluating a given phase twice produces identical streaks, even at hitstop. */
export class Fields {
  private readonly a=new Vector3()
  private readonly b=new Vector3()
  private readonly c=new Vector3()
  private readonly d=new Vector3()
  private readonly v=new Vector3()
  private readonly w=new Vector3()
  density=1
  constructor(readonly ink:Ink){}
  /** A charged frontal orbit, optionally tilted into a vertical crescent. */
  arc(pos:Vector3, yaw:number, radius:number, elevation:number, tilt:number, start:number, end:number,
    breadth:number,hue:Hue,opacity:number,drift=0,slope=0,flow=.63){
    if(opacity<.006||radius<.005||Math.abs(end-start)<.015)return
    const n=Math.max(8,Math.ceil(Math.abs(end-start)*(5+4*this.density)))
    const c=cos(tilt),s=sin(tilt)
    const {a,b,c:outer,d}=this
    for(let j=0;j<=n;j++){
      const f=j/n,t=start+(end-start)*f,x=sin(t),z=cos(t)
      const width=breadth*(.11+.89*pow(sin(f*PI),.64))
      const inner=radius-width*.64, outerRadius=radius+width*.36
      const u=elevation+slope*(f-.5)
      at(b,pos,yaw,c*x*inner,u+s*x*inner,z*inner)
      at(outer,pos,yaw,c*x*outerRadius,u+s*x*outerRadius,z*outerRadius)
      if(j>0)this.ink.segment(a,b,outer,d,(j-1)/n,f,hue,opacity,flow,drift)
      a.copy(b);d.copy(outer)
    }
  }
  /** Dial-like scattering with gravity and short velocity tails. */
  burst(p:Vector3, u:number, amount:number, radius:number, height:number, size:number, color:Hue,
    color2:Hue=light.white, trails=.32, gravity=.72, seed=.7) {
    if(u<0||u>=1)return
    const count=Math.ceil(amount*this.density)
    const q=this.v,w=this.w
    for(let i=0;i<count;i++) {
      const k=seed+i*13.322, a=TAU*coin(k+1.3)
      const speed=.66+coin(k+1.9)*.63
      const f=u*speed
      if(f>=1)continue
      const travel=(1-(1-f)*(1-f))*(.17+.84*coin(k+.82))
      const x=sin(a)*radius*travel,z=cos(a)*radius*travel
      const lift=height*(.21+.76*coin(k+3.17))
      const y=f*lift*1.64-height*gravity*f*f
      q.set(p.x+x,p.y+y,p.z+z)
      const opacity=min(1,(1-f)*2.1)
      const scale=(.54+.94*coin(k+.214))*(1-.64*f)*size
      const h=i%3===1?color2:color
      if(i%7===1){
        this.ink.spark(q,scale*2.26,h,opacity,a+f*2.18,.76,9)
      } else if(i%4===3) {
        this.ink.glow(q,scale*1.71,h,.76*opacity,.67)
      } else {
        this.ink.spark(q,scale,h,opacity,a+f*2.2,.57,1.26)
      }
      if(f<.71 && trails>0 && i%3!==1){
        const delta=trails*(1-f)
        w.set(q.x-x*delta,q.y-(lift*1.64-height*gravity*2*f)*.08,q.z-z*delta)
        this.ink.trace(w,q,scale*.48,h,opacity*.85)
      }
    }
  }
  /** Fine curved motes circulating a pillar, crest or pickup. */
  whirl(p:Vector3,t:number,count:number,radius:number,height:number,size:number,hue:Hue,
    opacity=1,spin=1,swirl=1) {
    if(opacity<.005)return
    const q=this.v,w=this.w,n=Math.ceil(count*this.density)
    for(let j=0;j<n;j++) {
      const v=t*(.62+coin(j+.69)*.63)+j*.61803
      const f=v-Math.floor(v)
      const a=f*TAU*swirl*spin+j*2.395
      const reach=(.56+coin(j*3.54)*.43)*radius*(.48+.52*sin(PI*f))
      const r=size*(.64+.78*coin(j*2.33))
      const vis=sin(f*PI)*opacity
      q.set(p.x+cos(a)*reach,p.y+f*height,p.z+sin(a)*reach)
      if(j%4===1){
        w.set(p.x+cos(a-.11*spin)*reach,q.y-.078*height,p.z+sin(a-.11*spin)*reach)
        this.ink.trace(w,q,r*.61,hue,vis*.83)
      }else if(j%7===0) this.ink.glow(q,r*1.51,hue,.71*vis,.36)
      else this.ink.spark(q,r,hue,vis,a*.51,.53,j%3?2:9)
    }
  }
  flare(p:Vector3,r:number, color:Hue,alpha=1,turn=0) {
    this.ink.glow(p,r*1.15,color,alpha*.76,.54)
    this.ink.spark(p,r,color,alpha,turn,.64,14)
    this.ink.spark(p,r*.69,light.white,alpha,turn+.92,.97,21)
    this.ink.glow(p,r*.171,color,alpha*.54,.86,6.36)
  }
  /** Alternating deep-blue contrails and amber falling stars. The fan begins
   * at impact and spreads to the boundary. The first rays already reach the
   * ground on the first frame after hitstop, independent of frame cadence. */
  starfall(p:Vector3,u:number,radius:number){
    const n=5+Math.ceil(13*this.density)
    const {ink,v,w}=this
    for(let i=0;i<n;i++){
      const a=i*2.407+.73
      const outer=.51+.42*coin(i*8.6+4.28)
      const reach=i===0?0:outer*radius
      const x=p.x+cos(a)*reach,z=p.z+sin(a)*reach
      const when=i===0?0:.134+.639*i/(n-1)
      const phase=u-when
      if(phase<-.371||phase>.226)continue
      const y=sat(-phase/.359)*12.73
      const tail=sat((.219-phase)/.438)*16.9
      const vis=(1-smooth(phase/.213))*smooth((phase+.366)/.163)
      const h=i%3===1?light.frost:light.honey
      const size=i===0?1.413:1
      v.set(x+y*.247,p.y+y+.12,z-y*.175)
      w.set(x+tail*.247,p.y+tail+.12,z-tail*.175)
      ink.trace(v,w,.414*size,i%3===1?light.sapphire:light.gold,.66*vis)
      ink.trace(v,w,.147*size,h,.938*vis)
      ink.trace(v,w,.053*size,light.white,.974*vis)
      ink.glow(v,.807*size,h,.732*vis,.47)
      ink.spark(v,.647*size,light.white,vis,.278,.571)
      if(phase>=0){
        ink.wave(v,ease(phase*5.3)*.973,h,vis*.85,.057)
        this.a.set(x-.703,p.y+.173,z-.26)
        this.b.set(x+.68,p.y+.173,z+.256)
        ink.trace(this.a,this.b,.147,h,vis)
      }
    }
  }
  /** Arcs of energy arriving from the sky. */
  rain(p:Vector3, u:number, count:number,r:number,h:number, hue:Hue, offset=0) {
    const n=Math.ceil(count*this.density)
    for(let i=0;i<n;i++){
      const f=u*1.61-coin(i+offset+.333)*.61
      if(f<0||f>1)continue
      const a=i*2.417,reach=i===0?0:r*(.03+.92*coin(i*2.43))
      const x=p.x+cos(a)*reach,z=p.z+sin(a)*reach
      const y=max(0,1-f*1.38)*h
      const tail=max(0,1-f*1.03)*h
      this.v.set(x+y*.22,p.y+y+.09,z-y*.13)
      this.w.set(x+tail*.22,p.y+tail+.09,z-tail*.13)
      const a1=min(1,f*6,(1-f)*4)
      this.ink.trace(this.v,this.w,i===0?.33:.176,hue,.93*a1)
      this.ink.trace(this.v,this.w,i===0?.116:.042,light.white,.98*a1)
      this.ink.spark(this.v,i===0?.63:.31,hue,a1,.26,.38)
      if(y<.1)this.ink.wave(this.v,(f-.71)*3.15,hue,a1*.77,.038)
    }
  }
}
