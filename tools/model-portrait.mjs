// Project the portrait shaders onto an independent set of UVs for glTF.
// Retain the densely sampled lid loops, original welded normals, and every
// morph delta. The single necessary seam is hidden at the back of the skull.
import * as T from 'three'
import {makeEye,makeSkin} from '../src/hero/portraitMaterials'

const clamp=x=>Math.max(0,Math.min(1,x))
function facialAtlas(source){
  const columns=106, idx=source.index.array, pos=source.getAttribute('position')
  if(idx.length%(6*columns))throw Error('The face grid has changed')
  const remap=[],seen=new Map(),uv=[],index=[],lids=new Float32Array(columns+1)
  let former=Infinity
  for(let row=0;row<idx.length;row+=columns*6){
    const reset=Math.abs(pos.getY(idx[row])-former)>40
    former=pos.getY(idx[row])
    const s=Math.sign(pos.getX(idx[row+3]))
    const upper=pos.getY(idx[row+(idx[row+1]===idx[row+4]?1:2)])>former
    const flip=upper===(s<0)
    for(let c=0;c<columns;c++)for(let k=0;k<6;k++){
      const i=idx[row+c*6+k]
      const col=c+(flip?[0,0,1,1,0,1]:[0,1,0,1,1,0])[k]
      if(reset&&(k===0||k===(flip?2:1)))lids[col]=pos.getY(i)
      const key=col===columns&&s<0?-i-1:i
      if(seen.has(key)){index.push(seen.get(key));continue}
      const u=col<=62?col*.31/62:col<=86?.31+(col-62)*.114/24:.424+.076*(col-86)/20
      const v=(pos.getY(i)-lids[col])/(upper?113-lids[col]:115+lids[col])
      seen.set(key,remap.length)
      index.push(remap.length)
      remap.push(i)
      uv.push(.5+s*u,clamp(.5+.5*v))
    }
  }
  const geo=new T.BufferGeometry()
  const copy=a=>{
    const data=new Float32Array(remap.length*a.itemSize)
    for(let j=0;j<remap.length;j++){
      for(let k=0;k<a.itemSize;k++)data[a.itemSize*j+k]=a.array[a.itemSize*remap[j]+k]
    }
    const b=new T.BufferAttribute(data,a.itemSize)
    b.name=a.name
    return b
  }
  geo.setIndex(index)
  for(const [name,a] of Object.entries(source.attributes))geo.setAttribute(name,copy(a))
  for(const [name,list] of Object.entries(source.morphAttributes))geo.morphAttributes[name]=list.map(copy)
  geo.morphTargetsRelative=true
  geo.setAttribute('unfold',new T.Float32BufferAttribute(uv,2))
  return geo
}

function ocularAtlas(g){
  const geo=g.clone(),pos=g.attributes.position,uv=g.attributes.uv
  const unfolded=new Float32Array(pos.count*2)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),s=x<0?-1:1
    unfolded[2*i]=.5+s*(.018+.464*uv.getX(i))
    unfolded[2*i+1]=uv.getY(i)
  }
  geo.setAttribute('unfold',new T.BufferAttribute(unfolded,2))
  return geo
}

function paint(renderer,geo,program,what,name){
  const eye=what==='eye'
  const srgb=what!=='surface'
  const vertex=eye?
    'varying vec3 vOrb;varying vec2 vLocalView;varying vec2 vLids;':
    'varying vec3 vRest; varying vec2 vMapUv;'
  const args={
    vertexShader:vertex+'attribute vec2 unfold; void main(){'+(eye?
      'vOrb=position;vLocalView=vec2(0.);vLids=uv;':'vRest=position;vMapUv=uv;')+
      'gl_Position=vec4(unfold*2.-1.,0.,1.);}',
    fragmentShader:(eye?'':'uniform sampler2D map; varying vec2 vMapUv;')+`
      void main(){
        vec4 diffuseColor=vec4(1.0);
        vec3 totalEmissiveRadiance=vec3(0.);
        ${eye?'#include <color_fragment>':'#include <map_fragment>\\n#include <roughnessmap_fragment>'}
        ${eye?'gl_FragColor=vec4(diffuseColor.rgb+totalEmissiveRadiance*.85,1.);':
          srgb?'gl_FragColor=diffuseColor;':'gl_FragColor=vec4(1.,roughnessFactor,0.,1.);'}
        ${srgb?'#include <colorspace_fragment>':''}
      }
    `,
    uniforms:{map:{value:program.map}}
  }
  const original=args.vertexShader
  program.onBeforeCompile(args,renderer)
  args.vertexShader=original
  args.fragmentShader=args.fragmentShader.replaceAll('\\n','\n')
  const mat=new T.ShaderMaterial({...args,depthTest:false,depthWrite:false,side:T.DoubleSide})
  const stage=new T.Scene(),cam=new T.Camera()
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  stage.add(mesh)
  renderer.setSize(2048,eye?512:2048,false)
  renderer.setClearColor(eye?0x894039:srgb?0xc48c78:0x00ce00)
  renderer.render(stage,cam)
  if(renderer.getContext().getError())throw Error('UV bake failed '+name)
  const canvas=document.createElement('canvas')
  canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height
  canvas.getContext('2d').drawImage(renderer.domElement,0,0)
  const map=new T.CanvasTexture(canvas)
  map.name=name
  if(srgb)map.colorSpace=T.SRGBColorSpace
  mat.dispose()
  return map
}
export function paintFace(head,look){
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
  const face=makeSkin(look).mat,eye=makeEye(look).mat
  const [skin,eyes,lashes]=head.shapes
  skin.geometry=facialAtlas(skin.geometry)
  eyes.geometry=ocularAtlas(eyes.geometry)
  skin.material=face.clone()
  skin.material.map=paint(renderer,skin.geometry,face,'albedo','Lucia_skin')
  skin.material.roughnessMap=paint(renderer,skin.geometry,face,'surface','Lucia_roughness')
  skin.material.metalnessMap=skin.material.roughnessMap
  skin.material.roughness=1
  eyes.material=eye.clone()
  eyes.material.map=paint(renderer,eyes.geometry,eye,'eye','Lucia_iris')
  for(const m of [skin,eyes]){
    m.geometry.setAttribute('uv',m.geometry.getAttribute('unfold'))
    m.geometry.deleteAttribute('unfold')
  }
  const a=lashes.geometry.attributes.uv
  const data=new Float32Array(a.count*4)
  for(let i=0;i<a.count;i++){
    const y=a.getY(i)
    const opacity=y<0?.52*(1-.64*T.MathUtils.smoothstep(-y,.37,1.04)):
      1-.58*T.MathUtils.smoothstep(y,.66,1)
    data.set([1,1,1,opacity],4*i)
  }
  lashes.geometry.setAttribute('color',new T.BufferAttribute(data,4))
  lashes.material.vertexColors=true
  lashes.material.name='Lucia_lashes'
  renderer.dispose()
  renderer.forceContextLoss()
}
