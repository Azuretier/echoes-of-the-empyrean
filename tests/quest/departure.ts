/** Find a repeatable visual cue for the initial jump. All trials start
 * on the terrace and send ordinary W/Space inputs for the entire run. */
import {strict as assert} from 'node:assert'
import {Game} from '../../src/sim/index.ts'
import {BRIDGES} from '../../src/level.ts'
class Session extends Game {override save(){return false}}
const launch=BRIDGES[0].z-BRIDGES[0].d*.5,landing=BRIDGES[1].z+BRIDGES[1].d*.5
const rnd=(v:number)=>+v.toFixed(3)
function run(hz:number,metres:number|null,hold:boolean,angle=0){
  const game=new Session()
  game.restart()
  const dt=1/hz,yaw=Math.PI+angle*Math.PI/180
  const pressed=new Set<string>(),held=new Set(['KeyW'])
  let takeoff:number|null=null,at=-1,glide=false,jump=false
  for(let frame=0;frame<hz*8;frame++){
    pressed.clear()
    if(!frame)pressed.add('KeyW')
    if(at===-1&&metres!==null&&game.player.pos.z<=launch+metres){
      at=frame
      takeoff=rnd(game.player.pos.z-launch)
      held.add('Space')
      pressed.add('Space')
    }
    if(at>=0&&!hold&&(frame-at)*dt>=.08)held.delete('Space')
    game.tick(dt,{yaw,pitch:-.144,pressed,held})
    const p=game.player
    for(const e of game.events){
      if(e.type==='jump')jump=true
      if(e.type==='glide')glide=true
      if(e.type==='respawn')return {ok:false,glide,jump,takeoff,rescue:e.pos.toArray(),afterTick:p.pos.toArray().map(rnd)} as const
    }
    if(p.grounded&&p.pos.z<=landing+.1)return {ok:true,glide,jump,takeoff,z:rnd(p.pos.z)} as const
  }
  throw Error('Neither landed nor recovered')
}
function windowFor(hz:number,hold:boolean){
  const trials=Array.from({length:33},(_,i)=>({input:(i-2)/4,...run(hz,(i-2)/4,hold)}))
  const ok=trials.filter(t=>t.ok)
  const recommended=trials.filter(t=>t.input>=.5&&t.input<=(hold?3:1))
  assert(recommended.every(t=>t.ok&&t.jump&&t.glide===hold))
  const noJump=run(hz,null,false)
  assert(!noJump.ok&&!noJump.jump&&noJump.rescue[2]===-6.4&&Math.abs(noJump.afterTick[2]+6.4)<.18,JSON.stringify(noJump))
  return {hz,hold,succeeded:ok.length,total:trials.length,
    earliest:rnd(Math.max(...ok.map(t=>t.takeoff!))),latest:rnd(Math.min(...ok.map(t=>t.takeoff!))),
    recommended:recommended.length,noJump:noJump.rescue,noJumpEndOfTick:noJump.afterTick,
    failures:trials.filter(t=>!t.ok).map(t=>t.input)}
}
const results=[]
for(const hz of [24,30,60,120]){
  for(const hold of [true,false])results.push(windowFor(hz,hold))
}
const oblique=[]
for(const angle of [-5,-3,3,5]){
  for(const start of [.5,1,2,3]){
    const result=run(60,start,true,angle)
    assert(result.ok&&result.jump&&result.glide)
    oblique.push({angle,start,...result})
  }
}
console.log(JSON.stringify({launch,landing,results,oblique},null,2))
