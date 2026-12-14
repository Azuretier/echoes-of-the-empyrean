import { clamp, curve, Groom, mix, pi, point, smooth } from './fibres'
import type { Point, Row, Key } from './fibres'

/**
 * Guide lattice from parting to nape. Its columns describe the natural
 * fan of strands that starts along the part and sweeps over the temple.
 */
const dome:Point[][]=[
  [[0,66,81],[0,99,63],[0,117,23],[0,122,-8],[0,116,-45],[0,104,-72],[0,94,-84]],
  [[18,75,83],[24,102,61],[28,117,26],[28,122,-10],[24,119,-48],[16,105,-79],[0,89,-94]],
  [[42,76,78],[51,97,60],[54,109,25],[55,112,-14],[48,106,-55],[31,91,-90],[0,76,-108]],
  [[61,58,63],[72,73,48],[77,82,14],[75,84,-26],[65,79,-66],[42,65,-102],[0,54,-119]],
  [[77,32,44],[87,39,30],[89,46,-3],[88,46,-39],[75,40,-83],[46,32,-117],[0,25,-128]],
  [[82,18,17],[89,14,-2],[94,10,-31],[90,4,-66],[73,-2,-104],[44,-7,-124],[0,-10,-132]],
  [[72,0,-13],[87,-6,-37],[96,-23,-62],[91,-37,-93],[74,-47,-117],[45,-58,-132],[0,-62,-134]],
  [[69,-32,-37],[83,-46,-57],[93,-66,-86],[96,-85,-116],[77,-104,-138],[48,-111,-151],[0,-116,-154]],
  [[72,-85,-53],[94,-102,-82],[101,-120,-112],[102,-134,-142],[82,-146,-160],[49,-150,-170],[0,-153,-175]],
  [[75,-144,-97],[103,-161,-129],[119,-172,-154],[111,-187,-172],[89,-193,-187],[58,-198,-196],[0,-196,-198]],
]

/** For the high tie the roots fan from the entire hairline to one knot. */
const cinched:Point[][]=[
  [[0,57,81],[38,50,71],[63,31,56],[76,6,24],[73,-2,-11],[64,-45,-22],[46,-71,-35],[0,-83,-51]],
  [[0,94,66],[42,82,63],[72,56,41],[85,23,11],[85,6,-34],[75,-26,-64],[52,-54,-71],[0,-64,-87]],
  [[0,117,31],[44,106,35],[74,72,13],[90,40,-24],[85,10,-63],[75,-14,-85],[49,-35,-102],[0,-40,-115]],
  [[0,120,-7],[41,115,-6],[72,79,-30],[85,49,-56],[79,22,-91],[66,2,-108],[40,-19,-120],[0,-25,-128]],
  [[0,116,-51],[37,109,-47],[63,84,-68],[74,58,-86],[66,38,-107],[52,23,-117],[29,12,-128],[0,8,-130]],
  [[0,101,-86],[26,97,-88],[43,83,-94],[50,68,-104],[48,53,-115],[37,44,-122],[21,35,-128],[0,32,-129]],
  [[0,88,-112],[14,86,-112],[23,80,-115],[28,70,-118],[26,62,-121],[21,57,-122],[12,51,-124],[0,50,-125]],
  [[0,85,-136],[9,83,-136],[15,78,-136],[20,72,-136],[19,65,-136],[16,61,-136],[9,57,-136],[0,56,-136]],
]

/**
 * Interpolate the combed surface, then separate ridges in layers.
 * Roots and edges overlap to avoid detached-looking hair cards.
 */
