/**
 * Optional interchange model. Use with npm run dev and /tools/model.html
 * This entry is separate from the game and is not in the playable bundles.
 */
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {Lucia,initialLook,baseMotion,loadSkin} from '../src/hero/index'
import {spindle} from '../src/hero/locks/silk'
import {paintFace} from './model-portrait.mjs'

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const vec=new T.Vector3()
const mix=T.MathUtils.lerp

/** Existing fibre atlas to sRGB base colour and alpha. */
function silk(fine){
  const tile=spindle(),a=tile.image.data
  const toSRGB=new T.Color()
  for(let i=0;i<a.length;i+=4){
    const r=a[i]/255,coverage=.36+1.1*a[i+2]/255
    const pigment=(.098+.96*r+1.445*r*r)*.529
    const p=clamp(toSRGB.setRGB(pigment,0,0).convertLinearToSRGB().r)
    a[i]=a[i+1]=a[i+2]=Math.round(255*p)
    a[i+3]=Math.round(255*clamp(fine?mix(1,coverage,.56):coverage))
  }
  tile.name=fine?'Lucia_silk_fine':'Lucia_silk'
  tile.colorSpace=T.SRGBColorSpace
  return tile
}

/** Reproduce the head-to-shoulder transition with two skin joints in bind space. */
function strands(mesh,rig){
  const g=mesh.geometry
  const {dye,position}=g.attributes
  const fine=mesh.material.transparent
  const root=rig.bones.findIndex(x=>x.name==='head')
  const base=rig.bones.findIndex(x=>x.name==='sternum')
  const color=new Float32Array(dye.count*4)
  const joints=new Uint8Array(dye.count*4)
  const weights=new Float32Array(dye.count*4)
  const tint=mesh.material.color
  const pale=smooth(tint.r*.299+tint.g*.587+tint.b*.114,.04,.75)
  // Detect single-section filaments. A hard mask at both endpoints would
  // lose the individual fine hairs, so give those strips a softer profile.
  const thin=new Set()
  const list=g.index.array
  for(let j=0;j<list.length;j+=6){
    if(Math.abs(dye.getX(list[j])-dye.getX(list[j+1]))>1.6){
      thin.add(list[j]);thin.add(list[j+1]);thin.add(list[j+2]);thin.add(list[j+5])
    }
  }
  for(let i=0;i<dye.count;i++){
    const u=Math.abs(dye.getX(i)),tone=dye.getZ(i)
    const d=thin.has(i)?u*.57:u
    const rootLight=smooth(tone,.37,.89)
    const a=clamp(dye.getY(i)*(1-smooth(d,.44,1.15)))
    const strength=Math.max(.028,Math.pow(tone,1.59))*(1-.47*d*d)*2.02
    color[4*i]=clamp(mix(.83,.328,pale)*mix(.71,1,rootLight)*strength)
    color[4*i+1]=clamp(mix(.84,.363,pale)*mix(.757,1,rootLight)*strength)
    color[4*i+2]=clamp(mix(.85,.434,pale)*mix(.9,1,rootLight)*strength)
    color[4*i+3]=fine?clamp(a*(.14+.84*a)):a
    const back=1-smooth(position.getZ(i),-.022,.05)
    const attach=smooth(-position.getY(i),.008,mix(.205,.344,back))
    joints[4*i]=attach<1?root:0
    joints[4*i+1]=attach>0?base:0
    weights[4*i]=1-attach
    weights[4*i+1]=attach
  }
  // Guide strands on opposite sides of the part can have opposite winding.
  // The game orients their normals in GLSL. In the interchange mesh align
  // face winding with the combed normals for double-sided PBR and Cycles.
  const side=new T.Vector3(),slope=new T.Vector3(),axis=new T.Vector3()
  const normal=g.attributes.normal
  for(let i=0;i<list.length;i+=3){
    const a=list[i],b=list[i+1],c=list[i+2]
    vec.fromBufferAttribute(position,a)
    side.fromBufferAttribute(position,b).sub(vec)
    slope.fromBufferAttribute(position,c).sub(vec)
    axis.fromBufferAttribute(normal,a).add(vec.fromBufferAttribute(normal,b)).add(vec.fromBufferAttribute(normal,c))
    if(side.cross(slope).dot(axis)<0){list[i+1]=c;list[i+2]=b}
  }
  g.translate(0,1.64,.012)
  g.deleteAttribute('dye')
  g.deleteAttribute('flow')
  g.setAttribute('color',new T.BufferAttribute(color,4))
  g.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  const m=new T.MeshPhysicalMaterial({
    name:fine?'Lucia_flyaways':'Lucia_moonlit_silk',map:silk(fine),
    color:tint,roughness:.445,metalness:.07,specularIntensity:.59,
    sheen:.29,sheenColor:0xf2e5f2,sheenRoughness:.476,
    vertexColors:true,side:T.DoubleSide,depthWrite:!fine,transparent:fine,alphaTest:fine?0:.356
  })
  const result=new T.SkinnedMesh(g,m)
  result.name=m.name
  result.bind(rig,new T.Matrix4())
  result.frustumCulled=false
  return result
}

