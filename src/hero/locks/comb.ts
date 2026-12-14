import * as T from 'three'
import { curve, point as V, pi, type Point } from './fibres'
type Vec = T.Vector3
type Axis=(x:number,y:number,z:number)=>Vec
type Guide=(t:number)=>Vec
const pale=0xffedba, gold=0xf3c566, amber=0xb97127
const ocean=[0x0a98ae,0x144783,0x15d0da,0x118bcb,0x14719e,0x37f1ee,0x0c6891,0x0fbad5]

class Cast {
  positions:number[]=[]
  colors:number[]=[]
  cuts:number[]=[]
  indices:number[]=[]
  far:number[]=[]
  palette=new Map<number,T.Color>()
  vertex(p:Vec,c:number) {
    let rgb=this.palette.get(c)
    if(!rgb){ rgb=new T.Color(c); this.palette.set(c,rgb) }
    this.positions.push(p.x*.001,p.y*.001,p.z*.001)
    this.colors.push(rgb.r,rgb.g,rgb.b)
    return this.positions.length/3-1
  }
  face(c:number,a:Vec,b:Vec,d:Vec,e?:Vec){
    const i=this.vertex(a,c),j=this.vertex(b,c),k=this.vertex(d,c)
    this.indices.push(i,j,k)
    this.far.push(i,j,k)
    if(e){
      const l=this.vertex(e,c)
      this.indices.push(k,l,i)
      this.far.push(k,l,i)
    }
  }
  surface(u:number,v:number,fn:(s:number,t:number)=>[Vec,number]){
    const nx=3, ny=Math.ceil(v*.43)
    const start=this.positions.length/3
    const index=(x:number,y:number)=>start+Math.round(y*v/ny)*(u+1)+Math.round(x*u/nx)
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const a=index(x,y),b=index(x+1,y),c=index(x,y+1),d=index(x+1,y+1)
      this.far.push(a,b,d,d,c,a)
    }
    for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
      const k=this.vertex(...fn(i/u,j/v))
      if(i&&j)this.indices.push(k-u-2,k-u-1,k,k,k-1,k-u-2)
    }
  }
  wire(path:Guide, r:number, hint:Vec, steps=20, c=gold) {
    this.surface(4,steps,(s,t)=>{
      const axis=path(Math.min(1,t+.002)).sub(path(Math.max(0,t-.002))).normalize()
      const a=axis.clone().cross(hint).normalize()
      const b=a.clone().cross(axis).normalize()
      return [path(t).addScaledVector(a,r*Math.sin(2*pi*s)).addScaledVector(b,r*Math.cos(2*pi*s)),s===.5?amber:c]
    })
  }
  fine(p:Vec,r:number,c=gold){
    const up=p.clone().add(V(0,r,0)),down=p.clone().add(V(0,-r,0))
    const q=(i:number)=>p.clone().add(V(r*Math.sin(i*pi*.5),0,r*Math.cos(i*pi*.5)))
    for(let i=0;i<4;i++){
      this.face(c,up,q(i),q(i+1))
      this.face(c,down,q(i+1),q(i))
    }
  }
  make(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    if(this.cuts.length)g.setAttribute('jewelCoord',new T.Float32BufferAttribute(this.cuts,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

function transform(o:Vec,x:Vec,y:Vec,z:Vec):Axis{
  return (a,b,c)=>o.clone().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,c)
}
function bridge(keys:Point[]):Guide {
  return t=>{const p=curve(keys,t);return V(p[0],p[1],p[2])}
}

/** Curved vanes with raised spines, burnished facets, notches, and
 * grain-set ribs. Each vane is drawn in the comb's local tangent frame. */
function vane(c:Cast,T:Axis,length:number,width:number,hollow=false){
  const arc=(u:number,t:number)=>{
    const lift=Math.sin(pi*t)
    const split=Math.cos(10*pi*t+.4)
    const tooth=1-.29*Math.min(1,t*1.77)*Math.max(0,split)**6
    const y=width*Math.pow(Math.max(.0001,lift),.69)*(1.23-.41*t)
    const f= -6*lift+4*t*t
    const ridge=1.75*(1-Math.abs(u))*lift
    return T(length*t,f+u*y*(u<0?tooth:1),ridge+.6*lift-4*t*t+.51*u)
  }
  const edge=[-1,-.82,-.07,.05,.88,1]
  const colors=[amber,pale,gold,amber,pale,amber]
  c.surface(5,19,(s,t)=>[arc(edge[Math.round(s*5)],t),colors[Math.round(s*5)]])
  if(!hollow)return
  const n=T(0,0,1).sub(T(0,0,0))
  c.wire(t=>arc(1.34,t),.43,n,13,pale)
  for(let k=0;k<5;k++)c.fine(arc(.44,.24+k*.11),.57,pale)
}

function star(c:Cast,crystal:Cast,T:Axis,width:number,height:number,r:number){
  const axis=T(0,0,1).sub(T(0,0,0)).normalize()
  const ends=[[0,1],[.21,.22],[1,0],[.22,-.14],[0,-1.18],[-.22,-.14],[-1,0],[-.21,.22]]
  for(let k=0;k<8;k++){
    const p=(i:number,d:number,z:number)=>T(ends[i%8][0]*width*d,ends[i%8][1]*height*d,z)
    c.face(k%2?gold:amber,p(k,1,-.52),p(k+1,1,-.52),p(k+1,.86,.35),p(k,.86,.35))
    c.face(k%2?pale:gold,p(k,.86,.35),p(k+1,.86,.35),T(0,0,1.8))
  }
  for(const s of [-1,1]){
    c.wire(t=>T(s*width*.74*Math.sin(.27+2.6*t),height*(.51*Math.cos(.27+2.6*t)-.06),.47),
      Math.min(.84,width*.054),axis,12,gold)
    c.fine(T(width*.61*s,height*.22,.42),Math.max(.55,width*.072),pale)
  }
  function ring(i:number,d:number,z:number) {
    const a=i*pi/4
    return T(r*Math.sin(a)*d,r*Math.cos(a)*d*1.43,z)
  }
  const uv=(i:number,d:number)=>crystal.cuts.push(d*Math.sin(i*pi/4),d*Math.cos(i*pi/4))
  for(let i=0;i<8;i++){
    c.face(i%2?pale:gold,ring(i,1.26,.88),ring(i+1,1.26,.88),ring(i+1,1,1.6),ring(i,1,1.6))
    uv(i,1);uv(i+1,1);uv(i+1,.59);uv(i,.59);uv(i,.59);uv(i+1,.59);uv(0,0)
    crystal.face(ocean[i],ring(i,1,1.6),ring(i+1,1,1.6),ring(i+1,.59,1.6+.39*r),ring(i,.59,1.6+.39*r))
    crystal.face(ocean[(i*3+3)%8],ring(i,.59,1.6+.39*r),ring(i+1,.59,1.6+.39*r),T(0,0,1.6+.64*r))
  }
}

function shoulder(c:Cast,j:Cast,side:number,style:number){
  const woven=style===2
  const root=V(side*(woven?114:style===1?91:97),woven?27:22,woven?-9:style===1?6:19)
  const normal=V(side*.80,.12,.61).normalize()
  const tangent=V(side*.61,0,-.8).normalize()
  const up=normal.clone().cross(tangent).multiplyScalar(side).normalize()
  const local=transform(root,tangent,up,normal)

  // An articulated fan of vanes is held by a two-sided turquoise clasp.
  for(let k=0;k<4;k++){
    const a=[1.28,.94,.62,.27][k] - (woven?.13:0)
    const p=local(k*2,2-k*.75,1.6-.45*k)
    const forward=tangent.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
    const across=tangent.clone().multiplyScalar(-Math.sin(a)).addScaledVector(up,Math.cos(a))
    const T=transform(p,forward,across,normal)
    vane(c,T,[66,69,54,35][k]*(woven?.66:1),[6.4,6.8,6.2,4.6][k]*(woven?.78:1),k<2)
  }
  for(const k of [-1,1]) {
    const loop=(t:number)=>local(17*t-8, k*(4.5+9*t-3.9*Math.sin(pi*t)),1.8)
    c.wire(loop,.83,normal,15)
    c.fine(loop(1),1.14)
  }
  const pin=local(-1,0,3)
  star(c,j,transform(pin,tangent,up,normal),13,18,5.8)
  // The tapered comb is visible against the hair from behind too.
  const z=normal.clone().negate()
  star(c,j,transform(local(7,7,.35),tangent,up,z),8.1,12,3.5)
}

/** Fine draped gold links kept near the brow. The outer ends tuck
 * under the fringe and reappear at the edges of the swept combs. */
function diadem(c:Cast,j:Cast){
  const mid=-1
  for(const s of [-1,1]){
    const q=bridge([
      [mid,42,88.8],[mid+s*11,45,87.9],[mid+s*21,49,85.6],
      [mid+s*34,54,79],[s*50,58,66],[s*65,55,51],
    ])
    c.wire(q,.55,V(0,0,1),24,pale)
    for(let i=0;i<10;i++){
      const p=q(.087*i+.08)
      c.fine(p,i%3===0?1.18:.77,i%3===0?pale:gold)
    }
    const second=bridge([
      [mid,42,88.8],[mid+s*13,42,88.2],[mid+s*27,45,84],[mid+s*35,53,79],
    ])
    c.wire(second,.31,V(0,0,1),22,pale)
    const leaf=transform(V(mid+s*16.7,43,87.1),V(s*.98,.18,0),V(-s*.18,.98,0),V(0,0,1))
    star(c,j,leaf,3.0,4.2,1.03)
  }
  const brow=transform(V(mid,41,88.5),V(1,0,0),V(0,.99,-.08),V(0,.08,.99))
  star(c,j,brow,9.1,12,3.23)
  c.fine(brow(0,-14.6,.3),1.05,pale)
  c.wire(t=>brow(-14*t,9+19*t,1+t),.51,V(0,0,1),8)
}

/** Elevation follows the back of the skull. No rigid links run down
 * the moving lengths, leaving the pendant clear in flight. */
function crescent(c:Cast,j:Cast,style:number){
  const plaits=style===2
  const base=plaits?-24:-15
  const rear=plaits?-155:-141
  for(const s of [-1,1]){
    const q=bridge(plaits?[
      [s*112,24,-9],[s*110,18,-33],[s*99,6,-84],
      [s*78,-3,-124],[s*51,base+7,-144],
      [s*25,base,-154],[0,base,rear],
    ]:[
      [s*97,20,19],[s*101,16,-33],[s*93,8,-78],
      [s*79,0,-111],[s*51,base+5,-131],
      [s*25,base,-138],[0,base,rear],
    ])
    const h=V(0,1,0)
    c.wire(q,1.25,h,35)
    for(let n=0;n<13;n++) c.fine(q((n+.5)/13),1.54,pale)
    const q2=(t:number)=>{
      const bow=Math.sin(pi*t)
      return q(.41+.59*t).add(V(s*bow*1.1,-18*bow,-(plaits?2.6:5.9)*bow))
    }
    c.wire(q2,.59,h,23)
    for(let n=0;n<12;n++) c.fine(q2((n+.5)/12),n%2===0?1.5:.92,n%2===0?pale:gold)
    const side=transform(q2(.59),V(s*.93,0,-.21),V(0,1,.08),V(0,.08,-1))
    star(c,j,side,5.3,8.1,1.94)
    const leaf=transform(V(0,base-1,rear-1),V(s*.9,.35,.18),V(-s*.33,.92,0),V(0,.04,-1))
    vane(c,leaf,42,4.9,false)
  }
  const clasp=transform(V(0,base,rear-2),V(1,0,0),V(0,.99,.11),V(0,.12,-.99))
  star(c,j,clasp,18,23,7.6)
}

function clip(c:Cast,j:Cast){
  const o=V(0,68,-136)
  for(let band=-1;band<=1;band++) {
    const q=(t:number)=>o.clone().add(V(30*Math.sin(t*2*pi),26*Math.cos(t*2*pi),band*6))
    c.wire(q,band?1.72:3.2,V(0,0,-1),36,band?pale:gold)
  }
  for(const s of [-1,1]){
    const pin=transform(V(s*30,68,-136),V(0,0,-1),V(0,1,0),V(s,0,0))
    star(c,j,pin,14,19,5.4)
    const leaf=transform(V(s*27,72,-134),V(.48*s,.81,.31),V(-.75*s,.58,.16),V(.2*s,.3,-.92))
    vane(c,leaf,56,7.5,true)
  }
}

/** One draw for filigree and one for the cut stones. */
export function ornaments(style:number) {
  const metal=new Cast(),emerald=new Cast()
  for(const s of [-1,1]) shoulder(metal,emerald,s,style)
  if(style===0) diadem(metal,emerald)
  if(style===1) clip(metal,emerald)
  else crescent(metal,emerald,style)
  return {gold:metal.make(),gems:emerald.make(),far:metal.far}
}

export function combMaterials() {
  const gold=new T.MeshStandardMaterial({vertexColors:true,metalness:.76,roughness:.232,
    envMapIntensity:1.45,side:T.DoubleSide,name:'Lucia • gilded plumage'})
  const gems=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.35,roughness:.115,
    flatShading:true,envMapIntensity:1.63,clearcoat:.85,clearcoatRoughness:.12,
    emissive:0x036488,emissiveIntensity:.33,side:T.DoubleSide,name:'Lucia • star sapphire'})
  pavilion(gems)
  return {gold,gems}
}

