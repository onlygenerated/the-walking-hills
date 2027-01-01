import type { Weapon } from './faces.ts'
import { random } from './random.ts'

export type Kind = 'longbarrow' | 'beetle' | 'puffcap' | 'boar'
type Traits = {
  name: string
  // Spare damage from a falling creature that makes this one run away.
  // Without a nerve it never runs.
  nerve?: number
}
export const kinds: Record<Kind, Traits> = {
  longbarrow: { name: 'Longbarrow' },
  beetle: { name: 'Glow beetle', nerve: 3 },
  puffcap: { name: 'Puffcap', nerve: 5 },
  boar: { name: 'Moss boar' },
}
// Damage in one round that stops a pawing boar from charging.
export const breakAt = 16
// What a stance decides for one round.
type Numbers = {
  hit: number
  weak?: Weapon | 'All'
  // Takes half damage from every other weapon.
  tough?: Weapon
  // Damage to the hero in front when this creature falls, instead of its hit.
  burst?: number
}
type Stance = Numbers & { kind: Kind; name: string; odds: number }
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
  // The boar takes turns by what happens to it. A stance with no odds is never
  // rolled. Only the fight rules put the boar in it.
  swing: {
    kind: 'boar',
    name: 'Tusk swing',
    odds: 1,
    hit: 4,
    weak: 'Burn',
  },
  paw: {
    kind: 'boar',
    name: 'Pawing',
    odds: 1,
    hit: 0,
    weak: 'Pierce',
  },
  charge: {
    kind: 'boar',
    name: 'Charge',
    odds: 0,
    hit: 7,
  },
  dazed: {
    kind: 'boar',
    name: 'Dazed',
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
  // Lanes this enemy needs side by side. One if left out.
  wide?: number
  // The lane a pawing or charging boar has picked, counted from its left side.
  aim?: number
}
// The formation lane a creature in front has aimed at. A creature squeezed into
// fewer lanes keeps aiming at one it still fills.
export function aimedLane(f: Foe, front: (number | null)[], id: number) {
  const width = front.filter((x) => x === id).length
  return front.indexOf(id) + Math.min(f.aim ?? 0, width - 1)
}
// What a creature in front deals to one of its lanes. A charge only runs down
// the lane it aimed at.
export function hitOn(
  f: Foe,
  front: (number | null)[],
  id: number,
  lane: number,
) {
  return f.stance === 'charge' && lane !== aimedLane(f, front, id) ? 0 : f.hit
}
export function pose(f: Foe, id: StanceId): Foe {
  const { hit, weak, tough, burst }: Stance = stances[id]
  const aim = id === 'paw' || id === 'charge' ? f.aim : undefined
  return { ...f, stance: id, hit, weak, tough, burst, aim }
}
// Roll a stance for the listed creatures, never the one they just had. Each
// creature has its own draw, so the seed and turn alone decide the luck.
// `settled` names the stances the last round has already decided.
export function rollStances(
  foes: Foe[],
  seed: number,
  turn: number,
  ids: (number | null)[] = foes.map((_, id) => id),
  settled: Partial<Record<number, StanceId>> = {},
) {
  const r = random(seed + Math.imul(turn, 51137) + 30211)
  // A separate draw for aim leaves the other creatures' luck alone.
  const aims = random(seed + Math.imul(turn, 51137) + 60013)
  return foes.map((f, id) => {
    let ball = r()
    const side = aims() < 0.5 ? 0 : 1
    if (!f.hp || !ids.includes(id)) return f
    const open = (Object.keys(stances) as StanceId[]).filter(
      (s) => stances[s].kind === f.kind && s !== f.stance,
    )
    ball *= open.reduce((n, s) => n + stances[s].odds, 0)
    const next =
      settled[id] ?? open.find((s) => (ball -= stances[s].odds) < 0) ?? open[0]
    return pose(next === 'paw' ? { ...f, aim: side } : f, next)
  })
}
