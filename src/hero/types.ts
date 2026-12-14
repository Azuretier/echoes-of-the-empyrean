export type Action='idle'|'walk'|'run'|'sprint'|'jump'|'land'|'dodge'|'attack1'|'attack2'|'attack3'|'guard'|'q'|'e'|'r'|'hit'|'death'|'victory'|'glide'|'flight'
export interface Look {
  hairStyle:number; hair:string; eyes:string; skin:string; cloth:string;
  jaw:number; eyeSize:number; nose:number;
}
export const initialLook:Look={hairStyle:0,hair:'#f5e5d6',eyes:'#3898ac',skin:'#ffdcc8',cloth:'#172856',jaw:0,eyeSize:0,nose:0}
export interface Motion {
  action:Action; phase:number; speed:number; vy:number;
  airborne?:boolean
  moveAngle?:number; // atan2(vel.x,vel.z) - yaw
  turn:number; // yaw rad / s clamped [-6,6]
  viewer:boolean; pose:number; // 0 graceful relaxed, 1 battle-ready, 2 wing display, 3 victory
  combat:boolean; // swords drawn
  tier:number; // 0..3
  blade?:string;
  lookX:number; lookY:number; // [-1,1]
}
