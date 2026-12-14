import type { Game } from '../../src/sim'
export interface Policy {
  route?: number[]
  defend?: boolean
  novice?: boolean
  normalOnly?: boolean
}
export type Buttons={held:Set<string>; pressed:Set<string>}
export function makePilot(options?:Policy):
  (game:Game)=> Buttons & {yaw:number; pitch:number}
