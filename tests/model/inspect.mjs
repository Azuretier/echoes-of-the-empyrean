// Independent import. No game modules, all transforms and materials from GLB.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(innerWidth,innerHeight)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1
document.body.appendChild(renderer.domElement)
const scene=new T.Scene()
scene.background=new T.Color(0x183452)
const pmrem=new T.PMREMGenerator(renderer)
const room=new RoomEnvironment()
scene.environment=pmrem.fromScene(room,.035).texture
scene.environmentIntensity=.38
const camera=new T.PerspectiveCamera(27,innerWidth/innerHeight,.01,60)
function light(c,n,x,y,z){
 const d=new T.DirectionalLight(c,n)
 d.position.set(x,y,z)
 scene.add(d)
}
light(0xffebd9,2.14,-2,2.4,2.8)
light(0xb4d4ff,.95,3,.2,2)
light(0xffe5cd,2.73,1,2,-2)
let model,clips,mixer
window.review=async()=>{
 const gltf=await new GLTFLoader().loadAsync('Lucia.glb')
 model=gltf.scene
 clips=gltf.animations
 scene.add(model)
 const info={names:clips.map(c=>c.name),bones:0,meshes:0,shapes:[],points:[],loopError:0}
 model.traverse(x=>{
  if(x.isMesh){x.frustumCulled=false;info.meshes++}
  if(x.isBone)info.bones++
  if(x.morphTargetInfluences)info.shapes.push(Object.keys(x.morphTargetDictionary))
 })
 for(const clip of clips){
  mixer=new T.AnimationMixer(model)
  mixer.clipAction(clip).play()
  const points=[]
  const p=new T.Vector3()
  let wing=0
  for(let j=0;j<101;j++){
   mixer.setTime(clip.duration*j/100)
   model.updateMatrixWorld(true)
   const foot=model.getObjectByName('foot_L')
   const tip=model.getObjectByName('wingFan_L')
   const h=model.getObjectByName('face')
   const up=foot.getWorldPosition(p).y
   const vertex=tip.getWorldPosition(p).x
   const head=h.getWorldPosition(p).y
   if(!Number.isFinite(up+vertex+head))throw Error('Unsound pose '+clip.name)
   points.push(up)
   wing=Math.max(wing,vertex)
  }
  info.points.push([clip.name,Math.min(...points),Math.max(...points),wing])
  for(const t of clip.tracks){
    const values=t.values,n=t.getValueSize()
    for(let k=0;k<n;k++)info.loopError=Math.max(info.loopError,Math.abs(values[k]-values[values.length-n+k]))
  }
  mixer.stopAllAction()
  mixer.uncacheRoot(model)
 }
 if(info.bones!==59||info.meshes!==34||info.loopError>1e-4)throw Error('Broken link '+JSON.stringify(info))
 return info
}
window.pose=(s)=>{
 const [id,time,yaw=0,h=1.61,distance=.702]=s
 if(mixer){mixer.stopAllAction();mixer.uncacheRoot(model)}
 mixer=new T.AnimationMixer(model)
 mixer.clipAction(clips[id]).play()
 mixer.setTime(time)
 const focus=model.getObjectByName('face')
 model.updateMatrixWorld(true)
 const f=focus.getWorldPosition(new T.Vector3())
 const x=h>1.4?f.x:0
 camera.position.set(x+Math.sin(yaw)*distance,h+.05,Math.cos(yaw)*distance+.015)
 camera.lookAt(x,h,.015)
 renderer.render(scene,camera)
 return renderer.info.render.triangles
}
