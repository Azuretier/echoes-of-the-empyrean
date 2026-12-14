// Coordinates in metres, +Y up. The arrival camera looks north (toward -Z).
export const ISLANDS = [
  {id:'dawn',name:'曙の露台',x:0,y:0,z:6,r:14},
  {id:'gate',name:'白環の参道',x:0,y:0,z:-38,r:20},
  {id:'bloom',name:'花冠の聖樹',x:-56,y:9,z:-67,r:19},
  {id:'falls',name:'碧流の庭',x:54,y:-4,z:-79,r:20},
  {id:'spire',name:'天文の楼',x:-29,y:19,z:-119,r:16},
  {id:'bell',name:'天穹の鐘楼',x:0,y:11,z:-186,r:29}
] as const
export const SPAWN = {x:0,y:0,z:11,yaw:Math.PI}
export const BRIDGES = [
  {x:0,y:0,z:-8.5,w:7,d:7},   // extends from -5 to -12
  {x:0,y:0,z:-17.6,w:7,d:6}   // extends from -14.6 to -20.6
]
export type Obstacle = {x:number,y:number,z:number,r:number,h:number}
export type Quality = 'high'|'medium'|'low'
