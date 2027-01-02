// Heroes made in the builder: what they may hold, and a rough strength figure.
import { heroes, hpMax, kits, type Aim, type Effect, type Face } from '../faces.ts'
import type { Hero } from '../gear.ts'

export const builtin: Hero[] = heroes.map((name, h) => ({
  name,
  hp: hpMax[h],
  kit: kits[h],
}))
export const effects: Effect[] = ['Pierce', 'Crush', 'Burn', 'Shield', 'Heal', 'Boost']
export const isStrike = (e: Effect) => e === 'Pierce' || e === 'Crush' || e === 'Burn'
export const aimNames: Partial<Record<Aim, string>> = {
  here: 'its lane',
  side: 'two lanes',
  self: 'self',
  ally: 'one ally',
  any: 'anyone',
  near: 'a neighbor',
  pair: 'self and a neighbor',
  all: 'everyone',
}
// Where each kind of action can aim, as the rules allow. A boost on yourself
// alone would never reach a strike, so it is not offered.
export const aimsFor = (e: Effect): Aim[] =>
  isStrike(e)
    ? ['here', 'side']
    : e === 'Boost'
      ? ['ally', 'near', 'pair', 'all']
      : ['self', 'ally', 'any', 'near', 'pair', 'all']

// A hero needs one action that is always legal, or a run could get stuck.
export const steady = (f: Face) =>
  !f.rest &&
  (f.effect === 'Shield' || f.effect === 'Heal') &&
  ['self', 'any', 'all'].includes(f.aim)

export const blankHero = (name = ''): Hero => ({
  name,
  hp: 8,
  kit: [
    { name: 'Guard', effect: 'Shield', power: 2, rest: 0, aim: 'self' },
    ...Array.from({ length: 5 }, (_, i): Face => ({
      name: 'Action ' + (i + 2),
      effect: 'Pierce',
      power: 2,
      rest: 0,
      aim: 'here',
    })),
  ],
})

export const whole = (x: unknown, low: number, high: number, or: number) =>
  typeof x === 'number' && Number.isFinite(x)
    ? Math.min(high, Math.max(low, Math.round(x)))
    : or
// A hero from pasted or saved text, or null if it is not one.
export function readHero(x: any): Hero | null {
  const name = typeof x?.name === 'string' ? x.name.trim().slice(0, 16) : ''
  if (!name || !Array.isArray(x.kit) || x.kit.length !== 6) return null
  const kit = x.kit.map((f: any, i: number): Face | null => {
    if (!effects.includes(f?.effect) || !aimsFor(f.effect).includes(f.aim))
      return null
    const guard = isStrike(f.effect) ? whole(f.guard, 0, 99, 0) : 0
    return {
      name:
        typeof f.name === 'string' && f.name.trim()
          ? f.name.trim().slice(0, 20)
          : 'Action ' + (i + 1),
      effect: f.effect,
      power: whole(f.power, 0, 99, 1),
      rest: whole(f.rest, 0, 9, 0),
      aim: f.aim,
      ...(guard && { guard }),
    }
  })
  if (kit.includes(null)) return null
  return { name, hp: whole(x.hp, 1, 99, 8), kit: kit as Face[] }
}
// What is wrong with a hero being built, or ''.
export function heroError(hero: Hero) {
  if (!hero.name.trim()) return 'Give the hero a name.'
  if (heroes.some((n) => n.toLowerCase() === hero.name.trim().toLowerCase()))
    return hero.name.trim() + ' is a built-in hero. Use another name.'
  if (!hero.kit.some(steady))
    return 'One action must be a shield or heal on self, anyone or everyone, with rest 0.'
  return ''
}

// A rough figure for comparing heroes. Over six rounds it picks the biggest
// ready action each time, once for strikes only and once for help only. It
// counts two lanes twice and a whole party three times, and knows nothing
// about weak spots or position.
const reach = (f: Face) =>
  f.aim === 'side' || f.aim === 'pair' ? 2 : f.aim === 'all' ? 3 : 1
function perRound(kit: Face[], wanted: (f: Face) => boolean) {
  const wait = kit.map(() => 0)
  let total = 0
  for (let round = 0; round < 6; round++) {
    let best = -1,
      value = 0
    kit.forEach((f, i) => {
      if (wait[i] || !wanted(f)) return
      const v = f.power * reach(f) + (f.guard ?? 0)
      if (v > value) [best, value] = [i, v]
    })
    wait.forEach((n, i) => (wait[i] = Math.max(0, n - 1)))
    if (best >= 0) wait[best] = kit[best].rest
    total += value
  }
  return total / 6
}
export function strength(hero: Hero) {
  const strike = perRound(hero.kit, (f) => isStrike(f.effect)),
    help = perRound(hero.kit, (f) => !isStrike(f.effect))
  const one = (n: number) => Math.round(n * 10) / 10
  return {
    health: hero.hp,
    strike: one(strike),
    help: one(help),
    total: Math.round(hero.hp + 3 * strike + 2 * help),
  }
}
