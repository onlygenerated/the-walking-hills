import { it, expect } from 'vitest'
import {
  setup,
  type Part,
  preview,
  resolve,
  choose,
  swap,
  undo,
  reset,
  fresh,
} from '../src/combat'
import { heroes } from '../src/faces'

function example() {
  const parts: Part[] = [
    { weak: 'Pierce', hit: 4, stun: true },
    { weak: 'Crush', hit: 0 },
    { weak: 'Burn', hit: 3 },
    { weak: 'Pierce', hit: 2 },
    { weak: 'Crush', hit: 0 },
  ]
  const b = setup({ posture: 'Charge', parts }, 42)
  b.plan = b.start = {
    ...fresh(),
    choices: [
      { slot: 1 },
      { slot: 1 },
      { slot: 1 },
      { slot: 1, target: 0 },
      { slot: 1, target: 2 },
    ],
  }
  b.locked[2] = true
  b.hp = [4, 10, 7, 6, 6]
  b.wait[0][5] = 1
  return b
}

it('matches section 6, including both swaps, and keeps targets with heroes', () => {
  const b = example(),
    p = preview(b)
  expect(p.damage).toEqual([8, 6, 10, 0, 0])
  expect(p.left).toBe(18)
  expect(p.hp).toEqual([3, 10, 4, 4, 6])
  expect(p.locked).toEqual([true, false, false, false, false])
  const s = swap(b, 0, 1),
    q = preview(s)
  expect(q.left).toBe(25)
  expect(q.hp).toEqual([7, 6, 4, 4, 6])
  expect(q.locked).toEqual([false, true, false, false, false])
  const r = preview(swap(b, 0, 3))
  expect(r.left).toBe(18)
  expect(r.hp).toEqual([5, 10, 4, 2, 6])
  expect(r.locked[3]).toBe(true)
  expect(undo(s).plan).toEqual(b.plan)
  const x = choose(s, 0, { slot: 0 })
  expect(undo(x).plan).toEqual(s.plan)
  expect(reset(x).plan).toEqual(b.plan)
  expect(undo(reset(x)).plan).toEqual(x.plan)
})
it('locked heroes still act but cannot move or be displaced', () => {
  const b = example()
  expect(swap(b, 2, 0)).toBe(b)
  expect(swap(b, 1, 2)).toBe(b)
  expect(preview(choose(b, 2, { slot: 0 })).damage[2]).toBe(8)
  expect(resolve(b).locked[2]).toBe(false)
})
it('a full shield prevents stun, a partial shield does not', () => {
  const b = choose(example(), 1, { slot: 2, target: 0 })
  expect(preview(b).hp[0]).toBe(7)
  expect(resolve(b).locked[0]).toBe(false)
  b.parts[0].hit = 5
  expect(resolve(b).locked[0]).toBe(true)
  expect(preview(swap(b, 0, 4)).valid).toBe(false)
})
it('healing is capped before damage and boosts precede multiplication', () => {
  const b = example()
  b.hp[0] = 9
  expect(preview(b).hp[0]).toBe(5)
  expect(preview(choose(b, 4, { slot: 1, target: 0 })).damage[0]).toBe(12)
})
it('lethal damage cancels attacks even at exactly zero', () => {
  const b = example()
  b.giant = 24
  const p = preview(b)
  expect(p.loss).toEqual([0, 0, 0, 0, 0])
  expect(resolve(b).hp).toEqual([7, 10, 7, 6, 6])
  expect(resolve(b).locked.some(Boolean)).toBe(false)
})
it('empty places miss and can be filled. No automatic retargeting', () => {
  const b = example()
  b.hp[0] = 0
  b.plan.choices[0] = null
  expect(preview(b).valid).toBe(false)
  const s = choose(b, 3, { slot: 1, target: 1 })
  expect(preview(s).loss[0]).toBe(0)
  expect(resolve(s).hp[0]).toBe(0)
  expect(preview(swap(s, 1, 0)).loss[1]).toBe(4)
})
it('rests only after commit, waits a full turn or two', () => {
  const b = example()
  b.wait[0][5] = 0
  const s = choose(b, 0, { slot: 5 })
  expect(s.wait[0][5]).toBe(0)
  const next = resolve(s)
  expect(next.wait[0][5]).toBe(2)
  expect(next.wait[1][1]).toBe(1)
  expect(choose(next, 0, { slot: 5 })).toBe(next)
  const basic = heroes.map(() => ({ slot: 0 }))
  const third = resolve({ ...next, plan: { ...fresh(), choices: basic } })
  expect(third.wait[0][5]).toBe(1)
  expect(third.wait[1][1]).toBe(0)
  expect(
    resolve({ ...third, plan: { ...fresh(), choices: basic } }).wait[0][5],
  ).toBe(0)
})
it('partial plans preview idle and cannot commit. Bad swaps can be undone', () => {
  const b = example()
  const s = choose(b, 2, null)
  expect(preview(s).total).toBe(14)
  expect(() => resolve(s)).toThrow()
  b.parts[4].hidden = true
  const x = swap(b, 0, 4)
  expect(preview(x).errors[0]).toContain('hidden')
  expect(preview(undo(x)).valid).toBe(true)
})
it('boost applies before each part’s multiplier in either direction', () => {
  const b = choose(example(), 2, { slot: 4, side: -1 })
  expect(preview(b).damage[2]).toBe(15) // (3 + 2) × 2 + (3 + 2) × 1
  expect(resolve(b).giant).toBe(13) // 42 − 8 − 6 − 15
  b.parts[3].weak = 'Burn'
  expect(preview(choose(b, 2, { slot: 4, side: 1 })).damage[2]).toBe(20)
  b.parts[1] = { hit: 0, resist: 'Burn' }
  expect(preview(b).damage[2]).toBe(10)
  b.parts[3].hidden = true
  expect(preview(choose(b, 2, { slot: 4, side: 1 })).valid).toBe(false)
})
it('a changed face flags an orphaned boost and undo restores the original plan', () => {
  const b = example(),
    x = choose(b, 2, { slot: 3 })
  expect(preview(x).errors[4]).toContain('strike')
  expect(preview(undo(x))).toEqual(preview(b))
})