function orthogonal(g){
  const a=g.attributes.normal
  if(!a)return
  for(let i=0;i<a.count;i++){
    vec.fromBufferAttribute(a,i)
    if(!Number.isFinite(vec.lengthSq())||vec.lengthSq()<.0000001)vec.set(0,1,0)
    vec.normalize()
    a.setXYZ(i,vec.x,vec.y,vec.z)
  }
}
function tangents(g){
  if(!g.index||!g.attributes.uv)return
  g.computeTangents()
  const normal=g.attributes.normal,t=g.attributes.tangent
  const n=new T.Vector3()
  for(let i=0;i<t.count;i++){
    n.fromBufferAttribute(normal,i)
    vec.fromBufferAttribute(t,i)
    vec.addScaledVector(n,-vec.dot(n))
    if(!Number.isFinite(vec.lengthSq())||vec.lengthSq()<1e-7){
      if(Math.abs(n.y)<.9)vec.set(0,1,0)
      else vec.set(1,0,0)
      vec.cross(n)
    }
    vec.normalize()
    t.setXYZW(i,vec.x,vec.y,vec.z,t.getW(i)<0?-1:1)
  }
}

function clean(mesh){
  const g=mesh.geometry
  const {color,skinIndex:joint,skinWeight:w}=g.attributes
  orthogonal(g)
  if(mesh.material.normalMap)tangents(g)
  if(!mesh.material.normalMap&&!mesh.material.map&&!mesh.material.emissiveMap)g.deleteAttribute('uv')
  if(color){
    for(let i=0;i<color.array.length;i++)color.array[i]=clamp(color.array[i])
  }
  if(joint){
    // Keep positive skin weights contiguous, normalized and unique.
    for(let i=0;i<w.count;i++){
      let total=0,n=0
      for(let k=0;k<4;k++){
        const b=4*i+k,weight=w.array[b],bone=joint.array[b]
        if(weight<1e-6)continue
        let j=0
        while(j<n&&joint.array[4*i+j]!==bone)j++
        if(j===n){joint.array[4*i+j]=bone;w.array[4*i+j]=weight;n++}
        else w.array[4*i+j]+=weight
        total+=weight
      }
      if(!n)throw Error('Unbound vertex')
      for(let k=0;k<n;k++)w.array[4*i+k]/=total
      for(let k=n;k<4;k++){joint.array[4*i+k]=0;w.array[4*i+k]=0}
    }
  }
}
function nameAll(scene){
  const used=new Set()
  scene.traverse(o=>{
    let n=o.name.replace(/[•.\s]+/gu,'_').replace(/[^A-Za-z0-9_-]/g,'')||'Lucia_detail'
    let name=n,k=1
    while(used.has(name))name=n+'_'+ ++k
    o.name=name
    used.add(name)
    if(o.isMesh)clean(o)
  })
}

function capture(hero,rig,name,frames,hz,motion,firstTime=0){
  const stage=[...rig.bones,...hero.head.pendants]
  const tracks=[],times=Float32Array.from({length:frames+1},(_,i)=>i/hz)
  function add(o,key,ctor){
    const n=key==='morphTargetInfluences'?o[key].length:(key==='quaternion'?4:3)
    const values=new Float32Array(n*(frames+1))
    tracks.push({o,key,ctor,values,n})
  }
  for(const o of stage){
    add(o,'quaternion',T.QuaternionKeyframeTrack)
    if(o===rig.bones[0])add(o,'position',T.VectorKeyframeTrack)
    if(o.isBone)add(o,'scale',T.VectorKeyframeTrack)
  }
  for(const o of hero.head.shapes)add(o,'morphTargetInfluences',T.NumberKeyframeTrack)
  for(let i=-45;i<=frames;i++){
    const t=i/hz,at=((i%frames)+frames)%frames/frames
    hero.update(1/hz,t+firstTime,{...baseMotion,...motion(at,t)})
    if(i<0)continue
    for(const {o,key,values,n} of tracks){
      const value=o[key]
      if(value.toArray)value.toArray(values,n*i)
      else values.set(value,n*i)
    }
  }
  const clips=[]
  for(const {o,key,ctor,values,n} of tracks){
    const q=key==='quaternion',a=new T.Quaternion(),b=new T.Quaternion()
    const residual=q?new T.Quaternion().fromArray(values,frames*n).invert().multiply(a.fromArray(values,0)):null
    for(let i=1;i<=frames;i++){
      if(q&&a.fromArray(values,n*i).dot(b.fromArray(values,n*(i-1)))<0){
        for(let k=0;k<n;k++)values[n*i+k]*=-1
      }
      if(q)a.fromArray(values,n*i).multiply(b.identity().slerp(residual,smooth(i/frames,.33,1))).normalize().toArray(values,n*i)
    }
    // Smooth only the residual difference between loop boundaries. This
    // preserves forward motion throughout a full stride and a wing stroke.
    if(!q){
      for(let i=1;i<=frames;i++)for(let k=0;k<n;k++)
        values[n*i+k]+=smooth(i/frames,.58,1)*(values[k]-values[frames*n+k])
    }
    clips.push(new ctor(o.name+'.'+key,times,values).optimize())
  }
  return new T.AnimationClip(name,frames/hz,clips)
}


