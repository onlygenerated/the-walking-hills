// Low Boughs and the one big vine snake.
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
import { startSkirmish, fightKey } from '../src/skirmish'
import { commit, type Run } from '../src/run'
import { laneThreat, quiet } from '../src/screen/words'
import { random } from '../src/random'
import { foe, guard, plan, team } from './helpers'

const snake = (stance: StanceId, hp = 50): Foe =>
  pose({ kind: 'vine', hp, max: 50, hit: 0, wide: 3 }, stance)
const field = (stance: StanceId, hp?: number) =>
  setupSkirmish(team, [snake(stance, hp)])
const run = (b: Battle, seed = 1): Run => ({
  ...startSkirmish(seed, 'boughs'),
  b,
})
// Jab, Knock and Spark. Nobody shields.
const open = [{ slot: 0 }, { slot: 0 }, { slot: 0 }]

it('opens with one snake across all three lanes', () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 40; seed++) {
    const { b } = startSkirmish(seed, 'boughs', 0)
    expect(b.foes).toHaveLength(1)
    expect(b.foes![0].max).toBe(50)
    expect(b.front).toEqual([0, 0, 0])
    expect(b.queue).toEqual([])
    seen.add(b.foes![0].stance!)
  }
  expect([...seen].sort()).toEqual(['coil', 'lash'])
  // Saves from the two-snake version are not picked up.
  expect(fightKey('boughs')).toMatch(/boughs\.2$/)
})
it('lashes the outer lanes and coils the middle one', () => {
  expect(preview(field('lash')).hits).toEqual([6, 0, 6])
  expect(preview(field('coil')).hits).toEqual([0, 6, 0])
})
it('follows the lanes as they close', () => {
  for (const [stance, two, one] of [
    ['lash', [6, 6], [6]],
    ['coil', [6, 0], [6]],
  ] as const) {
    const b = field(stance)
    b.front = [0, 0]
    b.plan = { ...b.plan, order: [0, 1] }
    b.parts = [{ hit: 0 }, { hit: 0 }]
    expect(preview(b).hits).toEqual(two)
    b.front = [0]
    b.plan = { ...b.plan, order: [0] }
    b.parts = [{ hit: 0 }]
    expect(preview(b).hits).toEqual(one)
  }
})
it('takes both lanes of a two-lane attack', () => {
  // Wildfire is 3 Burn, and a coil is weak to Burn.
  const p = preview(
    plan(field('coil'), [null, null, { slot: 4, side: -1 }]),
  )
  expect(p.struck).toEqual([12])
})
it('holds the middle hero only when the coil gets through', () => {
  const b = plan(field('coil'), open)
  const p = preview(b)
  expect(p.locked.slice(0, 3)).toEqual([false, true, false])
  expect(p.settled[0]).toBe('squeeze')
  expect(laneThreat(b, p, 1)).toBe('Hits 6 · holds')
  // Warden's Root is 5, one short.
  const short = plan(field('coil'), [{ slot: 0 }, { slot: 4 }, { slot: 0 }])
  expect(preview(short).locked[1]).toBe(true)
  // In the middle, Pike braces for 3 and Warden's Bulwark adds 4.
  const safe = plan(
    field('coil'),
    [{ slot: 2 }, { slot: 2, target: 0 }, { slot: 3 }],
    [1, 0, 2],
  )
  const q = preview(safe)
  expect(q.loss[0]).toBe(0)
  expect(q.locked[0]).toBe(false)
  expect(q.settled).toEqual({})
  expect(laneThreat(safe, q, 1)).toBe('Hits 6')
})
it('squeezes the held hero and no one else', () => {
  for (let seed = 0; seed < 20; seed++) {
    const next = commit(run(plan(field('coil'), open), seed)).b
    expect(next.foes![0].stance).toBe('squeeze')
    expect(next.foes![0].weak).toBe('All')
    expect(next.locked.slice(0, 3)).toEqual([false, true, false])
    expect(next.parts.map((p) => p.hit)).toEqual([0, 8, 0])
    expect(swap(next, 1, 0)).toBe(next)
    expect(swap(next, 0, 2)).not.toBe(next)
    const after = commit(run(plan(next, guard), seed)).b
    expect(['lash', 'coil']).toContain(after.foes![0].stance)
    expect(after.locked.slice(0, 3)).toEqual([false, false, false])
  }
})
it('keeps squeezing the held hero when their lane number shifts', () => {
  // Pike falls to something else in the round the coil holds Warden.
  const b = field('coil')
  b.hp[0] = 1
  b.parts[0] = { hit: 3 }
  b.foes!.push(foe('puffcap', 40, { hit: 3 }))
  b.front = [1, 0, 0]
  b.foes![0].wide = 2
  const s = plan(b, open)
  expect(preview(s).hp.slice(0, 2)).toEqual([0, 6])
  const next = commit(run(s)).b
  expect(next.plan.order[next.parts.findIndex((p) => p.hit === 8)]).toBe(1)
  expect(next.locked[1]).toBe(true)
})
it('holds no one once it falls, and never runs', () => {
  const p = preview(plan(field('coil', 1), open))
  expect(p.left).toBe(0)
  expect(p.hits).toEqual([0, 0, 0])
  expect(p.locked.slice(0, 3)).toEqual([false, false, false])
  expect(p.settled).toEqual({})
  expect(p.scares).toEqual([])
})
it('never rolls a squeeze on its own, and may repeat a stance', () => {
  const seen: string[] = []
  let foes = [snake('lash')]
  for (let turn = 2; turn < 200; turn++) {
    foes = rollStances(foes, 7, turn)
    seen.push(foes[0].stance!)
  }
  expect([...new Set(seen)].sort()).toEqual(['coil', 'lash'])
  expect(seen.some((s, i) => s === seen[i - 1])).toBe(true)
  expect(stances.squeeze.odds).toBe(0)
})
it('says only what will happen, and keeps the rest for screen readers', () => {
  expect(quiet('No hit')).toBe('')
  expect(quiet('No hit · burst 7')).toBe('Burst 7')
  expect(quiet('Blocked · dazed')).toBe('Blocked · dazed')
  expect(quiet('Hits 6 · holds')).toBe('Hits 6 · holds')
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
      expect(resolve(b).locked).toEqual(p.locked)
      if (game.mode !== 'fight') break
      const c = game.b
      const squeezing = c.foes![0].stance === 'squeeze'
      expect(squeezing).toBe(c.locked.some(Boolean))
      if (squeezing) {
        squeezes++
        c.plan.order.forEach((h, lane) =>
          expect(c.parts[lane].hit).toBe(c.locked[h] ? 8 : 0),
        )
      }
      if (p.settled[0] === 'squeeze') holds++
      if (c.plan.order.length < 3) closed++
      expect(c.turn).toBeLessThan(200)
    }
  }
  expect(holds).toBeGreaterThan(50)
  expect(squeezes).toBe(holds)
  expect(closed).toBeGreaterThan(0)
})
