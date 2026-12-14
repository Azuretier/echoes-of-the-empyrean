/** Public simulation contract. All positions are world metres, angles in radians.
 *  +Z is local forward. Yaw π looks north (-Z). All times use seconds.
 *  Objects and arrays are owned by the simulation and updated in place.
 */
import type { Vector3 } from 'three'

export type Action = 'idle'|'walk'|'run'|'sprint'|'jump'|'land'|'dodge'|'attack1'|'attack2'|'attack3'|'guard'|'q'|'e'|'r'|'hit'|'death'|'victory'|'glide'|'flight'
export type Skill = 'q'|'e'|'r'
export interface Controls {
  /** KeyboardEvent.code, 'Mouse0' and 'Mouse2'. */
  held: ReadonlySet<string>
  pressed: ReadonlySet<string>
  yaw: number
  pitch: number
}

export interface Player {
  pos: Vector3
  vel: Vector3
  /** Yaw of the actor, independent from direction of movement. */
  yaw: number
  speed: number
  action: Action
  /** Normalized one-shot progress. Cyclic when moving on foot. */
  phase: number
  grounded: boolean
  flying: boolean
  gliding: boolean
  invulnerable: number
  /** Remaining seconds of the perfect-dodge buff. */
  perfect: number
  combo: number
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  stamina: number
  maxStamina: number
  level: number
  xp: number
  nextXp: number
  attack: number
  defense: number
  /** Remaining seconds until each skill is available. */
  cooldown: Record<Skill, number>
  potions: number
  potionCooldown: number
  inventory: string[]
  equipped: Record<Slot, string>
}

export type EnemyKind = 'warden'|'watcher'|'herald'|'boss'
export type EnemyState = 'spawn'|'idle'|'chase'|'windup'|'strike'|'recover'|'hit'|'death'|'awaken'
export type Shape = 'circle'|'cone'|'beam'|'ring'
export type AttackKind = 'swing'|'dash'|'burst'|'nova'|'meteor'|'wave'
export interface Enemy {
  id: number
  name: string
  kind: EnemyKind
  pos: Vector3
  vel: Vector3
  yaw: number
  hp: number
  maxHp: number
  level: number
  /** Approximate solid radius, target height above the ground. */
  radius: number
  height: number
  state: EnemyState
  /** Progress 0..1 and total length of current one-shot state. */
  phase: number
  duration: number
  attack: AttackKind
  /** 1 in normal combat, 2 in the second half of a boss fight. */
  stage: number
  /** Remaining hit flash, seconds, max 0.12. */
  flash: number
  /** Protective ward remaining, normalized to 0..1. */
  barrier?: number
}

export interface Telegraph {
  id: number
  /** Attacker's id. */
  owner: number
  attack: AttackKind
  /** Origin on floor. Circle, ring = center. Cone, beam = starting point. */
  pos: Vector3
  yaw: number
  shape: Shape
  /** Circle, ring, cone outer radius or total beam length. */
  radius: number
  /** Total beam width or inward ring thickness. */
  width: number
  /** Total cone arc (radians). */
  angle: number
  /** Progress 0..1 and total warning time. */
  progress: number
  duration: number
}

export type PickupKind = 'ring'|'shard'|'treasure'|'potion'|'resonance'|'seal'
export interface Pickup {
  id: number
  kind: PickupKind
  /** At ground for stationary items, at centre of airborne hoops. */
  pos: Vector3
  /** Ring normal in XZ plane. */
  yaw: number
  /** Interaction radius, for rings also rendered radius. */
  radius: number
  /** Highlight the next objective's pickup. */
  active: boolean
  /** Time spent on a seal, normalized to 0..1. */
  charge?: number
}

export type EventType =
  | 'step'|'jump'|'land'|'flight'|'glide'|'dodge'|'perfect'|'guard'|'counter'
  | 'attack'|'q'|'e'|'r'|'release'|'hurt'|'hit'|'heal'|'die'|'death'|'victory'
  | 'warn'|'enemyStrike'|'boss'|'awaken'|'pickup'|'ring'|'level'|'potion'
  | 'resonance'|'checkpoint'|'toast'|'story'|'respawn'|'ending'
export interface GameEvent {
  type: EventType
  pos: Vector3
  yaw: number
  /** 1..3 for combo, 0/1/2 for stone/grass/water step, 1 for a critical 'hit'.
   * 'pickup': 0 chest, 1 petal, 2 potion, 3 wings, 4 star, 5 ward, 6 final ward. */
  variant: number
  /** Positive for damage/healing; XP awarded on an enemy 'die' event. */
  amount?: number
  /** Enemy ID, for hit/die/warn/enemyStrike. 'death' is player defeat. */
  enemy?: number
  /** Frozen world target for skills. */
  target?: Vector3
  /** Final strike footprint for 'enemyStrike'. */
  telegraph?: Telegraph
  /** 'toast', 'story', 'checkpoint', 'pickup', 'level', 'resonance'. */
  text?: string
}

export type Slot = 'blade'|'charm'
export interface Item {
  id: string
  slot: Slot
  name: string
  description: string
  attack: number
  defense: number
  hp: number
}
export interface SkillInfo {
  name: string
  description: string
  cost: number
  cooldown: number
}

export interface Objective {
  title: string
  text: string
  hint: string
  /** The nearest relevant goal. */
  target: Vector3 | null
  marker: string
}

export type GameState = 'playing'|'dead'|'victory'|'ending'
export interface SaveSummary {
  level: number
  checkpoint: string
  stones: number
  wings: boolean
  elapsed: number
  cleared: boolean
}

export interface Simulation {
  player: Player
  enemies: Enemy[]
  pickups: Pickup[]
  telegraphs: Telegraph[]
  /** Read after each tick. Next call to tick replaces these. */
  events: GameEvent[]
  objective: Objective
  state: GameState
  combat: boolean
  boss: Enemy | null
  lock: Enemy | null
  /** Game time (affected by hitstop) and cumulative play time. */
  time: number
  elapsed: number
  /** Seconds until hitstop ends; camera shake amplitude in metres. */
  hitstop: number
  shake: number
  /** Number of stones, 0..3. */
  stones: number
  wings: boolean
  cleared: boolean
  checkpoint: string
  tick(dt: number, input: Controls): void
  /** Save progress and last checkpoint, load if valid. */
  save(): boolean
  load(): boolean
  summary(): SaveSummary | null
  restart(): void
  roam(): boolean
  retry(): void
  equip(id: string): boolean
  usePotion(): boolean
}
