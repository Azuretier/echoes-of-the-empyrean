import {ISLANDS} from '../level'
import type {Game} from '../sim'
import {ITEMS,HOOPS,ROAD,LETTERS,MEMORY,TREASURES} from '../sim/data'
import {count,has} from '../sim/journey'
import {action,act,circle,icon,key,rule,top} from './art'
import './chart.css'

type Point={x:number,z:number}
const x=(p:Point)=>390+p.x*2.38
const y=(p:Point)=>618+p.z*2.38
const xy=(p:Point)=>x(p).toFixed(1)+','+y(p).toFixed(1)
const roman=['I','II','III','IV','V','VI']
const scenery=[
  '夜が明けるたび、白い回廊に小さな花が咲く。壊れた石橋の先には、空へと続く古い参道がある。',
  'かつて星騎士が翼を授かった場所。白環の衛士と翼冠の使徒は、今も主の帰りを待っている。',
  'いつまでも春のままの島。聖樹から舞い落ちた三枚の花片が、あの日の記憶を宿している。',
  '滝から生まれた風が、十の輪をつなぎながら空へ昇る。風を一巡りして水の庭へ帰ろう。',
  '夜空から星がこぼれ落ちたという古い天文台。三つの星印の上で光が満ちるのを待つ。',
  '時を告げなくなった天空の鐘。三つの響石がそろうと、雲海に帰り道を照らす光の輪が浮かぶ。'
]
// Individual engraved silhouettes. The inhabited ledges, hoops, chest
// locations and player bearing share one projection in metres.
const engraving=[
  'M-27 9H27M-22 16H22M-14 9A14 14 0 0 1 14 9M0 -24V-12M-22 -14L-15 -7M22 -14L15 -7M-28 0L-23 1M28 0L23 1',
  'M-23 23V-11L-19 -20L-15 -11V23M23 23V-11L19 -20L15 -11V23M-15 8Q-14 -8 0 -18Q14 -8 15 8M-15 8H-22M15 8H22M-29 23H29M-4 -22L0 -29L4 -22L0 -17Z',
  'M-13 22Q0 7 -5 -5M13 22Q1 7 6 -8M-2 9L-14 0M2 7L13 -1M-5 0C-19 11 -34 1 -24 -10Q-24 -18 -13 -17Q-5 -30 5 -22Q17 -26 19 -13C34 -9 31 5 16 6L6 3M-21 22H21',
  'M-28 -19H-9V-12Q-8 1 -14 13M28 -19H9V-11Q8 1 14 13M-3 -18V-5Q-2 0 -5 9M3 -18V-8Q3 1 5 6M-28 16Q-22 10 -14 16T0 16T14 16T28 16M-19 24Q-14 20 -7 23T5 23T19 23',
  'M-18 23H18M-11 23L-6 6H6L11 23M-17 7L-17 -9Q-14 -19 0 -23Q14 -19 17 -9L17 7ZM0 -23V-29M-19 -9H19M0 -7V6M-9 -7V6M9 -7V6M-26 6H26',
  'M-22 13C-9 4 -20 -15 -3 -18V-22Q0 -29 3 -22V-18C20 -15 9 4 22 13L22 17H-22ZM-5 17Q0 29 5 17M-17 10H17M-24 -2Q-29 -10 -20 -19M24 -2Q29 -10 20 -19'
]
const paths=[[0,1],[1,2],[1,3],[1,4],[2,4],[3,4],[2,3],[4,5],[3,5]]
function disc(){
 const lines=Array.from({length:144},(_,i)=>`<path d="M0 -350v${i%12?i%3?4:9:16}" transform="rotate(${i*2.5})"/>`).join('')
 let seed=2817
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const stars=Array.from({length:320},()=>`<circle cx="${(rnd()*765).toFixed(1)}" cy="${(rnd()*790).toFixed(1)}" r="${(.35+Math.pow(rnd(),3)*1.62).toFixed(1)}" opacity="${(.11+.41*rnd()).toFixed(2)}"/>`).join('')
 return `<g fill="#faf5ca">${stars}</g><g transform="translate(390,400)" fill="none" stroke="#ebd6a1" opacity=".44">
 ${[356,351,327,325,231,154,79].map(r=>`<circle r="${r}" stroke-width="${r<300?.53:.85}"/>`).join('')}
 ${lines}<path d="M-336 0H336M0 336V-336M-234 -234L234 234M234 -234L-234 234" stroke-width=".65" opacity=".53"/>
 <ellipse rx="176" ry="335" transform="rotate(-28)" stroke-width=".93"/><ellipse rx="183" ry="335" transform="rotate(54)" stroke-width=".55"/>
 </g><g font-size="18" fill="#f6e0ae" text-anchor="middle" font-family="Orbis,serif"><text x="390" y="29">N</text><text x="390" y="785">S</text><text x="765" y="406">E</text><text x="15" y="406">W</text></g>`
}
const discArt=disc()
const ids=['dawn','gate','bloom','falls','spire','bell']
function detail(g:Game,i:number){
 const j=g.journey
 return [
  '六つの島をめぐる旅の始まり',
  j.wings?'飛行を習得':'翼を取り戻す',
  has(j.stones,2)?'花の響石を獲得':'聖樹の花片　'+count(j.petals)+' / 3',
  has(j.stones,3)?'水の響石を獲得':'風の輪　'+j.rings+' / '+HOOPS.length,
  has(j.stones,4)?'星の響石を獲得':'星印　'+j.stars+' / 3',
  g.cleared?'天空の鐘が目覚めた':g.stones===3?'光の輪　'+j.road+' / '+ROAD.length:'封印を解く響石　'+g.stones+' / 3'
 ][i]
}

