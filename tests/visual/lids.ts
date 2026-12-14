/**
 * Inspect actual morph deltas at the two opposing ocular margins.
 * Times are normalised eyelid closure amounts, not seconds or render times.
 * npx tsx tests/visual/lids.ts    (head model uses millimetres)
 * --previous omits blinkEyes for the original linear superposition.
 */
import {ocular} from '../../src/hero/features.ts'
import {cranium} from '../../src/hero/anatomy.ts'
import type {BufferGeometry} from 'three'
import assert from 'node:assert/strict'
const precise = (n:number)=>+n.toFixed(7)
function inspect(geo:BufferGeometry, name:string) {
 const pos=geo.attributes.position.array
 const morph=geo.morphAttributes.position!
 const delta=(n:number)=>morph[n].array
 const blink=delta(0),jaw=delta(1),eyes=delta(2),nose=delta(3)
 const corr=process.argv.includes('--previous')?undefined:morph.find(a=>a.name==='blinkEyes')?.array
 if(!process.argv.includes('--previous'))assert(corr)
 // Skin uses welded corners, so find the vertex pair by base x and
 // equality of the positions in the pure blink target. The corner
 // vertices themselves are single points shared by the two eyelids.
 const sites=new Map<string,number[]>()
 for(let n=0;n<pos.length;n+=3){
  if(name==='eye'&&![0,14].includes(Math.floor(n/(3*41))%15))continue
  if(pos[n+2]<58||Math.abs(pos[n])<16.99||Math.abs(pos[n])>47.26||Math.abs(pos[n+1])>7)continue
  const mark=[0,1,2].map(i=>Math.round((pos[n+i]+blink[n+i])*1e3)).join('/')
  if(!sites.has(mark))sites.set(mark,[])
  sites.get(mark)!.push(n)
 }
 const pairs=[...sites.values()].map(set=>{
  set.sort((a,b)=>pos[a+1]-pos[b+1])
  return [set[0],set[set.length-1]]
 }).filter(([lo,hi])=>pos[hi+1]-pos[lo+1]>.01)
 assert.equal(pairs.length,78)
 function evaluate(size:number,shut:number,j:number,n:number) {
  let maximum=-Infinity,minimum=Infinity,gap=0
  for(const [lo,hi] of pairs){
   function point(k:number) {
    return pos[k]+blink[k]*shut+jaw[k]*j+eyes[k]*size+nose[k]*n+(corr?.[k]??0)*size*shut
   }
   const h=point(hi+1)-point(lo+1)
   maximum=Math.max(maximum,h)
   minimum=Math.min(minimum,h)
   gap=Math.max(gap,Math.hypot(h,point(hi)-point(lo),point(hi+2)-point(lo+2)))
  }
  return {maximum:precise(maximum),minimum:precise(minimum),gap:precise(gap)}
 }
 const selected=[-1,-.1,0,.35,1].map(size=>({size,open:evaluate(size,0,0,0),mid:evaluate(size,.5,0,0),closed:evaluate(size,1,0,0)}))
 let worst=0,min=-0,max=0,count=0
 for(let s=-100;s<=100;s++)for(const j of [-1,1])for(const n of [-1,1]){
  const v=evaluate(s/100,1,j,n)
  worst=Math.max(worst,v.gap)
  min=Math.min(min,v.minimum)
  max=Math.max(max,v.maximum)
  count+=pairs.length
 }
 if(corr){
  assert(worst<.006)
  assert(selected.every(r=>r.open.minimum>0&&r.mid.minimum>0&&r.closed.gap<.00001))
  for(const v of morph)assert(v.array.every(Number.isFinite))
  for(const v of geo.morphAttributes.normal??[])assert(v.array.every(Number.isFinite))
 }
 const result={name,sites:pairs.length,cornerCombinations:count,hasCorrection:!!corr,selected,extremes:{min,max,worst}}
 geo.dispose()
 return result
}
const result=[inspect(ocular(),'eye'),inspect(cranium(),'skin'),inspect(cranium(true),'skin-low')]
console.log(JSON.stringify(result,null,1))