// The local coordinates of the crown sit above eight virtual pavilion facets.
// Refract the view into the sapphire and reflect it off a rear facet. The
// underlay stays opaque to avoid sorting against silk, lashes and gold wire.
function pavilion(material:T.MeshPhysicalMaterial){
  material.customProgramCacheKey=()=> 'lucia.sapphire.1'
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 jewelCoord; varying vec2 vJewel;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vJewel=jewelCoord;')
    shader.fragmentShader='varying vec2 vJewel;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec2 da=dFdx(vJewel),db=dFdy(vJewel);
        vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
        float sense=sign(da.x*db.y-da.y*db.x);
        vec3 tx=(dx*db.y-dy*da.y)*sense;
        vec3 ty=(dy*da.x-dx*db.x)*sense;
        tx*=inversesqrt(max(1.e-24,dot(tx,tx)));
        ty*=inversesqrt(max(1.e-24,dot(ty,ty)));
        vec3 eyeDir=normalize(vViewPosition);
        vec3 ray=refract(-eyeDir,normal,.568);
        float radius=length(vJewel);
        vec2 slide=vec2(dot(tx,ray),dot(ty,ray));
        vec2 exitAt=vJewel+slide*vec2(.64,.45)*(1.29-.78*radius);
        float slice=floor(atan(exitAt.y,exitAt.x+.00001)*1.27323954+.5)*.78539816;
        vec2 plane=vec2(cos(slice),sin(slice));
        vec3 facet=normalize(normal*.72+(tx*plane.x+ty*plane.y)*.68);
        vec3 bounce=reflect(ray,facet);
        float dist=dot(exitAt,plane);
        float streak=1.-smoothstep(.01,.074,abs(dist-.694));
        float stripe=1.-smoothstep(.0,.044,abs(radius-.91));
        float blue=clamp(.48-.52*bounce.y+.32*bounce.z+.12*streak,0.,1.);
        vec3 deep=mix(vec3(.003,.016,.102),vec3(.008,.634,.825),blue*blue);
        vec3 fireDir=normalize(vec3(-.47,.71,.55));
        float fire=pow(max(0.,dot(bounce,fireDir)),14.);
        float iris=smoothstep(.32,.87,dist);
        vec3 body=mix(outgoingLight*.58+deep*.63,outgoingLight*.81+deep*.29,iris);
        body+=vec3(.54,.963,1.13)*(fire*.88+.14*streak+.24*stripe);
        float visible=1.-smoothstep(.094,.39,max(length(da),length(db)));
        outgoingLight=mix(outgoingLight,body,visible);
        #include <opaque_fragment>
      `)
  }
}
