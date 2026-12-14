// Project an animated skull landmark and crown tip in the opening cast.
import {Vector3} from 'three'
import {Game} from '../../src/sim/index.ts'
import {Director} from '../../src/render/director.ts'
import {replay} from '../quest/shotplan.mjs'
import {sculpt} from '../../src/fx/seraph.ts'
import {mount} from '../../src/fx/forge.ts'
import {pose,blend,interrupt} from '../../src/fx/pose.ts'
import type {Enemy} from '../../src/sim/types.ts'

class Route extends Game {override save(){return false}}
const rate=+(process.argv[2]||60)
const dt=1/rate
const g=new Route(),d=new Director(),pilot=replay(g,d,{dt})
const aspect=Number(process.argv[3]||16/9)
d.resize(aspect)
d.reset(g.player.pos,g.player.yaw,true)
const figure=mount(sculpt('boss',true))
const {mesh,bones}=figure
const v=new Vector3()
const evaluate=(x:number,y:number,z:number)=>{
  v.set(x,y,z).applyMatrix4(bones.head.matrixWorld).project(d.camera)
  return {x:.5+.5*v.x,y:.5-.5*v.y}
}
let walk=0,last:Enemy['state']='spawn',age=0,held:ReturnType<typeof interrupt>
type FramingSample={
  n:number; age:number; emerging:boolean; stage:number
  skullX:number; skullY:number; crownX:number; crownY:number
  footX:number; footY:number; fov:number
}
const rows:FramingSample[]=[]
while(g.elapsed<740&&g.state!=='ending'&&g.state!=='dead'){
  pilot.advance();pilot.skip()
  const e=g.boss
  if(!e)continue
  if(last!==e.state)held=interrupt(figure,e)
  last=e.state
  walk+=((e.state==='chase'?1:0)-walk)*(1-Math.exp(-dt*10))
  mesh.position.copy(e.pos);mesh.rotation.y=e.yaw
  pose(figure,e,g.time,walk)
  if(held&&!blend(figure,e,held))held=undefined
  mesh.updateMatrixWorld(true)
  const skull=evaluate(0,.58,.22)
  const spike=evaluate(0,2.16,-.1)
  const feet=g.player.pos.clone().project(d.camera)
  if(g.lock!==e)age=0
  else {
    age+=dt
    rows.push({n:pilot.n,age,emerging:e.state==='spawn',stage:e.stage,
      skullY:skull.y,skullX:skull.x,crownY:spike.y,crownX:spike.x,footY:.5-.5*feet.y,footX:.5+.5*feet.x,
      fov:d.camera.fov})
  }
}
if(!rows.length||g.state!=='ending')throw Error('route incomplete')
const round=(x:number)=>+x.toFixed(4)
function summarize(data:typeof rows){
 const inView=(x:number,y:number)=>x>=.055&&x<.945&&y>=.115&&y<.91
 const count=(predicate:(row:typeof rows[0])=>boolean)=>data.filter(predicate).length
 return {n:data.length,
  face:count(r=>inView(r.skullX,r.skullY)),
  crown:count(r=>inView(r.crownX,r.crownY)),
  hero:count(r=>inView(r.footX,r.footY)),
  top:round(Math.min(...data.map(r=>r.skullY))),
  bottom:round(Math.max(...data.map(r=>r.footY))),
  maxFov:round(Math.max(...data.map(r=>r.fov)))}
}
console.log(JSON.stringify({rate,aspect,first:summarize(rows.filter(r=>r.emerging)),
  settled:summarize(rows.filter(r=>r.age>=.25)),all:summarize(rows),
  intro:rows.slice(0,Math.round(.72*rate)).map(r=>[r.n,round(r.skullY),round(r.crownY),round(r.footY)])}))

