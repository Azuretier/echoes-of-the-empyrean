import {Game} from '../../src/sim/index.ts'
import {makePilot} from './pilot.mjs'
import {strict as assert} from 'node:assert'
const store=new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)}})
const compact = (v:any) => Math.round(v*10)/10
const coords = (p:any) => [p.x,p.y,p.z].map(compact).join(',')
const summary = (game:any) => [game.state, game.arena,game.player.action,coords(game.player.pos),Math.round(game.player.hp)+'/'+game.player.maxHp,game.player.level,game.player.potions,game.player.equipped,game.objective.text,game.objective.marker,game.objective.target ? coords(game.objective.target):'',game.enemies.map((e:any)=>e.id+' '+e.state+' '+e.hp).join(', ')]
const run = (config:any) => {
 let game = new Game(), bot=makePilot(config), last=0, start=performance.now()
 const counts:Record<string,number>={}
 const defeats:number[]=[]
 let retry=0
 let step=0
 const rate=config.fps||60, records:string[]=[]
 for(let i=0;i<rate*1800;i++){
    const controls=bot(game)
    const seconds=1/rate
    game.tick(seconds,controls)
    step++
    const p=game.player
    for(const event of game.events) {
      counts[event.type]=(counts[event.type]||0)+1
      if(['die','death','respawn','boss','awaken','ring','resonance','flight','glide','level','checkpoint','ending'].includes(event.type)) {
        records.push([compact(game.elapsed),event.type,event.enemy||event.variant||'',event.text||'',...summary(game)].join(' / '))
        if(config.verbose) console.log(records[records.length-1])
        if(event.type==='die') defeats.push(event.enemy!)
      }
    }
    assert(Number.isFinite(p.pos.lengthSq()))
    assert(Number.isFinite(p.yaw))
    assert(p.hp>=0 && p.hp<=p.maxHp+.0001)
    assert(p.mp>=0 && p.mp<=p.maxMp+.0001)
    assert(p.stamina>=0 && p.stamina<=p.maxStamina+.0001)
    for(const e of game.enemies) assert(Number.isFinite(e.pos.lengthSq()) && Number.isFinite(e.yaw))
    for(const m of game.telegraphs) assert(game.enemies.some(e=>e.id===m.owner && e.state==='windup'))
    if(game.state==='dead') {
      if (++retry>5) break
      game.retry()
    }
    if(config.trace && game.elapsed-last>3){
      last=game.elapsed;console.log(compact(game.elapsed),...summary(game),[...controls.held],p.phase,p.invulnerable)
    }
    if(game.state==='ending') break
 }
 const result={config, state:game.state, duration:compact(game.elapsed),kills:defeats.length,level:game.player.level,hp:Math.floor(game.player.hp),potions:game.player.potions,counts,step,runms:Math.round(performance.now()-start)}
 if(game.state!=='ending')console.log('FAIL', ...summary(game),records.slice(-5))
 console.log(JSON.stringify(result))
 assert.equal(result.state,'ending')
 assert.equal(result.kills,23)
 assert.equal(counts.ring,17)
 assert.equal(counts.resonance,3)
}
if (process.argv.includes('--all') || process.env.SWEEP) {
  for (const route of ['234','243','324','342','423','432']) {
    for (const fps of [12,30,60]) {
      run({fps,route:route.split('').map(Number),defend:fps!==30})
    }
  }
  for (const fps of [4,8,15,20,24,30,45,60,120,144]) run({fps,defend:true})
  for (const opt of [{novice:true},{novice:true,defend:true},{normalOnly:true},{normalOnly:true,defend:true}]) run({fps:30,...opt})
} else run({fps:Number(process.env.FPS||60),verbose:!!process.env.VERBOSE,trace:!!process.env.TRACE,defend:!!process.env.DEFEND,novice:!!process.env.NOVICE,normalOnly:!!process.env.NORMAL,route:process.env.ROUTE?.split('').map(Number)})
