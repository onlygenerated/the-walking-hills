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
  type Battle,
  type Choice,
} from '../src/combat'
import { kits, hpMax } from '../src/faces'
import {
  kinds,
  pose,
  rollStances,
  stances,
  type Foe,
  type Kind,
} from '../src/foes'
import { startSkirmish } from '../src/skirmish'
import { start, commit } from '../src/run'
import { random } from '../src/random'

const foe = (kind: Kind, hp = 10, extra: Partial<Foe> = {}): Foe => ({
  kind,
  hp,
  max: hp,
  hit: kind === 'beetle' ? 1 : 3,
  burst: kind === 'puffcap' ? 4 : undefined,
  ...extra,
})
const team = [0, 1, 2]
const plan = (b: Battle, choices: (Choice | null)[], order = b.plan.order) => ({
  ...b,
  plan: { order, choices: [...choices, null, null].slice(0, 5) },
})
// Brace, Root and Smother. Everyone shields themselves.
const guard = [{ slot: 2 }, { slot: 4 }, { slot: 3 }]
const strike = [{ slot: 0 }, { slot: 0 }, { slot: 0 }]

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
        expect(same).toEqual(p.foes[id])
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
  const theirs = Object.values(stances).filter((s) => s.kind !== 'boar')
  expect(seen.size).toBe(theirs.length)
  expect(kinds.beetle.nerve).toBe(3)
})
