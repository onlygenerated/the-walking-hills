// A full run from the first fight to the giant, by hand and with random play.
import { describe, it, expect } from 'vitest'
import { preview, type Battle } from '../src/combat'
import {
  arrange,
  canMove,
  fits,
  homes,
  kitOf,
  options,
  spend,
  unspent,
  usePiece,
  useOptions,
  type Hero,
  type Owned,
} from '../src/gear'
import { itemIds, items, inCategory, type ItemId } from '../src/items'
import { random } from '../src/random'
import { commit, foretell } from '../src/run'
import {
  bagRoom,
  enter,
  packBag,
  playRound,
  spoils,
  startTrip,
  stops,
  takeArtifact,
  takePiece,
  artifactHomes,
  type Settings,
  type Trip,
} from '../src/trip'

const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
type Draw = () => number
const pick = <T,>(r: Draw, row: T[]) => row[Math.floor(r() * row.length)]
// A legal plan with random gear thrown at it.
function randomPlan(b: Battle, r: Draw): Battle {
  for (let tries = 0; tries < 400; tries++) {
    let s = b
    for (const { id } of b.gear!.pieces)
      if (r() < 0.6) {
        const use = pick(r, useOptions(s, id))
        if (use) s = usePiece(s, use)
      }
    const order = [...b.plan.order]
    const i = Math.floor(r() * order.length),
      j = Math.floor(r() * order.length)
    if (canMove(b, order[i]) && canMove(b, order[j]))
      [order[i], order[j]] = [order[j], order[i]]
    s = { ...s, plan: { ...s.plan, order } }
    const seen = arrange(s)
    s = {
      ...s,
      plan: {
        ...s.plan,
        choices: s.hp.map((_, h) => pick(r, options(seen, h)) ?? null),
      },
    }
    // Loose heartstring can ready a piece after it, and Tendril needs a choice
    // to differ from, so try the pieces once more.
    for (const { id } of b.gear!.pieces)
      if (r() < 0.4) {
        const use = pick(r, useOptions(s, id))
        if (use) s = usePiece(s, use)
      }
    for (const id of unspent(s))
      if (r() < 0.5) {
        const kit = kitOf(s)
        const who = s.plan.order.filter((h) => {
          const c = s.plan.choices[h]
          return c && s.hp[h] && fits(id, kit[h][c.slot])
        })
        if (who.length) s = spend(s, id, pick(r, who))
      }
    if (preview(s).valid) return s
  }
  throw Error('No legal plan')
}

// Everything that must hold after any round, whatever gear is in play.
function check(before: Trip, b: Battle) {
  const after = commit({ ...before.run, b })
  const p = preview(b)
  // Nothing the forecast shows turns out otherwise.
  const c = after.b
  expect(c.hp).toEqual(p.hp)
  expect(c.giant).toBe(p.left)
  expect(c.locked).toEqual(p.locked)
  if (c.foes) expect(c.foes.map((f) => f.hp)).toEqual(p.foes.map((f) => f.hp))
  for (const n of [...p.hp, ...p.damage, ...p.shield, ...p.hits, ...p.struck, p.left])
    expect(Number.isInteger(n) && n >= 0).toBe(true)
  c.hp.forEach((n, h) => expect(n).toBeLessThanOrEqual(c.maxHp![h]))
  c.foes?.forEach((f) => expect(f.hp).toBeLessThanOrEqual(f.max))
  expect(JSON.stringify(after)).not.toContain('arranged')
  // What a Glow gland shows comes true.
  for (const g of foretell({ ...before.run, b }))
    if (after.mode === 'fight') {
      if (g.part) expect(c.parts[g.id]).toEqual(g.part)
      else expect(c.foes![g.id].stance).toBe(g.stance)
    }
}
// Step a run to its end with random choices everywhere.
function wander(seed: number, settings: Settings, god = false) {
  const r = random(seed * 31 + 7)
  let t = startTrip(seed, settings),
    rounds = 0
  while (t.mode !== 'won' && t.mode !== 'lost') {
    if (t.mode === 'ahead') t = enter(t)
    else if (t.mode === 'bag') {
      const all = t.bag.map((_, i) => i).sort(() => r() - 0.5)
      t = packBag(t, all.slice(0, bagRoom(t)))
    } else if (t.mode === 'piece') t = takePiece(t, r() < 0.9 ? pick(r, t.offers) : undefined)
    else if (t.mode === 'artifact') {
      const id = pick(r, t.offers)
      t = takeArtifact(t, r() < 0.9 ? { id, ...pick(r, artifactHomes(t, id)) } : undefined)
    } else {
      // Immortal heroes see every fight, with random play.
      if (god) t = { ...t, run: { ...t.run, b: { ...t.run.b, hp: t.run.b.hp.map((n, h) => (n ? t.run.b.maxHp![h] : 0)) } } }
      const b = randomPlan(t.run.b, r)
      const before = t
      t = playRound({ ...t, run: { ...t.run, b } })
      check(before, b)
      if (rounds % 7 === 0) {
        const plain = clean({ ...before, run: { ...before.run, b } })
        expect(clean(playRound(plain))).toEqual(clean(t))
      }
      if (++rounds > 400) return { t, rounds }
    }
  }
  return { t, rounds }
}

