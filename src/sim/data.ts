import { Vector3 } from 'three'
import { ISLANDS, SPAWN } from '../level'
import type { EnemyKind, Item, Skill, SkillInfo } from './types'

export const SKILLS: Record<Skill,SkillInfo> = {
  q: {
    name: '星渡り', cost: 12, cooldown: 5,
    description: '一瞬で間合いを詰め、着地と同時に周囲を斬る。移動中は無敵。'
  },
  e: {
    name: '月の雫', cost: 24, cooldown: 16,
    description: '月光を広げて周囲の敵を退け、最大HPの28％を回復する。'
  },
  r: {
    name: '天星雨', cost: 36, cooldown: 22,
    description: '標的の頭上に星を降らせ、広い範囲に大ダメージを与える。'
  }
}

export const ITEMS: Record<string,Item> = {
  wake: {
    id:'wake', slot:'blade', name:'暁の細剣',
    description:'星を宿す騎士に代々受け継がれてきた銀の剣。', attack:10, defense:0, hp:0
  },
  oath: {
    id:'oath', slot:'charm', name:'誓いの紋章',
    description:'失われた鐘の音を覚えている、小さな星形の紋章。', attack:0, defense:0, hp:12
  },
  pearl: {
    id:'pearl', slot:'charm', name:'雲の真珠',
    description:'雲海の波間で千年を過ごした真珠。', attack:0, defense:4, hp:30
  },
  dawn: {
    id:'dawn', slot:'blade', name:'白環の煌刃',
    description:'参道を守る騎士が差し出した、黄金の光を帯びる剣。', attack:17, defense:0, hp:0
  },
  plume: {
    id:'plume', slot:'charm', name:'風切りの羽根',
    description:'宙を翔けた鳥の羽根。飛行時のスタミナ消費を半減する。', attack:4, defense:0, hp:10
  },
  petal: {
    id:'petal', slot:'charm', name:'不朽の花環',
    description:'聖樹の花びらを編んだ花環。月の雫の回復量が1.5倍になる。', attack:2, defense:7, hp:42
  },
  heart: {
    id:'heart', slot:'blade', name:'樹心の剣',
    description:'聖樹の芯を封じた守りの剣。', attack:20, defense:6, hp:25
  },
  tide: {
    id:'tide', slot:'charm', name:'潮騒の耳飾り',
    description:'澄んだ水音が魔力を満たす。通常攻撃のMP回復量が倍になる。', attack:6, defense:4, hp:22
  },
  mirror: {
    id:'mirror', slot:'blade', name:'水鏡の薄刃',
    description:'水面のように揺れる刃。受け流した一撃をより強く返す。', attack:22, defense:3, hp:10
  },
  polaris: {
    id:'polaris', slot:'blade', name:'星辰の聖剣',
    description:'星々の軌道を刻んだ剣。星渡りの威力が20％上がる。', attack:27, defense:2, hp:0
  },
  sundial: {
    id:'sundial', slot:'charm', name:'星読みの日時計',
    description:'星を読む者が遺した日時計。スキルの再使用時間を15％短縮する。', attack:8, defense:0, hp:0
  },
  veil: {
    id:'veil', slot:'charm', name:'静寂のヴェール',
    description:'鐘守が残した絹のヴェール。傷ついた者をやさしく包む。', attack:0, defense:12, hp:64
  },
  bell: {
    id:'bell', slot:'blade', name:'天穹の残響',
    description:'目覚めた鐘の音が宿る剣。耳を澄ますと、誰かの帰りを告げる声がする。', attack:32, defense:6, hp:32
  }
}

export const POTION_CD = 8
export const XP_TABLE = [100, 150, 200, 270, 345, 410, 485, 560, 640]
export const STAR_NAMES = ['', '', '花の響石', '水の響石', '星の響石']
export const STAR_ITEMS = ['', '', 'petal', 'tide', 'polaris']
export const MEMORY = [
  '', '',
  '「春が来るたび、この樹の下であの子の帰りを待った。」',
  '「あの子が雲の海に消えた日、鐘は三度鳴った。」',
  '「帰り道を見失ったら、あの子は何を頼りにするのだろう。」'
]
export const LETTERS = [
  '古びた手紙には、私の名が幼い字で綴られていた。',
  '「風をつかまえるには、まず両手を開くのよ。」',
  '「花が散っても、いつか同じ枝に春が来る。」',
  '「雨の日に耳を澄ますと、海の向こうの声が聴こえる。」',
  '「迷った夜は、いちばん小さな星を探して。」',
  '「おまえが帰る日、真っ先に気づくのは私でありたい。」'
]

