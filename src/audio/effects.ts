import { ISLANDS } from '../level'
import type { GameEvent, Simulation } from '../sim/types'
import { Desk, glide, type Patch } from './desk'

export type UiTone = 'hover'|'select'|'close'|'equip'|'open'|'start'|'save'
const rand = (range: number) => (Math.random() * 2 - 1) * range
const falls = ISLANDS.find(x => x.id === 'falls')!
const grove = ISLANDS.find(x => x.id === 'bloom')!

export class Effects {
  private wind: AudioParam[]
  private lastWind = -1
  private nextBird = 3.1
  private nextWing = 0
  private lock: number | null = null
  private flight = false
  private left = true
  private seal = -1
  private charge = 0
  private events = new Map<string,number>()

  constructor(private desk: Desk) {
    // Independent loop rates and starting positions keep the breeze wide.
    this.wind = [desk.bed('breeze',-.72,.893,.24), desk.bed('breeze',.77,1.04,.78),
                 desk.bed('mist',-.87,.756,.69), desk.bed('mist',.82,.937,.083)]
  }

  private allow(name: string, now: number, interval: number) {
    if ((this.events.get(name) ?? -1) > now) return false
    this.events.set(name,now+interval)
    return true
  }

  private sound(patch: Patch, when: number, volume: number, pitch = 60, pan = 0, gate = 12) {
    this.desk.play(patch,when,volume,pitch,pan,gate)
  }

  ui(type: UiTone) {
    const at = this.desk.ctx.currentTime + .005
    if (!this.allow(type,at,type==='hover'?.105:.064)) return
    switch (type) {
      case 'hover':
        this.sound('cloth',at,.038,68,0,.08)
        break
      case 'select': case 'save':
        this.sound('foot',at,.112,69,0,.09)
        break
      case 'close': case 'open':
        this.sound('cloth',at,.115,type==='open'?64:55)
        break
      case 'start':
        this.sound('wing',at,.147,55)
        break
      case 'equip':
        this.sound('clash',at,.137,63)
        break
    }
  }

  ambient(game: Simulation | null, active: boolean, yaw: number) {
    const now = this.desk.ctx.currentTime
    if (now < this.lastWind + .085) return
    this.lastWind = now
    const hero = game?.player
    const air = !!(hero && active && (hero.flying || hero.gliding))
    const pos = hero?.pos
    const speed = air && hero ? Math.min(1,hero.vel.length()/12) : 0
    const elevation = pos ? Math.min(1, Math.max(0,pos.y/30)) : 0
    const stream = pos ? Math.max(0, 1 - Math.hypot(pos.x-falls.x,pos.y-falls.y,pos.z-falls.z)/34) : 0
    const shade = pos ? Math.max(0, 1 - Math.hypot(pos.x-grove.x,pos.y-grove.y,pos.z-grove.z)/27) : 0
    const gusts = .92 + .09*Math.sin(now*.287) + .06*Math.sin(now*.946)
    const low = (.046 + .018*elevation + (air?.037:0) + .091*speed + .068*stream) * gusts
    const high = (.013 + .039*speed + .111*stream + .015*shade) * gusts
    glide(this.desk.atmosphere.gain, active ? 1 : .12, now, .34)
    const side = !pos || !stream ? 0 :
      stream * Math.tanh((-(falls.x-pos.x)*Math.cos(yaw)+(falls.z-pos.z)*Math.sin(yaw))*.13)
    this.wind.forEach((p,i) => {
      const weight = i<2 ? 1 : 1 + (i===2 ? -.62 : .62)*side
      const target = (i<2 ? low : high)*weight
      if (Math.abs(p.value-target) > .00075) glide(p,target,now,.18)
    })

    if (active && game && !game.combat && !air && now >= this.nextBird) {
      const side = rand(.9), pitch = 58+rand(4)
      this.sound('bird',now+.03,.033+shade*.037,pitch,side)
      if (shade>.2 || Math.random()<.38) this.sound('bird',now+1.08,.022+shade*.025,pitch-2,-side)
      this.nextBird = now + 13 + rand(6) - 4*shade
    }
    if (active && game?.player.flying && now > this.nextWing) {
      if (this.flight) this.sound('wing',now+.012,.047+.034*speed+rand(.009),51+rand(2),rand(.22))
      this.nextWing = now + 2*Math.PI/4.79
    }
    this.flight = active && !!game?.player.flying
    if (active && game?.lock && this.lock !== game.lock.id) {
      this.sound('clash',now+.006,.112,67,0,.128)
    }
    this.lock = active && game ? game.lock?.id ?? null : null
    if (active && game) this.listenForSeal(game, now)
  }