function heavens(g:Game,selected:number,bearing:number,pin:number){
 const j=g.journey
 const stage=ISLANDS.map((p,i)=>{
  const r=p.r*2.38
  const sel=i===selected
  const finished=i===0||i===1&&g.wings||has(j.stones,i)||i===5&&g.cleared
  const tint=sel?'#fff1bc':finished?'#8aeaff':'#c2b795'
  const s=i===5?1.33:i===0?.72:.91
  return `<g class="mapNode" role="button" data-cmd="isle:${i}" aria-label="${p.name}" aria-pressed="${sel}" transform="translate(${xy(p)})">
   <g stroke="${tint}">
    <circle r="${r+6}" stroke-dasharray="1 5" fill="none" stroke-width="1.9"/>
    ${sel?`<circle class="pulseCircle" r="${r+14}" stroke-width="1.2" fill="none"/>`:''}
    <circle r="${r}" stroke-width="${sel?2:1}" fill="${sel?'url(#chooseIsland)':finished?'#0c364f':'#0b1d32'}"/>
    <circle r="${r-5}" stroke-opacity=".54" fill="none"/>
    <path d="${engraving[i]}" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" fill="none" transform="scale(${s})"/>
   </g>
   <text x="${(i===2||i===4?-1:1)*(r+17)}" y="7" fill="${tint}" text-anchor="${i===2||i===4?'end':'start'}">${p.name}</text>
  </g>`
 }).join('')
 const routes=paths.map(([a,b])=>`<path d="M${xy(ISLANDS[a])}L${xy(ISLANDS[b])}" stroke-width="1.7" opacity="${a===0||g.wings?.78:.25}"/>`).join('')
 const hoops=g.wings&&!g.cleared?[...HOOPS.slice(j.rings),...(g.stones===3?ROAD.slice(j.road):[])]:[]
 const treasure=TREASURES.map((v,i)=>!has(j.chests,i)?`<path transform="translate(${xy(v.pos)})" d="M0 -6L7 0L0 6L-7 0Z" fill="#ffd17b" stroke="#5e3d2f" stroke-width="1.5"/>`:'').join('')
 const p=g.player.pos
 const line=pin>=0?`<path d="M${xy(p)}L${xy(ISLANDS[pin])}" stroke="#84f3ff" opacity=".92" stroke-width="2.3" stroke-dasharray="7 7"/>`:''
 const player=`<g transform="translate(${xy(p)}) rotate(${180-bearing*180/Math.PI})">
  <circle r="13" fill="#0e4a72" stroke="#e4ffff" stroke-width="1.35"/>
  <path d="M0 -43L13 -14H-13Z" fill="#72e6ff" opacity=".33"/>
  <path d="M0 -18L9 9L0 5L-9 9Z" fill="#9af8ff" stroke="#fff" stroke-width="2"/>
 </g>`
 return `<svg class="chartPaper" viewBox="0 0 780 800" xmlns="http://www.w3.org/2000/svg">
 <defs><radialGradient id="chooseIsland"><stop stop-color="#846c4b"/><stop offset="1" stop-color="#312c2a"/></radialGradient></defs>
 ${discArt}<g stroke="#caa871" stroke-dasharray="5 5">${routes}</g>${stage}
 <g pointer-events="none" fill="none" stroke="#71e7ff" stroke-width="1.6">${hoops.map(h=>`<circle cx="${x(h)}" cy="${y(h)}" r="5"/>`).join('')}</g>
 <g pointer-events="none">${treasure}${line}${player}</g>
 </svg>`
}

export function chart(g:Game,selected:number,yaw:number,pin:number){
 const j=g.journey,i=selected,site=ISLANDS[i]
 const d=Math.round(Math.hypot(g.player.pos.x-site.x,g.player.pos.z-site.z))
 const read=has(j.chests,i)
 const stone=has(j.stones,i)
 const note=read?LETTERS[i]:'まだ開かれていない宝箱がある。'
 const locked=i>=2&&!g.wings
 const jump=act('isle:'+(i+5)%6,'前の島',icon('left'))+act('isle:'+(i+1)%6,'次の島',icon('right'))
 return `<section class="shade atlas" role="dialog" aria-modal="true" aria-label="星図と記憶">
  <div class="chapter">${icon('sigil')}${top('Celestial Atlas','星図と記憶')}</div>
  ${circle('back','戻る','close')}
  <div class="mapDial">${heavens(g,i,yaw,pin)}</div>
  <aside class="mapLog">
   <header>${top('Isle '+roman[i]+'　/　'+ids[i],site.name)}<nav>${jump}</nav></header>
   <p class="elevation">標高 ${site.y} m　・　ここから ${d} m</p>
   ${rule('star')}
   <p class="mapIntro">${scenery[i]}</p>
   <h3>${icon('jewel')}${detail(g,i)}</h3>
   ${stone?`<p class="recollection">${MEMORY[i]}</p>`:''}
   <h3>${icon('bag')}${read?ITEMS[TREASURES[i].item].name+'　・　手紙':'宝箱と手紙'}</h3>
   <p class="recollection">${note}</p>
   <footer>${locked?'<p class="sealText">参道で翼を取り戻すと、島の方角を記せます。</p>':action('bearing',pin===i?'目印を外す':'この島に目印を置く')}
    <p class="legend">${icon('star')}響石　${g.stones} / 3　　${icon('bag')}手紙　${count(j.chests)} / 6</p>
   </footer>
  </aside>
  <div class="mapLegend"><i></i>現在地と視点　<b></b>宝箱</div>
  <div class="mapKeys">${key('isle:'+(i+5)%6,'前の島','←')}${key('isle:'+(i+1)%6,'次の島','→')}${key('back','戻る','Esc')}</div>
 </section>`
}
