import type { Game } from '../../src/sim'
import type { Director } from '../../src/render/director'

export function replay(game: Game, director: Director, options?: {
  dt?: number
  framing?: Director
  route?: number[]
}): {
  readonly n: number
  readonly dt: number
  advance(): void
  skip(director?: Director): void
  mark(): Record<string, unknown>
}
