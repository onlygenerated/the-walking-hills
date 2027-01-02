// Every creature as plain data: what it is and the stances it takes. The rules
// in src/foes.ts and src/combat.ts read this and never ask which creature it is,
// so one made in the monster lab plays by the same rules as the built-in ones.
import type { Weapon } from './faces.ts'
import type { ItemId } from './items.ts'
import type { Numbers as TraitNumbers, TraitId } from './traits.ts'

export type Kind =
  | 'longbarrow'
  | 'beetle'
  | 'puffcap'
  | 'boar'
  | 'vine'
  | 'orchid'
  | 'root'
  // Made in the monster lab. It carries its own data in Foe.made.
  | 'made'
// What every creature is, apart from its stances.
type Basics = {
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
  // Lanes it needs side by side. One if left out.
  wide?: number
  // For a wide creature, the body part pictured in each of its lanes, left to
  // right. `poses` replaces them in the stances that are drawn differently.
  parts?: string[]
  poses?: Record<string, string[]>
  // Never found asleep at the start of a fight.
  wakeful?: boolean
  // Resources it carries on a full run. One if left out.
  carries?: number
  // A boss leaves a choice of its own pieces and an artifact.
  boss?: boolean
}
export const kinds: Record<Kind, Basics> = {
  longbarrow: { name: 'Longbarrow' },
  beetle: { name: 'Glow beetle', nerve: 3 },
  puffcap: { name: 'Puffcap', nerve: 5 },
  boar: {
    name: 'Moss boar',
    repeats: true,
    wide: 2,
    carries: 2,
    boss: true,
    parts: ['Tusks', 'Flank'],
    poses: {
      charge: ['Tusks', 'Haunch'],
      dazed: ['Head', 'Flank'],
      asleep: ['Head', 'Flank'],
    },
  },
  vine: {
    name: 'Vine snake',
    repeats: true,
    wide: 3,
    carries: 2,
    boss: true,
    parts: ['Left whip', 'Head', 'Right whip'],
    poses: {
      coil: ['Coils', 'Head', 'Tail'],
      squeeze: ['Left coil', 'Head', 'Right coil'],
      asleep: ['Left loop', 'Head', 'Right loop'],
    },
  },
  orchid: {
    name: 'Strangler orchid',
    short: 'orchid',
    repeats: true,
    heart: true,
    carries: 2,
    boss: true,
  },
  root: { name: 'Feeding root', repeats: true },
  made: { name: 'Made-up creature' },
}
// Which of its own lanes a stance hits. A middle with no center is the left of
// the two. One lane is drawn as the stance is rolled, or set by a hold.
export type Reach = 'all' | 'outer' | 'middle' | 'one'
// What a stance decides for one round.
export type Numbers = {
  hit: number
  weak?: Weapon | 'All'
  // Takes half damage from every other weapon.
  tough?: Weapon
  // Damage to the hero in front when this creature falls, instead of its hit.
  burst?: number
  // Health this creature gives the heart if it is in front and still standing
  // at the end of the round. With no heart, a
  // made-up creature gives it to the one that is hurt most.
  feeds?: number
}
// A stance without a kind fits any creature. One with no odds is never rolled:
// only the fight rules, or what follows another stance, put a creature in it.
export type Stance = Numbers & {
  kind?: Kind
  name: string
  odds: number
  // All of its lanes if left out.
  reach?: Reach
  // A hero it takes health from cannot change lanes next round.
  holds?: boolean
  // The stance that comes next for certain: always, after holding a hero, or
  // after its whole hit was blocked.
  then?: { when: 'always' | 'held' | 'blocked'; to: string }
  // Only strikes that reach two lanes can hit it.
  under?: boolean
}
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
    reach: 'one',
    then: { when: 'blocked', to: 'dazed' },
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
    reach: 'outer',
  },
  // A coil that takes any health holds that hero, and a squeeze follows.
  coil: {
    kind: 'vine',
    name: 'Coil',
    odds: 1,
    hit: 6,
    weak: 'Burn',
    reach: 'middle',
    holds: true,
    then: { when: 'held', to: 'squeeze' },
  },
  squeeze: {
    kind: 'vine',
    name: 'Squeeze',
    odds: 0,
    hit: 8,
    weak: 'All',
    reach: 'one',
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
// A whole creature: a built-in one put together from the tables above, or one
// made in the lab. Stances are listed by id.
export type Creature = Basics & {
  hp: number
  stances: Record<string, Stance>
  // Who it takes its resources and boss pieces from. Anything if left out.
  like?: Kind
  // Special rules, with every number filled in. See src/traits.ts.
  traits?: Partial<Record<TraitId, TraitNumbers>>
}
export const stancesOf = (kind: Kind): Record<string, Stance> =>
  Object.fromEntries(
    Object.entries<Stance>(stances).filter(([, s]) => s.kind === kind),
  )
export type StanceId = keyof typeof stances
