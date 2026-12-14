import * as T from 'three'
import {inflateSync} from 'three/examples/jsm/libs/fflate.module.js'
import meshURL from './bodyMesh.bin?url'
import {kinds,type Palette,type Topology} from './bodyLoom'

let packed:Promise<Uint8Array>|undefined
let meshData:Uint8Array|undefined
/** Same-origin binary on the static site and an embedded URL on disk. */
export async function prepareDress(){
  if(!packed)packed=fetch(meshURL).then(async response=>{
    if(!response.ok)throw Error('Character mesh '+response.status)
    return new Uint8Array(await response.arrayBuffer())
  })
  meshData=await packed
}

/**
 * Decode the local skinned mesh made by bodyBake.ts and bodyPack.ts.
 * Sixteen-bit bind-space position, UV and skin weight precision, octahedral
 * normals, cube-root encoded vertex colour and two delta-coded index sets.
 * Embedded bytes keep the standalone build independent of HTTP requests.
 */
export function dress(groups:T.Group[],palette:Palette,skeleton:T.Skeleton):Topology[]{
  if(!meshData)throw Error('Character mesh has not been prepared')
  const data=inflateSync(meshData)
  let offset=data.byteOffset
  const take=(bytes:number)=>{
    const at=offset
    offset+=(bytes+3)&~3
    return at
  }
  const u32=(n:number)=>new Uint32Array(data.buffer,take(n*4),n)
  const i16=(n:number)=>new Int16Array(data.buffer,take(n*2),n)
  const u16=(n:number)=>new Uint16Array(data.buffer,take(n*2),n)
  const u8=(n:number)=>new Uint8Array(data.buffer,take(n),n)
  const [version,bones]=u32(2)
  if(version!==0x314d434c||bones!==skeleton.bones.length)throw Error('Lucia mesh and rig do not match.')
  const topology:Topology[]=[]
  for(let section=0;section<groups.length;section++){
    const count=u32(1)[0]
    for(let m=0;m<count;m++){
      const [k,n,high,low]=u32(4)
      const name=kinds[k]
      const basis=new Float32Array(data.buffer,take(40),10)
      const pos=new Float32Array(n*3),uv=new Float32Array(n*2)
      const normal=new Float32Array(n*3),color=new Float32Array(n*3)
      const joints=new Uint8Array(n*4),weights=new Float32Array(n*4)
      for(let c=0;c<5;c++){
        const stream=u16(n),base=basis[c],step=basis[5+c]
        if(c<3)for(let i=0;i<n;i++)pos[i*3+c]=base+step*stream[i]
        else for(let i=0;i<n;i++)uv[i*2+c-3]=base+step*stream[i]
      }
      const u=i16(n),v=i16(n)
      for(let i=0;i<n;i++){
        let x=u[i]/4095,y=v[i]/4095
        const z=1-Math.abs(x)-Math.abs(y)
        const t=Math.max(0,-z)
        x+=x<0?t:-t
        y+=y<0?t:-t
        const inv=1/Math.sqrt(x*x+y*y+z*z)
        normal[i*3]=x*inv
        normal[i*3+1]=y*inv
        normal[i*3+2]=z*inv
      }
      for(let c=0;c<3;c++){
        const stream=u8(n)
        for(let i=0;i<n;i++){
          const v=stream[i]/157
          color[i*3+c]=v*v*v
        }
      }
      for(let c=0;c<4;c++){
        const stream=u8(n)
        for(let i=0;i<n;i++)joints[i*4+c]=stream[i]
      }
      const a=u16(n),b=u16(n),c=u16(n)
      for(let i=0;i<n;i++){
        weights[i*4]=(65535-a[i]-b[i]-c[i])/65535
        weights[i*4+1]=a[i]/65535
        weights[i*4+2]=b[i]/65535
        weights[i*4+3]=c[i]/65535
      }
      const index=(size:number)=>{
        const stream=i16(size)
        const out=n>65535?new Uint32Array(size):new Uint16Array(size)
        let previous=0
        for(let i=0;i<size;i++)out[i]=previous+=stream[i]
        return new T.BufferAttribute(out,1)
      }
      const near=new T.BufferGeometry(),far=new T.BufferGeometry()
      near.setAttribute('position',new T.BufferAttribute(pos,3))
      near.setAttribute('uv',new T.BufferAttribute(uv,2))
      near.setAttribute('normal',new T.BufferAttribute(normal,3))
      near.setAttribute('color',new T.BufferAttribute(color,3))
      near.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
      near.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
      for(const key in near.attributes)far.setAttribute(key,near.getAttribute(key))
      near.setIndex(index(high))
      far.setIndex(index(low))
      const mesh=new T.SkinnedMesh(near,palette[name])
      mesh.name='Lucia • '+name
      mesh.bind(skeleton,new T.Matrix4())
      mesh.frustumCulled=false
      mesh.castShadow=section===0&&name!=='enamel'&&name!=='glow'
      mesh.receiveShadow=name!=='wing'&&name!=='glow'
      groups[section].add(mesh)
      topology.push({mesh,near,far})
    }
  }
  if(offset!==data.byteOffset+data.byteLength)throw Error('Incomplete character model.')
  return topology
}