  private listenForSeal(game: Simulation, now: number) {
    const seal = game.pickups?.find(p=>p.kind==='seal' && p.active && p.charge!==undefined)
    if (!seal || !seal.charge) {
      this.seal = -1
      this.charge = 0
      return
    }
    if (this.seal!==seal.id) {
      this.seal = seal.id
      this.charge = 0
    }
    // Hysteresis keeps stepping just over a seal's edge from retriggering it.
    const tier = 1 + Math.floor(Math.min(.999,seal.charge)*4)
    if (tier>this.charge) {
      this.sound('leaves',now+.006,.053+.017*tier)
      this.charge = tier
    }
  }

  react(game: Simulation, events: readonly GameEvent[], yaw: number) {
    const at = this.desk.ctx.currentTime + .006
    const hero = game.player
    const rightX = -Math.cos(yaw), rightZ = Math.sin(yaw)
    for (const event of events) {
      const {variant:v,type} = event
      // A single boss cast can create several telegraph meshes. Give it one
      // coherent impact, with position taken from its first strike.
      if (type==='enemyStrike' && !this.allow(type+event.enemy,at,.085)) continue
      if (type==='hit' && !this.allow(type,at,.028)) continue
      if (type==='warn' && !this.allow(type,at,.07)) continue
      const p = type==='enemyStrike' ? event.target ?? event.pos : event.pos
      const dx=p.x-hero.pos.x, dz=p.z-hero.pos.z
      const d = Math.hypot(dx,dz)
      const position = .76*(dx*rightX+dz*rightZ)/(d+2.4)
      const atten = 1/(1+(d/17)**2)
      const j = rand(.79)
      const play = (patch: Patch, amount: number, pitch = 60, delay = 0, pan = position) =>
        this.sound(patch,at+delay,amount*atten,pitch,pan)
      switch (type) {
        case 'step': case 'land': {
          const impact = type==='land'
          const foot = this.left ? -.115 : .115
          const force = impact ? .313 : hero.action==='sprint' ? .165 : hero.action==='walk' ? .103 : .135
          this.left = !this.left
          play(v===1?'leaves':v===2?'splash':'foot',force, 60+j+(impact?-4:0),0,foot)
          play('cloth',force*.44,56+j,.01,-foot)
          if (impact) {
            play('foot',.135,60+j,.067,-foot)
          }
          break
        }
        case 'jump':
          play('foot',.149,64+j)
          play('cloth',.112,56+j,.025)
          play('wing',.101,69+j,.035)
          break
        case 'flight': case 'glide':
          play('wing',.348,58+j,0,-.24)
          play('wing',.19,64+j,.076,.23)
          play('cloth',.105,54+j)
          break
        case 'dodge':
          play('wing',.27,67+j)
          play('cloth',.205,59+j,.039)
          play('leaves',.125,54+j,.148)
          break
        case 'perfect':
          play('wing',.251,62)
          play('shards',.145,64)
          break
        case 'guard':
          play('clash',.119,65+j)
          play('cloth',.132,64+j)
          break
        case 'counter':
          play('clash',.445,59+j)
          play('swipe',.346,64+j,.034)
          play('shards',.158,61)
          break
        case 'attack': {
          // Peak of the sampled air rush precedes contact by about 20 ms.
          const finish = v===3
          const side = v===2 ? -.214 : .214
          play('cloth',.107,58+j,0,-side)
          play('swipe',finish?.379:.28,(finish?54:v===2?64:60)+1.73*j,finish?.217:v===2?.115:.063,side)
          if (finish) play('wing',.212,69,.25,-side)
          break
        }
        case 'q':
          play('swipe',.324,65+j)
          play('wing',.235,70)
          break
        case 'e':
          play('splash',.212,62)
          break
        case 'r':
          play('rise',.347,61)
          play('shards',.154,65,.287)
          break
        case 'release':
          if (v===1) {
            play('clash',.245,57+j)
            play('shards',.21,61+j)
          } else if (v===2) {
            play('wing',.288,52)
            play('splash',.14,57)
          } else {
            play('burst',.596,58)
            play('shards',.285,54,.104)
            play('burst',.291,65,.227,position-.24)
            play('shards',.129,62,.384,position+.23)
          }
          break
        case 'hurt':
          play(v?'clash':'hit',v?.294:.466,(v?58:52)+j)
          play('cloth',.2,55+j,.069)
          break
        case 'hit':
          play('hit',v?.537:.418,(v?55:61)+1.73*j)
          // Let the contact carry rapid criticals. A short fall of glass
          // marks a heavy strike without hiding the next enemy cue.
          if (v && this.allow('shatter',at,.48)) {
            this.sound('shards',at+.035,.121*atten,55+4*j,position,.347)
          }
          break
        case 'heal':
          play('splash',.149,55+j)
          break
        case 'potion':
          play('splash',.138,66+j)
          break
        case 'warn': {
          const warning = game.telegraphs.find(t=>t.owner===event.enemy)
          const wait = warning?.duration ?? .94
          const pitch = 60 + 12 * Math.log2(.865 / Math.max(.42,wait))
          play('rise',.21,pitch)
          play('clash',.179,game.boss?47:53)
          break
        }
        case 'enemyStrike': {
          const kind = event.telegraph?.attack
          const heavy = !!game.boss
          if (kind==='dash'||kind==='swing') {
            play('swipe',heavy?.393:.314,(heavy?47:53)+j)
            play('hit',heavy?.198:.114,52+j,.056)
          } else {
            play('burst',heavy?.454:.31,(heavy?55:62)+j)
            play('shards',.139,50+j,.123)
          }
          break
        }
        case 'die':
          play('shards',.243,54+j)
          play('burst',.173,55+j,.033)
          break
        case 'death':
          play('wing',.252,46)
          break
        case 'respawn':
          play('wing',.135,62)
          break
        case 'boss': case 'awaken':
          this.sound('roar',at,type==='boss'?.358:.383,type==='boss'?57:61,position*.64)
          play('burst',.337,54,.16)
          play('clash',.196,48,.38)
          break
        case 'pickup':
          if (v===1) play('leaves',.126,69)
          else if (v===2) play('splash',.112,69)
          else if (v===3) play('wing',.261,55,.037)
          else if (v===4) play('shards',.132,62)
          else if (v===5) play('shards',.181,56)
          else if (v===6) {
            play('burst',.244,58)
            play('shards',.24,65,.041)
          } else play('clash',.166,56)
          break
        case 'ring':
          play('wing',.162,61+2*j)
          break
        case 'level':
          play('shards',.134,62)
          break
        case 'resonance':
          play('rise',.201,60)
          break
        case 'checkpoint':
          if (!this.allow(type,at,1.7)) break
          if (game.checkpoint===grove.name) play('bird',.047,59,.43,.64)
          else if (game.checkpoint===falls.name) play('splash',.085,63)
          else play('cloth',.112)
          break
        case 'victory':
          play('shards',.165,51)
          break
        case 'ending':
          play('wing',.176,50)
          break
      }
    }
  }
}
