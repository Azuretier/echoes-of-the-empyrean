import { ISLANDS } from '../level'
import { BATTLES, GUARDIANS, HOOPS, ITEMS, PETALS, ROAD, SPAWNS, STARS, STAR_ITEMS, TREASURES, XP_TABLE } from './data'
import type { SaveSummary, Slot } from './types'

/** Only durable discoveries are saved. Combat state is rebuilt from defeated
 *  IDs on each arrival, so resuming a boss attempt cannot strand the player
 *  in a telegraph and defeating the same enemy twice cannot duplicate loot. */
export const SAVE_KEY = 'echoes.empyrean.journey.v1'
const AVAILABLE = new Set(SPAWNS.map(v => v.id))
const isNumber = (v:unknown, low:number, high:number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high
const isInt = (v:unknown, low:number, high:number): v is number =>
  isNumber(v,low,high) && Number.isInteger(v)

export const has = (flags:number, index:number) => (flags & (1 << index)) !== 0
export const count = (flags:number) => {
  let n = 0
  for (; flags; flags &= flags - 1) n++
  return n
}

export class Journey {
  checkpoint = 0
  elapsed = 0
  defeats = 0
  defeated = new Set<number>()
  chests = 0
  petals = 0
  rings = 0
  road = 0
  stars = 0
  /** Bits 2,3,4 are the respective island IDs. */
  stones = 0
  potions = 3
  equipped: Record<Slot,string> = {blade:'wake',charm:'oath'}

  get wings() {return this.won(1)}
  get cleared() {return this.won(5)}
  won(index:number) {
    return index > 0 && BATTLES[index].every(group => group.every(spawn => this.defeated.has(spawn.id)))
  }
  nextGroup(index:number) {
    return BATTLES[index].find(group => group.some(spawn => !this.defeated.has(spawn.id)))
  }
  /** Experience and inventory are derived, never independently deserialized. */
  growth() {
    let xp = 75 * count(this.stones)
    for (const spawn of SPAWNS) if (this.defeated.has(spawn.id)) xp += GUARDIANS[spawn.kind].xp
    let level = 1
    while (level < XP_TABLE.length && xp >= XP_TABLE[level-1]) {
      xp -= XP_TABLE[level-1]
      level++
    }
    return {level, xp, nextXp:XP_TABLE[level-1]}
  }
  inventory() {
    const bag = ['wake','oath']
    if (this.wings) bag.push('dawn')
    for (let i=2;i<=4;i++) if (has(this.stones,i)) bag.push(STAR_ITEMS[i])
    for (let i=0;i<TREASURES.length;i++) if (has(this.chests,i)) bag.push(TREASURES[i].item)
    if (this.cleared) bag.push('bell')
    return bag
  }
  summary(): SaveSummary {
    return {
      level:this.growth().level, checkpoint:ISLANDS[this.checkpoint].name,
      stones:count(this.stones), wings:this.wings, elapsed:this.elapsed, cleared:this.cleared
    }
  }

  snapshot(potions=this.potions) {
    return {
        version: 1,
        seconds: Math.round(this.elapsed * 1000)/1000,
        checkpoint: this.checkpoint,
        defeats: this.defeats,
        defeated: [...this.defeated],
        chests:this.chests, petals:this.petals, rings:this.rings, stars:this.stars, road:this.road,
        stones:this.stones, potions, equipped:{...this.equipped}
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.snapshot()))
      return true
    } catch {
      // Disabled storage, private browsing quota, or an opaque origin.
      return false
    }
  }

  static load(): Journey | null {
    try {
      return Journey.parse(localStorage.getItem(SAVE_KEY))
    } catch {
      return null
    }
  }

  static parse(data:string|null): Journey | null {
    try {
      if (!data || data.length > 4096) return null
      const raw = JSON.parse(data)
      if (!raw || raw.version !== 1 ||
          !isNumber(raw.seconds,0,1e9) || !isInt(raw.checkpoint,0,ISLANDS.length-1) ||
          !isInt(raw.defeats,0,1e7) || !isInt(raw.potions,0,9) ||
          !isInt(raw.chests,0,(1<<TREASURES.length)-1) ||
          !isInt(raw.petals,0,(1<<PETALS.length)-1) ||
          !isInt(raw.rings,0,HOOPS.length) ||
          !isInt(raw.stars,0,STARS.length) || !isInt(raw.road,0,ROAD.length) ||
          !isInt(raw.stones,0,28) || raw.stones & 3 ||
          !Array.isArray(raw.defeated) || raw.defeated.length > AVAILABLE.size ||
          !raw.defeated.every((id:unknown) => typeof id === 'number' && AVAILABLE.has(id))) return null
      const j = new Journey()
      j.checkpoint = raw.checkpoint
      j.elapsed = raw.seconds
      j.defeats = raw.defeats
      j.defeated = new Set(raw.defeated)
      j.chests = raw.chests
      j.petals = raw.petals
      j.rings = raw.rings
      j.road = raw.road
      j.stars = raw.stars
      j.stones = raw.stones
      j.potions = raw.potions
      if (!j.wings && (j.checkpoint > 1 || j.stones || j.petals || j.rings || j.stars)) return null
      if ((j.road && count(j.stones)!==3) || (j.cleared && j.road!==ROAD.length)) return null
      for (let i=2;i<=4;i++) if (has(j.stones,i) && !j.won(i)) return null
      for (const slot of ['blade','charm'] as const) {
        const id = raw.equipped?.[slot]
        if (j.inventory().includes(id) && ITEMS[id].slot === slot) j.equipped[slot] = id
      }
      return j
    } catch {
      return null
    }
  }
}
