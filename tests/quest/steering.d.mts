import type { Game } from '../../src/sim'
import type { Director } from '../../src/render/director'
import type { Buttons, Policy } from './pilot.mjs'

export function steering(options?:Policy):
  (game:Game,camera:Director)=> Buttons & {dx:number; dy:number}
