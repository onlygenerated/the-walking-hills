// The 20 creature traits, as data like the items, and what they do at the end
// of a round. Only creatures made in the monster lab have any. What a trait
// does to a strike or a hit is in preview() in src/combat.ts.
import type { Act, Battle, Field } from './combat.ts'
import { weapons, type Weapon } from './faces.ts'
import type { Foe, StanceId } from './foes.ts'
import type { ItemId } from './items.ts'

export type Numbers = Record<string, number>
export type Trait = {
  // The number in the design list, such as M1.
  code: string
  name: string
  group: 'attack' | 'guard' | 'weakness'
  // {n} and the like are filled in from the numbers.
  text: string
  n: Numbers
  // What each number is called on the lab page.
  labels: Record<string, string>
  // Added to the lab's strength estimate. Below 0 helps the party.
  worth: number
}
const trait = (
  code: string,
  name: string,
  group: Trait['group'],
  worth: number,
  text: string,
  n: Numbers = {},
  labels: Record<string, string> = {},
): Trait => ({ code, name, group, worth, text, n, labels })

export const traits = {
  swallow: trait('M1', 'Swallow', 'attack', 8,
    'If its hit gets through, the hero is inside it. They can only strike it, for {times}x, until it takes {free} damage and lets them go.',
    { times: 2, free: 8 }, { times: 'damage multiplier inside', free: 'damage to free them' }),
  pluck: trait('M2', 'Pluck', 'attack', 5,
    'If its hit gets through, it takes {n} resource from the bag. Beating it gives the resource back with its loot. If it runs, the resource is gone.',
    { n: 1 }, { n: 'resources taken' }),
  sap: trait('M3', 'Sap', 'attack', 4,
    'If its hit gets through, the action that hero used rests {n} more round.',
    { n: 1 }, { n: 'extra rest' }),
  shove: trait('M4', 'Shove', 'attack', 3,
    'If its hit gets through, the hero trades lanes with a neighbor.'),
  needle: trait('M5', 'Needle', 'attack', 5,
    '{n} damage always gets through a shield.',
    { n: 1 }, { n: 'damage through a shield' }),
  sting: trait('M6', 'Sting', 'attack', 6,
    'If its hit gets through, the hero loses {n} health each round until they are healed or the fight ends.',
    { n: 1 }, { n: 'health lost a round' }),
  simmer: trait('M7', 'Simmer', 'attack', 5,
    'Its hits grow by {n} each round that nothing hurts it.',
    { n: 2 }, { n: 'added to its hits' }),
  thorny: trait('M8', 'Thorny hide', 'guard', 5,
    'Each strike on it costs the striker {n} health.',
    { n: 1 }, { n: 'health lost a strike' }),
  bark: trait('M9', 'Bark plates', 'guard', 5,
    'The first strike on it each round deals {times}x.',
    { times: 0.5 }, { times: 'share of the first strike' }),
  shed: trait('M10', 'Shed', 'guard', 8,
    'The first time it falls, it comes back with {share}x of its health and is weak to everything.',
    { share: 0.33 }, { share: 'share of health it comes back with' }),
  split: trait('M11', 'Split', 'guard', 4,
    'At {share}x of its health it becomes two one-lane creatures, each with half of what is left.',
    { share: 0.5 }, { share: 'share of health it splits at' }),
  burrow: trait('M12', 'Burrow', 'guard', 6,
    'It gains a stance, Burrowed, where only strikes that reach two lanes can hit it.',
    { odds: 1, hit: 0 }, { odds: 'how likely Burrowed is', hit: 'hit while burrowed' }),
  shelter: trait('M13', 'Shelter', 'guard', 6,
    'Creatures beside it take {times}x while it stands.',
    { times: 0.5 }, { times: 'share of damage beside it' }),
  harden: trait('M14', 'Harden', 'guard', 4,
    'It takes {times}x from the weapon that hurt it most last round.',
    { times: 0.5 }, { times: 'share from that weapon' }),
  greedy: trait('M15', 'Greedy', 'weakness', -4,
    'Throw it any resource and it eats instead of hitting this round.'),
  topHeavy: trait('M16', 'Top-heavy', 'weakness', -6,
    'A strike that reaches two lanes knocks it over. Next round it has no hit and is weak to everything.'),
  drowsy: trait('M17', 'Drowsy', 'weakness', -4,
    'If nothing hurts it for a whole round, it is asleep for the next one.'),
  herd: trait('M18', 'Skittish herd', 'weakness', -3,
    'When one runs, every other one of its kind runs too.'),
  cracks: trait('M19', 'Cracks', 'weakness', -4,
    'Each strike on its weak spot makes every later strike on it deal {n} more.',
    { n: 1 }, { n: 'added for each crack' }),
  tinder: trait('M20', 'Dry tinder', 'weakness', -4,
    'Burn strikes on it also deal {share}x to the creatures beside it.',
    { share: 0.5 }, { share: 'share to each side' }),
} satisfies Record<string, Trait>
export type TraitId = keyof typeof traits
export const traitIds = Object.keys(traits) as TraitId[]
export const traitText = (id: TraitId, n: Numbers = traits[id].n) =>
  traits[id].text.replace(/\{(\w+)\}/g, (_, k) => String(n[k] ?? 0))

