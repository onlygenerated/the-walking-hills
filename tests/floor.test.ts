// Beating Floor: the strangler orchid and its feeding roots.
import { it, expect } from 'vitest'
import {
  setupSkirmish,
  preview,
  choose,
  swap,
  type Battle,
} from '../src/combat'
import { kinds, pose, stances, type Foe, type StanceId } from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { commit, type Run } from '../src/run'
import { laneThreat, quiet } from '../src/screen/words'
import { random } from '../src/random'
import { plan, team } from './helpers'

const orchid = (stance: StanceId = 'vineLash', hp = 28): Foe =>
  pose({ kind: 'orchid', hp, max: 28, hit: 0 }, stance)
const root = (stance: StanceId = 'feeding', hp = 11): Foe =>
  pose({ kind: 'root', hp, max: 11, hit: 0 }, stance)
// Lanes are root, orchid, root, and a third root waits.
const field = (
  heartHp = 20,
  left = root(),
  right = root(),
  heart: StanceId = 'vineLash',
) => setupSkirmish(team, [left, orchid(heart, heartHp), right, root()])
const run = (b: Battle, seed = 1): Run => ({
  ...startSkirmish(seed, 'floor'),
  b,
})
// Everyone shields only themselves, so nothing is struck.
const wait = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]
// Jab, Knock and Spark.
const open = [{ slot: 0 }, { slot: 0 }, { slot: 0 }]