export function crown(g:Groom,side:number,style:number) {
  const rand=g.rand
  const tied=style===1
  const grid=(tied?cinched:dome).map((row,i)=>row.map(([x,y,z],j)=>{
    const a=j/(row.length-1)
    const sweep=tied?0:Math.pow(1-a,1.25)*(style===2?6:-15)*Math.max(0,1-.2*i)
    return [x*side + sweep,y,z]
  }))
  // Continue the guides beyond the shoulders in broad, correlated S curves.
  if(!tied){
    const tail=grid[grid.length-1]
    for(let j=1;j<=9;j++){
      const t=j/9
      grid.push(tail.map(([x,y,z],k)=>{
        const f=side*(1-k/6)
        const lift=smooth(t*3.27)
        const a=f*1.88+t*6.1
        const wave=lift*(22*Math.sin(a+.48)+9*Math.sin(t*8.26+f*4))
        const depth=lift*(25*Math.cos(1.28*a+.81)+10*Math.sin(f*3.31+t*6.7))
        const tip=-640+165*f*f+54*Math.sin(f*6)
        return [
          x*(1+.03*Math.sin(t*7))+wave,
          mix(y,tip,t),
          z+depth-lift*12-19*Math.sin(t*5.1),
        ]
      }))
    }
  }

  type Vec=ReturnType<typeof point>
  const cache=new Map<number,number[][]>()
  const max=tied?7:18
  function rows(n:number,end:number,create:(v:number,a:number,guide:(u:number)=>Vec)=>Row){
    return Array.from({length:n+1},(_,i)=>{
      const v=i/n
      // Concentrate samples around the part where the fibres lift away
      // from the scalp. Otherwise the first alpha transition is too wide.
      const a=v*end*(tied?1:mix(.32,1,smooth(v*end/2.61)))
      // Bicubic interpolation along and across the path. Cache sections
      // shared by several cards at the same longitudinal coordinate.
      let row=cache.get(a)
      if(!row) {
        row=grid[0].map((_,j)=>curve(grid.map(l=>l[j]),a/max))
        cache.set(a,row)
      }
      const guide=(s:number)=>{
        const x=curve(row,clamp(s))
        const p=point(x[0],x[1],x[2])
        if(s!==clamp(s)) {
          const near=curve(row,s<0?.04:.96)
          p.addScaledVector(p.clone().sub(point(near[0],near[1],near[2])),Math.abs(s-clamp(s))/.04)
        }
        return p
      }
      return create(v,a,guide)
    })
  }
  function radial(p:Vec,a:number) {
    const n=point(p.x*1.5,p.y,p.z+13)
    if(!tied) n.y*=1-smooth((a-3)/3.1)
    if(tied) n.y-=smooth(a/7)*56
    return n.normalize()
  }
  const scalp=rows(tied?48:56,tied?7:9,(_v,a,guide)=>({
    position:u=>{
      const p=guide(.5+u*.501)
      return p.addScaledVector(radial(p,a),tied?-.6:mix(.82,-1.58,smooth((u+1)*2.1)))
    },
    normal:u=>radial(guide(.5+u*.5),a),
    tone:mix(tied?.67:.54,.68,smooth(a/1.2)), highlight:.46,
  }))
  g.strip(scalp,{portraitRate:2,cuts:21,edge:false,density:2.05,emerge:tied?.037:0,fade:tied?0:.19,polish:.58})
  for(let layer=0;layer<4;layer++){
    const quantity=[9,12,14,16][layer]
    const fine=layer>1
    for(let j=0;j<quantity;j++){
      const uRoot=(j+rand(.19,.81))/quantity
      const uTip=uRoot+rand(-.061,.082)
      const roll=rand(-.053,.061)
      const split=rand(.18,.34)
      const widen=rand(.92,1.18)*[1.26,.82,.57,.17][layer]/quantity
      const depth=rand(.88,1.14)*[2.8,4.7,6.3,8.1][layer]
      const tone=rand(.83,1.05)*[.86,.99,1.03,1.06][layer]
      const phase=rand(-pi,pi)
      const start=tied?0:rand(0,.24)
      const end=tied?7:rand(15.2,18.25)-(fine?rand(0,1.6):0)
      const motionPhase=rand(0,pi*2)
      const strands=rows(tied?(fine?48:56):(fine?78:100),end,(v,a,guide)=>{
        const off=roll*Math.sin(.46*a)+.012*Math.sin(.83*a+phase)
        const center=mix(uRoot,uTip,smooth(a/8))+off
        const bulge=smooth((a-start)*.82)*(tied?1-smooth((a-4.5)*.47):1)
        const r=widen*(tied?1:mix(.016,1,smooth((1-v)/split)))
        const U=(u:number)=>{
          const pad=.02+.078*bulge
          const raw=center+r*u
          if(raw<0) return raw*pad/(pad-raw)
          if(raw>1) return 1+(raw-1)*pad/(pad+raw-1)
          return raw
        }
        // Offset neighbouring guides in depth so broad, nearly parallel
        // cards don't trade places pixel-by-pixel at the back of the head.
        const length=smooth((a-5.5)/5.3)
        const rear=tied?0:smooth((a-2.21)/1.64)
        const tier=[0,1.31,1.29,1.26][layer]
        const stagger=(j%2?-.73:.73)*(layer===0?.53:1)
        const d=depth+rear*(tier+stagger)
        const shape=mix(.61,layer===0?.51:.37,rear)
        const h=(u:number)=>d*bulge*(1-shape*u*u+.082*Math.sin(1.47*a+phase))*(1+length*1.53)
        const sample=(u:number)=>guide(U(u))
        // The lower layers separate below the shoulders, with the loose
        // ends gradually developing an independent turn and curl.
        const movement=smooth((a-7.86)/4.59)
        const freedom=movement*mix(.36,1,smooth((a-10.41)/4.72))
        const dx=mix(movement,freedom,.72)*(11*Math.sin(a*.81+phase)+21*v*v*Math.cos(phase))
        const dz=freedom*(7*Math.sin(a*.87+phase)+8*v*v*Math.sin(phase))
        return {
          position:u=>{
            const p=sample(u)
            p.x+=dx; p.z+=dz
            return p.addScaledVector(radial(p,a),h(u))
          },
          normal:u=>radial(sample(u),a),
          tone:tone*mix(.61,1,smooth((a-start)*.92)),
          highlight:mix(.56,1,smooth(.82*a)),density:mix(.72,1,smooth(a)),
        }
      })
      g.strip(strands,{
        fine,portraitRate:2,cuts:[5,4,2,1][layer],polish:.61,phase:motionPhase,
        density:[1.43,1.04,.82,.71][layer],fade:tied?.04:.17,emerge:tied?.024:.005,
      })
      if(!fine&&!tied){
        const tail=strands.slice(-23).filter((_,i)=>i%2===0)
        // Separate into translucent filaments before the opaque core
        // ends. A few longer fibres continue their own curvature.
        g.strip(tail,{fine:true,cuts:2,phase:motionPhase,
          density:.88,tone:1.07,fade:.52,emerge:.22,polish:.46})
        const offset=rand(-.67,.67)
        const lift=rand(-17,19)
        const angle=rand(-.6,.6)
        const keys:Key[]=tail.map((row,i)=>{
          const p=row.position(offset)
          const f=i/(tail.length-1)
          return [p.x+lift*f*f,p.y,p.z-3*f,1.66-.94*f]
        })
        const [x,y,z]=keys[keys.length-1]
        keys.push([x+lift*.56,y-rand(12,27),z+3,.18])
        g.fly(keys,{angle:pi+angle,steps:16,phase:motionPhase+.13,
          density:rand(.47,.82),tone:1.15,fade:.23})
      }
    }
  }

  if(!tied){
    // Small swept tufts cross the parting at different angles. Adjacent
    // roots lift at different heights before merging into the main flow.
    const roots=g.branch(351207+side*11+style*569)
    const r=roots.rand
    for(let i=0;i<68;i++){
      const origin=(i+r(.21,.79))/68
      const spread=r(.003,.015)
      const end=r(1.68,3.42)
      const rise=r(3.9,9.5)
      const drift=r(-.097,.094)
      const start=r(-1.2,.51)
      const arch=rows(28,end,(v,a,guide)=>{
        const cross=(u:number)=>guide(origin+drift*smooth(v)+spread*u)
        return {
          position:u=>{
            const p=cross(u)
            const h=rise*smooth(v*3.78)*(.97-.21*u*u)+.6
            p.x+=side*start*(1-v)
            return p.addScaledVector(radial(p,a),h)
          },
          normal:u=>radial(cross(u),a),
          tone:mix(.52,1,smooth(v*1.92)),highlight:mix(.56,1,smooth(v*2)),
        }
      })
      roots.strip(arch,{fine:true,cuts:1,density:r(.59,.94),tone:r(.83,1.16),
        fade:.43,emerge:.15,polish:.79})
    }
  }
  // Short hairs at the nape follow the surface before curving into the tie.
  // Start the wisps under the skin and let each rise at a different height.
  if(tied){
    const down=g.branch(23825+side*27)
    for(let j=0;j<19;j++){
      const t=(j+.5)/19
      const h=down.rand(-4,4)
      const out=down.rand(-.1,1)
      const w=down.rand(.17,.72)
      const curl=down.rand(-2,2)
      const keys:Key[]=[
        [(61-21*t)*side,-36-24*t,-19-17*t,w*.39],
        [(69-21*t+out)*side,-44-30*t+h,-26-15*t,w*.59],
        [(74-23*t+curl)*side,-41-32*t+h,-43-15*t,w*.81],
        [(79-22*t)*side,-24-38*t+h,-66-12*t,w],
        [(76-20*t+curl)*side,-5-43*t,-87-10*t,w*.81],
        [(66-18*t)*side,15-41*t,-102-9*t,w*.36]
      ]
      down.fly(keys,{angle:side*2.4,steps:21,density:down.rand(.47,.84),tone:down.rand(.62,.96),highlight:.51})
    }
  }
}
