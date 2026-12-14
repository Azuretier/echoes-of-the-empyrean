// The simulation and leg IK share the same distance per two footfalls.
// Shortening the sideways walk increases cadence, without changing speed.
export const WALK_SPEED=1.8
export const NOMINAL_SPEED=5.6
export const SPRINT_SPEED=8.1
export const GUARD_SPEED=2.1
const unit=(x:number)=>Math.min(1,Math.max(0,x))
const smooth=(u:number)=>u*u*(3-2*u)

// While parrying, keep the shorter walking pattern all the way to
// guard speed. Cadence is computed from the true displacement.
export function gaitSpeed(speed:number,guarding:boolean){
  return guarding?Math.min(speed,Math.max(WALK_SPEED,speed-(GUARD_SPEED-WALK_SPEED))):speed
}

export function sideWalk(speed:number,lateral:number){
  const walk=1-smooth(unit((speed-WALK_SPEED)/(3.7-WALK_SPEED)))
  return walk*smooth(unit((lateral-.02)/.98))
}

export function strideLength(speed:number,sideAmount:number){
  const run=unit((speed-WALK_SPEED)/(NOMINAL_SPEED-WALK_SPEED))
  const sprint=unit((speed-NOMINAL_SPEED)/(SPRINT_SPEED-NOMINAL_SPEED))
  return 1.5+1.7*run+1.1*sprint-.614*sideAmount
}
