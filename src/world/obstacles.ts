import { ISLANDS, type Obstacle } from '../level'

// Local coordinates of the built spaces. The renderer and simulation share
// these footprints, including the shallow pools that trigger ripples.
type Pillar = [x:number,z:number,radius:number,height:number,shape:0|1|2|3]
type Arch = [first:number,last:number,rise:number,flags?:number]
type Grove = [x:number,z:number,radius:number]
type Seat = {
  pillars: Pillar[]; arches: Arch[]
  trees: Grove[]; beds: Grove[]; pools: Grove[]
}
export const SITES: Seat[] = [
  {
    // Sunrise loggia. Looking north through the wide split gate.
    pillars:[
      [-4.4,-4.5,.72,6.3,1],[4.4,-4.5,.72,6.3,1],
      [-9.3,-2,.58,6.3,1],[9.3,-2,.58,6.3,1],
      [-10.4,4,.56,2.3,0],[10.4,4,.56,6.3,1],
      [6.3,7.8,.58,3.9,0],[-5.4,10,.55,6.1,2],
      [-5.3,-10.2,.4,1.8,0],[5.3,-10.2,.4,3.8,2]
    ],
    arches:[[0,1,4.9,2],[0,2,3],[1,3,3],[3,5,3]],
    trees:[[-6.85,3.9,.75],[8.5,-7.2,.48]],
    beds:[[-6.85,3.9,4.22],[-7.9,-3,3.25],[8,3.6,4.2],[8.5,-7.2,2.55],[5.8,9.8,2.1],[-5.8,9.8,2.1]],
    pools:[]
  },{
    // Processional court.
    pillars:[
      [-12.8,10,.64,8,1],[-12.8,2,.64,8,1],[-12.8,-6,.64,8,1],
      [12.8,10,.64,8,1],[12.8,2,.64,8,1],[12.8,-6,.64,3,0],
      [-5.8,-16,.88,9,3],[5.8,-16,.88,9,3],[-15.2,-9,.5,3,0],[15.2,-9,.5,5.3,2],
      [-6.8,16.6,.51,4.8,2],[6.8,16.6,.51,4.8,2]
    ],
    arches:[[0,1,4,1],[1,2,4],[3,4,4,1],[6,7,6.75,3]],
    trees:[[15,7,.65],[-15,-4,.58]],
    beds:[[-12.8,9,4.05],[-15,-4.3,4.3],[14,6.5,4.5],[12,-10.5,3.7],[-7.2,-14.6,3.5],[6.8,-14.6,3.6]],
    pools:[]
  },{
    // A single vast tree grows from the west side, with a spring at its roots.
    pillars:[[13,6,.64,5.7,1],[13,-2,.64,5.7,1],[12,-9,.5,2,0],[-13,7,.62,1.4,0],[5,-15.7,.54,5.6,2],[-3,15,.56,4.1,2]],
    arches:[[0,1,3.8,1]],
    trees:[[-8,-8,2.2],[6,-13.2,.58]],
    beds:[[-8,-8,7.65],[-13,2.5,5.45],[10.5,-10,4.4],[12.6,5,4.8],[-6,13,4.25],[3,-14,4.25]],
    pools:[[-11,7,4.1]]
  },{
    // Pools flow over the eastern lip.
    pillars:[
      [-12,-9,.59,7.5,1],[-15.8,-2,.59,7.5,1],[-14,6.5,.61,7.5,1],
      [3,-16.7,.73,8.3,3],[14.5,-9.2,.73,8.3,3],
      [11.2,11.4,.52,2.2,0],[-8.5,13,.56,5.2,2]
    ],
    arches:[[0,1,3.8],[1,2,4.25,1],[3,4,7]],
    trees:[[-9.6,11.8,.76],[9.3,-14.3,.47]],
    beds:[[-8.9,11.6,4.6],[-14,.35,5.2],[9.3,-14.3,2.8],[6,14.4,3.8],[-5,-14.1,4.05]],
    pools:[[6.4,-9,6.15],[12.6,-4.5,6.2],[15.7,2.1,5.25],[-10,-9.1,4.3]]
  },{
    pillars:[
      [-10,-8,.76,12,3],[-12.6,.5,.5,7.4,2],[-10,8,.54,8,2],
      [10,-8,.76,12,3],[12.6,.5,.5,7.4,2],[10,8,.54,8,2]
    ],
    arches:[[0,3,12,3]],
    trees:[[-7.7,10,.44]],
    beds:[[-7.7,10.2,3],[-11.4,-5.5,3], [11.2,6.5,2.6]],
    pools:[]
  },{
    // Open nave of the bell cathedral. The suspended bell overlooks the boss.
    pillars:[
      [-10,-20,.98,14,3],[10,-20,.98,14,3],[-17,-16,.77,11.5,1],[17,-16,.77,11.5,1],
      [-22,-9,.75,11.5,1],[22,-9,.75,11.5,1],[-24,0,.75,11.5,1],[24,0,.75,11.5,1],
      [-22,9,.75,5.3,0],[22,9,.75,11.5,1],[-15,19,.73,10,2],[15,19,.73,10,2],
      [-7.5,24,.6,5.4,2],[7.5,24,.6,5.4,2]
    ],
    arches:[[0,1,12,3],[2,4,4.8,1],[3,5,4.8,1],[4,6,4.8],[5,7,4.8],[7,9,4.8,1]],
    trees:[[-20.3,11,.8],[18.2,-15.6,.71]],
    beds:[[-20,10.2,5.2],[18,-15,5.2],[21,8,5.8],[-17.1,-16,4.7]],
    pools:[]
  }
]

export const OBSTACLES: Obstacle[] = ISLANDS.flatMap(({x,y,z},i)=>{
  const {pillars,trees}=SITES[i]
  return [
    ...pillars.map(([dx,dz,r,h,k])=>({x:x+dx,y,z:z+dz,r,h:h*(k===3?1.5:k===2?1.15:1)})),
    ...trees.map(([dx,dz,r])=>({x:x+dx,y,z:z+dz,r,h:r*8}))
  ]
})

export function terrainAt(x:number,z:number):0|1|2{
  for(let i=0; i<ISLANDS.length; i++){
    const p=ISLANDS[i], dx=x-p.x, dz=z-p.z
    if(dx*dx+dz*dz>p.r*p.r) continue
    const {pools,beds}=SITES[i]
    for (const [u,v,r] of pools) if((dx-u)**2+(dz-v)**2<r*r) return 2
    for (const [u,v,r] of beds) if((dx-u)**2+(dz-v)**2<r*r) return 1
    break
  }
  return 0
}

// Additional masses hang beyond the platforms. They obstruct flight but have
// no walkable upper surface in the six-island route.
export const OUTLIERS:Obstacle[]=[
  {x:27,y:-19,z:-222,r:9,h:93},
  {x:-27,y:-19,z:-222,r:9,h:93},
  {x:40,y:-19,z:-103,r:7,h:50},
  {x:-56,y:-19,z:-129,r:7,h:69}
]
OBSTACLES.push(...OUTLIERS,
  {x:0,y:19.6,z:-206,r:3.35,h:10.8},
  {x:-29,y:28.7,z:-127,r:1.46,h:6.19})
