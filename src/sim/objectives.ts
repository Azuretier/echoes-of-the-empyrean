import { Vector3 } from 'three'
import { ISLANDS } from '../level'
import { BATTLES, HOOPS, ROAD, SHRINES, sitePoint } from './data'
import { distance } from './geometry'
import { count, has } from './journey'
import type { Game } from './index'
import type { Objective, Pickup } from './types'

const CENTERS = ISLANDS.map((_,i) => sitePoint(i))
const BRIDGE = new Vector3(0,0,-16.4)
const GATE = new Vector3(0,0,-27)
const FLIGHT = 'F 飛行　Space 上昇　X 下降　F で翼を閉じる'
const GUIDE = 'WASD 移動　マウス 視点　Shift 長押しで疾走'
const SKY = 'F で飛び立つ　翼を閉じて Space 長押しで滑空'
const CHAPTERS = ['暁の呼び声','翼を取り戻す','花の記憶','水の記憶','星の記憶','最後の鐘守']

function closest(game:Game, kind:Pickup['kind']) {
  let best:Pickup|undefined, shortest=Infinity
  for (const item of game.pickups) {
    if (item.kind !== kind) continue
    const d = distance(item.pos,game.player.pos)
    if (d < shortest) {best=item; shortest=d}
  }
  return best
}

function battleHint(game:Game) {
  const p = game.player
  if (p.flying) return 'F で翼を閉じ、地上の守護者に接近する'
  if (p.gliding) return 'Space を離して地上へ'
  if (p.hp < p.maxHp*.55) {
    if (p.potions > 0 && !p.potionCooldown) return 'G 星露を飲む　HPを回復'
    if (!p.cooldown.e && p.mp >= 24) return 'E 月の雫　周囲を攻撃し、HPを回復'
  }
  if (p.perfect > 0) return '反撃の好機　与えるダメージが上昇中'
  if (game.enemies.some(foe=>foe.hp && foe.barrier>0)) return '連撃の最後とスキルで紫の結界を砕く'
  if (game.boss && game.telegraphs[0]?.attack==='wave') return '衝撃波をジャンプで越えるか、輪の内側へ'
  if (!game.wings && !game.journey.defeated.size) {
    const tutorial = [
      '左クリック長押し 連撃　Tab ロックオン',
      '赤い予兆が満ちる直前に Shift で回避',
      '右クリックで防御　直前に構えると反撃',
      'Q 星渡り　E 月の雫　R 天星雨'
    ]
    return tutorial[Math.floor((game.time-game.waveStart)/4.8)%tutorial.length]
  }
  if (p.mp < 20) return '通常攻撃を当てるとMPが回復する'
  const tips = [
    'Q 星渡り　E 回復と衝撃波　R 天星雨',
    '赤い予兆が満ちる直前に Shift で回避',
    '右クリックで防御　直前に構えると反撃',
    'Tab ロックオン　左クリック長押しで連撃'
  ]
  return tips[Math.floor((game.time-game.waveStart)/6)%tips.length]
}

