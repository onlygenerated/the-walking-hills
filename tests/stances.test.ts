// Creature stances, and scaring creatures off with spare damage.
import { it, expect } from 'vitest'
import { setupSkirmish, preview, resolve, swap } from '../src/combat'
import { kinds, pose, rollStances, stances } from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { commit } from '../src/run'
import { foe, plan, team } from './helpers'

it('spare damage never hurts another creature', () => {
  const b = setupSkirmish(team, [foe('beetle', 1), foe('puffcap', 40)])
  const p = preview(plan(b, [{ slot: 5 }, { slot: 4 }, { slot: 3 }]))
  expect(p.total).toBe(6)
  expect(p.dealt).toBe(1)
  expect(p.scares).toEqual([{ id: 1, spare: 5, nerve: 5, runs: true }])
  const less = preview(plan(b, [{ slot: 1 }, { slot: 4 }, { slot: 3 }]))
  expect(less.scares).toEqual([{ id: 1, spare: 3, nerve: 5, runs: false }])
  expect(less.left).toBe(40)
})
it('a shelled beetle takes half damage, rounded up, from all but Crush', () => {
  const b = setupSkirmish(team, [
    pose(foe('beetle', 40), 'shelled'),
    pose(foe('beetle', 40), 'shelled'),
    pose(foe('puffcap', 40), 'slumped'),
  ])
  const p = preview(plan(b, [{ slot: 0 }, { slot: 1 }, { slot: 1 }]))
  expect(p.struck).toEqual([1, 3, 6])
  // Flare is 3 Burn, so half of it is 2.
  expect(
    preview(swap(plan(b, [null, null, { slot: 1 }]), 2, 0)).struck[0],
  ).toBe(2)
  expect(p.loss.slice(0, 3)).toEqual([0, 0, stances.slumped.hit])
})
it('a swelling puffcap only hurts if it falls now', () => {
  const at = (hp: number) =>
    setupSkirmish(team, [
      pose(foe('puffcap', hp), 'swelling'),
      foe('beetle', 40),
    ])
  const moves = [{ slot: 0 }, { slot: 0 }, { slot: 3 }]
  expect(preview(plan(at(40), moves)).loss[0]).toBe(0)
  expect(preview(plan(at(4), moves)).loss[0]).toBe(stances.swelling.burst)
})
it('scares the next one waiting, who never steps in', () => {
  const b = setupSkirmish(team, [
    foe('puffcap', 1),
    foe('puffcap', 40),
    foe('puffcap', 40),
    foe('beetle', 40),
    foe('puffcap', 30),
  ])
  const s = plan(b, [{ slot: 1 }, { slot: 4 }, { slot: 3 }])
  const p = preview(s)
  expect(p.scares).toEqual([{ id: 3, spare: 3, nerve: 3, runs: true }])
  expect(p.left).toBe(110)
  expect(p.dealt).toBe(1)
  const next = resolve(s)
  expect(next.front).toEqual([4, 1, 2])
  expect(next.queue).toEqual([])
  expect(next.foes![3]).toMatchObject({ hp: 0, fled: true })
})
it('scares the weakest in front when nobody waits, and it does no harm', () => {
  const b = setupSkirmish(team, [
    foe('beetle', 1),
    foe('puffcap', 30),
    foe('puffcap', 20),
  ])
  // Lunge leaves 5 to spare, which is exactly a puffcap's nerve.
  const p = preview(plan(b, [{ slot: 5 }, { slot: 4 }, { slot: 0 }]))
  expect(p.scares).toMatchObject([{ id: 2, runs: true }])
  expect(p.hits).toEqual([0, 3, 0])
  expect(p.left).toBe(30)
})
it('tests one creature for each that falls, left lane first', () => {
  const b = setupSkirmish(team, [
    foe('beetle', 1),
    foe('beetle', 1),
    foe('puffcap', 40),
    foe('beetle', 40),
    foe('puffcap', 40),
  ])
  const p = preview(plan(b, [{ slot: 1 }, { slot: 1 }, { slot: 3 }]))
  expect(p.scares).toEqual([
    { id: 3, spare: 3, nerve: 3, runs: true },
    { id: 4, spare: 2, nerve: 5, runs: false },
  ])
})
it('wins when the last creature runs', () => {
  const b = setupSkirmish(team, [foe('puffcap', 1), foe('beetle', 40)])
  const s = plan(b, [{ slot: 1 }, { slot: 4 }, { slot: 3 }])
  expect(preview(s).left).toBe(0)
  expect(preview(s).loss).toEqual([0, 0, 0, 0, 0])
  expect(commit({ ...startSkirmish(1), b: s }).mode).toBe('won')
})
it('never repeats a stance and shows every one of them', () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 40; seed++) {
    let foes = rollStances([foe('beetle'), foe('puffcap')], seed, 1)
    for (let turn = 2; turn < 8; turn++) {
      const next = rollStances(foes, seed, turn)
      next.forEach((f, id) => {
        expect(f.stance).not.toBe(foes[id].stance)
        expect(stances[f.stance!].kind).toBe(f.kind)
        seen.add(f.stance!)
      })
      foes = next
    }
  }
  const theirs = Object.values(stances).filter(
    (s) => s.kind === 'beetle' || s.kind === 'puffcap',
  )
  expect(seen.size).toBe(theirs.length)
  expect(kinds.beetle.nerve).toBe(3)
})