// The numbers of one trait, if this creature has it.
export const traitOf = (f: Foe, id: TraitId) => f.made?.traits?.[id]
// Whether any rule here can matter. Built-in creatures never get past this.
export const special = (b: Battle) =>
  !!b.foes?.some((f) => f.made?.traits) || !!b.stung?.some(Boolean)
// The creature in front that this hero is inside, or -1.
export const insideOf = (b: Battle, hero: number) =>
  b.foes?.findIndex(
    (f, id) => f.hp > 0 && f.ate?.hero === hero && b.front!.includes(id),
  ) ?? -1

// One time a trait did something, for the forecast and the report. n is the
// health, damage, rounds or resources it was worth, and what a guard spared.
export type Mark = { trait: TraitId; foe: number; hero?: number; n: number }

const up = (n: number) => Math.ceil(n - 1e-9) || 0
// Creatures that fall for the first time and come back.
export function comeBack(foes: Foe[], before: Foe[]) {
  const rose: number[] = []
  const next = foes.map((f, id) => {
    const t = traitOf(f, 'shed')
    if (!t || f.hp || !before[id].hp || f.shed || f.fled) return f
    rose.push(id)
    const hp = Math.min(f.max, Math.max(1, up(f.max * t.share)))
    return { ...f, hp, shed: true, weak: 'All' as const, tough: undefined }
  })
  return { foes: rose.length ? next : foes, rose }
}

