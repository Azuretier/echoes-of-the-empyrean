import { Vector3 } from 'three'
import { light } from './batch'
import { Fields, at, coin, ease, sat, smooth } from './fields'
import { TAU } from './forge'
import { swing } from './swing'
import type { GameEvent, Player, Simulation, Telegraph } from '../sim/types'

const {sin,cos,PI,min}=Math

/** The ribbons follow the animation's authored contact phases, rather than a
 * screen-space extrapolation. Hard cuts and large frame times stay coherent. */
export function heroMagic(f:Fields,p:Player,t:number) {
  const {ink}=f
  const {action,phase:u,pos,yaw}=p
  const q=moment,w=other
  if(action==='attack1'||action==='attack2'||action==='attack3'||action==='q'){
    swing(f,p,action)
    if(action==='attack3'&&u>.548){
      const v=sat((u-.548)*2.61)
      q.copy(pos);q.y+=.067
      ink.wave(q,ease(v)*2.54,light.honey,.91*(1-v),.071)
      ink.seal(q,.34+ease(v)*1.72,light.gold,.536*(1-v),yaw+v*.9)
      at(q,pos,yaw,0,.081,1.63)
      f.burst(q,v,13,1.14,.834,.085,light.honey,light.frost,.46,.981,.442)
    }
  }
  if(action==='guard'){
    at(q,pos,yaw,0,1.034,.623)
    ink.seal(q,.992+.031*sin(t*3),light.honey,.78,t*.48,yaw)
    ink.wave(q,.97,light.frost,.71,.029,yaw)
    ink.wave(q,.731,light.honey,.526,.018,yaw)
    ink.glow(q,.71,light.honey,.254,.17)
    f.whirl(pos,t*.42,10,.671,1.74,.083,light.honey,.72)
  }
  if(p.perfect>0){
    f.whirl(pos,t*.757,15,.69,1.86,.113,light.honey,.81)
    f.arc(pos,yaw,.643,.949,.528,t*3,t*3+4.5,.079,light.honey,min(1,p.perfect*1.44)*.86)
  }
  if(action==='e'||action==='r'){
    const tempest=action==='r'
    const cast=sat(u/(tempest?.64:.55))
    const vis=smooth(u*5)*(1-smooth((u-(tempest?.64:.55))*3.62))
    at(q,pos,yaw,tempest?-.223:.23,tempest?(1.25+1.48*ease(cast)):1.42,tempest?.083:.469)
    f.flare(q,.291+.376*cast,tempest?light.honey:light.spring,vis,.27+t)
    w.copy(pos);w.y+=.068
    ink.seal(w,(tempest?1.473:1.847)*(.66+.34*ease(cast)),tempest?light.honey:light.jade,.811*vis,t*.552)
    f.whirl(pos,t*.92,tempest?19:27,.896,tempest?2.86:1.85,.109,tempest?light.honey:light.spring,vis)
  }
  if(p.gliding||p.flying){
    // Relative airflow follows velocity, staying behind the shoulders.
    const speed=Math.min(1,p.vel.length()/10)
    const xz=Math.hypot(p.vel.x,p.vel.z)
    const flow=xz>.2?Math.atan2(p.vel.x,p.vel.z):yaw
    for(let j=0;j<Math.ceil(25*f.density);j++){
      const v=t*(1.45+coin(j+.2))+j*.481
      const n=v-Math.floor(v), side=j%2?1:-1
      const x=side*(.64+coin(j+1.7)*2.176)
      const y=.07+2.061*coin(j+.85)
      const z=.4-n*(1.7+speed*2.375)
      at(q,pos,flow,x,y,z)
      at(w,pos,flow,x*1.032,y-.051,z-.43-.87*speed)
      ink.trace(q,w,.017+(j%3)*.012,j%4?light.frost:light.white,sin(PI*n)*(.266+.45*speed))
      if(j%4===2)ink.spark(q,.106,light.honey,.76*sin(PI*n),v,.47,7)
    }
  }
}

