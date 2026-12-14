/**
 * Lucia • head sculpt
 *
 * Coordinates here are millimetres relative to the midpoint between the
 * pupils. The landmarks are specific to the original albedo. Transverse
 * sections carry four curves (width, temple, central facial plane, occiput).
 * Top and bottom eyelid loops meet the ocular surface at identical nodes.
 */
import * as T from 'three'
export const scale = .148, originX = 627, originY = 455, inX = 17, outX = 47.25
export const mix = (a:number,b:number,t:number) => a+(b-a)*t
export const clamp = (t:number) => Math.min(1,Math.max(0,t))
export const smooth = (a:number,b:number,x:number) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const bell = (x:number,w:number) => Math.exp(-x*x/(w*w))
const bump = (x:number,y:number,w:number,h:number) => Math.exp(-x*x/(w*w)-y*y/(h*h))
export type Pt = [number,number,number]
type Spline = (x:number)=>number

// Monotone Hermite interpolation keeps the orbital and nasal folds free of
// overshoot while preserving the tangent where two samples meet.
export function spline(nodes:number[][],v=1):Spline{
  const last=nodes.length-1
  const offsets=nodes.map((p,i)=>i===last?0:nodes[i+1][0]-p[0])
  const slopes=nodes.map((p,i)=>i===last?0:(nodes[i+1][v]-p[v])/offsets[i])
  const t=slopes.map((a,i)=>{
    if(!i)return a
    const b=slopes[i-1]
    if(i===last)return b
    if(a*b<=0)return 0
    const w=2*offsets[i]+offsets[i-1],q=offsets[i]+2*offsets[i-1]
    return (w+q)/(w/b+q/a)
  })
  return x=>{
    if(x<=nodes[0][0])return nodes[0][v]
    if(x>=nodes[last][0])return nodes[last][v]
    let i=0,j=last
    while(i+1<j){const k=(i+j)>>1;if(x<nodes[k][0])j=k;else i=k}
    const d=offsets[i],s=(x-nodes[i][0])/d,r=1-s
    return mix(nodes[i][v],nodes[j][v],s*s*(3-2*s))+s*r*d*(t[i]*r-t[j]*s)
  }
}
// y, half-width, edge z, anterior plane, posterior
const sections=[
 [-115,.08,71,71.1,70.9],[-114.97,1.2,70.975,72.25,69.1],[-114.8,3.19,70.83,74.14,65.89],[-114,7.1,70.1,77.65,59.8],[-112,12.4,70,81.2,54],[-108,20.1,67,84.4,36],
 [-103,27.1,62,86.2,22],[-97,34.85,55,86.7,8],[-91,40.4,46,86.2,-2],[-86,45,37,85.4,-9],
 [-80,49.8,24,86.4,-14],[-76,52.6,16,87.8,-21],[-72,55,9.5,88.8,-30],[-65,58.3,4,90,-45],
 [-56,61.9,1,91,-64],[-46,65.5,0,91.1,-82],[-35,68.7,0,90,-94],
 [-24,71.8,0,87.4,-101],[-12,74.4,0,83.5,-104],[0,75.6,-.6,81.7,-105],[13,75.1,-1.4,85.3,-106],
 [25,75.6,-2.2,86.1,-106],[41,76,-3.7,85.9,-104],[56,74,-5.9,83.6,-99],
 [69,70,-8.5,78.7,-94],[82,62,-10.1,69.1,-86],[93,53,-12.7,55.5,-75],[102,42,-14.4,37.5,-61],
 [109,28,-15.6,18.8,-46],[112,15,-16,1,-33],[113,.02,-16,-15.98,-16.02]
]
const [width,edge,front,back]=[1,2,3,4].map(k=>spline(sections,k))
// Nose dorsum, wing, and columella. A second strip beneath each ala carves
// the nostril instead of relying on shading alone.
const noseSection=[
 [-59,0,8],[-55,1.4,6.6],[-52,4.9,5.6],[-50,8.6,6],[-48,12,7.16],
 [-46,14.7,8.24],[-43,16.1,9.28],[-40,16.3,9.6],[-36,14.6,9.25],[-28,11.3,8.9],[-19,9.2,9.2],
 [-9,6.7,10.2],[1,4.9,11.3],[9,2.6,11.8],[23,0,14]
]
const dorsum=spline(noseSection),spread=spline(noseSection,2)
const lipsArc=spline([[0,-72.25],[2,-72.33],[6.5,-71.98],[12,-71.9],[18,-72.06],[22,-71.5],[24.3,-71.05],[27,-71.4]])
export function plane(x:number,y:number,cos:number){
  const a=width(y),fraction=x/a
  const half=cos<0?cos:Math.pow(Math.max(0,1-Math.pow(Math.min(1,fraction),2.38)),.5)
  const e=edge(y)
  const base=cos<0?e+(e-back(y))*half:e+(front(y)-e)*half
  if(cos<=0)return base
  // Blend a defined chin, cheeks and orbital bone into the cranium.
  let z=base
  z+= 2.05*bump(x-23,y-15,20,10) - 3.4*bump(x-55,y-5,14,22)
      - 6.85*bump(x-29,y+.7,20,11) + .86*bump(x-10,y-9,9,9)
      + 2.92*bump(x-36,y+22,19,14) - 2.4*bump(x-44,y+53,20,18)
      + 1.0*bump(x,y+96,17,11) - 3.6*bump(x-32,y+79,15,23)
      - 1.3*bump(x-40,y+87,18,14) - 1.9*bump(x-17,y+99,17,14)
  if(x<34&&y>-65&&y<26){
    const rim= -48.4 - .08*(x-9) + .18*(x-8.35)**2
    z+=dorsum(y)*bell(x,spread(y))
       +8.1*bump(x-11.4,y+44.2,5.1,6.45)+1.6*bump(x-9,y+37,6.2,8)
       -1.5*bump(x-16.2,y+45.6,2.2,5.55) - .9*bump(x-13,y+50,3.7,1.85)
       -4.55*bump(x-8,y-rim,3.0,2.2)+.98*bump(x-6.1,y+43,5.6,4.3)
       +.42*bump(x,y+46,2.4,4)
  }
  if(y<-47&&y>-108&&x<49){
    const d=y-lipsArc(x),lobe=bell(x-6,4),span=1-smooth(13,25,x)
    const border=6.7*span+.9*lobe
    const mouth=span*(4.6*bell(d-3,4.8)+4.95*bell(d+5.6,4.45)-2.14*bell(d,.94)+.98*bell(d-border,1.65))
    z+=mouth*(1-.23*smooth(5,19,x)) +.56*bump(x,d-1.5,4.5,1.8)
       -2.5*bump(x-23.8,y+71.4,4.4,3.75) - 1.45*bump(x,y+84.7,15,4.8)
       +.81*bump(x-3.9,y+60,2.1,6.8) -.54*bump(x,y+59.7,2.9,6.25)
       -1.55*bump(x-20,y+65.7,10,16)-1.2*bump(x-29,y+72.2,10,7)
  }
  return mix(base,z,smooth(0,.41,cos))
}

