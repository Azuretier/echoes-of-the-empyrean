import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game, SAVE_KEY, SKILLS} from '../../src/sim/index.ts'
import {ISLANDS} from '../../src/level.ts'
import {CHECKPOINTS, HOOPS, ROAD, STARS, TREASURES} from '../../src/sim/data.ts'
import {inFootprint,distance} from '../../src/sim/geometry.ts'
import {OBSTACLES} from '../../src/world/obstacles.ts'
import {makePilot} from './pilot.mjs'

const mem = new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>mem.get(k),setItem:(k:string,v:string)=>mem.set(k,v)}})

const dt=1/60
function step(g:Game,held:string[]=[],pressed:string[]=[],yaw=Math.PI,d=dt) {
  g.tick(d,{held:new Set(held),pressed:new Set(pressed),yaw,pitch:0})
  return g.events
}
function advance(g:Game,t:number,held:string[]=[],first:string[]=[],yaw=Math.PI) {
  const events:any[]=[]
  for(let i=0;i<Math.ceil(t/dt);i++) events.push(...step(g,held,i===0 ? first:[],yaw))
  return events
}
function pilotUntil(g:Game,bot:any,predicate:()=>boolean,maxSeconds:number,fps=30) {
  const events:any[]=[]
  for(let i=0;i<maxSeconds*fps;i++){
    if(predicate()) return events
    g.tick(1/fps,bot(g))
    events.push(...g.events)
  }
  assert.fail('No completion at '+g.elapsed+' s '+JSON.stringify({state:g.state,arena:g.arena,hp:g.player.hp,pos:g.player.pos,target:g.objective,progress:g.summary()}))
}
function fresh() {mem.clear();return new Game()}
function gateCombat() {
  const g=fresh()
  g.player.pos.copy(CHECKPOINTS[1])
  advance(g,1.6)
  assert(g.combat)
  assert.equal(g.checkpoint,ISLANDS[1].name)
  return g
}
function beforeAttack(g:Game,phase=.85) {
  for(let i=0;i<60*10;i++){
    const mark=g.telegraphs.find(t=>t.progress>=phase)
    if(mark) return mark
    step(g)
  }
  assert.fail('missing telegraph')
}
test('No save on construction. Save on restart. Invalid, blocked and full storage are tolerated.',()=>{
  const g=fresh()
  assert.equal(g.summary(),null)
  g.restart()
  assert.equal(g.summary()?.level,1)
  const valid=mem.get(SAVE_KEY)!
  for(const bad of ['{}','[',JSON.stringify({version:2}),valid.replace('"potions":3','"potions":-1'),valid.replace('"defeated":[]','"defeated":[-5]'),'x'.repeat(5000)]){
    mem.set(SAVE_KEY,bad)
    assert.equal(g.load(),false)
    assert.equal(g.summary(),null)
  }
  const original=globalThis.localStorage
  Object.assign(globalThis,{localStorage:{getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('full')}}})
  assert.equal(g.save(),false)
  assert.equal(g.load(),false)
  g.restart()
  assert.equal(g.summary(),null)
  Object.assign(globalThis,{localStorage:original})
})
test('Camera-relative running, walking, diagonal normalization and sprint',()=>{
  const g=fresh()
  advance(g,.5,['KeyW'])
  assert(Math.abs(g.player.speed-5.6)<.01)
  assert(g.player.pos.z<9)
  advance(g,.5,['KeyA','KeyW'])
  assert(Math.abs(g.player.speed-5.6)<.01)
  assert(g.player.pos.x<-1)
  advance(g,.5,['KeyW','KeyZ'],[],Math.PI/2)
  assert(Math.abs(g.player.speed-1.8)<.01)
  assert(g.player.vel.x>1.7)
  const events=advance(g,1,['KeyW','ShiftLeft'],['ShiftLeft'])
  assert(events.some(e=>e.type==='dodge'))
  assert(events.some(e=>e.type==='step'))
  assert(Math.abs(g.player.speed-8.1)<.01)
  assert(g.player.stamina<83)
})
test('Jump is required for the bridge. Falling resets the run-up. Space glide clears it.',()=>{
  const g=fresh()
  const initial=step(g,['KeyF'],['KeyF'])
  assert(initial.some(e=>e.type==='toast'))
  assert(!g.player.flying)
  const missed=advance(g,5.9,['KeyW'])
  assert.equal(missed.filter(e=>e.type==='respawn').length,1)
  assert(!g.combat)
  assert.equal(g.journey.checkpoint,0)
  const events=pilotUntil(g,makePilot(),()=>g.combat,12)
  assert(events.some(e=>e.type==='jump'))
  assert(events.some(e=>e.type==='glide'))
  assert(events.some(e=>e.type==='land'))
  assert(!events.some(e=>e.type==='respawn'))
})
test('Rapid descents never push the actor from the arena center to its outside rim',()=>{
  for(const board of ISLANDS) for(const offset of [0,.03,.13,.21,.39]){
    const g=fresh(),p=g.player
    p.pos.set(board.x,board.y+20+offset,board.z)
    p.grounded=false
    p.vel.y=-27
    const events=advance(g,.96)
    assert(events.some(e=>e.type==='land'))
    assert.equal(p.pos.y,board.y)
    assert(distance(p.pos,board)<.001)
    assert(!events.some(e=>e.type==='respawn'))
  }
})
test('Procedural columns repel the actor and quest points are clear',()=>{
  const g=fresh()
  const column=OBSTACLES[0]
  g.player.pos.set(column.x,column.y,column.z+2)
  advance(g,.8,['KeyW'])
  assert(distance(g.player.pos,column)>=column.r+.309)
  for(const point of [...HOOPS,...ROAD,...STARS,...CHECKPOINTS,...TREASURES.map(t=>t.pos)]) {
    for(const o of OBSTACLES) if(point.y<o.y+o.h && point.y+1.75>o.y) {
      assert(distance(point,o)>o.r+.33,'occupied course or reward at '+point.toArray())
    }
  }
})
test('Armor and health switch with gear, without stacking bonuses, and invalid ids are rejected',()=>{
  const g=fresh()
  g.player.pos.copy(TREASURES[0].pos)
  const got=step(g)
  assert(got.some(e=>e.type==='pickup' && !e.variant))
  assert.equal(g.player.potions,4)
  step(g)
  assert.equal(g.player.potions,4)
  assert(g.player.inventory.includes('pearl'))
  const initial=g.player.maxHp
  g.player.hp*=.5
  assert(g.equip('pearl'))
  assert(g.player.maxHp>initial)
  assert.equal(g.player.defense,4)
  assert(!g.equip('bell'))
  assert(!g.equip('__proto__'))
  assert(g.equip('oath'))
  assert.equal(g.player.maxHp,initial)
  assert.equal(g.player.hp,initial/2)
  const h=new Game()
  assert(h.load())
  assert.equal(h.player.equipped.charm,'oath')
  assert(h.player.inventory.includes('pearl'))
  assert(!h.pickups.some(k=>k.kind==='treasure' && k.pos.equals(TREASURES[0].pos)))
})
test('Potion cooldown, mana usage, skill release and one-shot timing',()=>{
  const g=fresh(),p=g.player
  assert(!g.usePotion())
  p.hp=2
  assert(g.usePotion())
  assert.equal(p.potions,2)
  assert(!g.usePotion())
  assert.equal(p.potionCooldown,8)
  for(const [key,amount] of [['q',1],['e',2],['r',3]] as const){
    const oldMP=p.mp
    const events=advance(g,1.3,[],['Key'+key.toUpperCase()])
    assert.equal(events.filter(e=>e.type===key).length,1)
    assert.equal(events.filter(e=>e.type==='release' && e.variant===amount).length,1)
    assert(p.cooldown[key]<SKILLS[key].cooldown && p.cooldown[key]>0)
    assert(p.mp<=oldMP-SKILLS[key].cost+1.3*8+.01)
    const repeat=step(g,[],['Key'+key.toUpperCase()])
    assert(!repeat.some(e=>e.type===key))
  }
  assert(p.hp>p.maxHp*.72)
})
test('Tab locks and unlocks, hold attack cycles all three normal strikes',()=>{
  const g=gateCombat()
  step(g,[],['Tab'])
  assert.equal(g.lock?.kind,'warden')
  step(g,[],['Tab'])
  assert(!g.lock)
  const attacks=advance(g,3,['Mouse0'],['Mouse0']).filter(e=>e.type==='attack')
  assert.deepEqual(attacks.slice(0,3).map(e=>e.variant),[1,2,3])
})
test('Attack warning covers the actual player. Guard, counter and perfect-dodge branches differ.',()=>{
  for(const style of ['idle','block','counter','dodge']) {
    const g=gateCombat(), p=g.player
    const mark=beforeAttack(g,style==='block'?.1:.85)
    assert(inFootprint(p.pos,mark))
    const initial=p.hp
    const keys=style==='dodge'?['ShiftLeft','KeyD']:style==='idle'?[]:['Mouse2']
    const events=advance(g,1.3,keys,keys)
    assert(events.some(e=>e.type==='enemyStrike'))
    if(style==='idle')assert(initial-p.hp>15)
    if(style==='block')assert(p.hp<initial && initial-p.hp<10)
    if(style==='counter')assert(p.hp===initial && events.some(e=>e.type==='counter'))
    if(style==='dodge')assert(p.hp===initial && events.some(e=>e.type==='perfect'))
  }
})
test('Defeat leads to retry with full HP and no stale attack state',()=>{
  const g=gateCombat()
  for(let i=0;i<600 && g.state!=='dead';i++) step(g,[],[],Math.PI,.15)
  assert.equal(g.state,'dead')
  assert.equal(g.player.hp,0)
  assert.equal(g.player.action,'death')
  g.retry()
  assert.equal(g.checkpoint,ISLANDS[1].name)
  assert.equal(g.state,'playing')
  assert.equal(g.player.hp,g.player.maxHp)
  assert(!g.lock && !g.telegraphs.length && !g.enemies.length)
  const events=advance(g,1)
  assert(events.some(e=>e.type==='respawn'))
  assert(g.combat)
})
test('Flight toggle, vertical limits, safe descent, wing closure and stalling controls',()=>{
  const g=fresh()
  pilotUntil(g,makePilot({defend:true}),()=>g.wings,160)
  advance(g,1)
  advance(g,6,['Space'],['KeyF'])
  assert(g.player.flying)
  assert(g.player.pos.y>39.85 && g.player.pos.y<=40)
  assert(g.player.stamina>60)
  advance(g,.7,['KeyX'])
  assert(g.player.pos.y<36)
  advance(g,.8,['Space'],['KeyF'])
  assert(g.player.gliding && !g.player.flying)
  const landed=advance(g,3)
  assert(landed.some(e=>e.type==='land'))
  assert(g.player.grounded)
})
test('Input-only journey with checkpoints, every resonance, seals and boss replay',()=>{
  let g=fresh(),bot=makePilot({defend:true})
  const snapshots = new Map<string,string>()
  let rings=0, kills=0, wards=0, stars=0
  for(let i=0;i<30*900 && g.state!=='ending';i++) {
    g.tick(1/30,bot(g))
    let reload=false
    for(const e of g.events){
      if(e.type==='die')kills++
      if(e.type==='pickup' && e.variant===4)stars++
      if(e.type==='pickup' && (e.variant===5 || e.variant===6))wards++
      if(e.type==='ring')rings++
      if(e.type==='resonance' || e.type==='checkpoint' || (e.type==='ring' && [3,8,14].includes(rings)) || (e.type==='die' && [1,6,18].includes(kills))) reload=true
    }
    if(g.state==='dead'){g.retry();continue}
    if(reload) {
      assert(g.save())
      const snap=mem.get(SAVE_KEY)!
      snapshots.set(String(i),snap)
      const h=new Game()
      assert(h.load())
      assert.equal(h.stones,g.stones)
      assert.equal(h.player.level,g.player.level)
      assert.equal(h.checkpoint,g.checkpoint)
      assert.equal(h.journey.rings,g.journey.rings)
      assert.equal(h.journey.road,g.journey.road)
      assert.deepEqual(h.player.inventory,g.player.inventory)
      assert.deepEqual(h.journey.defeated,g.journey.defeated)
      g=h
      bot=makePilot({defend:true})
    }
  }
  assert.equal(g.state,'ending')
  assert.equal(kills,23)
  assert.equal(rings,17)
  assert.equal(wards,3)
  assert.equal(stars,3)
  assert(g.summary()?.cleared)
  assert(snapshots.size>=10)
  assert(g.load())
  assert(g.cleared && !g.boss && g.player.inventory.includes('bell'))
  g.equip('bell')
  g.retry()
  assert(!g.cleared && g.player.equipped.blade!=='bell')
  pilotUntil(g,makePilot({defend:true}),()=>g.state==='ending',240)
  g.restart()
  assert(!g.wings && !g.stones && g.player.level===1)
  assert(!g.summary()?.cleared)
})

