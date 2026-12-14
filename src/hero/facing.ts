import {wrap} from '../sim/geometry'

// Input and collision logic accept a direction immediately. A new target
// can be behind the actor. Let the visible turn cross the intervening arc
// and arrive before the first contact in the shortest attack.
export function face(previous:number,goal:number,dt:number){
  if(!Number.isFinite(previous))return goal
  if(dt<=0)return previous
  const delta=wrap(goal-previous)
  const limit=19.8*dt,gap=Math.abs(delta)
  if(gap<=.65*limit)return goal
  // Match the value and tangent of both constant speed and full tracking.
  const remaining=Math.min(1,(1.35*limit-gap)/(.7*limit))
  const travel=limit*(1-.35*Math.max(remaining,0)**2)
  return wrap(previous+Math.sign(delta)*travel)
}