it('goes through seven fights with a choice after each boss', () => {
  // Play it with very strong heroes so every stop is reached.
  const settings: Settings = { tuning: { waspNest: { good: { power: 60 }, bad: { cost: 0 } } }, artifacts: [{ id: 'waspNest' }] }
  for (let seed = 1; seed <= 12; seed++) {
    const r = random(seed)
    let t = startTrip(seed, settings)
    const seen: string[] = []
    while (t.mode !== 'won' && t.mode !== 'lost') {
      if (t.mode === 'ahead') {
        seen.push(stops[t.at])
        if (t.run.b.foes) expect(t.run.b.foes.every((f) => f.loot!.length > 0)).toBe(true)
        t = enter(t)
      } else if (t.mode === 'bag') t = packBag(t, t.bag.map((_, i) => i).slice(-bagRoom(t)))
      else if (t.mode === 'piece') {
        seen.push('piece')
        expect(t.offers.length).toBe(3)
        t = takePiece(t, t.offers[0])
      } else if (t.mode === 'artifact') {
        expect(t.offers.length).toBe(3)
        seen.push('artifact')
        t = takeArtifact(t, { id: t.offers[0], ...artifactHomes(t, t.offers[0])[0] })
      } else t = playRound({ ...t, run: { ...t.run, b: randomPlan(t.run.b, r) } })
    }
    if (t.mode === 'lost') continue
    expect(seen.filter((s) => stops.includes(s as never))).toEqual(stops)
    expect(seen.filter((s) => s === 'piece')).toHaveLength(3)
    for (const boss of ['wallow', 'boughs', 'floor'])
      expect(seen.slice(seen.indexOf(boss) + 1, seen.indexOf(boss) + 3)).toEqual(['piece', 'artifact'])
    expect(t.pieces).toHaveLength(3)
    expect(t.lengths).toHaveLength(7)
    // Everyone is at the giant, and nobody is before it.
    expect(t.run.b.gear!.party).toEqual([0, 1, 2, 3, 4])
  }
})
it('leaves the loot of a creature that ran', () => {
  const t = startTrip(3)
  const foes = t.run.b.foes!.map((f, i) => ({ ...f, hp: 0, fled: i === 0 }))
  const s = { ...t, run: { ...t.run, b: { ...t.run.b, foes } } }
  expect(spoils(s)).toEqual(foes.slice(1).flatMap((f) => f.loot))
})
it('is the same run for the same seed, and leaves out what is off', () => {
  expect(startTrip(9)).toEqual(startTrip(9))
  const off = itemIds.filter((id) => id !== 'resin' && items[id].category === 'resource')
  const t = startTrip(9, { off })
  expect(t.run.b.foes!.map((f) => f.loot)).toEqual(
    t.run.b.foes!.map((f) => (f.kind === 'beetle' ? ['resin'] : [])),
  )
})
it('does not save between fights what only lasts for one', () => {
  const { t } = wander(2, {}, true)
  expect(t.at).toBeGreaterThan(0)
  expect(t.run.b.turn).toBeGreaterThan(1)
})

const maker = (r: Draw): Hero => ({
  name: 'Maker',
  hp: 4 + Math.floor(r() * 12),
  kit: Array.from({ length: 6 }, (_, i) => {
    const effect = pick(r, ['Pierce', 'Crush', 'Burn', 'Heal', 'Shield', 'Boost'] as const)
    const strike = ['Pierce', 'Crush', 'Burn'].includes(effect)
    return {
      name: 'Act ' + i,
      effect,
      power: 1 + Math.floor(r() * 8),
      rest: Math.floor(r() * 3),
      aim: strike ? pick(r, ['here', 'side'] as const)
        : effect === 'Boost' ? 'ally' as const
          : pick(r, ['self', 'ally', 'any', 'near', 'pair', 'all'] as const),
    }
  }),
})
describe('random runs never break', () => {
  it('with the normal game', () => {
    for (let seed = 1; seed <= 40; seed++) wander(seed, {})
  })
  // Any pieces and artifacts, many at once, with refilled bags.
  it('with random gear sets', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const r = random(seed + 5000)
      const some = (c: 'resource' | 'piece' | 'artifact', n: number) =>
        inCategory(c).filter(() => r() < n / 20)
      const base = startTrip(seed)
      const artifacts: Owned[] = some('artifact', 6).map((id) => ({ id, ...pick(r, homes(base.run.b, id)) }))
      wander(seed, { bag: some('resource', 12), pieces: some('piece', 6), artifacts }, seed % 2 === 0)
    }
  }, 60000)
  it('with made-up heroes and odd numbers', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = random(seed + 9000)
      const roster = Array.from({ length: 2 + Math.floor(r() * 5) }, () => maker(r))
      const ids = roster.map((_, i) => i)
      const party = ids.slice(0, 1 + Math.floor(r() * 3)),
        giantParty = ids.slice(0, 5)
      const tuning = Object.fromEntries(
        itemIds.map((id: ItemId) => {
          const odd = (row: object) =>
            Object.fromEntries(Object.entries(row).map(([k, n]) => [k, Math.round(n * r() * 30) / 10]))
          return [id, { good: odd(items[id].good), bad: odd(items[id].bad) }]
        }),
      )
      // Counts stay whole numbers of 1 or more.
      tuning.curledQuill.good = { repeat: 1 + Math.floor(r() * 3) }
      tuning.softStep.good = { asleep: 1 + Math.floor(r() * 3) }
      for (const id of ['tightCoil', 'blackSap', 'curledQuill']) 
        tuning[id].bad = { [id === 'tightCoil' ? 'bind' : 'rest']: Math.floor(r() * 3) }
      wander(seed, { roster, party, giantParty, tuning, bag: inCategory('resource'), pieces: inCategory('piece').filter(() => r() < 0.3) }, seed % 2 === 0)
    }
  }, 60000)
})