it('opens with the orchid between two roots and a third waiting', () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 40; seed++) {
    const { b } = startSkirmish(seed, 'floor', 0)
    expect(b.foes!.map((f) => [f.kind, f.max])).toEqual([
      ['root', 11],
      ['orchid', 28],
      ['root', 11],
      ['root', 11],
    ])
    expect(b.front).toEqual([0, 1, 2])
    expect(b.queue).toEqual([3])
    b.foes!.forEach((f) => seen.add(f.stance!))
  }
  expect([...seen].sort()).toEqual(['bloom', 'feeding', 'thorned', 'vineLash'])
  expect(kinds.orchid.nerve).toBeUndefined()
  expect(kinds.root.nerve).toBeUndefined()
})
it('has the agreed stances', () => {
  expect(stances.vineLash).toMatchObject({ hit: 6, weak: 'Crush' })
  expect(stances.bloom).toMatchObject({ hit: 3, weak: 'Burn' })
  expect(stances.feeding).toMatchObject({ hit: 0, weak: 'Pierce', feeds: 4 })
  expect(stances.thorned).toMatchObject({ hit: 3, weak: 'Burn' })
})
it('hits only its own lane, and a waiting root hits nothing', () => {
  const b = field(20, root('thorned'), root(), 'bloom')
  expect(preview(b).hits).toEqual([3, 3, 0])
})
it('heals the orchid from each standing feeding root, up to its maximum', () => {
  const p = preview(plan(field(20), wait))
  expect(p.fed).toEqual([
    { from: 0, to: 1, amount: 4 },
    { from: 2, to: 1, amount: 4 },
  ])
  expect(p.foes[1].hp).toBe(28)
  expect(p.left).toBe(28 + 33)
  expect(preview(plan(field(26), wait)).fed).toEqual([
    { from: 0, to: 1, amount: 2 },
  ])
  expect(preview(plan(field(28), wait)).fed).toEqual([])
  // Thorned roots feed nothing.
  const dry = field(20, root('thorned'), root('thorned'))
  expect(preview(plan(dry, wait)).fed).toEqual([])
})
it('says a root heals only when it will', () => {
  const b = plan(field(20), wait)
  expect(laneThreat(b, preview(b), 0)).toBe('Heals orchid 4')
  const full = plan(field(28), wait)
  expect(quiet(laneThreat(full, preview(full), 0))).toBe('')
})
it('gets nothing from a root that is cut this round', () => {
  // Pike's Jab does 4 to a feeding root.
  const p = preview(plan(field(20, root('feeding', 4)), open))
  expect(p.foes[0].hp).toBe(0)
  expect(p.fed.map((x) => x.from)).toEqual([2])
})
it('heals after the damage', () => {
  // Knock does 4 to a lashing orchid, then both roots feed it.
  const p = preview(plan(field(28), open))
  expect(p.struck[1]).toBe(4)
  expect(p.foes[1].hp).toBe(28)
})
it('cannot heal a beaten orchid, and every root withers', () => {
  const s = plan(field(4), open)
  const p = preview(s)
  expect(p.foes[1].hp).toBe(0)
  expect(p.fed).toEqual([])
  expect(p.left).toBe(0)
  expect(p.foes.map((f) => !!f.withered)).toEqual([true, false, true, true])
  expect(p.hits).toEqual([0, 0, 0])
  expect(commit(run(s)).mode).toBe('won')
})
it('puts the orchid first in line when its hero falls, still fed', () => {
  const b = field(10)
  b.hp[1] = 1
  const s = plan(b, [wait[0], { slot: 0 }, wait[2]])
  const p = preview(s)
  expect(p.hp[1]).toBe(0)
  expect(p.next!.field.front).toEqual([0, 2])
  expect(p.next!.field.queue).toEqual([1, 3])
  // Knock did 4, then 4 from each root.
  expect(p.foes[1].hp).toBe(14)
  const next = commit(run(s)).b
  expect(next.queue).toEqual([1, 3])
  expect(next.foes![1].hp).toBe(14)
})
it('keeps feeding the waiting orchid, then sends it in before the spare', () => {
  const b = field(10)
  b.front = [0, 2]
  b.queue = [1, 3]
  b.hp[1] = 0
  b.plan = { ...b.plan, order: [0, 2] }
  b.parts = [
    { hit: 0, weak: 'Pierce' },
    { hit: 0, weak: 'Pierce' },
  ]
  const idle = preview(plan(b, [{ slot: 2 }, null, { slot: 3 }], [0, 2]))
  expect(idle.foes[1].hp).toBe(18)
  b.foes![0].hp = 4
  const cut = preview(plan(b, [{ slot: 0 }, null, { slot: 3 }], [0, 2]))
  expect(cut.next!.field.front).toEqual([1, 2])
  expect(cut.next!.field.queue).toEqual([3])
  expect(cut.foes[1].hp).toBe(14)
})
it('rolls both stances for each, and may repeat them', () => {
  const seen = new Map<string, Set<string>>()
  let repeats = 0
  for (let seed = 1; seed < 60; seed++) {
    const a = startSkirmish(seed, 'floor')
    const b = commit(run(plan(a.b, wait), seed)).b
    b.foes!.slice(0, 3).forEach((f, id) => {
      if (f.stance === a.b.foes![id].stance) repeats++
      seen.set(f.kind, (seen.get(f.kind) ?? new Set()).add(f.stance!))
    })
    expect(b.foes![3].stance).toBe(a.b.foes![3].stance)
  }
  expect(repeats).toBeGreaterThan(20)
  expect(seen.get('orchid')!.size).toBe(2)
  expect(seen.get('root')!.size).toBe(2)
})
it('forecasts exactly what commit does', () => {
  let fed = 0,
    sentBack = 0
  for (let seed = 1; seed <= 300; seed++) {
    const r = random(seed)
    const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
    let game = startSkirmish(seed, 'floor')
    while (game.mode === 'fight') {
      let b = swap(game.b, pick(game.b.plan.order), pick(game.b.plan.order))
      let tries = 0
      while (!preview(b).valid) {
        expect(tries++).toBeLessThan(5000)
        const h = pick(b.plan.order)
        b = choose(b, h, {
          slot: Math.floor(r() * 6),
          target: pick(b.plan.order),
          side: pick([-1, 1]),
        })
      }
      const p = preview(b)
      fed += p.fed.length
      const saved = JSON.parse(JSON.stringify({ ...game, b }))
      expect(preview(saved.b)).toEqual(p)
      game = commit(saved)
      expect(game.b.hp).toEqual(p.hp)
      expect(game.b.giant).toBe(p.left)
      expect(game.b.foes!.map((f) => f.hp)).toEqual(p.foes.map((f) => f.hp))
      expect(game.b.foes![1].hp).toBeLessThanOrEqual(28)
      if (game.mode !== 'fight') break
      if (game.b.queue![0] === 1) sentBack++
      expect(game.b.turn).toBeLessThan(200)
    }
  }
  expect(fed).toBeGreaterThan(100)
  expect(sentBack).toBeGreaterThan(0)
})
