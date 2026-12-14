import type { GameEvent, Simulation } from '../sim/types'
import { Desk, glide, loadBank } from './desk'
import { Effects, type UiTone } from './effects'

export type { UiTone } from './effects'
export type AudioScene = 'title' | 'viewer' | 'game' | 'pause' | 'ending' | 'death'

const unit = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

/** Call unlock from a user gesture and update once per rendered frame. */
export class Soundtrack {
  private ctx?: AudioContext
  private desk?: Desk
  private effects?: Effects
  private sleepTimer?: number
  private disposed = false
  private lastSignal?: GameEvent
  private master = .75
  private sfx = .85
  private muted = false

  private get silent() {
    return this.muted || !this.master || !this.sfx
  }

  private visibility = () => {
    if (!this.ctx || this.ctx.state === 'closed') return
    if (document.hidden || this.silent) void this.ctx.suspend().catch(() => {})
    else void this.ctx.resume().catch(() => {})
  }

  unlock() {
    if (this.disposed || typeof AudioContext === 'undefined') return
    if (this.ctx) {
      if (!this.silent && this.ctx.state === 'suspended') this.visibility()
      return
    }
    let ctx: AudioContext
    try {
      ctx = this.ctx = new AudioContext({latencyHint: 'interactive'})
    } catch {
      return
    }
    document.addEventListener('visibilitychange', this.visibility)
    this.visibility()
    void loadBank(ctx).then(bank => {
      if (this.disposed || ctx !== this.ctx) return
      this.desk = new Desk(ctx, bank)
      this.effects = new Effects(this.desk)
      this.applyLevels()
    }).catch(err => {
      if (import.meta.env.DEV) console.warn('Effect bank unavailable', err)
    })
  }

  private applyLevels() {
    if (!this.desk) return
    const now = this.desk.ctx.currentTime
    glide(this.desk.master.gain, this.muted ? 0 : this.master, now, .027)
    glide(this.desk.effects.gain, this.sfx, now, .029)
  }

  volume(master: number, sfx: number, muted: boolean) {
    const a = unit(master), b = unit(sfx)
    if (a === this.master && b === this.sfx && muted === this.muted) return
    const wasSilent = this.silent
    this.master = a
    this.sfx = b
    this.muted = muted
    this.applyLevels()
    if (wasSilent === this.silent || !this.ctx) return
    // Let existing effects decay while muted so they won't resume on unmute.
    clearTimeout(this.sleepTimer)
    if (this.silent) this.sleepTimer = window.setTimeout(this.visibility, 4800)
    else this.visibility()
  }

  ui(type: UiTone) {
    if (!this.silent && this.effects && !document.hidden) this.effects.ui(type)
  }

  update(game: Simulation | null, events: readonly GameEvent[], yaw: number, scene: AudioScene) {
    if (this.disposed) return
    // A stopped simulation can leave the same events on screen for many frames.
    const fresh = !!events.length && this.lastSignal !== events[0]
    if (fresh) this.lastSignal = events[0]
    if (!this.effects || document.hidden || this.silent) return
    this.effects.ambient(game, scene === 'game' && game?.state === 'playing', yaw)
    if (fresh && game && scene !== 'pause' && scene !== 'viewer' && scene !== 'title') {
      this.effects.react(game, events, yaw)
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    clearTimeout(this.sleepTimer)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility)
    this.desk?.dispose()
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {})
    this.ctx = this.desk = this.effects = undefined
    this.lastSignal = undefined
  }
}
