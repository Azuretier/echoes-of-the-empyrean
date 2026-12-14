/// <reference types="node" />
/**
 * Regenerate after pattern edits with npx tsx src/hero/bodyBake.ts
 * Runs offline only. Orthographic, area-weighted hemispherical visibility
 * over staggered spherical sample directions. Uses the same bind-space
 * geometry, down to the thread and metal trim, as the runtime character.
 */
import {packCharacter} from './bodyPack'
import {Buffer} from 'node:buffer'
import {argv} from 'node:process'
import {pattern} from './bodyPattern'
import {Loom, fitted, V, min, max, abs, cos, sin, sqrt, smooth} from './bodyLoom'

const size=Number(argv[2]??1176), samples=Number(argv[3]??60)
console.time('pattern')
const {b,r}=pattern()
const parts=[...b.bolts.values()]
const count=parts.reduce((n,bolt)=>n+bolt.p.length/3,0)

// The actual head and hair use separate renderers. Use conservative
// occluders so that custom hair silhouettes and jawlines remain valid.
const mask=new Loom()
const head=fitted([
  [1.523,.003,.003,0,.081],[1.527,.014,.019,0,.069],
  [1.534,.026,.035,0,.057],[1.55,.046,.064,0,.028],
  [1.58,.062,.088,0,.011],[1.62,.071,.092,0,.01],
  [1.665,.075,.093,0,.008],[1.71,.069,.076,0,.004],
  [1.746,.04,.052,0,.003],[1.755,.002,.002,0,.003]
])
mask.coat('skin',r.cranium,0xffffff,head,1.523,1.755,32,30)
mask.bead('skin',r.cranium,0xffffff,V(0,1.526,-.086),V(.077,.115,.061),20,16)
parts.push(mask.get('skin'))
const total=parts.reduce((n,bolt)=>n+bolt.p.length/3,0)
const positions=new Float32Array(total*3)
const normals=new Float32Array(total*3)
const indices=new Uint32Array(parts.reduce((n,bolt)=>n+bolt.tri.length,0))
let offset=0,start=0
for(const bolt of parts){
  const geo=bolt.finish()
  positions.set(bolt.p,offset*3)
  normals.set(geo.getAttribute('normal').array,offset*3)
  for(const vertex of bolt.tri)indices[start++]=offset+vertex
  offset+=bolt.p.length/3
  geo.dispose()
}
console.timeEnd('pattern')
const x=new Float32Array(total),y=new Float32Array(total),z=new Float32Array(total)
const buffer=new Float32Array(size*size)
const front=new Float32Array(count), back=new Float32Array(count)
const seenFront=new Float32Array(count),seenBack=new Float32Array(count)
function view(s:number){
  const a=s*Math.PI*(3-sqrt(5)),h=(s+.5)*2/samples-1,l=sqrt(1-h*h)
  const nx=cos(a)*l,ny=h,nz=sin(a)*l
  const rx=sin(a),rz=-cos(a)
  const ux=-cos(a)*h,uy=l,uz=-sin(a)*h
  let w=0,t=0
  for(let i=0;i<total;i++){
    const j=i*3
    const px=positions[j],py=positions[j+1]-.88,pz=positions[j+2]
    x[i]=px*rx+pz*rz
    y[i]=px*ux+py*uy+pz*uz
    w=max(w,abs(x[i]))
    t=max(t,abs(y[i]))
    z[i]=px*nx+py*ny+pz*nz
  }
  const sx=(size*.5-2)/w,sy=(size*.5-2)/t
  for(let i=0;i<total;i++){
    x[i]=size*.5+sx*x[i]
    y[i]=size*.5+sy*y[i]
  }
  buffer.fill(-1e8)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const ax=x[a],ay=y[a],az=z[a]
    const bx=x[b]-ax,by=y[b]-ay,bz=z[b]-az
    const cx=x[c]-ax,cy=y[c]-ay,cz=z[c]-az
    const det=bx*cy-by*cx
    if(abs(det)<.04)continue
    const u0=Math.ceil(min(ax,x[b],x[c])),u1=Math.floor(max(ax,x[b],x[c]))
    const v0=Math.ceil(min(ay,y[b],y[c])),v1=Math.floor(max(ay,y[b],y[c]))
    const du=cy/det, dv=-by/det
    for(let v=v0;v<=v1;v++){
      let s=(u0-ax)*du-(v-ay)*cx/det,t=(u0-ax)*dv+(v-ay)*bx/det
      for(let u=u0;u<=u1;u++,s+=du,t+=dv){
        if(s>=0&&t>=0&&s+t<=1){
          const j=u+v*size,depth=az+s*bz+t*cz
          if(depth>buffer[j])buffer[j]=depth
        }
      }
    }
  }
  const epsilon=.51*max(1/sx,1/sy)
  for(let i=0;i<count;i++){
    const j=i*3
    const cosine=nx*normals[j]+ny*normals[j+1]+nz*normals[j+2]
    const weight=abs(cosine)
    if(weight<.05)continue
    const gap=buffer[Math.round(x[i])+size*Math.round(y[i])]-z[i]
    const bias=.00049+epsilon*sqrt(max(0,1-weight*weight))/weight
    const ao=gap>bias?smooth(bias,bias+.0011,gap)*(1-.93*smooth(.026,.147,gap)):0
    if(cosine>0){front[i]+=weight*ao;seenFront[i]+=weight}
    else {back[i]+=weight*ao;seenBack[i]+=weight}
  }
}
console.time('bake')
for(let s=0;s<samples;s++)view(s)
console.timeEnd('bake')
let ao=new Float32Array(count)
for(let i=0;i<count;i++){
  if(seenFront[i]+seenBack[i]<.2)continue
  const a=front[i]/max(.03,seenFront[i]),b=back[i]/max(.03,seenBack[i])
  // Many of the layered shells are two-sided. Keep their outward visibility
  // independent of the pattern's tangential winding.
  ao[i]=min(a,b)
}
for(let pass=0;pass<2;pass++){
  const next=new Float32Array(count),weight=new Float32Array(count)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(a>=count)break
    next[a]+=ao[b]+ao[c]
    next[b]+=ao[a]+ao[c]
    next[c]+=ao[a]+ao[b]
    weight[a]+=2
    weight[b]+=2
    weight[c]+=2
  }
  for(let i=0;i<count;i++)ao[i]=ao[i]*.59+.41*next[i]/max(1,weight[i])
}
offset=0
for(const [kind,bolt] of b.bolts){
  for(let i=0;i<bolt.seams.length;i+=2){
    const a=offset+bolt.seams[i],b=offset+bolt.seams[i+1]
    ao[a]=ao[b]=(ao[a]+ao[b])*.5
  }
  const end=offset+bolt.p.length/3
  const group=ao.slice(offset,end).sort()
  const percentile=(q:number)=>group[Math.floor(group.length*q)].toFixed(2)
  console.log(kind,group.length,percentile(.1),percentile(.5),percentile(.9))
  offset=end
}
const out=Buffer.from(ao.map(v=>Math.round(255*min(1,max(0,v)))))
packCharacter(b,r,out)
