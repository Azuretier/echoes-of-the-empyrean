import { curve, Groom, mix, pi, smooth } from './fibres'
import type { Key } from './fibres'

/** Long free-falling layers. Waves are correlated across neighbouring
 * clumps, with independent helical twist and broken tapered ends. */
export function train(g:Groom,style:number) {
  const tied=style===1, braided=style===2
  const rand=g.rand
  for(let layer=0;layer<(tied?3:1);layer++){
    const count=(tied?[5,7,8]:[7,10,12])[layer]
    for(let j=0;j<count;j++) {
      const f=(j+rand(.31,.69))/count*2-1,near=Math.abs(f)
      const sign=f<0?-1:1
      const angle=pi-f*.79+rand(-.18,.18)
      const centre=tied?69:130
      const width=centre/count*rand(1.57,2.12)
      const length=(tied?640:503)-(tied?58:133)*near*near+rand(-53,61)-(layer===2?75:0)
      const phase=rand(-1.53,1.53)+f*2.2
      const spread=rand(.84,1.2)
      const amp=rand(.77,1.29)
      const d=rand(-7,4)
      const tilt=rand(-11,10)
      const twist=rand(-.85,.85)
      const keys:Key[]=[]
      if(tied) {
        const b=layer/2
        keys.push(
          [f*14,67,-128,11],
          [f*24,78+27*b,-151,19],
          [f*34,64+32*b,-177,21],
          [f*42,36+27*b,-195,21],
          [f*46,-23,-188-26*b,23],
        )
      } else {
        const r=near*near
        const q=rand(-8,10)
        keys.push(
          [f*74,-29+q,-79+28*r,9],
          [f*88,-56+q,-98+31*r,17],
          [f*90,-81+q,-110+26*r,21],
        )
      }
      for(let i=0;i<=9;i++){
        const t=i/9, u=smooth(t*1.87), relax=smooth(t)
        const freq=braided?9:8.1
        const wave=amp*(Math.sin(phase+t*freq)*19+Math.cos(f*2.3+t*(freq-1.13))*14)
        const fall=amp*Math.cos(phase*.47+t*freq)*19+Math.cos(f*3.8+t*8.5)*10
        const fullness=(tied?54:111)+Math.sin(t*4.45)*12
        const sway=u*(wave+tilt) + (tied?-25+21*Math.cos(t*6.1-.33):8*Math.sin(t*7)) + Math.sin(t*6)*7
        const x=f*fullness*mix(1,spread,relax)+sway+sign*t*25
        const y=mix(-107,-length,t)
        const taper=1-Math.pow(t,2.7)
        const back=tied?-186:-127+27*near*near
        const mid=tied?-227:-168+16*near*near
        const depth=layer*(tied?13:12)
        const z=mix(back,mid,smooth(t*3.31))+u*(fall+d)*(tied?1:.51) - depth + relax*18
        const r=width*taper*mix(.84,1,u)+.31
        keys.push([x,y,z,r])
      }
      if(tied) {
        // Follow the bend over the knot. A static rearward normal would
        // become parallel to the trajectory and twist the crest.
        const nx=Math.sin(angle), nz=Math.cos(angle)
        for(let i=0;i<keys.length;i++){
          const arch=[1.10,1,.68,.34,.04][i]??0
          keys[i].push(nx*.72,arch,mix(nz,.12,arch))
        }
      }
      const phaseMotion=rand(0,2*pi)
      const tone=rand(.94,1.12)*[.68,.92,1][layer]
      const fine=layer===2
      g.lock(keys,{angle,twist,cuts:fine?3:5,steps:40,lift:rand(.21,.43),
        phase:phaseMotion,fine,tone,highlight:[.58,.93,1.03][layer],
        density:fine?.93:1.16,shaded:.36,fade:.13,emerge:.13})
      if(layer===0) {
        // Inner faces preserve thickness and gently absorb bounce light
        // when seen from the front past the ears and shoulders.
        const inner=keys.map(([x,y,z,r,...normal]):Key=>[x,y,z+6,r*.93,...normal.map(v=>-v)])
        g.lock(inner,{angle:angle+pi-f*.95,twist:twist*.65,lift:.37,tone:.58,
          phase:phaseMotion,cuts:4,steps:29,density:1.32,highlight:.48})
      }
      const hairs=fine?1:layer===0?0:2
      for(let k=0;k<hairs;k++) {
        const shift=rand(-.46,.51)*width, separation=rand(12,37)*sign
        const delta=rand(-41,39)
        const wisps=keys.map(([x,y,z,r,...normal],i):Key=>{
          const a=i/(keys.length-1)
          const q=Math.sin(pi*a)
          const u=smooth(a*1.9)
          const sx=x+shift+q*11*Math.sin(9*a+phase)+separation*a*a
          const sy=y+a*a*delta
          const sz=z-(tied?16:11)*q+u*11*Math.sin(a*8+phase*.8)
          return [sx,sy,sz,(.45+r*.12)*(1-.7*a*a),...normal]
        })
        g.fly(wisps,{angle,twist,lift:.2,steps:34,tone:rand(.82,1.08),density:rand(.61,.94)})
      }
    }
  }
  if(!tied)for(const side of [-1,1]){
    // The shaded inner layer follows the throat down to the collar.
    // Keep the rear card edges out of sight through the opening here.
    const lining=g.branch(77251+side)
    for(let k=0;k<4;k++){
      const f=k/3
      const x=(q:number)=>side*(q+f*24)
      const keys:Key[]=[
        [x(54),7,-26-13*f,8],
        [x(53),-32,-37-17*f,14],
        [x(53),-75,-49-18*f,18],
        [x(59),-118,-77-18*f,21],
        [x(67),-157,-108-17*f,19],
        [x(76),-202,-135-15*f,17],
        [x(86),-242,-146-14*f,16],
        [x(93),-284,-161-10*f,10],
        [x(87),-326,-170-15*f,.3],
      ]
      lining.lock(keys,{angle:side*(-.41+.52*f),cuts:4,steps:28,lift:.27,
        density:1.43,tone:.47+.10*f,highlight:.39,shaded:.21})
    }

    for(let k=0;k<5;k++){
      const f=k/4
      const x=rand(-8,6),dz=rand(-5,5)
      const keys:Key[]=[
        [(66+3*f)*side,49,-5-34*f,6],
        [(85+3*f)*side,22,-14-45*f,11],
        [(83+8*f)*side,-8,-23-47*f,15],
        [(79+15*f)*side,-50,-31-55*f,16],
        [(75+30*f)*side,-84,-43-63*f,18],
        [(74+42*f)*side,-121,-76-55*f,20],
        [(83+39*f)*side,-170,-116-48*f,19],
        [(103+28*f)*side,-213,-144-38*f,18],
        [(122+19*f+x)*side,-248,-157-37*f+dz,14],
        [(118+25*f+x)*side,-285,-158-43*f+dz,12],
        [(95+23*f+x)*side,-343,-164-51*f,7],
        [(94+36*f+x)*side,-398-f*68,-155-55*f,.2],
      ]
      const angle=side*(1.07+f*.87)
      g.lock(keys,{angle,cuts:4,lift:.27,twist:side*.31,steps:34,tone:.63+f*.27,shaded:.32})
      const wisps=keys.map(([x,y,z,r],i):Key=>[x+side*12*Math.sin(i*.37),y-2,z+4,r*.18])
      g.fly(wisps,{angle,cuts:1,steps:29,tone:.82})
    }
  }
}