type Round = {
  before: Field
  order: number[]
  acts: Act[]
  struck: number[]
  // Damage heroes took and their health, both by hero.
  loss: number[]
  hp: number[]
  bag: ItemId[]
  stung: number[]
}
// What traits leave behind once every hit has landed.
export function endRound(foes: Foe[], r: Round) {
  const { before, order, acts, struck, loss, hp } = r
  const marks: Mark[] = [],
    settled: Partial<Record<number, StanceId>> = {},
    sapped = hp.map(() => 0),
    stung = [...r.stung],
    shoved: number[] = [],
    bag = [...r.bag],
    parted: number[] = []
  const next = [...foes]
  const born: number[] = []
  const front = [...before.front]
  for (const id of new Set(before.front)) {
    if (id === null || !before.foes[id].hp || !next[id].hp) continue
    let f = next[id]
    const t = f.made?.traits
    if (!t) continue
    const mark = (trait: TraitId, n: number, hero?: number) =>
      marks.push({ trait, foe: id, n, ...(hero !== undefined && { hero }) })
    const lanes = before.front.flatMap((x, lane) => (x === id ? [lane] : []))
    const through = lanes.map((l) => order[l]).filter((h) => loss[h] > 0)
    const standing = through.filter((h) => hp[h] > 0)
    const hitting = acts.filter((a) =>
      a.hits.some((n, lane) => n > 0 && before.front[lane] === id),
    )
    if (f.ate) {
      const left = f.ate.left - struck[id]
      f = { ...f, ate: left > 0 && hp[f.ate.hero] ? { ...f.ate, left } : undefined }
    } else if (t.swallow) {
      const hero = standing.find((h) => !next.some((x) => x.hp && x.ate?.hero === h))
      if (hero !== undefined) {
        f = { ...f, ate: { hero, left: up(t.swallow.free) } }
        if (up(t.swallow.free) < 1) delete f.ate
        else mark('swallow', 1, hero)
      }
    }
    if (t.pluck && through.length) {
      const taken = bag.splice(0, up(t.pluck.n))
      if (taken.length) {
        f = { ...f, loot: [...(f.loot ?? []), ...taken] }
        mark('pluck', taken.length, through[0])
      }
    }
    for (const h of standing) {
      if (t.sap) {
        sapped[h] += up(t.sap.n)
        mark('sap', up(t.sap.n), h)
      }
      if (t.sting && t.sting.n) {
        stung[h] = Math.max(stung[h], up(t.sting.n))
      }
      if (t.shove) shoved.push(h)
    }
    if (t.simmer && !struck[id] && t.simmer.n) {
      f = { ...f, heat: (f.heat ?? 0) + up(t.simmer.n) }
      mark('simmer', up(t.simmer.n))
    }
    if (t.harden) {
      const by = weapons.map((w) =>
        hitting.reduce(
          (n, a) =>
            n +
            (a.face.effect === w
              ? a.hits.reduce((x, y, l) => x + (before.front[l] === id ? y : 0), 0)
              : 0),
          0,
        ),
      )
      const most = Math.max(...by)
      f = { ...f, hard: most ? (weapons[by.indexOf(most)] as Weapon) : undefined }
    }
    // Already down, it cannot be knocked over again.
    if (t.topHeavy && f.stance !== 'dazed' && hitting.some((a) => a.lanes.length > 1)) {
      settled[id] = 'dazed'
      mark('topHeavy', 1)
    }
    // A creature that slept this round wakes up.
    if (t.drowsy && !struck[id] && f.stance !== 'asleep') {
      settled[id] = 'asleep'
      mark('drowsy', 1)
    }
    if (t.split && !f.halved && f.hp > 1 && f.hp <= f.max * t.split.share) {
      // It lets go of whoever it held. The first half stays in its left lane
      // and the other takes the next open one, ahead of anyone waiting.
      const big = up(f.hp / 2),
        small = f.hp - big
      const half = (n: number): Foe =>
        ({ ...f, hp: n, max: n, wide: 1, halved: true, ate: undefined })
      f = half(big)
      born.push(next.length)
      next.push({ ...half(small), loot: [], aim: undefined })
      parted.push(id)
      for (const lane of lanes.slice(1)) front[lane] = null
      mark('split', small)
    }
    next[id] = f
  }
  // The stance already decided for a creature carries to its other half.
  parted.forEach((id, i) => {
    if (settled[id]) settled[born[i]] = settled[id]
  })
  return {
    foes: next,
    front,
    queue: [...born, ...before.queue],
    born,
    parted,
    settled,
    sapped,
    stung,
    shoved,
    bag,
    marks,
  }
}
export type Ending = ReturnType<typeof endRound>
// Heroes knocked into the next lane, or the one before at the right end. A hero
// who is held stays put, and so does a neighbor who is.
export function shove(order: number[], ending: Ending, locked: boolean[]) {
  const row = [...order]
  for (const h of ending.shoved) {
    const at = row.indexOf(h),
      to = at + 1 < row.length ? at + 1 : at - 1
    if (at < 0 || to < 0 || locked[h] || locked[row[to]]) continue
    ;[row[at], row[to]] = [row[to], row[at]]
    ending.marks.push({ trait: 'shove', foe: -1, hero: h, n: 1 })
  }
  return row
}
