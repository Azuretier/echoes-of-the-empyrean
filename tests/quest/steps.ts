// Footstep event timing under real ground movement, including a locked strafe.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../../src/sim/index.ts'
import {CHECKPOINTS} from '../../src/sim/data.ts'
import {sideWalk,strideLength,gaitSpeed} from '../../src/stride.ts'

class Scene extends Game {override save(){return false}}
const dt=1/120
function advance(g:Game,held:string[]=[],pressed:string[]=[]){
  const p=g.player
  const yaw=g.lock?Math.atan2(g.lock.pos.x-p.pos.x,g.lock.pos.z-p.pos.z):Math.PI
  g.tick(dt,{held:new Set(held),pressed:new Set(pressed),yaw,pitch:0})
  return g.events.filter(e=>e.type==='step').length
}
function cycle(g:Game,held:string[],count:number){
  const p=g.player
  let previous=p.phase,distance=0,cues=0,tracking=0,sideways=0
  for(let frame=0;frame<count;frame++){
    const before=p.pos.clone()
    const events=advance(g,held,frame?[]:held)
    const d=before.distanceTo(p.pos)
    if(p.speed<=.16)continue
    if(held.includes('Mouse2'))assert.equal(p.action,'guard')
    else assert.ok(p.action==='walk'||p.action==='run')
    assert(p.grounded)
    const lateral=Math.abs(Math.sin(Math.atan2(p.vel.x,p.vel.z)-p.yaw))
    if(lateral>.86)sideways++
    const pattern=gaitSpeed(p.speed,p.action==='guard')
    const travelled=d/strideLength(pattern,sideWalk(pattern,lateral))
    if(tracking){
      assert(Math.abs((previous+travelled)%1-p.phase)<1e-7)
      assert.equal(events,+(Math.floor(previous*2)!==Math.floor((previous+travelled)*2)))
    }
    previous=p.phase
    tracking++
    distance+=d
    cues+=events
  }
  return {cues,distance,tracking,sideways}
}

test('Forward stride lengths unchanged; shorter steps only for a sideways walk',()=>{
  for(const [speed,stride] of [[1.8,1.5],[5.6,3.2],[8.1,4.3]]){
    assert(Math.abs(strideLength(speed,sideWalk(speed,0))-stride)<1e-8)
  }
  assert(Math.abs(strideLength(1.8,sideWalk(1.8,1))-.886)<1e-8)
  assert.equal(sideWalk(5.6,1),0)
  assert.equal(gaitSpeed(2.1,true),1.8)
})

test('Guard travels without changing speed and stops making footsteps at rest',()=>{
  const g=new Scene()
  const right=['Mouse2']
  for(let i=0;i<32;i++)assert.equal(advance(g,right,i?[]:right),0)
  const {distance,cues,tracking}=cycle(g,['Mouse2','KeyW'],240)
  assert(tracking>235&&cues===5&&distance>4.0&&distance<4.21)
  for(let i=0;i<84;i++)advance(g,right)
  for(let i=0;i<180;i++)assert.equal(advance(g,right),0)
  assert.equal(g.player.action,'guard')
  advance(g)
  assert.equal(g.player.action,'idle')
})

for(const [dir,modifier] of [['KeyA','KeyZ'],['KeyD','Mouse2']]){
  test('Locked lateral cadence with '+modifier,()=>{
    const g=new Scene()
    g.player.pos.copy(CHECKPOINTS[1])
    for(let i=0;i<194;i++)advance(g)
    advance(g,[],['Tab'])
    assert(g.lock&&g.combat)
    const {cues,distance,sideways}=cycle(g,[dir,modifier],95)
    assert(cues>=2&&distance>1.25&&sideways>69)
    assert(g.lock)
  })
}