export function guide(game:Game): Objective {
  const p = game.player, j = game.journey
  const i = game.arena
  const plan = (title:string,text:string,hint:string,target:Vector3|null,marker:string) => ({title,text,hint,target,marker})
  if (p.hp <= 0 || game.state !== 'playing') return plan('','','',null,'')
  if (game.cleared) {
    const treasure = closest(game,'treasure')
    return treasure
      ? plan('鐘の余韻','残された宝を探す　' + count(j.chests) + '/6',p.flying ? FLIGHT : 'I 装備を確認　F 飛行',treasure.pos,'宝物')
      : plan('鐘の余韻','目覚めた空を自由に巡る',p.flying ? FLIGHT : 'F 飛行　空中で Space 長押しで滑空',null,'')
  }
  const seal = game.seal
  if (seal && seal.charge !== undefined) {
    const boss = !!game.boss
    const n = boss ? Math.round(3-(game.boss?.barrier || 0)*3) : j.stars
    const title = boss ? '鐘守の結界' : '星図をたどる'
    const progress = seal.charge>0 ? '共鳴　'+Math.floor(seal.charge*10)*10+'％' : ''
    const text = (boss ? '結界を解く　' : '星印を灯す　') + n + ' / 3'
    const hint = p.flying ? 'F で翼を閉じ、光る星印の上に着地' :
      progress || (boss ? '光る星印の上に立ち、鐘守の力を鎮める' : '足元の光が満ちるまで星印の上に立つ')
    return plan(title,text,hint,seal.pos,'星印')
  }
  const foe = game.lock || game.nearest(Infinity,p.yaw)
  if (foe) {
    const title = CHAPTERS[i]
    const text = i===5 ? (foe.stage===1 ? 'アストレアを解放する' : '最後の封印を打ち破る') :
      '守護者を倒す　' + foe.wave + ' / ' + BATTLES[i].length
    return plan(title,text,battleHint(game),foe.pos,foe.name)
  }
  if (!game.wings) {
    if (i===1) return plan(CHAPTERS[1],'参道の守護者を倒す','Tab ロックオン　左クリック長押しで連撃',CENTERS[1],'参道の中央')
    if (p.pos.z > 1.4) {
      return plan(CHAPTERS[0],'石橋を渡って白環の参道へ',GUIDE,BRIDGE,'石橋の先')
    }
    if (p.pos.z > -14.5) {
      return plan(CHAPTERS[0],'崩れた石橋を跳び越える','走りながら Space でジャンプ　長押しで滑空',BRIDGE,'対岸')
    }
    return plan(CHAPTERS[1],'白環の参道に入る','Tab ロックオン　左クリック長押しで連撃',GATE,'白環の参道')
  }
  if ((i===3 || (j.rings && distance(p.pos,ISLANDS[3])<76)) && j.rings < HOOPS.length) {
    return plan(CHAPTERS[3],'風の輪を順にくぐる　' + j.rings + ' / ' + HOOPS.length,
      p.flying ? '進むと輪の高さに近づく　Space 上昇　X 下降' : 'F で飛行　光る輪に向かって進む',HOOPS[j.rings],'風の輪')
  }
  if (i>=2 && i<=4 && !has(j.stones,i)) {
    const atHeight = p.pos.y > ISLANDS[i].y+2.5 || p.flying
    if (j.won(i)) {
      return plan(CHAPTERS[i],'響石に近づき、記憶を呼び覚ます',atHeight ? 'X で降下　F で翼を閉じる' : '光の中に進むと響石を獲得',SHRINES[i],'響石')
    }
    const petals = count(j.petals)
    if (i===2 && petals < 3 && (j.nextGroup(i)?.[0].wave ?? 4) > petals) {
      const next = closest(game,'shard')
      return plan(CHAPTERS[2],'聖樹の花片を集める　' + petals + '/3',atHeight ? 'X で降下　F で翼を閉じる' : '光る花片に近づくと守護者が目覚める',next?.pos ?? CENTERS[2],'聖樹の花片')
    }
    const wave = j.nextGroup(i)?.[0].wave ?? 1
    return plan(CHAPTERS[i],'守護者を倒す　' + wave + ' / ' + BATTLES[i].length,atHeight ? 'F で翼を閉じて、島に降り立つ' : '守護者の出現に備える',CENTERS[i],'広場の中央')
  }
  if (game.stones===3) {
    if (j.road<ROAD.length) {
      return plan('星の帰り道','光の輪をくぐる　' + j.road + ' / ' + ROAD.length,
        p.flying ? '光の輪をたどって鐘楼の封印を解く' : 'F で飛行　空に連なる光の輪をたどる',ROAD[j.road],'光の輪')
    }
    const bossHint = p.flying || i===5 ? '鐘楼の中央に降り立つ　X 下降　F 着地' : 'I 装備を確認　F 飛行'
    return plan('天穹の鐘','天穹の鐘楼へ向かう',bossHint,CENTERS[5],'天穹の鐘楼')
  }
  const next = game.destination
  const target = next===3 && j.rings<HOOPS.length ? HOOPS[j.rings] : CENTERS[next]
  const above = target===CENTERS[next] && distance(p.pos, target)<ISLANDS[next].r-2
  const hint = p.flying ? (above ? 'F で翼を閉じて島に降り立つ　X で降下' : FLIGHT) : p.gliding ? 'Space 長押しで滑空　F で飛行に戻る' :
    i===1 && !game.stones ? 'F 飛行　I 装備を確認　島はどこからでも巡れる' : SKY
  return plan('三つの響石','浮遊島の響石を集める　' + game.stones + ' / 3',hint,target,next===3 && j.rings<HOOPS.length ? '風の輪' : ISLANDS[next].name)
}
