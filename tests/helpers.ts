// Small fights and plans shared by the skirmish tests.
import type { Battle, Choice } from '../src/combat'
import type { Foe, Kind } from '../src/foes'

export const foe = (kind: Kind, hp = 10, extra: Partial<Foe> = {}): Foe => ({
  kind,
  hp,
  max: hp,
  hit: kind === 'beetle' ? 1 : 3,
  burst: kind === 'puffcap' ? 4 : undefined,
  ...extra,
})
export const team = [0, 1, 2]
export const plan = (b: Battle, choices: (Choice | null)[], order = b.plan.order) => ({
  ...b,
  plan: { order, choices: [...choices, null, null].slice(0, 5) },
})
// Brace, Root and Smother. Everyone shields themselves.
export const guard = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]
export const strike = [{ slot: 0 }, { slot: 0 }, { slot: 0 }]
