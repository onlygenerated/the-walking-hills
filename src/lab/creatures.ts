// Creatures and fights made in the lab: what they may hold, what is wrong with
// one, and a rough strength figure.
import { kinds, stancesOf, type Creature, type Kind, type Reach, type Stance } from '../creatures.ts'
import { weapons, type Weapon } from '../faces.ts'
import type { Member } from '../trip.ts'
import { traitIds, traits, type Numbers, type TraitId } from '../traits.ts'
import { whole } from './heroes.ts'

export const models: Kind[] = ['beetle', 'puffcap', 'boar', 'vine', 'orchid', 'root']
// Health each built-in creature has in its own fight.
export const usualHealth: Partial<Record<Kind, number>> = {
  beetle: 16, puffcap: 14, boar: 32, vine: 50, orchid: 28, root: 11,
}
export const copyOf = (kind: Kind): Creature => ({
  ...kinds[kind],
  hp: usualHealth[kind] ?? 20,
  like: kind,
  stances: Object.fromEntries(
    Object.entries(stancesOf(kind)).map(([id, { kind: _, ...s }]) => [id, { ...s }]),
  ),
})
export const blankStance = (name: string): Stance => ({ name, odds: 1, hit: 3, weak: 'Pierce' })
export const blankCreature = (): Creature => ({
  name: '',
  hp: 16,
  stances: { s1: blankStance('Stance 1'), s2: { ...blankStance('Stance 2'), weak: 'Crush' } },
})
export const maxStances = 6
export const maxFoes = 6
export const reachNames: Record<Reach, string> = {
  all: 'all its lanes',
  outer: 'its outer lanes',
  middle: 'its middle lane',
  one: 'one, chosen each round',
}
export const followNames = {
  always: 'always',
  held: 'after holding a hero',
  blocked: 'after a full block',
}
// Stances any creature can be put in, besides its own.
export const shared: Record<string, string> = { dazed: 'Dazed', asleep: 'Asleep' }
export function freeStanceId(c: Creature) {
  let n = 1
  while (c.stances['s' + n]) n++
  return 's' + n
}

// The creature as the fight rules want it, with its Burrowed stance.
export function finish(c: Creature): Creature {
  const t = c.traits?.burrow
  if (!t) return c
  const burrowed: Stance = { name: 'Burrowed', odds: t.odds, hit: t.hit, under: true }
  return { ...c, stances: { ...c.stances, burrowed } }
}
export function without(c: Creature, gone: TraitId[]): Creature {
  const left = Object.entries(c.traits ?? {}).filter(([id]) => !gone.includes(id as TraitId))
  const { burrowed, ...rest } = c.stances
  return {
    ...c,
    traits: left.length ? Object.fromEntries(left) : undefined,
    stances: gone.includes('burrow') ? rest : c.stances,
  }
}

// A number that may hold a fraction, for multipliers and shares.
const number = (x: unknown, or: number) =>
  typeof x === 'number' && Number.isFinite(x)
    ? Math.min(99, Math.max(0, Math.round(x * 100) / 100))
    : or
export const traitNumber = (id: TraitId, k: string, x: unknown) => {
  const usual = (traits[id].n as Numbers)[k]
  const fraction = ['times', 'share', 'odds'].includes(k)
  return fraction ? number(x, usual) : whole(x, 0, 99, usual)
}
const text = (x: unknown, size: number) =>
  typeof x === 'string' ? x.trim().slice(0, size) : ''
