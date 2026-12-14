import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Net,eyeZ,lidY,lidPt,inX,outX,mix,smooth, type Pt} from './anatomy'

export function ocular(){
  const eyes=new Net()
  // Independent moving front surfaces of two eyeballs. Sampling aligned with
  // the aperture lets us close both eyes without drawing outside the lid.
  for(const side of [1,-1]){
    for(let j=0;j<=14;j++){
      const t=j/14
      for(let i=0;i<=40;i++){
        const u=i/40
        const x=mix(inX,outX,u)
        const at=(q:number):Pt=>{
          const y=mix(lidY(u,false,q),lidY(u,true,q),t)
          return [x,y,eyeZ(x,y)+.24-.24*smooth(0,.2,Math.min(t,1-t,u,1-u))]
        }
        const n=eyes.node(side,at(0),at(1),[u,t])
        if(i&&j)eyes.quad(n-42,n-41,n-1,n,side===-1)
      }
    }
  }
  return eyes.finish()
}

export function lashes(){
  const net=new Net()
  let seed=931
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  for(const side of [1,-1])for(const top of [true,false]){
    const count=top?57:34
    for(let i=0;i<count;i++){
      const u=.135+(.843*(i+random())/count)
      const clump=Math.sin((i+2)*.98)
      const len=(top?6.36:2.46)*(.56+random()*.46)*(.25+Math.sin(u*Math.PI*.83))*(top?1.08:1)
      const rake=top?(u-.13)*1.012+clump*.155+random()*.12:(u-.34)*.86+clump*.171+random()*.095
      const curl=.84+random()*.58
      const bias=random()*(top?.46:.25)
      for(let j=0;j<=6;j++){
        const t=j/6
        const w=(top?.036:.028)+Math.pow(1-t,1.25)*((top?.132:.081)+(top?.15:.018)*random())
        function place(shut:number,s:number):Pt{
          const [x,y,z]=lidPt(u,top,shut)
          const b=rake*len*t
          const k=top?1:-1
          if(!top)return [x+b+s*w*(1.+t),y-(.65+bias+t*len*(.38+t*curl*.38))-s*w*rake,
            z+len*t*(.82-t*.25)-.24*b+.81]
          return [x+b+s*w*(1.+t),y+k*(.4+bias+t*len*(t*curl*.66-.195)-shut*t*len*.8*(top?1:-.22))-s*w*rake,
            z+len*t*(1.1-t*.50)-.24*b+.63+k*s*w*.18]
        }
        const n=net.node(side,place(0,-1),place(1,-1),[u,top?t:-.04-t])
        net.node(side,place(0,1),place(1,1),[u,top?t:-.04-t])
        if(j)net.quad(n-2,n-1,n,n+1,false)
      }
    }
    if(!top)continue
    // Espresso kohl follows the lifting fold and separates individual roots.
    for(let i=0;i<=40;i++){
      const u=i/40
      const p=lidPt(u,true),q=lidPt(u,true,1)
      const w=(.15+Math.sin(Math.PI*u*.8))*smooth(0,.22,u)
      const n=net.node(side,[p[0],p[1]-.22*w,p[2]+.16],[q[0],q[1]-.24*w,q[2]+.16],[u,0])
      net.node(side,[p[0],p[1]+.60*w,p[2]+1.28*w],[q[0],q[1]+.69*w,q[2]+1.49*w],[u,0])
      if(i)net.quad(n-2,n-1,n,n+1,true)
    }
  }
  return net.finish()
}
// The outer helix curls over the bowl. An off-centre bifurcating inner
// ridge, concha and integrated lobe preserve the silhouette in profile.
export function ears(){
  const pos:number[]=[],faces:number[]=[],col:number[]=[]
  const N=72,M=36
  for(const side of [1,-1]){
    const base=pos.length/3
    for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
      const t=i/N*Math.PI*2, r=j/M
      const h=Math.cos(t)*r, v=Math.sin(t)*r
      const bulge=(x:number,y:number,a:number,b:number)=>Math.exp(-((h-x)**2/a**2+(v-y)**2/b**2))
      const helix=Math.exp(-((r-.884)**2)/.009)*(.55+.45*smooth(-.75,-.36,v))
      const canal=bulge(-.215,-.14,.17,.15)
      const bowl=bulge(-.06,-.077,.349,.294)
      const lobe=bulge(-.035,-.743,.298,.256)
      const ridge=bulge(.319-.146*v-.66*v*v,.085,.134,.476)
      const fork=bulge(.104-.94*v,.322,.147,.279)
      const shelf=bulge(-.37,.108+.18*h,.312,.081)
      const fossa=Math.exp(-((r-.706)**2)/.012)*smooth(-.62,-.17,v)
      const tragus=bulge(-.53,-.151,.188,.19)
      const notch=bulge(-.297,-.392,.206,.126)
      const antitragus=bulge(.023,-.421,.243,.099)
      const fold=helix*2.83+ridge*2.66+fork*1.58+shelf*1.83+antitragus*1.87-2.91*bowl-1.49*canal+1.98*lobe+2.51*tragus-1.33*fossa
      const w=h*(13.4+v*3.9)
      const hinge=smooth(-1.,-.56,h)
      const x=mix(71.85,80.2+w*.368+v*2.63,hinge)+.88*fold-1.5*notch
      const y=v*28.5-15.9
      const z=-.57-w*1.137+fold*.23+.82*tragus+1.16*notch
      pos.push(x*side,y,z)
      const c=1-.263*bowl-.263*canal+.089*helix-.127*(1-r)-.196*fossa-.16*notch+.062*ridge
      col.push(c, c*(.627+.324*r-.075*fossa), c*(.669+.253*r))
      if(j){
        const a=base+(j-1)*N+i, b=base+(j-1)*N+(i+1)%N
        if(side>0)faces.push(a,a+N,b,b,a+N,b+N)
        else faces.push(a,b,a+N,b,b+N,a+N)
      }
    }
    for(let j=1;j<=6;j++)for(let i=0;i<N;i++){
      const k=base+M*N+i, a=base+(M+j-1)*N+i,b=a+(i===N-1?1-N:1)
      const f=.5+.5*Math.cos(Math.PI*j/6)
      pos.push((mix(73,pos[k*3]*side,f)-Math.sin(Math.PI*j/6)*4.4)*side,mix(-14,pos[k*3+1],f),mix(-11,pos[k*3+2],f)-2.3*Math.sin(Math.PI*j/6))
      col.push(.84,.72,.7)
      if(side>0)faces.push(a,a+N,b,b,a+N,b+N)
      else faces.push(a,b,a+N,b,b+N,a+N)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

export function jewels(){
  const gold=new T.MeshStandardMaterial({color:0xffca73,metalness:.86,roughness:.245,envMapIntensity:1.48})
  const cut=new T.MeshPhysicalMaterial({color:0x117c9d,metalness:.42,roughness:.13,envMapIntensity:2,clearcoat:1,flatShading:true,emissive:0x036b7c,emissiveIntensity:.32})
  const pendants:T.Group[]=[]
  for(const side of [-1,1]){
    const group=new T.Group()
    group.position.set(side*79.94,-37.4,1.34)
    const edges:T.BufferGeometry[]=[], gems:T.BufferGeometry[]=[]
    function bead(x:number,y:number,z:number,d:number){edges.push(new T.SphereGeometry(d,10,7).translate(x,y,z))}
    bead(0,0,0,1.92)
    edges.push(new T.TorusGeometry(2.35,.56,6,14).rotateY(side*.46).translate(0,-3.6,0))
    const line=(a:Pt,b:Pt,r=.42)=>{
      const first=new T.Vector3(...a),last=new T.Vector3(...b),m=first.clone().lerp(last,.5)
      const g=new T.CylinderGeometry(r*.8,r,first.distanceTo(last),6)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),last.sub(first).normalize()))
      edges.push(g.translate(m.x,m.y,m.z))
    }
    for(const s of [-1,1]){
      line([0,-5.8,0],[4.65*s,-13,.22])
      line([4.65*s,-13,.22],[0,-22,0])
      line([0,-14,.22],[5.7*s,-13,.22],.34)
      bead(5.7*s,-13,.22,.68)
      line([1.8*s,-24,0],[0,-35.5,.8],.28)
    }
    line([0,-5,0],[0,-25,0],.36)
    bead(0,-22,0,.84)
    bead(0,-36,0,.82)
    gems.push(new T.OctahedronGeometry(1).scale(2.6,5.2,2.2).translate(0,-13.3,1.1))
    gems.push(new T.OctahedronGeometry(1).scale(1.82,4.98,1.7).translate(0,-27.35,.2))
    function bake(p:T.BufferGeometry[],mat:T.Material){
      const flat=p.map(a=>a.index?a.toNonIndexed():a)
      const g=mergeGeometries(flat)
      for(const f of new Set([...flat,...p]))f.dispose()
      group.add(new T.Mesh(g,mat))
    }
    bake(edges,gold)
    bake(gems,cut)
    pendants.push(group)
  }
  return pendants
}