export const sitePoint = (i:number, dx=0, dz=0, elevation=0) => {
  const p = ISLANDS[i]
  return new Vector3(p.x + dx, p.y + elevation, p.z + dz)
}

/** Entry points are clear of pillars and face an approach into the arena. */
export const CHECKPOINTS = [
  new Vector3(SPAWN.x, SPAWN.y, SPAWN.z),
  sitePoint(1,0,13), sitePoint(2,5,10), sitePoint(3,0,12),
  sitePoint(4,0,11), sitePoint(5,0,20)
]
export const SHRINES = [sitePoint(0), sitePoint(1), sitePoint(2,-2,-2), sitePoint(3,2,-3), sitePoint(4)]
export const TREASURES = [
  { pos:sitePoint(0,8.3,1.6), item:'pearl' },
  { pos:sitePoint(1,-10,-10), item:'plume' },
  { pos:sitePoint(2,-13,-4), item:'heart' },
  { pos:sitePoint(3,10,-9), item:'mirror' },
  { pos:sitePoint(4,-6,-10), item:'sundial' },
  { pos:sitePoint(5,15,11), item:'veil' }
]
export const PETALS = [sitePoint(2,7,6), sitePoint(2,-9,7), sitePoint(2,-1,-12)]
/** The river trial sweeps through a gap in the colonnade out across the water. */
export const HOOPS = [
  sitePoint(3,-7,8,6.6), sitePoint(3,6,2,9), sitePoint(3,21,-4,11.8),
  sitePoint(3,36,-12,17), sitePoint(3,47,-24,22), sitePoint(3,41,-40,18),
  sitePoint(3,24,-45,14), sitePoint(3,8,-38,19), sitePoint(3,0,-24,22),
  sitePoint(3,-3,-10,18)
]
/** Each point on the return route leads the eye to the next. The final
 *  descent ends directly over the open nave, well inside the arena. */
export const ROAD = [
  new Vector3(2,17,-95), new Vector3(-4,19,-110),
  new Vector3(0,23,-125), new Vector3(10,28,-139),
  new Vector3(14,26,-152), new Vector3(9,21,-165), new Vector3(0,16,-177)
]
export const STARS = [sitePoint(4,-6,4),sitePoint(4,0,-9),sitePoint(4,6,4)]
export const WARDS = [sitePoint(5,-12,8),sitePoint(5,12,8),sitePoint(5,0,-13)]
export const LESSON = sitePoint(0,0,-3.2)

/** Fixed IDs make partial encounters resumable. Defeated enemies never pay XP twice. */
export interface Spawn {
  id: number
  kind: EnemyKind
  island: number
  wave: number
  pos: Vector3
  level: number
}
type Placement = [kind: EnemyKind, dx: number, dz: number]
const wave = (island:number, n:number, level:number, ...layout: Placement[]): Spawn[] =>
  layout.map(([kind,x,z], i) => ({
    id: island * 100 + n * 10 + i + 1, kind, island, wave:n, pos:sitePoint(island,x,z), level
  }))

export const BATTLES: Spawn[][][] = [
  [],
  [
    wave(1,1,1,['warden',0,2]),
    wave(1,2,1,['warden',-4,-3],['watcher',5,-6]),
    wave(1,3,2,['herald',0,-6])
  ],
  [
    wave(2,1,2,['warden',1,4],['watcher',-6,0]),
    wave(2,2,2,['warden',-4,-3],['warden',3,-5]),
    wave(2,3,3,['herald',3,1],['watcher',-4,6])
  ],
  [
    wave(3,1,3,['watcher',-6,0],['watcher',6,0]),
    wave(3,2,3,['herald',-4,-5],['warden',5,4]),
    wave(3,3,4,['watcher',-6,3],['herald',6,-3])
  ],
  [
    wave(4,1,4,['warden',-4,-4],['warden',4,-4]),
    wave(4,2,4,['herald',0,3],['watcher',3,-7]),
    wave(4,3,5,['herald',-4,-3],['herald',4,-3])
  ],
  [wave(5,1,6,['boss',0,-6])]
]
export const SPAWNS = BATTLES.flat(2)
export const GUARDIANS = {
  warden: {name:'白環の衛士', radius:.64, height:1.4, hp:675, xp:48, speed:2.5},
  watcher:{name:'遠見の霊鳥', radius:.55, height:1.2, hp:490, xp:42, speed:3.15},
  herald: {name:'翼冠の使徒', radius:.83, height:1.85, hp:1190, xp:73, speed:2.96},
  boss:   {name:'忘却の鐘守 アストレア', radius:2.05, height:5.4, hp:13500, xp:430, speed:3.65}
} as const
