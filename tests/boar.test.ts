import { it, expect } from 'vitest'
import {
  setupSkirmish,
  preview,
  resolve,
  lanes,
  swap,
  choose,
  type Battle,
  type Choice,
} from '../src/combat'
import { pose, rollStances, type Foe, type StanceId } from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { commit, type Run } from '../src/run'
import { foeText, scareText } from '../src/lanes'
import { random } from '../src/random'

const boar = (stance: StanceId, hp = 60, aim = 0): Foe =>
  pose({ kind: 'boar', hp, max: hp, hit: 0, wide: 2, aim }, stance)
const beetle = (hp = 40): Foe => ({ kind: 'beetle', hp, max: hp, hit: 1 })
const puffcap = (hp = 40): Foe => ({ kind: 'puffcap', hp, max: hp, hit: 0 })
const field = (...foes: Foe[]) => setupSkirmish([0, 1, 2], foes)
const plan = (b: Battle, choices: (Choice | null)[], order = b.plan.order) => ({
  ...b,
  plan: { order, choices: [...choices, null, null].slice(0, 5) },
})
const run = (b: Battle, seed = 1): Run => ({
  ...startSkirmish(seed, 'wallow'),
  b,
})
const theBoar = (b: Battle) => b.foes!.find((f) => f.kind === 'boar')!
// Brace, Root and Smother. Everyone shields themselves.
const guard = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]
const idle = [{ slot: 2 }, { slot: 1 }, { slot: 3 }]

