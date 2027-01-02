// Creatures as data: a made-up copy of every built-in creature plays exactly
// like the original, and the parts of a stance that only the lab uses work.
import { expect, it } from 'vitest'
import { preview, resolve, setupSkirmish } from '../src/combat'
import { pose, rollStances, type Creature, type Foe, type StanceId } from '../src/foes'
import { copyOf } from '../src/lab/creatures'
import { think } from '../src/lab/player'
import { commit, type Run } from '../src/run'
import { fightIds, startSkirmish } from '../src/skirmish'
import { guard, plan, strike, team } from './helpers'

const asMade = (f: Foe): Foe => ({ ...f, kind: 'made', made: copyOf(f.kind) })
const plain = (r: Run) => ({
  ...r,
  b: { ...r.b, foes: r.b.foes!.map(({ kind, made, ...f }) => ({ ...f, was: made?.like ?? kind })) },
})
it('plays a copy of a built-in creature exactly like the original', () => {
  for (const fight of fightIds)
    for (let seed = 1; seed <= 6; seed++) {
      let real = startSkirmish(seed, fight)
      let copy: Run = { ...real, b: { ...real.b, foes: real.b.foes!.map(asMade) } }
      while (real.mode === 'fight' && real.b.turn < 30) {
        const b = think(real.b, 'bare')
        real = commit({ ...real, b })
        copy = commit({ ...copy, b: { ...copy.b, plan: b.plan } })
        expect(JSON.stringify(plain(copy))).toBe(JSON.stringify(plain(real)))
      }
      expect(real.mode).not.toBe('fight')
    }
})

const grub = (more: Partial<Creature>): Creature => ({
  name: 'Grub', hp: 40, stances: { s1: { name: 'Bite', odds: 1, hit: 4 } }, ...more,
})
const at = (made: Creature, extra: Partial<Foe> = {}): Foe =>
  pose({ kind: 'made', made, hp: made.hp, max: made.hp, hit: 0, wide: made.wide, ...extra }, 's1' as StanceId)
const then = (when: 'always' | 'held' | 'blocked', more = {}) =>
  grub({ stances: {
    s1: { name: 'Bite', odds: 1, hit: 4, then: { when, to: 's2' }, ...more },
    s2: { name: 'Chew', odds: 0, hit: 6, reach: 'one' },
  } })

it('may have one stance, and hits only the lanes it reaches', () => {
  expect(rollStances([at(grub({}))], 1, 2)[0].stance).toBe('s1')
  for (const [reach, hits] of [['all', [4, 4, 4]], ['outer', [4, 0, 4]], ['middle', [0, 4, 0]]] as const) {
    const made = grub({ wide: 3, stances: { s1: { name: 'Bite', odds: 1, hit: 4, reach } } })
    expect(preview(plan(setupSkirmish(team, [at(made)]), strike)).hits).toEqual(hits)
  }
  const aims = new Set(Array.from({ length: 40 }, (_, i) =>
    rollStances([at(grub({ wide: 3, stances: { s1: { name: 'Bite', odds: 1, hit: 4, reach: 'one' } } }))], i, 2)[0].aim))
  expect([...aims].sort()).toEqual([0, 1, 2])
})
it('takes the stance that follows, always, after a hold or after a full block', () => {
  const settled = (made: Creature, row = strike) =>
    preview(plan(setupSkirmish(team, [at(made)]), row)).settled[0]
  expect(settled(then('always'))).toBe('s2')
  expect(settled(then('blocked'))).toBeUndefined()
  // Brace 3 and 4 more would be needed in lane 1, Root 5 covers it in lane 2.
  const b = setupSkirmish(team, [at(then('blocked'))])
  const warden = plan(b, guard, [1, 0, 2])
  expect(preview(warden).settled[0]).toBe('s2')
  expect(settled(then('held'))).toBeUndefined()
  const hold = then('held', { holds: true, reach: 'middle' })
  const p = preview(plan(setupSkirmish(team, [at({ ...hold, wide: 3 })]), strike))
  expect(p.settled[0]).toBe('s2')
  expect(p.locked).toEqual([false, true, false, false, false])
  // The follow-up stays on the hero it holds.
  const run = (): Run => ({ kind: 'edge', seed: 3, stage: 0, mode: 'fight', lengths: [], offers: [],
    b: plan(setupSkirmish(team, [at({ ...hold, wide: 3 })]), strike) })
  expect(commit(run()).b.parts.map((x) => x.hit)).toEqual([0, 6, 0])
})
it('feeds the most hurt creature when no fight has a heart', () => {
  const medic = grub({ stances: { s1: { name: 'Mend', odds: 1, hit: 0, feeds: 5 } } })
  const b = setupSkirmish(team, [at(medic), at(grub({}), { hp: 20 }), at(grub({}), { hp: 30 })])
  expect(preview(plan(b, guard)).foes.map((f) => f.hp)).toEqual([40, 25, 30])
  expect(resolve(plan(b, guard)).foes!.map((f) => f.hp)).toEqual([40, 25, 30])
})
