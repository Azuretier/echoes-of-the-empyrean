import * as T from 'three'
import { ISLANDS } from '../level'
import { SITES } from './obstacles'
import { random,sin,cos,PI,turn } from './sculpt'

/**
 * Red is broad ambient occlusion, green is the low-setting sun projection,
 * blue is the dry perimeter of each stone course. Bake them together in
 * plan view. The shadow camera takes priority at higher quality settings.
 */
export class GroundLight {
  readonly mask:T.DataTexture
  readonly strength={value:.87}

  constructor(){
    const n=288,width=n*3,height=n*2
    const bits=new Uint8Array(width*height*4).fill(255)
    const rnd=random(2459)
    const xSun=-43/69,zSun=35/69
    SITES.forEach(({pillars,trees,beds,pools,arches},i)=>{
      const col=i%3,row=Math.floor(i/3),radius=ISLANDS[i].r
      const s=n/(radius*2.12)
      const cx=(col+.5)*n,cy=(row+.5)*n
      const left=col*n+2,right=left+n-4,top=row*n+2,bottom=top+n-4
      // Direct scalar brush on the three independent channels. Avoid a
      // canvas readback and thousands of gradient/composite commands.
      const shadow=(x:number,z:number,r:number,alpha:number,channel=0)=>{
        x=cx+x*s;z=cy+z*s;r*=s
        const lo=Math.max(left,Math.floor(x-r)),hi=Math.min(right,Math.ceil(x+r))
        const n0=Math.max(top,Math.floor(z-r)),n1=Math.min(bottom,Math.ceil(z+r))
        const scale=1/(r*r)
        for(let y=n0;y<n1;y++){
          const d=(y+.5-z)**2
          for(let j=lo;j<hi;j++){
            const f=1-scale*((j+.5-x)**2+d)
            if(f>0){
              const a=(width*y+j)*4+channel
              bits[a]=Math.round(bits[a]*(1-alpha*f*f))
            }
          }
        }
      }
      const bar=(x:number,z:number,u:number,w:number,r:number,alpha:number)=>{
        x=cx+x*s;z=cy+z*s;u=cx+u*s;w=cy+w*s;r*=s
        const dx=u-x,dz=w-z,inv=1/(dx*dx+dz*dz+.0001)
        const lo=Math.max(left,Math.floor(Math.min(x,u)-r-2)),hi=Math.min(right,Math.ceil(Math.max(x,u)+r+2))
        const n0=Math.max(top,Math.floor(Math.min(z,w)-r-2)),n1=Math.min(bottom,Math.ceil(Math.max(z,w)+r+2))
        for(let y=n0;y<n1;y++)for(let j=lo;j<hi;j++){
          const a=j+.5-x,b=y+.5-z
          const t=Math.min(1,Math.max(0,(a*dx+b*dz)*inv))
          const d=Math.sqrt((a-t*dx)**2+(b-t*dz)**2)
          if(d<r+2){
            const index=(y*width+j)*4+1
            bits[index]=Math.min(bits[index],255*(1-alpha*Math.min(1,(r+2-d)*.25)))
          }
        }
      }
      for(const [x,z,r] of beds){
        shadow(x,z,r*1.46,.27)
        for(let j=0;j<16;j++){
          const t=turn*rnd(),d=r*rnd(.81,1.21),x0=x+sin(t)*d,z0=z+cos(t)*d
          shadow(x0,z0,r*rnd(.19,.48),.19)
          shadow(x0,z0,r*rnd(.31,.54),.56,2)
        }
      }
      for(const [x,z,r] of pools){
        shadow(x,z,r*1.34,.77,2)
        shadow(x,z,r*1.43,.43)
      }
      for(const [x,z,r,h] of pillars){
        shadow(x,z,r*4.4,.72)
        shadow(x,z,r*1.71,.68)
        bar(x,z,x+h*xSun,z+h*zSun,r*.65,.71)
        bar(x,z,x+h*xSun,z+h*zSun,r*.94,.28)
      }
      for(const [a,b,h] of arches){
        const [x,z,r,y]=pillars[a],[u,w]=pillars[b]
        const center=(t:number)=>{
          const q=(1-cos(PI*t))*.5,height=y+sin(PI*t)*h
          return [x+(u-x)*q+xSun*height,z+(w-z)*q+zSun*height]
        }
        let [px,pz]=center(0)
        for(let k=1;k<=26;k++){
          const [nx,nz]=center(k/26)
          bar(px,pz,nx,nz,.78*r,.58)
          px=nx;pz=nz
        }
      }
      for(const [x,z,r] of trees){
        shadow(x,z,r*7.21,.49)
        shadow(x,z,r*2.85,.77)
        bar(x,z,x-4.0*r,z+2.78*r,r*.73,.53)
        for(let j=0;j<74;j++){
          const theta=rnd(0,turn),d=r*rnd(.76,7.31)
          const dx=x-5.28*r+d*sin(theta),dz=z+4.22*r+d*cos(theta)
          shadow(dx,dz,r*rnd(.85,2.65),rnd(.29,.93),1)
        }
      }
    })
    this.mask=new T.DataTexture(bits,width,height)
    this.mask.minFilter=T.LinearMipmapLinearFilter
    this.mask.magFilter=T.LinearFilter
    this.mask.generateMipmaps=true
    this.mask.needsUpdate=true
    this.mask.channel=1
    this.mask.name='Footprints of the sanctuary'
  }

