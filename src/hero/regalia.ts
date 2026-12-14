import {Loom,V,PI,cos,sin,lerp,sat,abs,pow,bezier,type Pt,type Path,type Surface,type Bind,type Shade,type Kind,type ColorVal} from './bodyLoom'

export const gold=0xf7dc99, old=0xb88243, edgeGold=0xffebbf, shade=0x523320, white=0xf8f5ed, blue=0x293453, dark=0x111526,cyan=0x19ddff
export const taper=(t:number)=>.12+.88*pow(sin(t*PI),.55)
export const mixShade=(a:number,b:number,t:number)=> {
  t=sat(t)
  return (Math.round(lerp(a>>16,b>>16,t))<<16)+(Math.round(lerp((a>>8)&255,(b>>8)&255,t))<<8)+Math.round(lerp(a&255,b&255,t))
}
const colors=[0x9dfff6,0x19a7b0,0x0c668d,0x1689c9,0x43daef,0x1c5992,0x025c70,0x108d98]
/** Gold bezel and brilliant cut. x is viewer horizontal and y is up in the local tangent frame. */
export function jewel(b:Loom,bind:Bind,p:Pt,n:Pt,w:number,h:number,depth:number,rot=0,elongate=0, luminous=false){
  const u=V(0,1,0).cross(n).normalize()
  if(u.lengthSq()<.01)u.set(1,0,0)
  const v=n.clone().cross(u).normalize()
  const pt=(x:number,y:number,z:number)=>p.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,z)
  const ring=(i:number,r:number,z:number)=>{
    const a=i*PI*.25+rot
    return pt(sin(a)*w*r*(1-elongate*cos(a)),cos(a)*h*r,depth*z)
  }
  for(let i=0;i<8;i++){
    const A=(r:number,z:number)=>ring(i,r,z)
    const B=(r:number,z:number)=>ring(i+1,r,z)
    b.face('gold',bind,old,[A(1.35,-.5),A(1.35,.15),B(1.35,.15),B(1.35,-.5)])
    b.face('gold',bind,i%2?gold:edgeGold,[A(1.35,.15),A(1.19,.35),B(1.19,.35),B(1.35,.15)])
    b.face('gold',bind,old,[A(1.19,.35),A(.986,.12),B(.986,.12),B(1.19,.35)])
    b.face('enamel',bind,colors[i],[A(1,.15),A(.63,.78),B(.63,.78),B(1,.15)])
    b.face(luminous?'glow':'enamel',bind,colors[(i*3+1)%8],[A(.63,.78),p.clone().addScaledVector(n,depth),B(.63,.78)])
  }
}
/** Curved, tapering raised stripe with a central ridge. */
export function leaf(b:Loom, bind:Bind,k:Kind,col:Shade,path:Path,normal:Pt|((t:number)=>Pt),width:number|((t:number)=>number),height:number,n=12){
  const start=path(0), middle=path(.5)
  const len=start.distanceTo(middle)+middle.distanceTo(path(1))
  b.grid(k,bind,col,[-1,-.78,0,.78,1],n,(s,t)=>{
    const p=path(t)
    const dir=path(Math.min(1,t+.0001)).sub(path(Math.max(0,t-.0001))).normalize()
    const out=typeof normal==='function'?normal(t):normal
    const lat=dir.clone().cross(out).normalize()
    const w=typeof width==='number'?width*taper(t):width(t)
    return p.addScaledVector(lat,w*s).addScaledVector(out,height*(1-abs(s)*.75-(abs(s)>.9?.35:0))*taper(t))
  },{width:typeof width==='number'?width*2:width(.5)*2,length:len})
}
/** Four spires, suspended within paired gold arcs. */
export function star(b:Loom,bind:Bind,p:Pt,n:Pt,w:number,h:number,depth:number,arcs=true,gem=true){
  const u=V(0,1,0).cross(n).normalize(), v=n.clone().cross(u).normalize()
  const q=(x:number,y:number,z:number)=>p.clone().addScaledVector(u,x*w).addScaledVector(v,y*h).addScaledVector(n,depth*z)
  const tips=[[0,1.17],[.24,.23],[1,0],[.26,-.17],[0,-1],[-.26,-.17],[-1,0],[-.24,.23]]
  for(let i=0;i<tips.length;i++){
    const a=tips[i], c=tips[(i+1)%tips.length]
    const A=(f:number,z:number)=>q(a[0]*f,a[1]*f,z)
    const B=(f:number,z:number)=>q(c[0]*f,c[1]*f,z)
    b.face('gold',bind,i%2?old:gold,[A(1,-.5),A(1,0),B(1,0),B(1,-.5)])
    b.face('gold',bind,i%2?edgeGold:gold,[A(1,0),A(.82,.3),B(.82,.3),B(1,0)])
    b.face('gold',bind,i%2?gold:edgeGold,[A(.82,.3),q(0,0,1),B(.82,.3)])
  }
  if(arcs)for(const s of [-1,1]){
    const path:Path=t=>q(s*sin(.26+t*2.6)*.781,cos(.26+t*2.6)*.59,.195)
    leaf(b,bind,'gold',edgeGold,path,n,.088*w,.26*depth,13)
  }
  if(gem)jewel(b,bind,q(0,0,.88),n,.235*w,.266*h,depth*.79,0,0,true)
}
export function drivenCurve(s:Surface,a:number[][]):Path {
  const line=bezier(a.map(([x,y])=>V(x,y)))
  return t=>{const p=line(t); return s(p.x,p.y)}
}
/** A row of grain-set metal studs. */
export function studs(b:Loom, bind:Bind, path:Path,count:number,r:number,col:ColorVal=gold) {
  for(let i=0;i<count;i++) b.bead('gold',bind,col,path((i+.5)/count),V(r,r,r),6,4)
}
