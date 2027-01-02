import type { Weapon } from './faces.ts'
import type { ItemId } from './items.ts'
import { random } from './random.ts'

export type Kind =
  | 'longbarrow'
  | 'beetle'
  | 'puffcap'
  | 'boar'
  | 'vine'
  | 'orchid'
  | 'root'
type Traits = {
  name: string
  // The name in a lane's bottom line.
  short?: string
  // Spare damage from a falling creature that makes this one run away.
  // Without a nerve it never runs.
  nerve?: number
  // May take the same stance twice running, so its next one is never certain.
  repeats?: boolean
  // The one the others depend on. When it falls they wither and the fight is
  // won, and when it waits it goes to the front of the line.
  heart?: boolean
}
export const kinds: Record<Kind, Traits> = {
  longbarrow: { name: 'Longbarrow' },
  beetle: { name: 'Glow beetle', nerve: 3 },
  puffcap: { name: 'Puffcap', nerve: 5 },
  boar: { name: 'Moss boar', repeats: true },
  vine: { name: 'Vine snake', repeats: true },
  orchid: {
    name: 'Strangler orchid',
    short: 'orchid',
    repeats: true,
    heart: true,
  },
  root: { name: 'Feeding root', repeats: true },
}
// What a stance decides for one round.
type Numbers = {
  hit: number
  weak?: Weapon | 'All'
  // Takes half damage from every other weapon.
  tough?: Weapon
  // Damage to the hero in front when this creature falls, instead of its hit.
  burst?: number
  // Health this creature gives the heart if it is in front and still standing
  // at the end of the round.
  feeds?: number
}
// A stance without a kind fits any creature.
type Stance = Numbers & { kind?: Kind; name: string; odds: number }
export const stances = {
  watchful: {
    kind: 'beetle',
    name: 'Watchful',
    odds: 3,
    hit: 2,
    weak: 'Crush',
  },
  shelled: {
    kind: 'beetle',
    name: 'Shelled up',
    odds: 2,
    hit: 0,
    tough: 'Crush',
  },
  lunge: {
    kind: 'beetle',
    name: 'Biting lunge',
    odds: 3,
    hit: 6,
    weak: 'Pierce',
  },
  standing: {
    kind: 'puffcap',
    name: 'Standing',
    odds: 3,
    hit: 4,
    weak: 'Burn',
    burst: 4,
  },
  swelling: {
    kind: 'puffcap',
    name: 'Swelling',
    odds: 2,
    hit: 0,
    weak: 'Pierce',
    burst: 7,
  },
  slumped: {
    kind: 'puffcap',
    name: 'Slumped',
    odds: 2,
    hit: 2,
    weak: 'All',
    burst: 4,
  },
  // A stance with no odds is never rolled. Only the fight rules put the boar
  // in it.
  swing: {
    kind: 'boar',
    name: 'Tusk swing',
    odds: 1,
    hit: 2,
    weak: 'Burn',
  },
  charge: {
    kind: 'boar',
    name: 'Charge',
    odds: 1,
    hit: 7,
    weak: 'Pierce',
  },
  dazed: {
    kind: 'boar',
    name: 'Dazed',
    odds: 0,
    hit: 0,
    weak: 'All',
  },
  // A snake only hits lanes it fills: a lash its two outer ones, a coil the
  // middle one.
  lash: {
    kind: 'vine',
    name: 'Lash',
    odds: 1,
    hit: 6,
    weak: 'Crush',
  },
  // A coil that takes any health holds that hero, and a squeeze follows.
  coil: {
    kind: 'vine',
    name: 'Coil',
    odds: 1,
    hit: 6,
    weak: 'Burn',
  },
  squeeze: {
    kind: 'vine',
    name: 'Squeeze',
    odds: 0,
    hit: 8,
    weak: 'All',
  },
  vineLash: {
    kind: 'orchid',
    name: 'Vine lash',
    odds: 1,
    hit: 6,
    weak: 'Crush',
  },
  bloom: {
    kind: 'orchid',
    name: 'In bloom',
    odds: 1,
    hit: 3,
    weak: 'Burn',
  },
  feeding: {
    kind: 'root',
    name: 'Feeding',
    odds: 1,
    hit: 0,
    weak: 'Pierce',
    feeds: 4,
  },
  thorned: {
    kind: 'root',
    name: 'Thorned',
    odds: 1,
    hit: 3,
    weak: 'Burn',
  },
  // Only a fight's first round can start like this. It is never rolled.
  asleep: {
    kind: undefined,
    name: 'Asleep',
    odds: 0,
    hit: 0,
    weak: 'All',
  },
} satisfies Record<string, Stance>
export type StanceId = keyof typeof stances
export type Foe = Numbers & {
  kind: Kind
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
}
// The formation lane a creature in front has aimed at. A creature squeezed into
// fewer lanes keeps aiming at one it still fills.
export function aimedLane(f: Foe, front: (number | null)[], id: number) {
  const width = front.filter((x) => x === id).length
  return front.indexOf(id) + Math.min(f.aim ?? 0, width - 1)
}
// What a creature in front deals to one lane. It never reaches a lane it does
// not fill. A charge and a squeeze go to one lane, a coil to the middle one, or
// the left of two, and a lash to the outer ones.
export function hitOn(
  f: Foe,
  front: (number | null)[],
  id: number,
  lane: number,
) {
  if (front[lane] !== id) return 0
  const at = lane - front.indexOf(id),
    width = front.filter((x) => x === id).length
  const reached =
    f.stance === 'charge' || f.stance === 'squeeze'
      ? lane === aimedLane(f, front, id)
      : f.stance === 'coil'
        ? at === Math.floor((width - 1) / 2)
        : f.stance !== 'lash' || at === 0 || at === width - 1
  return reached ? f.hit : 0
}
// A stance that keeps the hero it hurts from changing lanes.
export const holds = (f: Foe) => f.stance === 'coil'
export function pose(f: Foe, id: StanceId): Foe {
  const { hit, weak, tough, burst, feeds }: Stance = stances[id]
  const aim = id === 'charge' || id === 'squeeze' ? f.aim : undefined
  const dozed = undefined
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
    r() < odds && ids.includes(id)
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
) {
  const r = random(seed + Math.imul(turn, 51137) + 30211)
  // A separate draw for aim leaves the other creatures' luck alone.
  const aims = random(seed + Math.imul(turn, 51137) + 60013)
  return foes.map((f, id) => {
    let ball = r()
    const side = aims() < 0.5 ? 0 : 1
    if (!f.hp || !ids.includes(id)) return f
    // Posed again, in case an item changed its weakness for the round.
    if (keeps.includes(id) && f.stance)
      return { ...pose(f, f.stance), aim: f.aim, dozed: f.dozed }
    const open = (Object.keys(stances) as StanceId[]).filter(
      (s) =>
        stances[s].kind === f.kind &&
        (kinds[f.kind].repeats || s !== (f.dozed ?? f.stance)),
    )
    ball *= open.reduce((n, s) => n + stances[s].odds, 0)
    const next =
      settled[id] ?? open.find((s) => (ball -= stances[s].odds) < 0) ?? open[0]
    return pose(next === 'charge' ? { ...f, aim: side } : f, next)
  })
}
