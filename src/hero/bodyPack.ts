/// <reference types="node" />
// Offline writer for the skinned outfit, floating chime and wing mesh.
// Each stream is planar and padded to a 4-byte boundary before compression.
import {Buffer} from 'node:buffer'
import {deflateRawSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
import {Loom,kinds,min,max,abs} from './bodyLoom'
import type {Rig} from './bodyRig'
import {chime} from './regaliaChime'
import {wings} from './wings'

function shadePattern(b:Loom,data:Uint8Array){
  let offset=0
  for(const [kind,bolt] of b.bolts){
    const intensity=kind==='glow'?.23:kind==='enamel'?.7:kind==='skin'?1.47:kind==='satin'||kind==='cloth'?2.18:1.94
    for(let k=0;k<bolt.c.length;k+=3){
      const ao=data[offset++]/255
      const f=.115+.885*Math.pow(1-ao,intensity)
      bolt.c[k]*=f
      bolt.c[k+1]*=f
      bolt.c[k+2]*=kind==='skin'?f:f+.05*(1-f)
    }
  }
  if(data.length!==offset)throw Error('AO and pattern vertex counts differ.')
}

// Delta encoding is especially effective on the two structured index buffers.
function strip(index:number[]) {
  const stream=new Int16Array(index.length)
  let previous=0
  for(let i=0;i<index.length;i++){
    const d=index[i]-previous
    if(abs(d)>32767)throw Error('Index delta exceeds 16 bits.')
    stream[i]=d
    previous=index[i]
  }
  return stream
}

export function packCharacter(b:Loom,r:Rig,ao:Uint8Array){
  shadePattern(b,ao)
  const prop=new Loom(),plumes=new Loom()
  chime(prop,r)
  wings(plumes,r)
  const chunks:Buffer[]=[]
  function put(a:ArrayBufferView){
    chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
    if(a.byteLength%4)chunks.push(Buffer.alloc(4-a.byteLength%4))
  }
  put(new Uint32Array([0x314d434c,b.bones.length]))
  let vertices=0,near=0,far=0
  for(const group of [b,prop,plumes]){
    put(new Uint32Array([group.bolts.size]))
    for(const [kind,bolt] of group.bolts){
      const n=bolt.p.length/3
      vertices+=n
      near+=bolt.tri.length/3
      far+=bolt.far.length/3
      put(new Uint32Array([kinds.indexOf(kind),n,bolt.tri.length,bolt.far.length]))
      const geometry=bolt.finish()
      const normal=geometry.getAttribute('normal').array
      const basis=new Float32Array(10)
      put(basis)
      for(let c=0;c<5;c++){
        const value=c<3?bolt.p:bolt.uv, axis=c<3?c:c-3, pitch=c<3?3:2
        let low=Infinity,high=-Infinity
        for(let j=axis;j<value.length;j+=pitch){low=min(low,value[j]);high=max(high,value[j])}
        const step=max(high-low,.0001)/65535
        basis[c]=low
        basis[c+5]=step
        const stream=new Uint16Array(n)
        for(let j=0;j<n;j++)stream[j]=Math.round((value[axis+j*pitch]-low)/step)
        put(stream)
      }
      // Octahedral unit normal. 13-bit precision per axis retains narrow
      // polished highlights while keeping empty and mirrored facets compact.
      const u=new Int16Array(n),v=new Int16Array(n)
      for(let i=0;i<n;i++){
        const nx=normal[3*i],ny=normal[3*i+1],nz=normal[3*i+2]
        const inv=1/max(.00001,abs(nx)+abs(ny)+abs(nz)),x=nx*inv,y=ny*inv
        u[i]=Math.round(4095*(nz<0?(1-abs(y))*(x<0?-1:1):x))
        v[i]=Math.round(4095*(nz<0?(1-abs(x))*(y<0?-1:1):y))
      }
      put(u)
      put(v)
      for(let c=0;c<3;c++){
        const q=new Uint8Array(n)
        for(let i=0;i<n;i++)q[i]=Math.round(157*Math.cbrt(bolt.c[i*3+c]))
        put(q)
      }
      for(let c=0;c<4;c++){
        const q=new Uint8Array(n)
        for(let i=0;i<n;i++)q[i]=bolt.bi[i*4+c]
        put(q)
      }
      for(let c=1;c<4;c++){
        const q=new Uint16Array(n)
        for(let i=0;i<n;i++)q[i]=Math.round(65535*bolt.bw[i*4+c])
        put(q)
      }
      put(strip(bolt.tri))
      put(strip(bolt.far))
      geometry.dispose()
    }
  }
  const raw=Buffer.concat(chunks)
  const encoded=deflateRawSync(raw,{level:9})
  writeFileSync(new URL('./bodyMesh.bin',import.meta.url),encoded)
  console.log({vertices,near,far,raw:raw.length,compressed:encoded.length})
}
