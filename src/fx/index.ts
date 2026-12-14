import type { Group, PerspectiveCamera } from 'three'
import type { Simulation, GameEvent } from '../sim/types'
import type { Quality } from '../level'
import { Cast } from './cast'
import { Relics } from './relics'
import { Fields } from './fields'
import { Ink } from './batch'
import { Sorcery } from './sorcery'

/** World-space combat presentation. No simulation state is mutated. */
export class Effects {
  readonly ready:Promise<void>
  private readonly cast:Cast
  private readonly relics:Relics
  private readonly fields:Fields
  private readonly magic=new Sorcery()
  private previous=-1
  constructor(scene:Group) {
    this.cast=new Cast(scene)
    this.relics=new Relics(scene)
    this.fields=new Fields(new Ink(scene))
    this.ready=this.cast.prepare()
  }
  update(game:Simulation, events:readonly GameEvent[], dt:number, _time:number, camera:PerspectiveCamera, quality:Quality) {
    const t=game.time
    if(t<this.previous) this.reset()
    const frame=this.previous<0?dt:t-this.previous
    this.previous=t
    const fx=this.fields
    fx.density=quality==='high'?1:quality==='medium'?.76:.49
    fx.ink.start(camera)
    this.cast.draw(game.enemies,fx,camera.position,t,frame,quality)
    this.relics.draw(game.pickups,t,fx.ink,camera,quality,game.player.pos)
    this.magic.draw(game,events,fx,t)
    fx.ink.finish()
  }
  reset() {
    this.previous=-1
    this.cast.clear();this.relics.clear();this.magic.clear()
    this.fields.ink.mesh.visible=false
  }
  dispose() {
    this.reset()
    this.cast.dispose();this.relics.dispose();this.fields.ink.dispose()
  }
}
