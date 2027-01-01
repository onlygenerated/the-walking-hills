import { setupSkirmish } from './combat.ts'
import { rollStances, type Foe, type Kind } from './foes.ts'
import { random } from './random.ts'
import { key, type Run } from './run.ts'

// Pike, Warden and Cinder.
export const party = [0, 1, 2]
const beetle = (hp: number) => ({ kind: 'beetle' as Kind, hp })
const puffcap = (hp: number) => ({ kind: 'puffcap' as Kind, hp })
export const fights = {
  edge: {
    name: 'Hollow’s Edge',
    roster: [beetle(16), puffcap(14), puffcap(14)],
  },
  hollow: {
    name: 'Glowcap Hollow',
    roster: [beetle(17), beetle(17), puffcap(15), puffcap(15)],
  },
}
export type FightId = keyof typeof fights
export const fightIds = Object.keys(fights) as FightId[]
// Each fight saves on its own, next to the journey.
export const fightKey = (id: FightId) => key + '.' + id
// The seed decides who stands where, who waits and every stance.
export function startSkirmish(seed: number, fight: FightId = 'hollow'): Run {
  const r = random(seed + 77291)
  const foes: Foe[] = fights[fight].roster.map((f) => ({
    ...f,
    max: f.hp,
    hit: 0,
  }))
  for (let i = foes.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[foes[i], foes[j]] = [foes[j], foes[i]]
  }
  return {
    kind: fight,
    seed,
    stage: 0,
    b: setupSkirmish(party, rollStances(foes, seed, 1)),
    mode: 'fight',
    lengths: [],
    offers: [],
  }
}