it('opens with the boar and the beetle in front and the puffcap waiting', () => {
  const sides = new Set<number>(),
    opening = new Set<string>()
  for (let seed = 0; seed < 60; seed++) {
    const { b } = startSkirmish(seed, 'wallow')
    const id = b.foes!.findIndex((f) => f.kind === 'boar')
    expect(b.front!.filter((x) => x === id)).toHaveLength(2)
    expect(b.queue!.map((n) => b.foes![n].kind)).toEqual(['puffcap'])
    sides.add(b.front!.indexOf(id))
    opening.add(theBoar(b).stance!)
  }
  expect([...sides].sort()).toEqual([0, 1])
  expect([...opening].sort()).toEqual(['charge', 'swing'])
})
it('a tusk swing hits both heroes in front', () => {
  expect(preview(field(boar('swing'), beetle())).hits).toEqual([2, 2, 1])
})
it('a charge hits only the lane it picked', () => {
  for (const aim of [0, 1]) {
    const b = field(boar('charge', 60, aim), beetle())
    expect(b.parts.slice(0, 2).map((p) => p.hit)).toEqual(
      aim ? [0, 7] : [7, 0],
    )
    expect(preview(b).hits.slice(0, 2)).toEqual(aim ? [0, 7] : [7, 0])
  }
})
it('never gives away the boar’s next stance unless this plan blocks it', () => {
  for (const stance of ['swing', 'charge', 'dazed'] as const) {
    const seen = new Set<string>()
    for (let seed = 0; seed < 40; seed++) {
      const s = plan(field(boar(stance), beetle()), idle)
      expect(preview(s).settled).toEqual({})
      const next = theBoar(commit(run(s, seed)).b)
      if (next.stance === 'charge') expect([0, 1]).toContain(next.aim)
      seen.add(next.stance!)
    }
    // It may do the same thing twice running.
    expect([...seen].sort()).toEqual(['charge', 'swing'])
  }
})
it('a two-lane attack counts in each of the boar’s lanes it reaches', () => {
  const b = field(boar('dazed'), beetle())
  // Wildfire is 3 Burn. From lane one it can take both boar lanes, or from
  // lane two one boar lane and the beetle.
  const both = plan(b, [null, null, { slot: 4, side: 1 }], [2, 0, 1])
  expect(preview(both).struck).toEqual([12, 0])
  const one = plan(b, [null, null, { slot: 4, side: 1 }], [0, 2, 1])
  expect(preview(one).struck).toEqual([6, 3])
})
it('blocking the whole charge dazes it, whoever stands in the lane', () => {
  const b = field(boar('charge'), beetle())
  // Brace is 3 and Warden's Bulwark beside Pike adds 4.
  const braced = plan(b, [{ slot: 2 }, { slot: 2, target: 0 }, { slot: 3 }])
  expect(preview(braced).loss[0]).toBe(0)
  expect(preview(braced).settled[0]).toBe('dazed')
  expect(theBoar(commit(run(braced)).b).stance).toBe('dazed')
  const thin = plan(b, guard)
  expect(preview(thin).loss[0]).toBe(4)
  expect(preview(thin).settled[0]).toBeUndefined()
  // Warden can take the charge instead, but Root alone is 2 short.
  const warden = plan(b, guard, [1, 0, 2])
  expect(preview(warden).loss.slice(0, 2)).toEqual([0, 2])
})
it('never rolls a daze on its own', () => {
  let foes = rollStances([boar('swing')], 1, 1)
  for (let turn = 2; turn < 200; turn++) {
    foes = rollStances(foes, 7, turn)
    expect(['swing', 'charge']).toContain(foes[0].stance)
  }
})
it('always has a living hero in the lane it charges', () => {
  // The beetle's hero falls first. The lanes close up and the boar still runs
  // down the same one of its own lanes.
  const b = field(beetle(), boar('charge', 60, 1))
  expect(preview(b).hits).toEqual([1, 0, 7])
  b.hp[0] = 1
  const jab = plan(b, [{ slot: 0 }, { slot: 1 }, { slot: 3 }])
  const next = resolve(jab)
  expect(next.plan.order).toEqual([1, 2])
  expect(next.front).toEqual([1, 1])
  expect(next.parts.map((p) => p.hit)).toEqual([0, 7])
})
it('keeps charging the lane it has left when one of its lanes closes', () => {
  const b = field(boar('charge', 60, 1), beetle())
  b.hp[1] = 1
  const next = resolve(plan(b, [{ slot: 2 }, { slot: 1 }, { slot: 3 }]))
  expect(next.front).toEqual([0, 1])
  expect(lanes({ foes: next.foes!, front: next.front!, queue: [] })[0].hit).toBe(
    7,
  )
})
it('never runs, and the scare passes to a creature that can', () => {
  const b = field(boar('dazed', 5), beetle(1), puffcap(), puffcap())
  // The boar is the weakest in front, and the next waiting is tested anyway.
  const p = preview(plan(b, [null, null, { slot: 1 }], [0, 1, 2]))
  expect(p.scares.map((s) => s.id)).toEqual([2])
  const alone = field(boar('dazed', 5), beetle(1), puffcap(20))
  alone.front = [0, 0, 1]
  alone.queue = []
  const q = preview(plan(alone, [null, null, { slot: 1 }]))
  expect(q.scares).toEqual([])
  expect(q.foes[0].fled).toBeUndefined()
  expect(scareText(alone, preview(alone), 0)).toBe('')
  expect(foeText(theBoar(alone))).not.toMatch(/runs|undefined/)
})
it('shows before committing everything that commit does', () => {
  let dazed = 0
  for (let seed = 1; seed <= 200; seed++) {
    const r = random(seed)
    const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
    let game = startSkirmish(seed, 'wallow')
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
      if (game.mode !== 'fight') break
      for (const id in p.settled) {
        expect(game.b.foes![id].stance).toBe(p.settled[id])
        dazed++
      }
      expect(game.b.turn).toBeLessThan(200)
    }
  }
  expect(dazed).toBeGreaterThan(0)
})
it('a fallen boar ends its charge', () => {
  const b = field(boar('charge', 1), puffcap())
  const p = preview(plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }]))
  expect(p.hits.slice(0, 2)).toEqual([0, 0])
  expect(p.settled[0]).toBeUndefined()
  const next = resolve(plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }]))
  expect(next.front).toEqual([null, null, 1])
})
