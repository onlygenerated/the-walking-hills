import type { Weapon } from './faces.ts'
import { random } from './random.ts'

export type Kind = 'longbarrow' | 'beetle' | 'puffcap'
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
}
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
}
export function pose(f: Foe, id: StanceId): Foe {
  const { hit, weak, tough, burst }: Stance = stances[id]
  return { ...f, stance: id, hit, weak, tough, burst }
}
// Roll a stance for the listed creatures, never the one they just had. Each
// creature has its own draw, so the seed and turn alone decide the luck.
export function rollStances(
  foes: Foe[],
  seed: number,
  turn: number,
  ids: (number | null)[] = foes.map((_, id) => id),
) {
  const r = random(seed + Math.imul(turn, 51137) + 30211)
  return foes.map((f, id) => {
    let ball = r()
    if (!f.hp || !ids.includes(id)) return f
    const open = (Object.keys(stances) as StanceId[]).filter(
      (s) => stances[s].kind === f.kind && s !== f.stance,
    )
    ball *= open.reduce((n, s) => n + stances[s].odds, 0)
    return pose(f, open.find((s) => (ball -= stances[s].odds) < 0) ?? open[0])
  })
}
