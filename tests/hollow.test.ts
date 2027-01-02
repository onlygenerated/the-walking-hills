// The two Hollow fights: their openings and whole random games.
import { it, expect } from 'vitest'
import { preview, choose, swap } from '../src/combat'
import { pose, stances } from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { commit } from '../src/run'
import { random } from '../src/random'
import { team } from './helpers'

it('opens with one lane per hero and the rest waiting', () => {
  for (let seed = 0; seed < 30; seed++) {
    const { b } = startSkirmish(seed)
    expect(b.plan.order).toEqual(team)
    expect(b.front).toEqual([0, 1, 2])
    expect(b.queue).toEqual([3])
    expect(b.hp).toEqual([9, 12, 8, 0, 0])
    expect(b.foes!.map((f) => f.kind).sort()).toEqual([
      'beetle',
      'beetle',
      'puffcap',
      'puffcap',
    ])
    expect(startSkirmish(seed)).toEqual(startSkirmish(seed))
  }
})
it('has an easier first fight with nobody waiting', () => {
  const { b, kind } = startSkirmish(3, 'edge')
  expect(kind).toBe('edge')
  expect(b.foes!.map((f) => f.kind).sort()).toEqual([
    'beetle',
    'puffcap',
    'puffcap',
  ])
  expect(b.queue).toEqual([])
  b.parts.forEach((part, lane) =>
    expect(part.hit).toBe(stances[b.foes![lane].stance!].hit),
  )
})
it('preview matches the result through whole random fights', () => {
  let turns = 0,
    gaps = 0,
    falls = 0
  for (let seed = 1; seed <= 150; seed++) {
    const r = random(seed)
    let run = startSkirmish(seed)
    while (run.mode === 'fight') {
      let b = run.b
      const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
      b = swap(b, pick(b.plan.order), pick(b.plan.order))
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
      const saved = JSON.parse(JSON.stringify({ ...run, b }))
      expect(preview(saved.b)).toEqual(p)
      run = commit(saved)
      turns++
      const c = run.b
      expect(c.hp).toEqual(p.hp)
      // Only the stances of creatures that were in front change afterwards.
      c.foes!.forEach((f, id) => {
        const same = pose(f, p.foes[id].stance!)
        expect(same).toEqual(pose(p.foes[id], p.foes[id].stance!))
        const rolled = run.mode === 'fight' && f.hp && b.front!.includes(id)
        if (rolled) expect(f.stance).not.toBe(p.foes[id].stance)
        else expect(f.stance).toBe(p.foes[id].stance)
      })
      expect(c.giant).toBe(p.left)
      expect(c.front).toEqual(p.next!.field.front)
      expect(c.queue).toEqual(p.next!.field.queue)
      if (run.mode !== 'fight') break
      // Lanes, heroes and creatures always line up, and nothing is lost.
      expect(c.plan.order.every((h) => c.hp[h] > 0)).toBe(true)
      expect(c.front).toHaveLength(c.plan.order.length)
      expect(c.parts).toHaveLength(c.plan.order.length)
      const seen = [...c.front!.filter((x) => x !== null), ...c.queue!]
      const alive = c.foes!.flatMap((f, id) => (f.hp ? [id] : []))
      expect(seen.sort()).toEqual(alive)
      if (c.front!.includes(null)) {
        gaps++
        expect(c.queue).toEqual([])
      }
      if (c.plan.order.length < 3) falls++
      expect(c.turn).toBeLessThan(200)
    }
  }
  expect(Math.min(turns, gaps, falls)).toBeGreaterThan(50)
})