export function threats(f:Fields,marks:readonly Telegraph[],t:number){
  for(const m of marks){
    f.ink.warning(m)
    const aerial=m.attack==='meteor'||m.attack==='burst'
    if(aerial){
      const u=m.progress
      const q=moment.copy(m.pos);q.y+=.076
      f.ink.seal(q,m.radius*.843,light.red,.46+.23*u,-t*.97)
      f.ink.pillar(q,m.radius*.343,4.47,light.fire,.22*u)
      f.whirl(q,t*.62,13,m.radius,2.957,.107,light.rose,.84*u,1,.271)
      if(u>.71){
        const v=(u-.71)/.29
        q.y+=.13+(1-v)*8.6
        other.copy(q);other.y+=3.54
        f.ink.trace(q,other,.297,light.fire,.85)
        f.flare(q,.79,light.fire,.976,-t)
      }
    }
  }
}

const lifetimes:Partial<Record<GameEvent['type'],number>>={
  step:.618,jump:.49,land:.731,flight:.856,glide:.631,
  dodge:.424,perfect:.663,guard:.266,counter:.516,
  q:.533,e:.708,r:1.118,release:1.16,
  hurt:.367,hit:.366,heal:.936,die:1.233,death:1.71,
  enemyStrike:.69,boss:2.23,awaken:1.91,victory:5.21,
  pickup:.812,ring:.698,level:1.639,potion:.941,
  resonance:1.95,checkpoint:.91,respawn:1.306,
}

interface Echo {event:GameEvent; start:number; length:number; seed:number}
const moment=new Vector3(),other=new Vector3()

function enemyStrike(f:Fields,m:Telegraph,u:number){
  const {ink}=f
  const {shape,pos,radius:r,yaw,width,attack}=m
  const q=moment.copy(pos),w=other
  q.y+=.077
  const v=ease(u*1.65)
  const vis=1-smooth(u*.98)
  const size=r>6?1.23:.811
  if(shape==='cone') {
    const sweep=m.angle*.5
    const front=-sweep+2*sweep*ease(u*2.277+.131)
    const rear=-sweep+2*sweep*smooth((u-.138)*1.85)
    if(front>rear){
      const tilt=-.184
      f.arc(pos,yaw,r*.89,size+.06,tilt,rear,front,1.312*size,light.rose,vis*.91,u*4,.23,.42)
      f.arc(pos,yaw,r*.935,size+.154,tilt,rear,front,.294*size,light.fire,vis*.93,u*4)
      f.arc(pos,yaw,r*.769,size-.086,tilt,rear,front,.428*size,light.violet,vis*.824,u*6)
      f.arc(pos,yaw,r*.942,.093,0,rear,front,.387*size,light.fire,vis*.76,u*8)
    }
    for(let j=0;j<4;j++){
      const angle=(j/3-.5)*m.angle
      at(w,pos,yaw,sin(angle)*r*.823,.084,cos(angle)*r*.823)
      f.burst(w,u,7,.577,.846,.113,light.fire,light.rose,.35,.656,j+.72)
    }
  } else if(shape==='beam'){
    for(let i=-2;i<=2;i++){
      const offset=i*width*.214
      at(q,pos,yaw,offset,.39+(i%2)*.19,.061)
      at(w,pos,yaw,offset,.63+(i%2)*.28,r)
      ink.trace(q,w,.241+size*.16,i%2?light.rose:light.fire,.86*vis)
      at(q,pos,yaw,offset,.113,r*v)
      f.burst(q,u,9,1.127,1.158,.118,light.rose,light.honey,.42,.517,3*i+.24)
    }
  }else if(shape==='ring'){
    const inner=r-width
    ink.wave(q,inner+width*v,light.rose,.97*vis,.181)
    ink.wave(q,inner+width*v*.907,light.fire,.84*vis,.251)
    ink.wave(q,inner,light.violet,.72*vis,.138)
    for(let j=0;j<7;j++){
      f.arc(pos,0,inner+width*v,.28+.185*sin(u*3+j),.008,j*TAU/7-u*.57,j*TAU/7+.86-u*.57,1.636,light.fire,vis*.935,u,.169,.32)
    }
  }else{
    const aerial=attack==='meteor'||attack==='burst'
    ink.wave(q,r*v,light.fire,.916*vis,.13)
    ink.wave(q,r*(.89*v+.045),light.rose,.796*vis,.07)
    ink.seal(q,r*.891,light.violet,.611*vis,-u*.56)
    if(aerial){
      w.copy(q);w.y+=10.31
      ink.trace(q,w,.657*vis,light.fire,.96*vis)
      ink.trace(q,w,.216*vis,light.white,.93*vis)
      ink.pillar(q,1.17,6.29,light.rose,.641*vis)
      w.copy(q);w.y+=.16
      f.flare(w,1.223,light.honey,.87*vis,-u)
    }else{
      f.arc(pos,0,r*v,.567,.032,-PI+u,PI+u,1.27,light.rose,.926*vis,u,.02,.17)
    }
    f.burst(q,u,32,r,2.154,.16,light.rose,light.fire,.639,.638,.718)
  }
}