/** Two plaits sweep around the temples and meet at the star clasp. */
export function braid(g:Groom,s:number) {
  const keys:Key[]=[
    [56,85,57,1.25,.59,.41,.58],[78,65,39,7.5,.74,.36,.46],
    [90,48,19,12,.94,.29,.25],[98,35,-5,13,.99,.27,.07],
    [98,24,-34,13,.97,.15,-.18],[91,13,-64,14,.92,.18,-.39],
    [80,1,-93,14,.81,.21,-.58],[62,-8,-119,14,.68,.19,-.79],
    [34,-18,-137,12,.29,.15,-.92],[0,-24,-145,10,0,.19,-.96],
  ]
  const mirror=(keys:Key[])=>keys.map(([x,y,z,r,nx,ny,nz]):Key=>[x*s,y,z,r,nx*s,ny,nz])
  g.lock(mirror(keys),{cuts:5,steps:34,tone:.59,lift:.39,highlight:.51,density:1.47})
  // A tapered lock sweeps out of the upper layer and tucks under the
  // first crossing, softening the transition into the braid.
  const lead:Key[]=[
    [54,92,57,.55,.58,.62,.54],[66,85,57,3.7,.66,.56,.46],
    [78,74,47,5.8,.71,.53,.43],[85,66,39,7.3,.79,.42,.38],
    [91,56,31,6.4,.89,.29,.32],[95,48,20,4,.94,.21,.25],
    [98,42,11,.42,.98,.18,.22],
  ]
  const gather=g.branch(4921+s)
  gather.fly(mirror(lead),{cuts:3,steps:24,tone:.95,density:1.13,lift:.31,emerge:.27,fade:.24})
  for(let strand=0;strand<3;strand++) {
    const guide:Key[]=[]
    for(let i=0;i<=75;i++) {
      const t=i/75*9
      const [x,y,z,r,nx,ny,nz]=curve(keys,t/9)
      const a=t*1.75+strand*2*pi/3
      const emerge=smooth((t-.16)/1.45)
      const h=r*(.38+.33*Math.sin(2*a))*emerge, v=r*.61*Math.cos(a)
      guide.push([x+nx*h,y+ny*h+v,z+nz*h,r*.68,nx,ny,nz])
    }
    g.lock(mirror(guide),{cuts:4,steps:73,lift:.54,density:1.11,tone:.86+.07*strand,raised:1.73,fade:.035})
  }
}