  paint(m:T.MeshLambertMaterial|T.MeshStandardMaterial,soil=false){
    m.customProgramCacheKey=()=>soil?'meadow':'patina'
    m.aoMap=this.mask
    m.aoMapIntensity=.97
    m.onBeforeCompile=shader=>{
      shader.uniforms.groundSun=this.strength
      shader.fragmentShader='uniform float groundSun;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          ${soil?`
            float variety=dot(diffuseColor.rgb,vec3(.42,.45,.13));
            float rim=1.-vColor.r;
            #ifdef ALPHA_TO_COVERAGE
              float moss=rim+.32*variety-.166;
              float edge=clamp(fwidth(moss)*.8,.029,.17);
              diffuseColor.a=smoothstep(-edge,edge,moss);
              if(diffuseColor.a<=0.)discard;
            #else
              if(rim<.166-.32*variety)discard;
            #endif
            diffuseColor.rgb*=vec3(.89*vColor.g,vColor.gb);
          `:'#include <color_fragment>'}
          vec3 sanctuary=texture2D(aoMap,vAoMapUv).rgb;
          float weathering=1.-sanctuary.b;
          diffuseColor.rgb*=mix(vec3(.78,.84,.89),vec3(1.),sanctuary.r);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.61,.47),weathering);
        `)
        .replace('#include <aomap_fragment>',`
          #include <aomap_fragment>
          float projected=(1.-sanctuary.g)*groundSun;
          reflectedLight.directDiffuse*=1.-projected*.93;
          reflectedLight.indirectDiffuse*=1.-projected*vec3(.49,.39,.27);
        `)
    }
    return m
  }

  /** Baked UVs are independent of the marble and floor-seal UVs. */
  bind(group:T.Group,i:number){
    const k=i<0?0:1/(ISLANDS[i].r*2.12)
    for(const child of group.children){
      if(!(child instanceof T.Mesh)||!['paver','soil','dial'].includes(child.name))continue
      const pos=child.geometry.attributes.position
      const uv=new Float32Array(pos.count*2)
      for(let j=0;j<pos.count;j++){
        uv[j*2]=i<0?0:(i%3+.5+k*pos.getX(j))/3
        uv[j*2+1]=i<0?0:(Math.floor(i/3)+.5+k*pos.getZ(j))/2
      }
      child.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
    }
  }
}
