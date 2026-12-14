import {test} from 'node:test'
import {deepStrictEqual,equal,ok} from 'node:assert/strict'
import {packRecord,parseRecord,writeRecord,byteLimit} from '../../src/archive'
import {Journey,SAVE_KEY} from '../../src/sim/journey'
import {LOOK_KEY,loadLook,templates} from '../../src/profile'
import {time} from '../../src/ui/art'
import {SPAWNS,HOOPS,ROAD} from '../../src/sim/data'

const memory=new Map<string,string>()
let blocked=''
const storage={
  getItem:(k:string)=>memory.get(k)??null,
  setItem:(k:string,v:string)=>{if(k===blocked)throw new Error('storage failure');memory.set(k,v)},
  removeItem:(k:string)=>memory.delete(k)
}
Object.assign(globalThis,{localStorage:storage})
function finish(){
  const journey=new Journey()
  Object.assign(journey,{
    elapsed:7866.7438,checkpoint:5,stars:3,stones:28,rings:HOOPS.length,road:ROAD.length,
    chests:63,petals:7,potions:8,defeated:new Set(SPAWNS.map(e=>e.id))
  })
  journey.equipped.blade='bell'
  return {journey,look:{...templates[2],eyeSize:1,nose:-1}}
}
test('Portable record retains all three looks and start inventory',()=>{
 for(const look of templates) {
   const journey=new Journey()
   const data=packRecord({journey,look},1)
   const copy=parseRecord(data)
   ok(copy)
   deepStrictEqual(copy.look,look)
   deepStrictEqual(copy.journey.snapshot(),journey.snapshot(1))
   equal(journey.potions,3)
 }
})
test('Complete save round trip, hour clock and earned gear',()=>{
  const source=finish()
  const copy=parseRecord(packRecord(source))
  ok(copy)
  deepStrictEqual(source.journey.snapshot(),copy.journey.snapshot())
  equal(time(copy.journey.elapsed),'2:11:06')
  ok(writeRecord(copy))
  equal(Journey.load()?.cleared,true)
  equal(Journey.load()?.equipped.blade,'bell')
  deepStrictEqual(loadLook(),source.look)
  equal(time(43),'00:43')
})
test('Malformed or oversized file, missing settings and impossible values are rejected',()=>{
 const txt=packRecord(finish())
 const wrong=[
   (d:any)=>{d.format='other'}, (d:any)=>{d.look.skin='#1'},
   (d:any)=>{delete d.look.hairStyle}, (d:any)=>{d.look.eyeSize=-1.01},
   (d:any)=>{d.look.nose='0'},(d:any)=>{d.look.hairStyle=1.2},
   (d:any)=>{d.look.eyes='<h1>'}, (d:any)=>{d.journey.road=-1},
   (d:any)=>{d.journey.checkpoint=9},(d:any)=>{d.journey.defeated=[1,1]},
   (d:any)=>{d.journey.equipped.blade='unknown'}, (d:any)=>{d.journey.stones=0},
   (d:any)=>{d.journey.seconds='15'}
 ]
 const before=[...memory]
 for(const mutate of wrong){
   const d=JSON.parse(txt)
   mutate(d)
   equal(parseRecord(JSON.stringify(d)),null)
 }
 for(const s of [txt.padEnd(byteLimit+1),'','null','{','{}',txt.substring(0,120)])equal(parseRecord(s),null)
 deepStrictEqual([...memory],before)
})
test('Failed import keeps both original save and appearance',()=>{
 const entry={journey:new Journey(),look:templates[1]}
 const before=[...memory]
 for(const key of [LOOK_KEY,SAVE_KEY]){
   blocked=key
   equal(writeRecord(entry),false)
   deepStrictEqual([...memory],before)
 }
 memory.clear()
 blocked=SAVE_KEY
 equal(writeRecord(entry),false)
 equal(memory.size,0)
 blocked=''
})
test('Import explicitly accepts only known appearance keys',()=>{
 const d=JSON.parse(packRecord(finish()))
 d.look.extra='unwanted'
 d.journey.extra='unwanted'
 const copy=parseRecord(JSON.stringify(d))
 ok(copy)
 equal('extra' in copy.look,false)
 equal('extra' in copy.journey,false)
})