// A creature from pasted or saved text, or null if it is not one.
export function readCreature(x: any): Creature | null {
  const name = text(x?.name, 20)
  if (!name || !x.stances || typeof x.stances !== 'object') return null
  const rows = Object.entries<any>(x.stances)
    .filter(([id]) => /^[a-z]\w{0,11}$/i.test(id) && !(id in {}) && id !== 'asleep' && id !== 'burrowed')
    .slice(0, maxStances)
  if (!rows.length) return null
  const ids = [...rows.map(([id]) => id), ...Object.keys(shared)]
  const weapon = (w: unknown) => weapons.includes(w as Weapon)
  const stances = Object.fromEntries(
    rows.map(([id, s], i): [string, Stance] => {
      const burst = whole(s?.burst, 0, 99, 0),
        feeds = whole(s?.feeds, 0, 99, 0),
        then = s?.then
      return [id, {
        name: text(s?.name, 20) || 'Stance ' + (i + 1),
        odds: number(s?.odds, 1),
        hit: whole(s?.hit, 0, 99, 0),
        ...((weapon(s?.weak) || s?.weak === 'All') && { weak: s.weak }),
        ...(weapon(s?.tough) && { tough: s.tough }),
        ...(burst && { burst }),
        ...(feeds && { feeds }),
        ...(s?.reach !== 'all' && Object.keys(reachNames).includes(s?.reach) && { reach: s.reach }),
        ...(s?.holds === true && { holds: true }),
        ...(Object.keys(followNames).includes(then?.when) &&
          ids.includes(then.to) && { then: { when: then.when, to: then.to } }),
      }]
    }),
  )
  const own = Object.fromEntries(
    traitIds.flatMap((id) => {
      const n = x.traits?.[id]
      if (!n || typeof n !== 'object') return []
      return [[id, Object.fromEntries(
        Object.keys(traits[id].n).map((k) => [k, traitNumber(id, k, n[k])]),
      )]]
    }),
  )
  const nerve = whole(x.nerve, 0, 99, 0),
    wide = whole(x.wide, 1, 3, 1),
    carries = whole(x.carries, 0, 3, 1)
  // One name for each lane of a wide creature, or none and the plain ones show.
  const named = (row: unknown) => {
    const out = Array.isArray(row) && row.length === wide ? row.map((s) => text(s, 12)) : []
    return wide > 1 && out.length && out.every(Boolean) ? out : undefined
  }
  const parts = named(x.parts)
  const poses = Object.fromEntries(
    Object.entries(x.poses ?? {}).flatMap(([id, row]) => {
      const out = ids.includes(id) && named(row)
      return out ? [[id, out]] : []
    }),
  )
  return {
    name,
    hp: whole(x.hp, 1, 999, 16),
    ...(wide > 1 && { wide }),
    ...(parts && { parts }),
    ...(Object.keys(poses).length && { poses }),
    ...(nerve && { nerve }),
    ...(x.repeats === true && { repeats: true }),
    ...(x.heart === true && { heart: true }),
    ...(x.wakeful === true && { wakeful: true }),
    ...(carries !== 1 && { carries }),
    ...(x.boss === true && { boss: true }),
    ...(models.includes(x.like) && { like: x.like }),
    stances,
    ...(Object.keys(own).length && { traits: own }),
  }
}

// What stops a creature from being saved, or ''.
export function creatureError(c: Creature) {
  const name = c.name.trim()
  if (!name) return 'Give the creature a name.'
  if (Object.values(kinds).some((k) => k.name.toLowerCase() === name.toLowerCase()))
    return name + ' is a built-in creature. Use another name.'
  if (!Object.values(finish(c).stances).some((s) => s.odds > 0))
    return 'One stance needs a chance above 0.'
  for (const s of Object.values(c.stances))
    if (s.then && !c.stances[s.then.to] && !shared[s.then.to])
      return s.name + ' is followed by a stance that is gone.'
  return ''
}
// What will play oddly. It can still be saved.
export function creatureNotes(creature: Creature) {
  const c = finish(creature),
    all = Object.entries(c.stances),
    rolled = all.filter(([, s]) => s.odds > 0),
    out: string[] = []
  const reached = (id: string): boolean =>
    all.some(([other, s]) => other !== id && s.then?.to === id)
  if (rolled.length && rolled.every(([, s]) => s.under))
    out.push('Only strikes that reach two lanes can ever hit it. A party without one cannot beat it.')
  if (!all.some(([, s]) => s.hit || s.burst) && !c.traits?.thorny)
    out.push('It never hurts anyone.')
  for (const [id, s] of all) {
    if (!s.odds && !reached(id) && id !== 'dazed')
      out.push(s.name + ' has no chance and follows nothing, so it is never seen.')
    if (s.holds && !s.hit) out.push(s.name + ' has no hit, so it holds no one.')
    if (s.then?.when === 'held' && !s.holds)
      out.push(s.name + ' is followed by a stance after a hold, but it does not hold.')
    if (s.then?.when === 'blocked' && !s.hit)
      out.push(s.name + ' has no hit to block, so nothing follows it.')
  }
  if (c.hp > 150) out.push('With this much health, fights may not finish.')
  return out
}

