// Creatures found asleep in a fight's first round.
import { it, expect } from 'vitest'
import { setupSkirmish, preview, type Battle } from '../src/combat'
import { pose, rollStances, type Foe, type StanceId } from '../src/foes'
import { startSkirmish, fightIds } from '../src/skirmish'
import { commit, start, type Run } from '../src/run'
import { foe, plan, team } from './helpers'

const seeds = Array.from({ length: 600 }, (_, i) => i + 1)
// Everyone shields only themselves, so no creature is hurt.
const wait = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]
const ids = (xs: (number | null)[]) => [...new Set(xs)] as number[]

it('puts each creature in front to sleep about one time in three', () => {
  for (const fight of fightIds) {
    let front = 0,
      asleep = 0
    for (const seed of seeds) {
      const { b } = startSkirmish(seed, fight)
      for (const id of ids(b.front!)) {
        front++
        if (b.foes![id].stance === 'asleep') asleep++
      }
      for (const id of b.queue!) expect(b.foes![id].stance).not.toBe('asleep')
    }
    expect(asleep / front).toBeGreaterThan(0.28)
    expect(asleep / front).toBeLessThan(0.39)
  }
})
it('changes nothing else about the opening', () => {
  for (const fight of fightIds)
    for (const seed of seeds.slice(0, 100)) {
      const now = startSkirmish(seed, fight).b,
        awake = startSkirmish(seed, fight, 0).b
      expect(now.front).toEqual(awake.front)
      now.foes!.forEach((f, id) => {
        if (f.stance === 'asleep') expect(f.dozed).toBe(awake.foes![id].stance)
        else expect(f).toEqual(awake.foes![id])
      })
    }
})
it('neither hits, bursts nor feeds, and takes 2x from every weapon', () => {
  for (const kind of ['beetle', 'puffcap', 'boar', 'root'] as const) {
    const f = pose(foe(kind), 'asleep')
    expect([f.hit, f.burst, f.feeds, f.tough, f.weak]).toEqual([
      0,
      undefined,
      undefined,
      undefined,
      'All',
    ])
  }
  const heart: Foe = pose(
    { kind: 'orchid', hp: 10, max: 28, hit: 0 },
    'asleep',
  )
  const root = pose(foe('root'), 'asleep')
  const p = preview(
    plan(setupSkirmish(team, [root, heart, { ...root }]), wait),
  )
  expect(p.hits).toEqual([0, 0, 0])
  expect(p.fed).toEqual([])
  const puff = pose(foe('puffcap', 1), 'asleep')
  const fell = preview(
    plan(setupSkirmish(team, [puff]), [{ slot: 0 }, null, null]),
  )
  expect(fell.hits[0]).toBe(0)
})
it('can still be scared off', () => {
  const b: Battle = setupSkirmish(team, [
    pose(foe('beetle', 2), 'asleep'),
    pose(foe('beetle', 9), 'asleep'),
  ])
  // Jab does 4 to a sleeper with 2 HP, which leaves 2 spare against nerve 3.
  const p = preview(plan(b, [{ slot: 5 }, { slot: 4 }, null]))
  expect(p.scares).toEqual([{ id: 1, spare: 10, nerve: 3, runs: true }])
})
it('wakes everyone after the first round and never sleeps again', () => {
  let woke = 0
  for (const fight of fightIds)
    for (const seed of seeds.slice(0, 200)) {
      let run: Run = startSkirmish(seed, fight)
      const opening = run.b.foes!.map((f) => f.stance)
      for (let round = 0; round < 3 && run.mode === 'fight'; round++) {
        const s = plan(run.b, wait)
        if (!preview(s).valid) break
        run = commit({ ...run, b: s })
        for (const f of run.b.foes!)
          if (f.hp) expect(f.stance).not.toBe('asleep')
        if (!round && opening.includes('asleep')) woke++
      }
    }
  expect(woke).toBeGreaterThan(100)
})
it('wakes with the same luck as if it had not slept', () => {
  for (const seed of seeds.slice(0, 200)) {
    const plain = [pose(foe('beetle'), 'lunge')]
    const slept = [{ ...pose(plain[0], 'asleep'), dozed: 'lunge' as StanceId }]
    expect(rollStances(slept, seed, 2)[0].stance).toBe(
      rollStances(plain, seed, 2)[0].stance,
    )
  }
})
it('leaves the giant alone', () => {
  expect(start(101).b.foes).toBeUndefined()
})