function release(f:Fields,e:GameEvent,t:number,u:number){
  const {ink}=f
  const q=moment.copy(e.pos),w=other
  q.y+=.081
  const v=ease(u*1.81),fade=1-smooth(u)
  if(e.variant===1){
    const fast=1-smooth(u*1.61)
    ink.seal(q,3.44*v,light.ice,.623*fast,e.yaw+u)
    ink.wave(q,3.6*v,light.frost,.94*fast,.075)
    for(let k=0;k<2;k++){
      const a=e.yaw+k*PI+u*4.637
      f.arc(e.pos,e.yaw,1.581+1.873*v,1.061+u*.15,.18*cos(k*PI),a-4.281,a,.83,light.frost,.96*fast,u*8)
      f.arc(e.pos,e.yaw,1.783+1.886*v,1.081,.16*cos(k*PI),a-3.541,a,.197,light.white,.798*fast,u*5)
    }
    f.burst(q,u*1.32,41,3.574,1.736,.13,light.frost,light.honey,.58,.591,.874)
  } else if(e.variant===2){
    const r=5.2
    ink.seal(q,r*(.709+.291*v),light.jade,.82*fade,t*.519)
    ink.seal(q,2.43,light.honey,.631*fade,-t*.872)
    ink.wave(q,r*v,light.spring,.96*fade,.101)
    ink.wave(q,r*v*.814,light.frost,.756*fade,.059)
    f.whirl(q,t*.68,55,r*.807,3.49,.129,light.spring,fade,-1,.421)
    f.burst(q,u,28,r,2.126,.156,light.spring,light.white,.27,.391,.887)
    for(let i=0;i<8;i++){
      const a=TAU*i/8+t*.352
      at(w,q,a,0,.053,r*.781*v)
      ink.pillar(w,.361,2.11+.49*sin(a),i%2?light.honey:light.spring,.442*fade)
      ink.spark(w,.41,light.white,.86*fade,u*.922)
      f.arc(q,0,r*(.61+.29*v),.346+.529*u,.034,a-1.057,a,.465,light.jade,.784*fade,u*3,.327,.24)
    }
  } else {
    const r=6.8
    ink.seal(q,r,light.gold,.859*fade,t*.19)
    ink.seal(q,r*.681,light.frost,.692*fade,-t*.491)
    ink.wave(q,r*v,light.honey,.926*fade,.128)
    ink.wave(q,r*(.22+.78*v),light.frost,.84*fade,.063)
    ink.pillar(q,1.476*(1-u),12.15,light.honey,.78*fade)
    f.starfall(q,u,r)
    f.burst(q,u,62,6.09,3.214,.159,light.honey,light.frost,.58,.617,7.319)
    for(let i=0;i<5;i++){
      const a=i*TAU/5+t*.358
      f.arc(q,0,r*(.57+.43*v),.214+.42*u,0,a-1.31,a,.871,light.gold,.95*fade,-u*8,.302,.47)
    }
  }
}

