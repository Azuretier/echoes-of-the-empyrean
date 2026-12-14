import { Groom, mix, pi, smooth } from './fibres'
import type { Point, Key, Lock } from './fibres'

/**
 * Shaped by hand around the eyes, cheekbones, and high collar.
 * Vary the two sides independently, with small cascading breaks
 * around the broad curtain and progressively softer inner waves.
 */
export function frame(g:Groom,s:number,style:number) {
  const {rand}=g
  const short=style===1
  const other=style===2
  const detail=g.branch(9031+style*37+s)
  const root=short?-9:other?6:-15
  const small=s*(other?-1:1)<0
  function lock(keys:Key[],opts:Lock={},strays=3) {
    const mirrored=keys.map(([x,y,z,r,...n]):Key=>[
      x*s,y,z,r,...(n.length?[n[0]*s,n[1],n[2]]:[])
    ])
    const [,ty,tz,tr]=mirrored[mirrored.length-1]
    const soften=ty<-61&&tz>50&&tr<1&&!opts.fine
    g.lock(mirrored,{cuts:5,emerge:.115,lift:.31,fade:soften?.204:.14,...opts})
    if(soften){
      // A smaller translucent tuft continues past each tapered core.
      const ends=mirrored.slice(-5)
      const last=ends[4],prev=ends[3]
      const tip:Key=[last[0]+(last[0]-prev[0])*.29,last[1]-8,
        last[2]+(last[2]-prev[2])*.16,.14,...last.slice(4)]
      const keys:Key[]=ends.map(([x,y,z,r,...n])=>[x,y,z,r*.89,...n])
      keys.push(tip)
      detail.fly(keys,{cuts:3,steps:21,lift:.27,density:1.02,
        tone:opts.tone??1,fade:.44,emerge:.26})
    }
    // Fine, independent wisps sweep across the broad sculpted locks. They
    // follow a smooth offset curve so the ends can separate without a hard
    // change of direction or a new opaque edge at the hairline.
    const detailCount=opts.fine?3:6
    for(let j=0;j<detailCount;j++){
      const across=detail.rand(-.87,.87), arch=detail.rand(.1,.57)
      const offset=detail.rand(-1,1)*.51
      const delta=detail.rand(-.21,.44), w=detail.rand(.125,.34)
      const phase=detail.rand(0,2*pi), opacity=detail.rand(.42,.74)
      const guide=mirrored.map(([x,y,z,r,...n],i):Key=>{
        const v=i/(mirrored.length-1), taper=Math.sin(v*pi)
        const curl=across+Math.sin(phase+v*5.4)*offset
        const u=curl*(.88*r+.7)*s
        const h=(1.2+(arch+.06)*r)*Math.min(1,v*5)*(.56+.62*taper)
        const [nx=0,ny=0,nz=1]=n
        return [x+nx*h+u*(1-.82*Math.abs(nx)),
          y+ny*h+u*(.46-.57*smooth(v*2.21))+Math.sin(phase+v*7)*.43,
          z+nz*h-u*nx+.39*r*delta,w*(1.-.66*v*v),...n]
      })
      detail.fly(guide,{density:opacity,tone:detail.rand(.75,1.29),
        highlight:detail.rand(.76,1.47),angle:opts.angle??0,
        steps:Math.max(20,keys.length*3),emerge:.18,fade:.27})
    }
    for(let k=0;k<strays;k++) {
      const out=(k%2===0?1:-1)*rand(.52,1.27)
      const width=rand(.35,.89)
      const phase=rand(.3,1.14)
      const tipX=rand(-7,6),tipZ=rand(-4,3),tipY=rand(-12,8)
      const guide=mirrored.map(([x,y,z,r,...n],j):Key=>{
        const v=j/(keys.length-1),arc=Math.sin(pi*v)
        const d=out*(r*.82+2.9*arc)*s
        const up=smooth((v-.58)*2.48)
        const f=Math.cos(pi*v*1.52+phase)
        const lift=arc*(2.8+f*2.3)
        const nx=n[0]??0,ny=n[1]??0,nz=n[2]??1
        return [x+d*(1-Math.abs(nx)*.62)+nx*lift+tipX*up,
          y+ny*lift+tipY*up+1.1*f,z+nz*lift-d*nx*.80+tipZ*up+.127*r,
          (width+.123*r)*(1.02-.94*up),...n]
      })
      g.fly(guide,{cuts:k===0?2:1,density:rand(.39,.76),tone:rand(.79,1.07),
        angle:opts.angle??0,lift:.16,steps:Math.max(16,keys.length*3)})
    }
  }

  if(!short) {
    // Ridge descending from the part, over and behind the temple.
    lock([
      [s*root,64,75,1,.05,.5,.8],
      [small?29:9,86,84,12,.15,.68,.55],
      [47,81,79,22,.28,.70,.63],
      [69,61,62,22,.55,.5,.6],
      [81,34,46,17,.88,.21,.47],
      [89,20,22,13,.97,.1,.27],
      [92,6,-21,8,.97,.16,-.1],
      [85,-11,-55,1,.85,.1,-.4],
    ],{shaded:.28,tone:.84,cuts:6},4)
    // The side panel curves in front of ear to split over the collarbone.
    lock([
      [s*root,65,77,2,.05,.46,.85],
      [small?25:9,83,93,8,.12,.58,.75],
      [small?53:43,73,91,13,.27,.45,.84],
      [72,42,74,14,.63,.24,.73],
      [82,-14,50,14,.91,0,.44],
      [86,-56,45,13,.80,0,.6],
      [86,-91,54,14,.59,0,.75],
      [small?80:96,-126,81,12,.36,0,.94],
      [small?92:106,-169,128,12,.28,0,.91],
      [small?108:111,-212,161,10,.15,.25,.94],
      [small?104:101,-247,182,7,.33,.2,.85],
      [small?95:80,-281,199,4,.3,.1,.96],
      [small?88:73,small?-351:-312,210,.2,.11,.17,.9],
    ],{tone:1.03,lift:.29,emerge:.345,density:1.12,fine:true},4)
    lock([
      [s*root,70,79,2,.12,.61,.69],
      [small?37:27,88,91,9,.22,.64,.72],
      [67,55,76,15,.58,.41,.75],
      [84,-16,44,16,.88,.09,.53],
      [93,-66,43,12,.79,.05,.54],
      [93,-97,57,12,.74,.03,.64],
      [93,-136,90,13,.65,.12,.8],
      [111,-171,130,12,.48,.18,.88],
      [121,-208,155,10,.4,.06,.86],
      [115,-248,174,8,.36,0,.92],
      [97,-283,197,8,.19,0,.98],
      [90,-312,214,5,.16,0,.98],
      [99,-341,211,3,.21,0,.98],
      [small?128:111,small?-394:-341,207,.25,.32,.12,.96],
     ],{tone:.92,emerge:.203,lift:.3},4)
  }

  // Temple roots sit below the outer locks, closing the line between
  // the swept-back hair and the fringe seen at three quarters.
  if(!short) lock([
    [s*root,63,74,2,.05,.61,.74],
    [small?30:14,72,84,8,.19,.51,.77],
    [44,68,82,14,.41,.49,.73],
    [62,52,72,18,.57,.34,.69],
    [77,29,54,14,.78,.17,.55],
    [84,1,39,12,.93,.05,.35],
    [83,-33,36,10,.89,.01,.41],
    [82,-64,44,6,.83,0,.49],
    [77,-97,55,.45,.63,0,.75],
  ],{tone:.66,highlight:.74,lift:.18,shaded:.39},2)
  lock([
    [42,48,53,1,.62,.2,.68],
    [65,42,53,13,.69,.26,.66],
    [78,19,34,17,.89,.12,.38],
    [81,2,23,12,.96,.06,.28],
    [77,-26,24,7,.95,0,.24],
    [79,-47,42,4,.79,0,.59],
    [77,-72,46,2,.72,0,.73],
    [72,-93,56,.25,.63,0,.74],
  ],{tone:.56,highlight:.6,lift:.16,shaded:.41},3)
  if(!short&&!small) {
    lock([
      [s*root,61,78,.8,.1,.41,.86],
      [s*root+6,67,92,2.5,.1,.36,.93],
      [2,63,100,2.65,.16,.15,.97],
      [23,50,103,3.06,.19,.11,.96],
      [40,33.5,95,2.86,.28,.14,.93],
      [52,21,82,2,.43,.1,.89],
      [64,4,62,.26,.49,.12,.85],
    ],{tone:.97,shaded:.27,lift:.23,fine:true,density:1.09},4)
  }
  const start=s*root
  const sweep=small?5:0
  const bias=(other?-5:0)+sweep
  // Main curled curtain. Fine loose hairs detach in the air.
  lock([
    [start,short?75:62,short?68:76,.8,.1,.4,.83],
    [short?small?23:11:small?28:1,short?78:79,short?92:94,short?6:8,.1,.51,.83],
    [short?41:35+bias,short?63:64+sweep,short?92:96,short?8:14,.26,.27,.91],
    [55+bias,short?39:37+sweep,short?83:88,short?7:13,.33,.13,.91],
    // Turn back toward the ear here. The drape falls forward again
    // below the jaw so the profile stays clear at eye and lip height.
    [70,17+sweep,65,10,.58,.05,.76],
    [77,-14,49,9,.72,0,.69],
    [small?76:81,-46,49,7.5,.76,0,.62],
    [small?81:80,-77,56,6,.66,0,.73],
    [small?82:77,-107,69,5,.42,0,.89],
    [small?72:68,-131,92,3,.26,0,.92],
    [small?66:59,-152,119,.34,.16,0,.98],
  ],{shaded:.24,tone:1.04,cuts:5,steps:50},6)

  if(!short && !other) {
    // An inner veil brushes past the outer brow, opening at eye height.
    lock([
      [start,63,76,1,.1,.55,.91],
      [small?24:-8,68,small?91:94,4,.1,.38,.9],
      [small?39:25,small?56:54,small?91:100,small?4.55:5.55,.18,.13,.97],
      [small?54:46,small?36:28,small?85:92,5.26,.31,.08,.94],
      [small?68:64,small?11:7,65,4,.43,0,.90],
      [72,-25,55,2.9,.61,0,.79],
      [69,-56,52,1.8,.56,0,.85],
      [65,-84,61,.28,.38,0,.93],
    ],{shaded:.28,lift:.25,steps:37},4)
  }
  if(other) {
    // Shorter feathered fringe for the woven crown.
    for(let k=0;k<3;k++){
      const l=k*8
      lock([
        [start,63,76,.6,.1,.44,.9],
        [l,76,92,7,.1,.3,.9],
        [19+l,52+l*.5,98-l*.18,10,.2,.31,.93],
        [35+l,36+l*.48,94-l*.28,7,.21,.20,.85],
        [46+l,22+l*.5,89-l*.61,4,.38,.1,.89],
        [52+l*1.1,8+l*.8,84-l*.87,.26,.53,.1,.75],
      ],{tone:mix(.86,1,k/2),density:1.06},2)
    }
  }
  if(short) {
    // The central upsweep arches around the crown and into the comb.
    if(s>0) {
      // Loose lifted threads etch out the arch where the horizontal
      // forelock meets the higher backward-facing fan of the ponytail.
      for(let j=0;j<8;j++){
        const f=j/7
        const h=detail.rand(-2.6,3.6)
        const z=detail.rand(-1.3,1.6)
        detail.fly([
          [-77,41,43,1,-.69,.39,.49],
          [-55,78+h,69,1.2,-.45,.51,.71],
          [-31,89+h+f*6,80+z,2,-.35,.54,.78],
          [-11,87+h+f*8,87+z-3*f,2.6,-.13,.5,.86],
          [14,74+h+f*10,90+z-6*f,2.1,.13,.4,.9],
          [36,62+h+f*8,85+z-5*f,1.6,.35,.26,.88],
          [54,52+h+f*6,76+z-4*f,.86,.51,.21,.8],
          [72,36+h+f*4,52+z,.32,.79,.16,.54],
        ],{steps:29,cuts:j===4?2:1,density:detail.rand(.63,.94),tone:detail.rand(.78,1.13)})
      }
      lock([
        [-78,39,43,4,-.77,.36,.53],
        [-59,65,69,12,-.55,.43,.72],
        [-35,78,84,15,-.33,.45,.83],
        [-11,76,93,15,-.05,.32,.95],
        [11,64,94,13,.09,.18,.98],
        [34,55,90,10,.31,.16,.92],
        [53,47,80,8,.49,.18,.83],
        [71,33,58,6,.73,.16,.65],
        [83,11,36,1,.94,.15,.32],
      ],{tone:.98,shaded:.20,steps:42,cuts:6,emerge:.23,lift:.27},5)
      lock([
        [-43,66,70,2,-.39,.34,.82],
        [-26,73,91,5,-.19,.31,.94],
        [-9,62,98,4,0,.24,.96],
        [11,51,98,4,.14,.16,.96],
        [32,46,92,3,.29,.15,.88],
        [58,37,78,1,.58,.12,.73],
        [71,24,63,.25,.69,.1,.68],
      ],{tone:1.04,steps:31,fine:true,density:.97,lift:.17},3)
    }
    // A lifted curtain sweeps back over the hairline, held by the comb.
    lock([
      [s*root,79,67,3,.06,.6,.75],
      [small?28:11,80,82,10,.21,.59,.78],
      [45,70,81,18,.36,.44,.77],
      [65,48,65,15,.62,.31,.73],
      [78,31,46,13,.82,.21,.46],
      [86,23,19,9,.93,.16,.28],
      [87,21,-14,6,.97,.15,-.11],
      [86,23,-49,1,.97,.19,-.18],
    ],{tone:.94,shaded:.26,steps:34,emerge:.246},4)
    lock([
      [s*root,67,77,2,.1,.36,.9],
      [small?26:11,71,88,7,.12,.36,.88],
      [44,56,81,11,.33,.21,.87],
      [65,41,66,8,.67,.25,.64],
      [82,25,39,9,.88,.09,.43],
      [83,4,23,5,.97,0,.21],
      [78,-31,33,.5,.92,0,.41],
    ],{tone:.83,shaded:.32,cuts:4},3)
    lock([
      [s*root,69,75,1,.13,.41,.87],
      [small?24:8,82,91,6,.18,.44,.84],
      [42,68,91,9,.36,.32,.8],
      [65,46,76,9,.65,.21,.71],
      [78,22,58,8,.89,.11,.48],
      [82,-8,42,7,.97,0,.34],
      [83,-41,47,6,.86,0,.47],
      [86,-73,63,4,.88,0,.39],
      [82,-98,74,2,.56,0,.79],
      [73,-118,84,.3,.59,0,.84],
    ],{tone:.9,emerge:.23},3)
  }

  // Baby hairs break the crisp parting. Their roots start below the
  // skin, emerge at different depths and merge with the lifted fringe.
  for(let j=0;j<(short?12:16);j++) {
    const t=j/16
    const a=rand(0,37)
    const r=short?rand(.25,.64):rand(.42,1.52)
    const up=rand(-3,4)
    const startX=start+rand(-5,5)
    const arc=rand(.71,1.17)
    const k:Point[]=short?[
      [a,62+up,68-a*.14],[a+2,65+up,78-a*.15],
      [a+9,71+up,81-a*.14],[a+15,83+up,76-a*.19],
      [a+18,101+up,54-a*.23],[a+19,112+up,27],
    ]:[
      [startX,60+up,77],[startX+5,66+up,88+2*t],
      [startX+16,65+up+9*t,96],[startX+27,58+up+12*t,95],
      [small?52:28,47+up+15*t,91],[small?63:44,31+up+17*t,85],
    ]
    g.fly(k.map(([x,y,z],i):Key=>[s*x,y+arc*Math.sin(i*1.7),z+rand(-1.6,1.5),r]),
      {angle:.22*s,steps:19,density:short?rand(.41,.58):rand(.47,.83),tone:rand(.68,1.0),fade:.23})
  }

  // Single hairs with long independent curves across and beyond the tuft.
  for(let j=0;j<13;j++){
    const a=(short?9:small?10:-9)+rand(-8,10)
    const b=rand(-6,8)
    const w=rand(.49,.88)
    const keys:Point[]=[
      [start,64,75], [8+a,70+b,91], [25+a,49+b,99],
      [42+a,29+b*.8,94], [61+a*.5,12+b*.75,68],
      [71+a*.38,-22+b,56],[71+a*.43,-58+b,54],[64+a*.51,-87+b*.41,61],
    ]
    g.fly(keys.map(([x,y,z],i):Key=>[x*s,y,z+rand(-1.5,1.5),w*(1-.61*i/keys.length)]),
      {angle:.35*s,density:rand(.37,.65),tone:rand(.79,1.13),steps:29})
  }
  for(let j=0;j<11;j++) {
    const d=rand(-19,32), h=rand(1,11), w=rand(.19,.54), x=rand(-3,7)
    const keys:Point[]=[
      [8,110,28-d*.5],[36,117+h,23-d],[70+x,96+h,17-d],
      [93+x,63,11-d],[95+x*.62,22,-4-d],[92,-12,-26-d],[86,-53,-51-d],
    ]
    g.fly(keys.map(([x,y,z],i):Key=>[x*s,y,z+rand(-1,1),w*(1-.71*i/keys.length)]),
      {angle:.82*s,density:rand(.39,.69),tone:rand(.87,1.19),steps:29})
  }
}