function compact(exporter,rig){
  exporter.register(writer=>({
    beforeParse(){
      const skin=writer.processSkin.bind(writer)
      writer.processSkin=(object)=>{
        if(object.skeleton!==rig)throw Error('Unexpected skin')
        if(!writer.json.skins){
          const i=skin(object)
          writer.json.skins[i].name='Lucia_Rig'
          return i
        }
        writer.json.nodes[writer.nodeMap.get(object)].skin=0
        return 0
      }
    },
    afterParse(){
      writer.json.scenes[0].name='Lucia'
      writer.json.asset.generator='Echoes of the Empyrean / Lucia, Three.js '+T.REVISION
      writer.json.asset.extras={
        title:'天穹の残響',subject:'星騎士 リュシア',
        notes:'Exchange copy of the default appearance. Authored animations sampled from the game. For live gaze, procedural highlights, animated silk and customization see the included TypeScript source.'
      }
    }
  }))
}
export async function buildModel(look={...initialLook}){
  await loadSkin()
  const hero=new Lucia(look),scene=new T.Scene()
  const rig=hero.root.rig
  scene.name='Lucia'
  scene.add(hero.root)
  hero.root.name='Lucia_Rig'
  hero.head.shapes[0].name='Lucia_Face'
  hero.head.shapes[1].name='Lucia_Eyes'
  hero.head.shapes[2].name='Lucia_Lashes'
  hero.head.pendants.forEach((p,i)=>p.name='Lucia_Earring_'+(i?'L':'R'))
  paintFace(hero.head,look)
  // Place all meshes with the same 59-joint bind palette at scene level.
  // Both detachable parts are animated by their own base joint's scale.
  const original=[]
  hero.root.traverse(o=>{if(o.isSkinnedMesh)original.push(o)})
  for(const part of original)scene.add(part)
  hero.body.prop.removeFromParent()
  hero.body.plumes.removeFromParent()
  for(const lock of [...hero.hair.root.children]){
    // The sapphire's rear-facet calculation lives in a custom WebGL shader.
    // Its local coordinates are unused in the standard glTF material.
    lock.geometry?.deleteAttribute('jewelCoord')
    if(lock.geometry?.getAttribute('dye')){
      scene.add(strands(lock,rig))
      lock.removeFromParent()
    }
  }
  scene.updateMatrixWorld(true)
  nameAll(scene)
  const animations=[
    capture(hero,rig,'Atelier',150,30,()=>({viewer:true,pose:0})),
    capture(hero,rig,'Walk',50,30,u=>({viewer:false,action:'walk',speed:1.8,phase:u*2%1})),
    capture(hero,rig,'Run',48,28,u=>({viewer:false,action:'run',speed:5.6,phase:u*3%1})),
    capture(hero,rig,'Flight',80,2*4.79*10/Math.PI,u=>({viewer:false,action:'flight',speed:6,airborne:true,phase:u})),
    capture(hero,rig,'Wings',132,30,()=>({viewer:true,pose:2})),
    capture(hero,rig,'Oath',150,30,()=>({viewer:true,pose:3})),
  ]
  // Save the neutral, relaxed gallery stance as the initial scene state.
  for(let i=0;i<=66;i++)hero.update(1/30,i/30,baseMotion)
  scene.updateMatrixWorld(true)
  hero.body.shoulders.removeFromParent()
  const exporter=new GLTFExporter()
  compact(exporter,rig)
  const bytes=await exporter.parseAsync([...scene.children],{binary:true,animations,trs:true,onlyVisible:true})
  const file=new Blob([bytes],{type:'model/gltf-binary'})
  const url=URL.createObjectURL(file)
  return {file,url,bytes,scene,animations}
}
