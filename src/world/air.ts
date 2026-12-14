import * as T from 'three'
import { ISLANDS, type Quality } from '../level'
import { SITES } from './obstacles'
import { random, turn, cos, sin } from './sculpt'

function instances(positions:number[],indices:number[],anchors:number[],seeds:number[]){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.setAttribute('where',new T.InstancedBufferAttribute(Float32Array.from(anchors),3))
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from(seeds),4))
  geometry.instanceCount=anchors.length/3
  return geometry
}

const petalVertex=`
  attribute vec3 where;
  attribute vec4 seed;
  varying vec3 colorF;
  varying float pearly;
  varying float visibility;
  varying vec2 place;
  uniform float age;
  uniform float clearSky;
  mat2 roll(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void main(){
    float t=fract(seed.y+age*(.046+seed.x*.062));
    vec3 p=where;
    float theta=age*(.89+seed.x*.33)+seed.y*31.;
    p.x+=t*7.7+1.63*sin(.37*theta)-3.2+clearSky*t*4.;
    p.y+=seed.z*(1.-t)+.31*cos(1.07*theta);
    p.z+=1.56*sin(.67*theta);
    vec3 q=position;
    pearly=step(.5,seed.w);
    place=q.xy;
    q.y*=1.42;
    q.xz=roll(theta*1.72)*q.xz;
    q.xy=roll(theta*.86)*q.xy;
    float scale=.017+seed.x*.029;
    vec4 center=modelViewMatrix*vec4(p,1.);
    float d=-center.z;
    q*=scale;
    q=mix(q,(vec4(position.xy*scale*2.16,0.,0.)*viewMatrix).xyz,pearly);
    colorF=mix(vec3(1.2,.29,.38),vec3(1.37,.84,.69),seed.x)*(.963+q.y*3.);
    colorF=mix(colorF,mix(vec3(1.69,1.33,.42),vec3(1.63,2.04,2.35),seed.x)*(sin(theta)*.31+.78),pearly);
    visibility=smoothstep(.0,.16,t)*smoothstep(.0,.16,1.-t)*smoothstep(.63,1.88,d)*(1.-smoothstep(14.,32.,d));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
  }
`
const petalFragment=`
  varying vec3 colorF;
  varying float pearly,visibility;
  varying vec2 place;
  void main(){
    float weight=mix(.92,pow(max(0.,1.-dot(place,place)),3.),pearly);
    gl_FragColor=vec4(colorF,weight*visibility);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export class Air {
  private readonly uniforms={age:{value:0},clearSky:{value:0}}
  private readonly petals:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private readonly cloud:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private count:number
  constructor(group:T.Group,spray:T.Texture){
    const rand=random(1265),sites:number[]=[],seeds:number[]=[]
    // Interleave the islands so that lowering the particle count keeps all
    // regions populated, with blossom concentrated around the trees.
    for(let j=0;j<224;j++){
      ISLANDS.forEach(({x,y,z,r},i)=>{
        const trees=SITES[i].trees
        const [tx,tz,tr]=trees[j%trees.length]
        const a=rand(0,turn)
        const sparkle=rand()>.59
        const biotope=sparkle||j%3===0
        const d=biotope?r*Math.sqrt(rand()):rand(0,tr*8.3)
        sites.push(x+(biotope?0:tx)+sin(a)*d,y-.32,z+(biotope?0:tz)+cos(a)*d)
        seeds.push(rand(),rand(),biotope?rand(3.62,11.12):tr*12,sparkle?1:0)
      })
    }
    const g=instances([0,-1,.08,-.76,-.28,.193,-.81,.31,.17,-.44,.76,.28,0,.54,.35,
      .27,.79,.3,.69,.36,.06,.71,-.17,-.05,0,0,-.09],
      [8,0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0],sites,seeds)
    this.count=g.instanceCount
    const petals=new T.ShaderMaterial({uniforms:this.uniforms,transparent:true,depthWrite:false,
      vertexShader:petalVertex,fragmentShader:petalFragment,side:T.DoubleSide})
    petals.forceSinglePass=true
    this.petals=new T.Mesh(g,petals)
    this.petals.frustumCulled=false
    this.petals.name='Bellflower and motes'
    group.add(this.petals)
    const banks:number[]=[],sizes:number[]=[]
    for(let j=0;j<38;j++){
      const x=rand(-113,113),z=rand(-234,13)
      banks.push(x,rand(-33,-16),z)
      sizes.push(rand(19,48),rand(5,12),rand(),rand())
    }
    const mist=instances([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,2,3,0],banks,sizes)
    const cloud=new T.ShaderMaterial({
      uniforms:{...this.uniforms,noiseTexture:{value:spray}},
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec3 where;
        attribute vec4 seed;
        varying vec4 data;
        uniform float age;
        void main(){
          vec3 p=where+vec3(9.*sin(age*.021+seed.z*9.),2.2*sin(age*.048+seed.w*20.),0.);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          data=vec4(position.xy,seed.z,smoothstep(12.,47.,-mv.z));
          mv.xy+=position.xy*seed.xy;
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragmentShader:`
        varying vec4 data;
        uniform sampler2D noiseTexture;
        uniform float age,clearSky;
        void main(){
          vec2 uv=data.xy;
          float body=1.-dot(uv,uv);
          if(body<=0.)discard;
          vec2 drift=uv*vec2(.46,.24)+data.z;
          float flow=texture2D(noiseTexture,drift+vec2(-age*.0031,0.)).b;
          float froth=texture2D(noiseTexture,drift*2.1+vec2(-age*.0042,.2)).b;
          float opacity=smoothstep(.13,1.,body*(.17+flow+.39*froth));
          vec3 tint=mix(vec3(.51,.71,.97),vec3(1.13,.95,.81),.3+.37*data.y+.39*clearSky);
          gl_FragColor=vec4(tint,opacity*body*data.w*.61);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    })
    this.cloud=new T.Mesh(mist,cloud)
    this.cloud.frustumCulled=false
    this.cloud.name='Valley cloud banks'
    this.cloud.renderOrder=-8
    group.add(this.cloud)
  }
  update(time:number,quality:Quality,clear:boolean){
    this.uniforms.age.value=time
    this.uniforms.clearSky.value=clear?1:0
    this.petals.geometry.instanceCount=Math.floor(this.count*(quality==='low'?.28:quality==='medium'?.67:1))
    this.cloud.visible=quality!=='low'
    this.cloud.geometry.instanceCount=quality==='high'?38:21
  }
  dispose(){
    this.petals.material.dispose()
    this.cloud.material.dispose()
  }
}
