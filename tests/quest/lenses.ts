import {Game} from '../../src/sim/index.ts'
import {Director} from '../../src/render/director.ts'
import {replay} from './shotplan.mjs'
const storage=new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)}})
const g=new Game(),d=new Director(),pilot=replay(g,d,{dt:1/Number(process.argv[2]||20)})
g.restart()
d.resize(16/9)
d.reset(g.player.pos,g.player.yaw,true)
while(g.elapsed<750&&g.state!=='ending'&&g.state!=='dead'){
  pilot.advance();pilot.skip()
  console.log(JSON.stringify(pilot.mark()))
}
if(g.state!=='ending')process.exitCode=1
