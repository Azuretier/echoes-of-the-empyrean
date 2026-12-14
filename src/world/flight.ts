import * as T from 'three'
import type { Quality } from '../level'
import { Clay, Frame, X, Y, Z, PI, clamp, cos, goldLight, lathe, mix, plus, sin, star, strand, turn, v } from './sculpt'

function makeRay(){
  const g=new Clay()
  const accent=0xecc276,wing=0x68b4ce,night=0x235375,pearl=0xffedcb
  // Belly and long tapering tail. Forward is local +Z.
  lathe(g,new Frame(v(),X,Z,v(0,-1)),[[-2.94,.015],[-1.71,.066],[-.83,.177],[-.28,.29],[.33,.32],[.72,.289],[.97,.16],[1.06,0]],pearl,10)
  for(const s of [-1,1]){
    const cols=13,rows=6
    const sample=(t:number,u:number)=>{
      const x=s*(.125+t*2.89)
      const leading=.84-.39*t-.25*sin(t*PI)+.12*sin(t*turn)
      const trailing=-1.19+.421*sin(t*PI)+1.59*t*t*t
      const z=leading+(trailing-leading)*u
      const y=.034+.173*sin(u*PI)+.24*t*t+.078*cos(6.4*t+u)
      return v(x,y,z)
    }
    for(let j=0;j<=cols;j++){
      const t=j/cols
      for(let k=0;k<=rows;k++){
        const u=k/rows,point=sample(t,u)
        const n=v(-s*t*.17,1,.17*cos(u*PI)).normalize()
        const color=mix(night,wing,sin(t*PI)*.94)
        if(k===0||k===rows)color.setHex(accent)
        if(j>cols-2)color.setHex(pearl)
        const m=g.add(point,n,color,0,0,k===2?1.4:1)
        if(j&&k){
          if(s===1)g.join(m-rows-2,m-1,m,m-rows-1)
          else g.join(m-1,m-rows-2,m-rows-1,m)
        }
      }
    }
    // Windward edge, fine vanes and forked streamers.
    for(const u of [0,.32,.72]){
      const points=Array.from({length:11},(_,i)=>plus(sample(i/10,u),0,.028))
      strand(g,points,u===0?.024:.012,goldLight,4)
    }
    for(let j=0;j<3;j++){
      const t=.23+j*.17
      const q=sample(t,1)
      strand(g,[q,plus(q,.02*s,-.014,-.37),plus(q,-.2*s,.05,-.96),plus(q,-.22*s,.127,-1.23)],[.112,.06,.026,0],pearl,4)
    }
    const whisker=[v(.19*s,.04,.61),v(.27*s,.11,.86),v(.43*s,.18,1.09),v(.48*s,.25,1.33)]
    strand(g,whisker,[.096,.075,.044,0],accent,5)
    const tail=[v(.13*s,0,-1.19),v(.21*s,.034,-2.09),v(.18*s,.136,-3.01),v(.48*s,.096,-3.71)]
    strand(g,tail,[.041,.026,.021,0],goldLight,4)
  }
  star(g,new Frame(v(0,.298,0),X,v(0,0,-1),Y),.24,.71,.081,goldLight)
  return g.build()
}

/** Rays bank with the curvature of the air current and undulate from the
 * shoulder, leaving the face and keel almost still. All use one draw call. */
export class CloudRays{
  private readonly mesh:T.InstancedMesh
  private readonly mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x122433})
  private readonly clock={value:0}
  private readonly routes=[
    [[-8,20,-57],[11,11,-66],[31,17,-53],[51,23,-32],[32,24,-19],[6,19,-37]],
    [[-61,20,-94],[-81,14,-65],[-58,22,-32],[-34,30,-53],[-42,32,-103]],
    [[18,42,-138],[31,33,-166],[70,27,-184],[86,32,-169],[61,43,-139],[38,38,-124]],
    [[-49,38,-163],[-39,34,-208],[-4,48,-231],[22,39,-201],[-13,43,-169]],
    [[64,17,6],[-5,16,37],[-43,19,9],[-44,31,-32],[-7,27,17]],
  ].map(keys=>new T.CatmullRomCurve3(keys.map(([x,y,z])=>v(x,y,z)),true))
  private readonly place=new T.Object3D()
  private readonly tangent=v()
  private readonly next=v()
  private readonly dir=v()
  private readonly school=[0,1,2,3,4,0,2,0,1,4]
  constructor(group:T.Group){
    this.mat.onBeforeCompile=s=>{
      s.uniforms.flightTime=this.clock
      s.vertexShader='uniform float flightTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float span=abs(position.x)/3.;
        float phase=1.67*flightTime+instanceMatrix[3].z*.14;
        float tr=clamp(-position.z-.61,0.,3.15);
        transformed.y+=.89*pow(span,1.65)*sin(phase-1.44*span)
          +.136*tr*sin(phase*1.3-.99*tr);
        transformed.x*=1.-.123*span*pow(abs(sin(phase-1.44*span)),2.);
        transformed.x+=.096*tr*sin(phase+.83*position.z);
      `)
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        if (!gl_FrontFacing) outgoingLight.rgb=mix(outgoingLight.rgb,vec3(.62,.77,.76),.57);
        #include <opaque_fragment>
      `)
    }
    this.mesh=new T.InstancedMesh(makeRay(),this.mat,this.school.length)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.name='Sunward gliders'
    this.mesh.frustumCulled=false
    group.add(this.mesh)
  }
  update(time:number,quality:Quality){
    this.clock.value=time
    this.mesh.count=quality==='low'?5:quality==='medium'?8:10
    for(let i=0;i<this.mesh.count;i++){
      const group=this.school[i],s=this.routes[group]
      const lead=i<5,lag=lead?0:i===7?.049:.026
      const t=(1.02+group*.139+time*[.021,.013,.012,.017,.009][group]-lag)%1
      const o=this.place
      s.getPoint(t,o.position)
      s.getPoint((t+.002)%1,this.next)
      this.dir.subVectors(this.next,o.position).normalize()
      s.getPoint((t+.014)%1,this.tangent)
      this.tangent.sub(this.next).normalize()
      const bank=clamp(this.dir.x*this.tangent.z-this.dir.z*this.tangent.x,-.23,.23)
      if(!lead){
        o.position.x+=i===7?-2.8:1.91
        o.position.y-=i===7?.49:1.62
      }
      o.rotation.set(-Math.asin(this.dir.y),Math.atan2(this.dir.x,this.dir.z),bank*1.46+.092*sin(time*.79+i),'YXZ')
      o.scale.setScalar(lead?[1.31,1.67,2.2,1.51,1.8][group]:.59)
      o.updateMatrix()
      this.mesh.setMatrixAt(i,o.matrix)
    }
    this.mesh.instanceMatrix.needsUpdate=true
  }
  dispose(){
    this.mesh.dispose()
    this.mat.dispose()
  }
}