const reaches = (c: Creature, s: Stance) =>
  !s.reach || s.reach === 'all'
    ? (c.wide ?? 1)
    : s.reach === 'outer' ? Math.min(2, c.wide ?? 1) : 1
// What it does in an average round, by how likely each stance is.
export function average(creature: Creature, of: (s: Stance, c: Creature) => number) {
  const c = finish(creature),
    rolled = Object.values(c.stances).filter((s) => s.odds > 0),
    all = rolled.reduce((n, s) => n + s.odds, 0)
  return all ? rolled.reduce((n, s) => n + s.odds * of(s, c), 0) / all : 0
}
// A rough figure for comparing creatures: health + 3 x hit + 2 x healing + a
// fixed amount for each trait, below 0 for a weakness.
export function creatureStrength(c: Creature) {
  const hit = average(c, (s, c) => s.hit * reaches(c, s)),
    heal = average(c, (s) => s.feeds ?? 0)
  const extra = Object.keys(c.traits ?? {}).reduce((n, id) => n + traits[id as TraitId].worth, 0)
  const one = (n: number) => Math.round(n * 10) / 10
  return {
    health: c.hp,
    hit: one(hit),
    heal: one(heal),
    traits: extra,
    total: Math.round(c.hp + 3 * hit + 2 * heal + extra),
  }
}

// A fight of built-in creatures, by kind, and made-up ones, by 'my:' and name.
export type LabFight = { name: string; foes: { who: string; hp: number }[] }
export const mine = (name: string) => 'my:' + name
export const nameOfMine = (who: string) => (who.startsWith('my:') ? who.slice(3) : '')
export function memberOf(
  { who, hp }: LabFight['foes'][number],
  creatures: Creature[],
): Member | null {
  const made = creatures.find((c) => mine(c.name) === who)
  if (made) return { kind: 'made', hp, made: finish(made) }
  return models.includes(who as Kind) ? { kind: who as Kind, hp } : null
}
export function readFight(x: any): LabFight | null {
  const name = text(x?.name, 24)
  if (!name || !Array.isArray(x.foes)) return null
  const foes = x.foes
    .filter((f: any) => models.includes(f?.who) || (typeof f?.who === 'string' && nameOfMine(f.who)))
    .slice(0, maxFoes)
    .map((f: any) => ({ who: f.who.slice(0, 23), hp: whole(f.hp, 1, 999, 16) }))
  return foes.length ? { name, foes } : null
}
export function fightError(f: LabFight, creatures: Creature[]) {
  if (!f.name.trim()) return 'Give the fight a name.'
  if (!f.foes.length) return 'Add at least one creature.'
  const gone = f.foes.find((x) => !memberOf(x, creatures))
  return gone ? 'Choose a creature in place of ' + nameOfMine(gone.who) + '.' : ''
}
export function fightNotes(f: LabFight, creatures: Creature[]) {
  const all = f.foes.flatMap((x) => memberOf(x, creatures) ?? [])
  const heal = all.slice(0, 3).reduce(
    (n, m) => n + average(m.made ?? copyOf(m.kind), (s) => s.feeds ?? 0),
    0,
  )
  return heal >= 10
    ? ['The first three heal about ' + Math.round(heal) + ' a round, which is about what three heroes deal.']
    : []
}
