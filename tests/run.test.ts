import { it, expect } from 'vitest'
import { start, commit, roll, upgrade } from '../src/run'
import {
  preview,
  fresh,
  choose,
  resolve,
  swap,
  type Battle,
} from '../src/combat'
import { kitFor, heroes, upgrades, hpMax } from '../src/faces'

it('seed and saved plan round-trip, preview agrees over many turns', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let run = start(seed)
    expect(run).toEqual(start(seed))
    while (run.mode === 'fight') {
      const b = run.b
      for (let h = 0; h < 5; h++)
        if (b.hp[h])
          b.plan.choices[h] = {
            slot: b.parts[b.plan.order.indexOf(h)].hidden
              ? [2, 4, 3, 1, 2][h]
              : 0,
            target: h,
          }
      const p = preview(b)
      expect(p.valid).toBe(true)
      const state = JSON.parse(JSON.stringify(run))
      run = commit(state)
      expect(run).toEqual(commit({ ...state, b: { ...b, history: [fresh()] } }))
      expect(run.b.hp).toEqual(p.hp)
      expect(run.b.giant).toBe(p.left)
      expect(run.b.locked).toEqual(p.locked)
      if (run.mode === 'fight')
        expect(
          run.b.parts.every((part, i) => !part.stun || !b.parts[i].stun),
        ).toBe(true)
      expect(run.b.turn).toBeLessThan(40)
    }
  }
})
it('offers three different heroes, carries upgrades, restores the team and ends', () => {
  let r = start(56)
  for (let s = 0; s < 3; s++) {
    const b = r.b
    expect(b.hp).toEqual(hpMax)
    expect(b.wait.flat().every((n) => n === 0)).toBe(true)
    expect(b.taken).toHaveLength(s)
    b.giant = 1
    b.parts.forEach((p) => {
      delete p.hidden
    })
    b.plan.choices = heroes.map(() => ({ slot: 0 }))
    r = commit(r)
    if (s < 2) {
      expect(r.mode).toBe('reward')
      expect(new Set(r.offers.map((i) => upgrades[i].hero)).size).toBe(3)
      const id = r.offers[0]
      r = upgrade(r, id)
      const u = upgrades[id]
      expect(kitFor(r.b.taken)[u.hero][u.slot]).toEqual(u.face)
    }
  }
  expect(r.mode).toBe('won')
  expect(r.lengths).toEqual([1, 1, 1])
})
it('protects a lone locked survivor, permits empty destinations and avoids chains', () => {
  const b = start(10).b
  b.hp = [1, 0, 0, 0, 0]
  b.locked[0] = true
  b.turn = 3
  b.parts[0].stun = true
  for (let i = 0; i < 300; i++) {
    const r = roll(i, 2, b)
    expect(r.parts[0].stun).toBeFalsy()
    expect(r.parts[0].resist).not.toBe('Pierce')
    expect(r.parts[0].hidden).toBeFalsy()
  }
  b.locked[0] = false
  expect(swap(b, 0, 4).plan.order[4]).toBe(0)
  const defeat = choose(b, 0, { slot: 0 })
  defeat.parts[0].hit = 1
  expect(commit({ ...start(10), b: defeat }).mode).toBe('lost')
})
it('supports all 30 faces, 15 upgrades, and both sides of a two-place attack', () => {
  function check(b: Battle, h: number, slot: number) {
    const f = kitFor(b.taken)[h][slot]
    const target = h === 4 ? 3 : h + 1
    const c = choose(b, h, { slot, target, side: h === 4 ? -1 : 1 })
    const p = preview(c)
    expect(p.valid, f.name).toBe(true)
    expect(resolve(c).wait[h][slot]).toBe(f.rest)
  }
  const b = start(2).b
  b.plan.choices = heroes.map(() => ({ slot: 0 }))
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) check(b, i, j)
  upgrades.forEach(({ hero, slot }, id) =>
    check({ ...b, taken: [id] }, hero, slot),
  )
  const x = choose(b, 2, { slot: 4, side: 1 })
  expect(preview(swap(x, 2, 4)).valid).toBe(false)
  expect(preview(choose(b, 2, { slot: 4, side: -1 })).damage[2]).toBe(9)
})
it('always offers a ready basic single strike with every possible upgrade', () => {
  for (let j = 0; j < upgrades.length; j++)
    for (const faces of kitFor([j])) {
      expect(faces[0].aim).toBe('here')
      expect(faces[0].rest).toBe(0)
    }
})
it('preserves readability and legal threats across all posture families', () => {
  const seen = new Set<string>()
  for (let stage = 0; stage < 3; stage++) {
    const b = start(0).b
    b.turn = 4
    for (let i = 0; i < 90; i++) {
      const r = roll(i, stage, b)
      seen.add(r.posture)
      expect(r.parts).toHaveLength(5)
      expect(r.parts.some((p) => !p.hidden && !p.resist)).toBe(true)
      for (const p of r.parts) {
        if (p.hidden) expect(p.hit).toBe(0)
        if (p.stun) expect(p.hit).toBeGreaterThan(0)
      }
      if (r.posture === 'Sweep')
        expect(r.parts.slice(3).map((p) => p.from)).toEqual([4, 4])
    }
  }
  expect(seen.size).toEqual(4)
})
