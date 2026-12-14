import {initialLook,type Look} from './hero/types'
import type {DrawPrefs} from './render'

export type Prefs=DrawPrefs & {
  master:number; sound:number; muted:boolean; sensitivity:number; autoLock:boolean;
}
export const defaults:Prefs={
  quality:'high',dynamic:true,shake:true,master:.75,sound:.85,muted:false,sensitivity:1,autoLock:true
}
export const templates:Look[]=[
  {...initialLook},
  {hairStyle:1,hair:'#212039',eyes:'#a7702a',skin:'#f1b694',cloth:'#6a1537',jaw:.29,eyeSize:.35,nose:-.37},
  {hairStyle:2,hair:'#d6a170',eyes:'#35806e',skin:'#c58765',cloth:'#0d5555',jaw:-.37,eyeSize:-.1,nose:.43}
]
const ns='echoes.empyrean.'
function select<T extends object>(data:Partial<T>,base:T):T{
  const current={...base}
  for(const k in current){
      const v=data[k]
      if(typeof current[k]!==typeof v)continue
      if(typeof v==='string'&&!(k==='quality'?['high','medium','low'].includes(v):/^#[0-9a-fA-F]{6}$/.test(v)))continue
      if(typeof v==='number'&&!(Number.isFinite(v)&&(
          k==='hairStyle'?Number.isInteger(v)&&v>=0&&v<=2:
          k==='sensitivity'?v>=.25&&v<=2.5:
          ['jaw','eyeSize','nose'].includes(k)?Math.abs(v)<=1:v>=0&&v<=1)))continue
      current[k]=v as T[typeof k]
  }
  return current
}
function read<T extends object>(id:string,base:T):T{
  try{return select(JSON.parse(localStorage.getItem(ns+id)||'{}'),base)}
  catch{return {...base}}
}
export function parseLook(raw:unknown):Look|null{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
  const input=raw as Partial<Look>
  const valid=select(input,initialLook)
  return (Object.keys(valid) as (keyof Look)[]).every(k=>valid[k]===input[k])?valid:null
}
export const LOOK_KEY=ns+'appearance.v1'
export function loadLook(){return read<Look>('appearance.v1',initialLook)}
export function loadPrefs(software=false){
  return read<Prefs>('settings.v1',{...defaults,quality:software?'low':'high'})
}
function persist(id:string,p:unknown){
  try{localStorage.setItem(ns+id,JSON.stringify(p));return true}catch{return false}
}
export const storeLook=(l:Look)=>persist('appearance.v1',l)
export const storePrefs=(p:Prefs)=>persist('settings.v1',p)

