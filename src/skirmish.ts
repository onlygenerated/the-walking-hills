import { setupSkirmish } from './combat.ts'
import type { Foe } from './foes.ts'
import { random } from './random.ts'
import { key, type Run } from './run.ts'

export const skirmishKey = key + '.skirmish'
export const skirmishName = 'Glowcap Hollow'
// Pike, Warden and Cinder.
export const party = [0, 1, 2]
export const roster: Omit<Foe, 'max'>[] = [
  { kind: 'beetle', hp: 15, hit: 1, weak: 'Pierce' },
  { kind: 'beetle', hp: 15, hit: 1, weak: 'Crush' },
  { kind: 'puffcap', hp: 13, hit: 3, weak: 'Burn' },
  { kind: 'puffcap', hp: 13, hit: 3, weak: 'Burn' },
]
// The seed only decides who stands where and who waits.
export function startSkirmish(seed: number): Run {
  const r = random(seed + 77291)
  const foes = roster.map((f) => ({ ...f, max: f.hp }))
  for (let i = foes.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[foes[i], foes[j]] = [foes[j], foes[i]]
  }
  return {
    kind: 'skirmish',
    seed,
    stage: 0,
    b: setupSkirmish(party, foes),
    mode: 'fight',
    lengths: [],
    offers: [],
  }
}