test('A skill pressed on the first frame of attack 3 is not lost to a held combo',()=>{
  const g=fresh()
  for(let i=0;i<150 && g.player.action!=='attack3';i++)step(g,['Mouse0'])
  assert.equal(g.player.action,'attack3')
  const events=advance(g,1.6,['Mouse0'],['KeyE'])
  assert.equal(events.filter(e=>e.type==='e').length,1)
  assert.equal(events.filter(e=>e.type==='release' && e.variant===2).length,1)
})

test('Running out of stamina while ascending initiates controllable glide',()=>{
  const g=fresh()
  pilotUntil(g,makePilot({defend:true}),()=>g.wings,160)
  advance(g,1)
  g.player.stamina=6
  const events=advance(g,3,['Space'],['KeyF'])
  assert(!g.player.flying)
  assert(events.some(e=>e.type==='glide'))
  advance(g,.3)
  assert(g.player.gliding)
  advance(g,.35,['KeyX'])
  assert(!g.player.gliding && g.player.vel.y<-2)
})

test('Roaming and all six optional treasures work even when persistent storage is blocked',()=>{
  const g=fresh(),bot=makePilot({defend:true,route:[2,4,3]})
  assert(!g.roam())
  pilotUntil(g,bot,()=>g.state==='ending',860)
  const original=globalThis.localStorage
  try {
    Object.assign(globalThis,{localStorage:{getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('full')}}})
    assert(g.roam())
    assert.equal(g.state,'playing')
    assert(g.cleared && g.wings)
    assert(!g.boss)
    const events=pilotUntil(g,makePilot(),()=>g.journey.chests===63,300)
    assert(!events.some(e=>e.type==='boss'))
    for(const item of TREASURES) assert(g.player.inventory.includes(item.item))
    assert(!g.objective.target)
  } finally {
    Object.assign(globalThis,{localStorage:original})
  }
})