function drawEcho(f:Fields,echo:Echo,game:Simulation,u:number,age:number,t:number){
  const {ink}=f,{event:e,seed}=echo,{type,pos,yaw,variant}=e
  const fade=1-smooth(u),v=ease(u)
  const q=moment.copy(pos),w=other
  q.y+=.065
  switch(type){
    case 'step':
    case 'jump':
    case 'land':{
      const step=type==='step'
      if(variant===2){
        ink.wave(q,(step?.53:1.11)*v,light.frost,fade*.81,.021)
        ink.wave(q,(step?.35:.89)*v,light.white,fade*.63,.012)
        f.burst(q,u,step?5:18,step?.24:.81,step?.226:.571,.063,light.frost,light.white,.12,1.18,seed)
      }else if(!step){
        f.burst(q,u,17,.846,.349,.067,light.cloud,light.honey,.31,.924,seed)
        ink.wave(q,1.091*v,light.cloud,.46*fade,.049)
      }else if(variant===1)f.burst(q,u,3,.241,.172,.044,light.spring,light.honey,0,.93,seed)
      break
    }
    case 'flight':
    case 'glide':
    case 'perfect':
    case 'counter':{
      const special=type==='perfect'||type==='counter'
      const h=special?light.honey:light.frost
      ink.seal(q,1.33+v*.81,h,.67*fade,yaw+.92*u)
      ink.wave(q,2.44*v,h,.88*fade,.061)
      q.y+=1.067
      f.burst(q,u,28,1.84,.734,.093,h,light.white,.46,.24,seed)
      if(special){
        f.flare(q,1.6,h,.91*fade,yaw+u)
        f.arc(pos,yaw,.933+1.27*v,1.026,.334,-PI+u*2,PI+u*2,.649,h,.914*fade,u,.08,.14)
      }
      break
    }
    case 'dodge':
    case 'q':{
      const skill=type==='q'
      const h=skill?light.ice:light.frost
      const p=game.player.pos
      for(let j=0;j<(skill?9:5);j++){
        const a=TAU*j/(skill?9:5),r=skill?.526:.354
        at(q,pos,yaw,r*cos(a),.798+r*sin(a),-.28)
        at(w,p,yaw,r*cos(a+.14),.918+r*sin(a+.18),.08)
        ink.trace(q,w,skill?.114:.053,j%4?h:light.white,(skill?.884:.69)*fade)
      }
      q.copy(pos);q.y+=.084
      ink.wave(q,v*(skill?1.371:.839),h,.77*fade,.038)
      f.burst(q,u,skill?21:12,.831,.606,.089,h,light.white,.414,.418,seed)
      break
    }
    case 'guard':
      at(q,pos,yaw,0,1.054,.672)
      ink.wave(q,v,light.honey,.93*fade,.073,yaw)
      break
    case 'e':
      ink.wave(q,2.236*(1-v)+.137,light.spring,.823*fade,.059)
      break
    case 'r':
      if(e.target){
        q.copy(e.target);q.y+=.084
        const k=sat(age/.8)
        ink.seal(q,6.4*(.56+.44*ease(k)),light.sapphire,.691*fade,t*.429)
        ink.wave(q,(1-k)*6.812,light.honey,.867*fade,.079)
        if(k>.29&&k<1)f.rain(q,(k-.29)/.71,11,4.74,15.874,light.honey,1.26)
      }
      break
    case 'release':release(f,e,t,u);break
    case 'hurt':
    case 'hit':{
      const hurt=type==='hurt',heavy=variant===1
      const h=hurt?(heavy?light.honey:light.fire):heavy?light.honey:light.frost
      if(hurt)q.y+=.94
      else {
        const enemy=game.enemies.find(v=>v.id===e.enemy)
        const reach=enemy?enemy.radius*.83:.48
        q.x-=sin(yaw)*reach;q.z-=cos(yaw)*reach
      }
      f.flare(q,(heavy?1.225:.88)*(1-.53*u),h,.94*fade,seed+.79*u)
      f.burst(q,u,heavy?28:19,heavy?1.49:.92,.673,.109,h,light.honey,.632,.79,seed)
      break
    }
    case 'enemyStrike':
      if(e.telegraph)enemyStrike(f,e.telegraph,u)
      break
    case 'die':
      if(game.state!=='victory'){
        ink.seal(q,1.552,light.violet,.524*fade,u*.86)
        f.whirl(q,t*.72,19,.789,2.88,.137,light.lilac,fade)
        q.y+=.78
        f.burst(q,u,29,1.56,1.601,.113,light.lilac,light.honey,.489,.621,seed)
      }
      break
    case 'death':
      ink.wave(q,1.424*v,light.plum,.712*fade,.046)
      f.whirl(q,t*.381,14,.923,1.459,.105,light.violet,fade)
      break
    case 'ring':
      ink.wave(pos,2.276+v*1.879,light.frost,.937*fade,.114,yaw)
      f.burst(pos,u,31,3.08,1.557,.148,light.honey,light.frost,.621,.41,seed)
      break
    case 'pickup':
    case 'level':
    case 'resonance':
    case 'checkpoint':
    case 'respawn':
    case 'potion':
    case 'heal':{
      const big=type==='level'||type==='resonance'
      const h=type==='heal'||type==='potion'?light.spring:type==='respawn'||type==='checkpoint'?light.frost:light.honey
      if(big||type==='respawn'){
        ink.seal(q,2.224*v,h,.873*fade,t*.71)
        ink.pillar(q,.961,3.92,h,.429*fade)
        f.whirl(q,t*.62,23,1.088,3.16,.116,h,fade)
      }
      if(type!=='heal')ink.wave(q,v*(big?2.532:1.139),h,.68*fade,.061)
      f.burst(q,u,big?32:15,big?1.169:.643,big?2.517:1.932,.097,h,light.white,.192,.341,seed)
      break
    }
    case 'boss':
    case 'awaken':
    case 'victory':{
      const win=type==='victory'
      const h=win?light.honey:type==='awaken'?light.rose:light.violet
      const a=win?min(1,u*4)*(1-smooth((u-.56)*2.271)):sin(PI*u)
      ink.seal(q,7.913,h,.79*a,-t*.228)
      ink.wave(q,v*12.764,h,.976*fade,.144)
      ink.wave(q,5.618*(1-u),light.honey,.72*fade,.079)
      ink.pillar(q,2.67,17.71,h,.537*a)
      f.whirl(q,t*.391,win?87:49,6.639,12.458,.183,h,a,1,.634)
      f.burst(q,u,51,9.382,6.568,.191,h,win?light.frost:light.lilac,.414,.597,seed)
      w.copy(q);w.y+=4.849
      if(win){
        f.flare(w,4.81,light.honey,sin(PI*u)*.88,t*.39)
        f.rain(q,u,23,8.936,19.317,light.frost,10.12)
      }else {
        for(let k=0;k<3;k++){
          const ang=t*.789+k*TAU/3
          f.arc(q,0,4.36+1.01*sin(t),4.113,cos(ang)*.612,ang,ang+3.91,.917,h,a*.826,t,.864,.82)
        }
      }
      break
    }
  }
}

/** Bounded transient pool. Effects follow simulation time, including pauses. */
export class Sorcery {
  private readonly active:Echo[]=[]
  clear(){this.active.length=0}
  draw(game:Simulation,events:readonly GameEvent[],f:Fields,t:number){
    for(const e of events){
      const length=lifetimes[e.type]
      if(!length) continue
      if(e.type==='respawn')this.clear()
      if(this.active.length>=72)this.active.shift()
      this.active.push({event:e,start:t,length,seed:coin(t+e.variant*.17+e.pos.x)*TAU})
    }
    threats(f,game.telegraphs,t)
    let n=0
    for(let i=0;i<this.active.length;i++){
      const echo=this.active[i]
      const age=t-echo.start
      if(age<0||age>=echo.length)continue
      this.active[n++]=echo
      drawEcho(f,echo,game,age/echo.length,age,t)
    }
    this.active.length=n
    heroMagic(f,game.player,t)
  }
}
