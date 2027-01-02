// How a creature takes a stance and who it hits. What each one is, is data in
// src/creatures.ts.
import {
  kinds,
  stances,
  type Creature,
  type Kind,
  type Numbers,
  type Stance,
  type StanceId,
} from './creatures.ts'
import type { Weapon } from './faces.ts'
import type { ItemId } from './items.ts'
import { random } from './random.ts'

export { kinds, stances, type Creature, type Kind, type Stance, type StanceId }
export type Foe = Numbers & {
  kind: Kind
  // The data of a made-up creature. Its kind is 'made'.
  made?: Creature
  hp: number
  max: number
  stance?: StanceId
  // Scared off rather than beaten. Its HP is 0 either way.
  fled?: boolean
  // The stance a sleeper would have had. Waking skips it like any last stance,
  // so its later luck is the same whether or not it slept.
  dozed?: StanceId
  // Died with the heart rather than from a hit. Its HP is 0.
  withered?: boolean
  // Lanes this enemy needs side by side. One if left out.
  wide?: number
  // The lane a charge or a squeeze goes to, counted from its left side.
  aim?: number
  // Resources it leaves if it is beaten rather than scared off. Full runs only.
  loot?: ItemId[]
  // The rest is set by traits, in src/traits.ts.
  heat?: number // added to every hit it has
  cracks?: number // added to every strike on it
  hard?: Weapon // the weapon it has hardened against
  shed?: boolean // has come back once
  halved?: boolean // is one of the two halves of another
  ate?: { hero: number; left: number } // who is inside, and the damage to free them
}
// What this creature is, built-in or made-up.
export const basics = (f: Foe) => f.made ?? kinds[f.kind]
export const stanceOf = (f: Foe, id = f.stance): Stance | undefined =>
  id && ((f.made?.stances[id] as Stance) ?? stances[id])
// Names for a wide creature that has none of its own.
export const plainParts = (wide: number) =>
  wide < 3 ? ['Head', 'Tail'] : ['Head', 'Body', 'Tail']
// The body part a wide creature has in one of its lanes. Nothing for a creature
// that fills one lane by nature. One squeezed into fewer lanes shows the parts
// at its ends, or the middle one when it has a single lane.
export function partName(
  f: Foe,
  front: (number | null)[],
  id: number,
  lane: number,
) {
  const c = basics(f),
    wide = f.wide ?? c.wide ?? 1
  if (wide < 2) return undefined
  const named = [c.poses?.[f.stance ?? ''], c.parts].find((p) => p?.length === wide)
  const parts = named ?? plainParts(wide)
  const width = front.filter((x) => x === id).length
  const at =
    width > 1
      ? Math.round(((lane - front.indexOf(id)) * (wide - 1)) / (width - 1))
      : Math.floor((wide - 1) / 2)
  return parts[at]
}
// The formation lane a creature in front has aimed at. A creature squeezed into
// fewer lanes keeps aiming at one it still fills.
export function aimedLane(f: Foe, front: (number | null)[], id: number) {
  const width = front.filter((x) => x === id).length
  return front.indexOf(id) + Math.min(f.aim ?? 0, width - 1)
}
// What a creature in front deals to one lane. It never reaches a lane it does
// not fill.
export function hitOn(
  f: Foe,
  front: (number | null)[],
  id: number,
  lane: number,
) {
  if (front[lane] !== id) return 0
  const at = lane - front.indexOf(id),
    width = front.filter((x) => x === id).length,
    reach = stanceOf(f)?.reach
  const reached =
    reach === 'one'
      ? lane === aimedLane(f, front, id)
      : reach === 'middle'
        ? at === Math.floor((width - 1) / 2)
        : reach !== 'outer' || at === 0 || at === width - 1
  return reached && f.hit ? f.hit + (f.heat ?? 0) : 0
}
// A stance that keeps the hero it hurts from changing lanes.
export const holds = (f: Foe) => !!stanceOf(f)?.holds
export function pose(f: Foe, id: StanceId): Foe {
  const { hit, burst, feeds, reach, ...s } = stanceOf(f, id)!
  const aim = reach === 'one' ? f.aim : undefined
  const dozed = undefined
  // Out of its old shell, everything hurts.
  const weak = f.shed ? 'All' : s.weak,
    tough = f.shed ? undefined : s.tough
  return { ...f, stance: id, hit, weak, tough, burst, feeds, aim, dozed }
}
export const sleepOdds = 1 / 3
// Put some of the listed creatures to sleep. Each has its own draw, apart from
// the stance and aim draws.
export function doze(
  foes: Foe[],
  seed: number,
  ids: (number | null)[],
  odds = sleepOdds,
) {
  const r = random(seed + 90053)
  return foes.map((f, id) =>
    r() < odds && ids.includes(id) && !basics(f).wakeful
      ? { ...pose(f, 'asleep'), dozed: f.stance }
      : f,
  )
}
// Roll a stance for the listed creatures, never the one they just had unless
// their kind repeats. Each creature has its own draw, so the seed and turn alone decide the luck.
// `settled` names the stances the last round has already decided.
export function rollStances(
  foes: Foe[],
  seed: number,
  turn: number,
  ids: (number | null)[] = foes.map((_, id) => id),
  settled: Partial<Record<number, StanceId>> = {},
  // Creatures that keep the stance they have.
  keeps: number[] = [],
  // Creatures whose aim is already on a hero they hold.
  gripping: number[] = [],
) {
  const r = random(seed + Math.imul(turn, 51137) + 30211)
  // A separate draw for aim leaves the other creatures' luck alone.
  const aims = random(seed + Math.imul(turn, 51137) + 60013)
  return foes.map((f, id) => {
    let ball = r()
    const side = Math.floor(aims() * (f.wide ?? 1))
    if (!f.hp || !ids.includes(id)) return f
    // Posed again, in case an item changed its weakness for the round.
    if (keeps.includes(id) && f.stance)
      return { ...pose(f, f.stance), aim: f.aim, dozed: f.dozed }
    const all = rollable(f)
    const fresh = basics(f).repeats
      ? all
      : all.filter(([s]) => s !== (f.dozed ?? f.stance))
    // A creature with a single stance has to repeat it.
    const open = fresh.length ? fresh : all
    ball *= open.reduce((n, [, s]) => n + s.odds, 0)
    const next = (settled[id] ??
      (open.find(([, s]) => (ball -= s.odds) < 0) ?? open[0])[0]) as StanceId
    return pose(
      stanceOf(f, next)!.reach === 'one' && !gripping.includes(id)
        ? { ...f, aim: side }
        : f,
      next,
    )
  })
}
// The stances a creature can roll.
const builtin = Object.entries<Stance>(stances)
function rollable(f: Foe) {
  const row = f.made
    ? Object.entries(f.made.stances)
    : builtin.filter(([, s]) => s.kind === f.kind)
  return row.filter(([, s]) => s.odds > 0)
}
