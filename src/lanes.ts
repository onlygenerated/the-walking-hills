import type { Battle } from './combat.ts'
import { places } from './faces.ts'
import { kinds, type Foe } from './foes.ts'

// Five lanes fill the 360 pixel board. Smaller parties get wider lanes.
export const laneWidth = (count: number) => Math.min(120, 360 / count)
export const laneCenter = (count: number, lane: number) =>
  180 + (lane - (count - 1) / 2) * laneWidth(count)
// What a hero in this lane faces.
export function laneName(b: Battle, lane: number) {
  if (!b.foes || !b.front) return places[lane]
  const id = b.front[lane]
  return id === null ? 'the cleared lane' : kinds[b.foes[id].kind].name
}
export function laneTitle(b: Battle, lane: number) {
  return b.parts[lane].empty ? 'Clear' : laneName(b, lane)
}
export function foeText(f: Foe) {
  const { name, rule } = kinds[f.kind]
  return name + ' · hits ' + f.hit + ' · ' + rule
}