// Digitised eyelid margins. Actual aperture is narrower than the makeup.
const eyeContours = [
  [0,-5.4,-5.4],[.06,-4.2,-5.3],[.14,-2,-5.38],[.21,-.59,-5.86],[.34,1.36,-6.24],
  [.49,2.06,-6.13],[.63,2.05,-5.7],[.76,1.4,-4.88],[.87,.19,-3.75],[.94,-.86,-2.82],[1,-1.8,-1.8]
]
const lidTop=spline(eyeContours),lidBottom=spline(eyeContours,2)
export function lidY(u:number,upper:boolean,shut=0){
  const y=upper?lidTop(u):lidBottom(u)
  return mix(y,lidBottom(u)*.81+lidTop(u)*.19-.52*Math.sin(u*Math.PI),shut)
}
export const irisX=32.06, irisY=-.63
export function eyeZ(x:number,y:number){
  const k=x-irisX
  const s=Math.sqrt(Math.max(.03,1-(k/17.68)**2-((y+2.34)/15.4)**2))
  return 68.42+9.33*s-.245*k + 1.03*bump(k,y-irisY,5.55,5.55)
}
export function lidPt(u:number,top:boolean,shut=0):Pt{
  const x=mix(inX,outX,u),y=lidY(u,top,shut)
  return [x,y,eyeZ(x,y)+.26]
}
function eyeBlend(x:number,y:number,z:number,top:boolean,blink:number){
  const u=clamp((x-inX)/(outX-inX))
  const a=Math.max(inX-x,0,x-outX)
  const y0=lidY(u,top,blink)
  const d=Math.abs(y0-y),v=clamp(Math.sin(Math.PI*u))
  if(d>18||a>12)return z
  const height= top?11:9.5
  const apertureFade=(1-smooth(0,10,a))*(1-smooth(.15,height+3*v,d))
  const contour=eyeZ(mix(inX,outX,u),y0)
  const globe=Math.max(contour-2.5,eyeZ(mix(inX,outX,u),y))
  const crease=top?1.25*bell(d-1.4,2.5)-1.07*bell(d-(4.1+3*blink),.74)*(1-.85*blink)+.52*bell(d-6.5,1.9):.77*bell(d-1.5,1.6)-.55*bell(d-4.85,1.26)
  const delta= .28+smooth(0,.82,d)*(.26+crease*(.32+.68*v))
  return mix(z,globe+delta,apertureFade)
}
// Deformations shared by the eye geometry, face, brows and lashes.
function eyelidSize(x:number,y:number,z:number,side:number):Pt{
  const eye=bump(x-32,y+2,29,15)*smooth(0,14,x)*smooth(45,66,z)
  return [side*(x-32)*eye*.105,(y+2)*eye*.207,.33*eye]
}
export function shapeDeltas(x:number,y:number,z:number,side:number){
  const jaw=bump(x-37,y+78,26,23)*smooth(0,26,x)
  const nose=bump(x,y+36,11,21)*smooth(59,83,z)
  return [
    [side*4.4*jaw,-.9*jaw,1.8*jaw],
    eyelidSize(x,y,z,side),
    [side*x*nose*.175,1.6*nose,3.5*nose]
  ] as Pt[]
}
export class Net {
  points:number[]=[]
  tex:number[]=[]
  indices:number[]=[]
  adjusts:number[][]=[[],[],[],[],[]]
  node(side:number,p:Pt,shut:Pt,uv:number[],weight=1){
    const i=this.points.length/3
    const [x,y,z]=p
    this.points.push(x*side,y,z)
    this.tex.push(uv[0],uv[1])
    this.adjusts[0].push((shut[0]-x)*side,shut[1]-y,shut[2]-z)
    const edits=shapeDeltas(x,y,z,side)
    for(let n=0;n<3;n++){
      const [a,b,c]=edits[n]
      this.adjusts[n+1].push(a*weight,b*weight,c*weight)
    }
    // Corrective blend shape. At full closure apply the eye-size field
    // to the closed surface. The two lid margins then share one contour
    // even with a nonzero size. Never affect the relaxed expression.
    if(p===shut)this.adjusts[4].push(0,0,0)
    else {
      const folded=eyelidSize(...shut,side)
      for(let j=0;j<3;j++)this.adjusts[4].push((folded[j]-edits[1][j])*weight)
    }
    return i
  }
  quad(a:number,b:number,c:number,d:number,swap:boolean){
    if(swap)this.indices.push(a,c,b,b,c,d)
    else this.indices.push(a,b,c,b,d,c)
  }
  finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    geo.morphTargetsRelative=true
    geo.morphAttributes.position=this.adjusts.map((a,i)=>{
      const attrib=new T.Float32BufferAttribute(a,3)
      attrib.name=['blink','jaw','eyes','nose','blinkEyes'][i];return attrib
    })
    return geo
  }
}
const xSteps=[
  ...Array.from({length:22},(_,i)=>i*inX/22),
  ...Array.from({length:41},(_,i)=>mix(inX,outX,i/40)),
  ...Array.from({length:24},(_,i)=>75.6*Math.sin(mix(Math.asin(outX/75.6),Math.PI*.5,(i+1)/24))),
  ...Array.from({length:20},(_,i)=>75.6*Math.sin(mix(Math.PI*.5,Math.PI,(i+1)/20)))
]
const lidEnd=62,temple=86
function horizontal(i:number,y:number){
  const a=width(y)
  const r=xSteps[i]/75.6
  if(i>temple)return r*a
  const inset=1-smooth(13,36,Math.abs(y))
  return mix(r*a, i<=lidEnd?xSteps[i]:outX+(xSteps[i]-outX)*(a-outX)/(75.6-outX),inset)
}
export function cranium(coarse=false){
  const net=new Net()
  const map=new Map<string,number>()
  const uv0=(x:number,y:number)=>[(originX+x/scale)/1254,1-(originY-y/scale)/1254]
  
  for(const side of [1,-1])for(const top of [true,false]){
    const rows=top?
      [...Array.from({length:22},(_,i)=>i/22),...Array.from({length:28},(_,i)=>1+((i)*2.5)),76,84,91,97,102,106,109,111,112,112.6,113]:
      [...Array.from({length:22},(_,i)=>i/22),...Array.from({length:19},(_,i)=>1+1.9*i),
      ...Array.from({length:78},(_,i)=>36.6+i*.65),88.35,89.5,...(coarse?[91,93,95,97]:[90,90.6,91.2,91.8,92.4,93,93.6,94.2,94.8,95.4,95.94,96.31,96.63,96.82,96.94,96.99,97])]
    let previous:number[]=[]
    for(let j=0;j<rows.length;j++){
      const end=rows[j]>=(top?96:97)
      if(coarse&&!end&&j%4&&j!==22&&j!==14&&j!==10&&j!==1)continue
      const row:number[]=[]
      for(let i=0;i<xSteps.length;i++){
        if(coarse&&i%4&&(i<22||i>lidEnd)&&i!==22&&i!==lidEnd&&i!==temple&&i!==xSteps.length-1)continue
        const x=xSteps[i]
        const u=clamp((x-inX)/(outX-inX))
        const cornerDist=Math.max(0,inX-x,x-outX)
        const inFront=i<=temple
        const k=inFront?1-smooth(0,14,cornerDist):0
        function place(blink:number):Pt{
          const lid=lidY(u,top,blink)*k
          const y=rows[j]<1?mix(lid,top?18:-19,rows[j]):(top?Math.min(113,17+rows[j]):-Math.min(115,18+rows[j]))
          const p=horizontal(i,y)
          const cs=Math.sqrt(Math.max(0,1-(p/width(y))**2))*(inFront?1:-1)
          const base=plane(p,y,cs)
          const z=inFront&&Math.abs(y)<26?eyeBlend(p,y,base,top,blink):base
          return [p,y,z]
        }
        const pt=place(0),shut=rows[j]<1?place(1):pt
        const uv=uv0(pt[0]*side,pt[1])
        const weld=j===0&&(i<=22||i>=lidEnd)||i===0||i===xSteps.length-1
        const key=weld?pt.map((v,n)=>Math.round(v*(n===0?side:1)*1e4)).join('/'):null
        let idx=key==null?undefined:map.get(key)
        if(idx==null){
          idx=net.node(side,pt,shut,uv)
          if(key!=null)map.set(key,idx)
          
        }
        row.push(idx)
        if(i&&j){
          const k=row.length-1
          net.quad(previous[k-1],previous[k],row[k-1],idx,top===(side<0))
        }
      }
      previous=row
      if(rows[j]>= (top?96:97)) break
    }
  }
  const geo=net.finish()
  // Subtle movement of the lip corners, zygomatic plane and chin.
  // The forehead and the seam around the eyes remain fixed.
  const normal=geo.getAttribute('normal').array
  const neutral=normal.slice()
  const pos=geo.getAttribute('position')
  const original=pos.array.slice()
  const soft=new Float32Array(original.length)
  for(let i=0;i<original.length;i+=3){
    const x=original[i],u=Math.abs(x),y=original[i+1],z=original[i+2]
    const gate=smooth(37,62,z)*smooth(-107,-88,y)*(1-smooth(-27,-14,y))
    if(!gate)continue
    const smile=bump(u-22.9,y+72.8,12.4,13.7)
    const cheek=bump(u-35,y+40,20,18)
    const mouth=bump(u,y+73,24,13)
    soft[i]=Math.sign(x)*gate*smooth(0,17,u)*(smile*1.75+.74*cheek)
    soft[i+1]=gate*(2.87*smile+cheek*1.46-.21*mouth)
    soft[i+2]=gate*(-1.035*smile+cheek*1.09+.37*mouth)
  }
  const expression=new T.BufferAttribute(soft,3)
  expression.name='relief'
  const targets=geo.morphAttributes.position!
  targets.splice(4,0,expression)
  // Recompute relative normal deltas for every supported expression. This
  // also moves the crease shadow when the eyelids meet during a blink.
  const normals=targets.slice(0,-1).map(attr=>{
    const delta=attr.array
    for(let i=0;i<delta.length;i++)pos.array[i]=original[i]+delta[i]
    geo.computeVertexNormals()
    return new T.BufferAttribute(Float32Array.from(normal,(v,i)=>v-neutral[i]),3)
  })
  // Evaluate the combined normal on both sides of the size slider.
  // Subtracting the ordinary size delta avoids counting it twice.
  const closed=targets[0].array,wide=targets[2].array,correction=targets[5].array
  function foldedNormals(sign:number){
    for(let i=0;i<original.length;i++)pos.array[i]=original[i]+closed[i]+sign*(wide[i]+correction[i])
    geo.computeVertexNormals()
    return normal.slice()
  }
  const large=foldedNormals(1),small=foldedNormals(-1)
  const normalFix=new Float32Array(large.length)
  for(let i=0;i<large.length;i+=3){
    if(!closed[i]&&!closed[i+1]&&!closed[i+2])continue
    for(let j=i;j<i+3;j++)normalFix[j]=(large[j]-small[j])*.5-normals[2].array[j]
  }
  normals.push(new T.BufferAttribute(normalFix,3))
  geo.morphAttributes.normal=normals
  pos.array.set(original)
  normal.set(neutral)
  return geo
}
