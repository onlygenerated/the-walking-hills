// Low Boughs and the vine snakes.
import { it, expect } from 'vitest'
import {
  setupSkirmish,
  preview,
  resolve,
  choose,
  swap,
  type Battle,
} from '../src/combat'
import { pose, rollStances, stances, type Foe, type StanceId } from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { commit, type Run } from '../src/run'
import { random } from '../src/random'
import { foe, plan, team } from './helpers'

const vine = (stance: StanceId, hp = 40): Foe =>
  pose({ kind: 'vine', hp, max: hp, hit: 0 }, stance)
// A creature that does nothing, to fill a lane.
const idler = () => foe('puffcap', 40, { hit: 0 })
const field = (...foes: Foe[]) => setupSkirmish(team, foes)
const run = (b: Battle, seed = 1): Run => ({
  ...startSkirmish(seed, 'boughs'),
  b,
})
// Jab, Knock and Spark. Nobody shields.
const open = [{ slot: 0 }, { slot: 0 }, { slot: 0 }]
// Brace, Root and Smother. Everyone shields themselves.
const guard = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]

it('opens with two snakes and a puffcap, one per lane', () => {
  const lanes = new Set<number>()
  for (let seed = 0; seed < 60; seed++) {
    const { b } = startSkirmish(seed, 'boughs')
    expect(b.foes!.map((f) => f.kind).sort()).toEqual([
      'puffcap',
      'vine',
      'vine',
    ])
    expect(b.queue).toEqual([])
    expect(b.plan.order).toEqual(team)
    expect(b.foes!.map((f) => f.max).sort()).toEqual([14, 18, 18])
    lanes.add(b.front!.findIndex((id) => b.foes![id!].kind === 'puffcap'))
    for (const f of b.foes!)
      if (f.kind === 'vine') expect(['lash', 'coil']).toContain(f.stance)
  }
  expect([...lanes].sort()).toEqual([0, 1, 2])
})
it('a lash hits beside itself and not in front', () => {
  const edge = field(vine('lash'), idler(), idler())
  expect(preview(edge).hits).toEqual([0, 5, 0])
  const middle = field(idler(), vine('lash'), idler())
  expect(preview(middle).hits).toEqual([5, 0, 5])
  const two = field(vine('lash'), idler(), vine('lash'))
  expect(preview(two).hits).toEqual([0, 10, 0])
  expect(preview(plan(two, open)).loss.slice(0, 3)).toEqual([0, 10, 0])
})
it('a lash reaches into a cleared lane', () => {
  const b = field(vine('lash'), foe('puffcap', 1), idler())
  b.front = [0, null, 2]
  b.foes![1].hp = 0
  b.parts[1] = { hit: 5, empty: true }
  expect(preview(b).hits).toEqual([0, 5, 0])
  expect(preview(plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 0 }])).loss[1]).toBe(
    0,
  )
  // The same through a turn: the lane clears and the next lash still lands.
  const s = plan(field(vine('lash'), foe('puffcap', 1)), [
    { slot: 2 },
    { slot: 0 },
    { slot: 3 },
  ])
  const next = resolve(s)
  expect(next.front).toEqual([0, null, null])
  expect(next.parts[1]).toEqual({ hit: 5, empty: true })
})
it('a lash adds to a burst in the same lane', () => {
  const b = field(vine('lash'), foe('puffcap', 1))
  expect(preview(plan(b, open)).hits[1]).toBe(4 + 5)
})
it('a coil that gets through holds the hero, and a squeeze follows', () => {
  const b = plan(field(vine('coil'), idler(), idler()), open)
  const p = preview(b)
  expect(p.loss[0]).toBe(4)
  expect(p.locked.slice(0, 3)).toEqual([true, false, false])
  expect(p.settled[0]).toBe('squeeze')
  for (let seed = 0; seed < 20; seed++) {
    const next = commit(run(b, seed)).b
    expect(next.foes![0].stance).toBe('squeeze')
    expect(next.foes![0].weak).toBe('All')
    expect(next.locked[0]).toBe(true)
    expect(next.parts[0].hit).toBe(6)
    // The held hero stays put, and the others may still trade places.
    expect(swap(next, 0, 1)).toBe(next)
    expect(swap(next, 1, 2)).not.toBe(next)
    const after = commit(run(plan(next, guard), seed)).b
    expect(['lash', 'coil']).toContain(after.foes![0].stance)
    // Squeezing holds no one.
    expect(after.locked.slice(0, 3)).toEqual([false, false, false])
  }
})
it('a blocked coil holds no one', () => {
  // Brace is 3 and Warden's Bulwark beside Pike adds 4.
  const s = plan(field(vine('coil'), idler(), idler()), [
    { slot: 2 },
    { slot: 2, target: 0 },
    { slot: 3 },
  ])
  const p = preview(s)
  expect(p.loss[0]).toBe(0)
  expect(p.locked[0]).toBe(false)
  expect(p.settled).toEqual({})
  expect(['lash', 'coil']).toContain(commit(run(s)).b.foes![0].stance)
})
it('a snake that falls or runs deals nothing and holds no one', () => {
  const falls = preview(plan(field(vine('coil', 1), idler(), idler()), open))
  expect(falls.foes[0].hp).toBe(0)
  expect(falls.hits).toEqual([0, 0, 0])
  expect(falls.locked[0]).toBe(false)
  expect(falls.settled).toEqual({})
  expect(
    preview(plan(field(idler(), vine('lash', 1), idler()), open)).hits[0],
  ).toBe(0)
  // Thrust leaves 4 spare, which is a snake's nerve.
  const runs = preview(
    plan(field(foe('puffcap', 1), vine('coil'), idler()), [
      { slot: 5 },
      { slot: 4 },
      { slot: 3 },
    ]),
  )
  expect(runs.foes[1].fled).toBe(true)
  expect(runs.hits[1]).toBe(0)
})
it('never rolls a squeeze on its own, and may repeat a stance', () => {
  const seen: string[] = []
  let foes = [vine('lash')]
  for (let turn = 2; turn < 200; turn++) {
    foes = rollStances(foes, 7, turn)
    seen.push(foes[0].stance!)
  }
  expect([...new Set(seen)].sort()).toEqual(['coil', 'lash'])
  expect(seen.some((s, i) => s === seen[i - 1])).toBe(true)
  expect(stances.squeeze.odds).toBe(0)
})
it('keeps the held hero with the snake when another lane closes', () => {
  // Pike falls while the snake in the middle coils Warden.
  const b = field(foe('puffcap', 40, { hit: 3 }), vine('coil'), idler())
  b.hp[0] = 1
  const next = commit(run(plan(b, open))).b
  expect(next.plan.order).toEqual([1, 2])
  expect(next.front![0]).toBe(1)
  expect(next.locked[1]).toBe(true)
  expect(next.foes![1].stance).toBe('squeeze')
  expect(next.parts[0].hit).toBe(6)
  expect(swap(next, 1, 2)).toBe(next)
})
it('shows before committing everything that commit does', () => {
  let holds = 0,
    squeezes = 0,
    closed = 0
  for (let seed = 1; seed <= 300; seed++) {
    const r = random(seed)
    const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
    let game = startSkirmish(seed, 'boughs')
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
      const saved = JSON.parse(JSON.stringify({ ...game, b }))
      expect(preview(saved.b)).toEqual(p)
      game = commit(saved)
      expect(game.b.hp).toEqual(p.hp)
      expect(game.b.giant).toBe(p.left)
      expect(game.b.locked).toEqual(p.locked)
      if (game.mode !== 'fight') break
      const c = game.b
      c.plan.order.forEach((h, lane) => {
        const id = c.front![lane]
        const squeezing = id !== null && c.foes![id].stance === 'squeeze'
        // A squeeze happens exactly where a hero is held.
        expect(squeezing).toBe(c.locked[h])
        if (squeezing) squeezes++
      })
      for (const id in p.settled) {
        expect(c.foes![id].stance).toBe('squeeze')
        holds++
      }
      if (c.plan.order.length < 3 && c.locked.some(Boolean)) closed++
      expect(c.turn).toBeLessThan(200)
    }
  }
  expect(holds).toBeGreaterThan(50)
  expect(squeezes).toBe(holds)
  expect(closed).toBeGreaterThan(0)
})
