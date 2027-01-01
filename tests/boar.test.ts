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
import { dazeText, foeText, scareText } from '../src/lanes'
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
  expect([...opening].sort()).toEqual(['paw', 'swing'])
})
it('a tusk swing hits both heroes in front and leads to pawing', () => {
  const b = field(boar('swing'), beetle())
  expect(preview(b).hits).toEqual([4, 4, 1])
  for (let seed = 0; seed < 20; seed++) {
    const next = commit(run(plan(b, guard), seed))
    expect(theBoar(next.b).stance).toBe('paw')
    expect([0, 1]).toContain(theBoar(next.b).aim)
  }
})
it('pawing does no hit, and charges the lane it picked', () => {
  for (const aim of [0, 1]) {
    const b = field(boar('paw', 60, aim), beetle())
    expect(preview(b).hits).toEqual([0, 0, 1])
    const s = plan(b, idle)
    expect(preview(s).settled[0]).toBe('charge')
    const next = commit(run(s)).b
    expect(theBoar(next)).toMatchObject({ stance: 'charge', aim, hit: 7 })
    expect(next.parts.slice(0, 2).map((p) => p.hit)).toEqual(
      aim ? [0, 7] : [7, 0],
    )
    expect(preview(next).hits.slice(0, 2)).toEqual(aim ? [0, 7] : [7, 0])
  }
})
it('16 damage in a round stops the charge, and 15 does not', () => {
  const b = field(boar('paw'), beetle())
  // Lunge is 6 Pierce, doubled to 12. Knock adds 2, and so does the half of
  // Cinders that reaches back into the boar.
  const cinders = { slot: 2, side: -1 }
  const strong = plan(b, [{ slot: 5 }, { slot: 0 }, cinders])
  expect(preview(strong).struck[0]).toBe(16)
  expect(preview(strong).settled[0]).toBe('dazed')
  expect(dazeText(strong, preview(strong), 0)).toBe('Will be dazed')
  const next = commit(run(strong)).b
  expect(theBoar(next)).toMatchObject({ stance: 'dazed', weak: 'All', hit: 0 })
  const short = plan(b, [{ slot: 5 }, { slot: 0 }, { slot: 3 }])
  expect(preview(short).struck[0]).toBe(14)
  expect(preview(short).settled[0]).toBe('charge')
  expect(dazeText(short, preview(short), 0)).toBe('14 of 16 to daze')
})
it('a two-lane attack counts in each of the boar’s lanes it reaches', () => {
  const b = field(boar('paw'), beetle())
  // Wildfire is 3 Burn. From lane one it can take both boar lanes, or from
  // lane two one boar lane and the beetle.
  const both = plan(b, [null, null, { slot: 4, side: 1 }], [2, 0, 1])
  expect(preview(both).struck).toEqual([6, 0])
  const one = plan(b, [null, null, { slot: 4, side: 1 }], [0, 2, 1])
  expect(preview(one).struck).toEqual([3, 3])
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
  expect(dazeText(thin, preview(thin), 0)).toBe('3 of 7 blocked')
  // Warden can take the charge instead, but Root alone is 2 short.
  const warden = plan(b, guard, [1, 0, 2])
  expect(preview(warden).loss.slice(0, 2)).toEqual([0, 2])
})
it('a failed charge or a dazed round leads to a swing or pawing', () => {
  for (const stance of ['charge', 'dazed'] as const) {
    const seen = new Set<string>()
    for (let seed = 0; seed < 30; seed++)
      seen.add(
        theBoar(commit(run(plan(field(boar(stance), beetle()), idle), seed)).b)
          .stance!,
      )
    expect([...seen].sort()).toEqual(['paw', 'swing'])
  }
})
it('never rolls a charge or a daze on its own', () => {
  let foes = rollStances([boar('swing')], 1, 1)
  for (let turn = 2; turn < 200; turn++) {
    const next = rollStances(foes, 7, turn)
    expect(['swing', 'paw']).toContain(next[0].stance)
    expect(next[0].stance).not.toBe(foes[0].stance)
    foes = next
  }
})
it('always has a living hero in the lane it aims at', () => {
  // The beetle's hero falls while the boar paws. The lanes close up and the
  // boar still aims at the same one of its own lanes.
  const b = field(beetle(), boar('paw', 60, 1))
  b.hp[0] = 1
  const jab = plan(b, [{ slot: 0 }, { slot: 1 }, { slot: 3 }])
  const next = commit(run(jab)).b
  expect(next.plan.order).toEqual([1, 2])
  expect(preview(next).hits).toEqual([0, 7])
})
it('keeps aiming at the lane it has left when one of its lanes closes', () => {
  const b = field(boar('swing', 60, 1), beetle())
  b.hp[1] = 1
  const next = commit(run(plan(b, [{ slot: 2 }, { slot: 1 }, { slot: 3 }]))).b
  expect(next.front).toEqual([0, 1])
  const paw = commit(run(plan(next, [{ slot: 2 }, null, { slot: 3 }]))).b
  // One lane wide, whichever side it rolled.
  expect(theBoar(paw).stance).toBe('charge')
  expect(lanes({ foes: paw.foes!, front: paw.front!, queue: [] })[0].hit).toBe(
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
  const dazed = { paw: 0, charge: 0 }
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
        if (p.settled[id] === 'dazed')
          dazed[b.foes![id].stance as 'paw' | 'charge']++
      }
      expect(game.b.turn).toBeLessThan(200)
    }
  }
  expect(Math.min(dazed.paw, dazed.charge)).toBeGreaterThan(0)
})
it('a fallen boar ends its charge', () => {
  const b = field(boar('charge', 1), beetle())
  const p = preview(plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }]))
  expect(p.hits.slice(0, 2)).toEqual([0, 0])
  expect(p.settled[0]).toBeUndefined()
  const next = resolve(plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }]))
  expect(next.front).toEqual([null, null, 1])
})
