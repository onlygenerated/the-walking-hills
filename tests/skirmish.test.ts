// Lane rules that hold in every skirmish.
import { it, expect } from 'vitest'
import {
  setupSkirmish,
  setup,
  preview,
  resolve,
  choose,
  swap,
  sides,
  field,
  fresh,
} from '../src/combat'
import { kits, hpMax } from '../src/faces'
import { startSkirmish } from '../src/skirmish'
import { start, commit } from '../src/run'
import { foe, guard, plan, strike, team } from './helpers'

it('takes any party size and any number of creatures', () => {
  for (const party of [[2], [0, 3], [4, 1, 0, 2], [0, 1, 2, 3, 4]])
    for (const n of [1, 2, 6]) {
      const b = setupSkirmish(
        party,
        Array.from({ length: n }, () => foe('puffcap', 40)),
      )
      expect(b.parts).toHaveLength(party.length)
      expect(b.front!.filter((x) => x !== null)).toHaveLength(
        Math.min(n, party.length),
      )
      expect(b.queue).toHaveLength(Math.max(0, n - party.length))
    }
})
it('a direct attack and a hit both stay in their own lane', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 9, { hit: 2, weak: 'Pierce' }),
    foe('puffcap', 9, { hit: 3 }),
    foe('puffcap', 9, { hit: 5 }),
  ])
  const p = preview(plan(b, strike))
  expect(p.foes.map((f) => f.hp)).toEqual([5, 7, 7])
  expect(p.loss.slice(0, 3)).toEqual([2, 3, 5])
  const moved = preview(swap(plan(b, strike), 0, 2))
  expect(moved.foes.map((f) => f.hp)).toEqual([7, 7, 7])
  expect(moved.loss.slice(0, 3)).toEqual([5, 3, 2])
})
it('the next creature steps in and only acts from the next turn', () => {
  const b = setupSkirmish(team, [
    foe('beetle', 2),
    foe('puffcap', 40),
    foe('puffcap', 40),
    foe('puffcap', 40, { hit: 7 }),
  ])
  const s = plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }])
  expect(preview(s).loss[0]).toBe(0)
  expect(preview(s).next!.field.front).toEqual([3, 1, 2])
  const next = resolve(s)
  expect(next.hp[0]).toBe(9)
  expect(next.front).toEqual([3, 1, 2])
  expect(next.entered).toEqual([3])
  expect(next.queue).toEqual([])
  expect(next.parts[0].hit).toBe(7)
  expect(preview(plan(next, guard)).loss[0]).toBe(4)
})
it('fills the left lane first when two open at once', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 40),
    foe('beetle', 2),
    foe('beetle', 2),
    foe('beetle', 40),
  ])
  const next = resolve(plan(b, strike))
  expect(next.front).toEqual([0, 3, null])
  expect(next.parts[2]).toEqual({ hit: 0, empty: true })
})
it('a cleared lane is safe, blocks direct attacks and allows the rest', () => {
  const b = setupSkirmish(team, [foe('puffcap', 40), foe('beetle', 2)])
  expect(b.front).toEqual([0, 1, null])
  const s = plan(b, [{ slot: 2 }, { slot: 4 }, { slot: 0 }])
  expect(preview(s).errors[2]).toBe('Nothing to hit here')
  expect(() => resolve(s)).toThrow()
  // Cinders reaches the creature beside the empty lane and nothing else.
  const wide = choose(s, 2, { slot: 2, side: -1 })
  expect(preview(wide).valid).toBe(true)
  expect(preview(wide).struck).toEqual([0, 2])
  expect(preview(wide).loss[2]).toBe(0)
  expect(preview(choose(s, 2, { slot: 3 })).valid).toBe(true)
  expect(preview(choose(s, 2, { slot: 5, target: 0 })).errors[4]).toBe('')
  // Swapping puts the next hero in the safe lane instead.
  expect(preview(swap(s, 0, 2)).valid).toBe(true)
  // Two cleared lanes side by side leave a two-lane attack with no target.
  const far = resolve(wide)
  expect(far.front).toEqual([0, null, null])
  expect(sides(far.parts, 2, kits[2][2])).toEqual([])
  expect(sides(far.parts, 1, kits[2][2])).toEqual([-1])
})
it('closes the lane of a fallen hero and sends its creature to wait', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 40, { hit: 20 }),
    foe('puffcap', 40),
    foe('puffcap', 40),
    foe('beetle', 40),
  ])
  const next = resolve(plan(b, guard))
  expect(next.hp[0]).toBe(0)
  expect(next.plan.order).toEqual([1, 2])
  expect(next.front).toEqual([1, 2])
  expect(next.parts).toHaveLength(2)
  expect(next.queue).toEqual([3, 0])
  expect(next.foes![0].hp).toBe(40)
  // The fallen hero cannot come back into the formation.
  expect(swap(next, 1, 0)).toBe(next)
  expect(preview(plan(next, [null, { slot: 4 }, { slot: 3 }])).valid).toBe(true)
})
it('a creature pushed out by a closed lane can take a cleared one', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 40, { hit: 20 }),
    foe('puffcap', 40),
    foe('beetle', 2),
  ])
  const next = resolve(plan(b, [{ slot: 2 }, { slot: 4 }, { slot: 0 }]))
  expect(next.plan.order).toEqual([1, 2])
  expect(next.front).toEqual([1, 0])
  expect(next.queue).toEqual([])
})
it('a falling puffcap bursts on the hero in front, and a shield stops it', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 2),
    foe('puffcap', 40),
    foe('puffcap', 40),
  ])
  const p = preview(plan(b, strike))
  expect(p.foes[0].hp).toBe(0)
  expect(p.hits[0]).toBe(4)
  expect(p.loss[0]).toBe(4)
  const covered = plan(b, [{ slot: 0 }, { slot: 2, target: 0 }, { slot: 0 }])
  expect(preview(covered).loss[0]).toBe(0)
})
it('wins when the last creatures fall and cancels every hit and burst', () => {
  const b = setupSkirmish(team, [foe('puffcap', 2), foe('beetle', 2)])
  b.hp = [1, 1, 1, 0, 0]
  const s = plan(b, [{ slot: 0 }, { slot: 0 }, { slot: 3 }])
  expect(preview(s).left).toBe(0)
  expect(preview(s).hits).toEqual([0, 0, 0])
  const run = { ...startSkirmish(1), b: s }
  expect(commit(run)).toMatchObject({ mode: 'won', lengths: [1] })
})
it('loses when every hero falls', () => {
  const run = startSkirmish(1)
  run.b.hp = [1, 1, 1, 0, 0]
  run.b.plan.choices = [...strike, null, null]
  run.b.foes!.forEach((f) => (f.hit = 9))
  const lost = commit(run)
  expect(lost.mode).toBe('lost')
  expect(lost.b.plan.order).toEqual([])
  expect(lost.b.front).toEqual([])
})
it('one creature can fill several lanes, like the giant fills five', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 40, { wide: 2 }),
    foe('beetle', 2),
    foe('puffcap', 30, { wide: 2 }),
    foe('beetle', 9),
  ])
  expect(b.front).toEqual([0, 0, 1])
  expect(b.queue).toEqual([2, 3])
  const p = preview(plan(b, strike))
  expect(p.foes[0].hp).toBe(36)
  expect(p.loss.slice(0, 2)).toEqual([3, 3])
  // Only one lane opened, so the wide one keeps waiting and the beetle enters.
  expect(resolve(plan(b, strike)).front).toEqual([0, 0, 3])
  // It narrows when a hero in front of it falls, and stays in the fight.
  b.hp[1] = 1
  expect(resolve(plan(b, strike)).front).toEqual([0, 3])

  const giant = setup({ posture: 'Charge', parts: start(1).b.parts }, 42)
  expect(field(giant)).toMatchObject({
    foes: [{ kind: 'longbarrow', hp: 42 }],
    front: [0, 0, 0, 0, 0],
    queue: [],
  })
})
it('leaves the journey alone', () => {
  const { b, kind } = start(5)
  expect(kind).toBeUndefined()
  expect(b.foes).toBeUndefined()
  expect(b.hp).toEqual(hpMax)
  expect(b.plan).toEqual(fresh())
  expect(resolve(plan(b, Array(5).fill({ slot: 0 })))).not.toHaveProperty(
    'foes',
  )
})
