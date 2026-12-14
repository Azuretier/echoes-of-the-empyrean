/** Artificial reaction delays & angular turn limits. These are automated stress
 *  scenarios, not measurements of human users or rendering speed. */
import {Game} from '../../src/sim/index.ts'
import {makePilot} from './pilot.mjs'
import {wrap,clamp} from '../../src/sim/geometry.ts'
import assert from 'node:assert/strict'
const store=new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)}})
for(const delay of [0.12,0.22,0.34,0.48]){
 for(const route of [[2,3,4],[3,4,2],[4,2,3]]){
   let g=new Game(),bot=makePilot({route,novice:true}),rnd=1001,heading=Math.PI
   let desired=bot(g),timer=0,deaths=0,falls=0,rings=0
   let notes=[]
   const rng=()=>((rnd=(Math.imul(rnd,1664525)+1013904223)>>>0)/4294967296)
   while(g.elapsed<1800 && g.state!=='ending'){
      const dt=(.6+rng()*.8)/40
      timer-=dt
      if(timer<=0){
        desired=bot(g)
        timer=(.6+rng()*.8)*delay
      }
      const delta=wrap(desired.yaw-heading)
      heading=wrap(heading+clamp(delta,-3.6*dt,3.6*dt))
      const held=new Set(desired.held)
      if(Math.abs(delta)>1.05 && !g.combat) held.delete('KeyW')
      const cmd={yaw:heading,pitch:0,held,pressed:desired.pressed}
      g.tick(dt,cmd)
      desired.pressed=new Set()
      for(const e of g.events) {
        if(e.type==='ring') rings++
        if(e.type==='respawn')falls++
        if(e.type==='resonance'||e.type==='checkpoint'||e.type==='respawn'||e.type==='ring')notes.push([e.type,Math.round(g.elapsed),e.text || g.arena].join(','))
      }
      if(g.state==='dead'){
        g.retry()
        bot=makePilot({route,novice:true})
        deaths++
      }
      assert(Number.isFinite(g.player.pos.y))
   }
   const summary={delay,route,state:g.state,seconds:Math.round(g.elapsed),rings,falls,deaths,current:g.objective.text,pos:g.player.pos,notes:notes.slice(-4)}
   console.log(JSON.stringify(summary))
   assert.equal(g.state,'ending')
   assert.equal(rings,17)
 }
}
