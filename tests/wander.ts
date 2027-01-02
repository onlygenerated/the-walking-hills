// Random legal play, and everything that must hold after any round. Shared by
// the full run's tests and the monster lab's.
import { expect } from 'vitest'
import { preview, type Battle } from '../src/combat'
import { arrange, canMove, canThrow, fits, kitOf, options, spend, throwTo, unspent, usePiece, useOptions } from '../src/gear'
import { random } from '../src/random'
import { commit, foretell } from '../src/run'
import { artifactHomes, carryOf, enter, isFull, playRound, slotted, stacks, startTrip, takeArtifact, takePiece, type Settings, type Trip } from '../src/trip'

// Every trait that has done something so far.
export const met = new Set<string>()
export const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
export type Draw = () => number
export const pick = <T,>(r: Draw, row: T[]) => row[Math.floor(r() * row.length)]
// A legal plan with random gear thrown at it.
export function randomPlan(b: Battle, r: Draw): Battle {
  for (let tries = 0; tries < 400; tries++) {
    let s = b
    for (const { id } of b.gear!.pieces)
      if (r() < 0.6) {
        const use = pick(r, useOptions(s, id))
        if (use) s = usePiece(s, use)
      }
    const order = [...b.plan.order]
    const i = Math.floor(r() * order.length),
      j = Math.floor(r() * order.length)
    if (canMove(b, order[i]) && canMove(b, order[j]))
      [order[i], order[j]] = [order[j], order[i]]
    s = { ...s, plan: { ...s.plan, order } }
    const seen = arrange(s)
    s = {
      ...s,
      plan: {
        ...s.plan,
        choices: s.hp.map((_, h) => pick(r, options(seen, h)) ?? null),
      },
    }
    // Loose heartstring can ready a piece after it, and Tendril needs a choice
    // to differ from, so try the pieces once more.
    for (const { id } of b.gear!.pieces)
      if (r() < 0.4) {
        const use = pick(r, useOptions(s, id))
        if (use) s = usePiece(s, use)
      }
    for (const id of unspent(s))
      if (r() < 0.5) {
        const kit = kitOf(s)
        const who = s.plan.order.filter((h) => {
          const c = s.plan.choices[h]
          return c && s.hp[h] && fits(id, kit[h][c.slot])
        })
        if (who.length) s = spend(s, id, pick(r, who))
      }
    for (const foe of s.foes ? canThrow(s) : [])
      if (r() < 0.5 && unspent(s).length) s = throwTo(s, pick(r, unspent(s)), foe)
    if (preview(s).valid) return s
  }
  throw Error('No legal plan')
}

// Everything that must hold after any round, whatever gear is in play.
export function check(before: Trip, b: Battle) {
  const after = commit({ ...before.run, b })
  const p = preview(b)
  // Nothing the forecast shows turns out otherwise.
  const c = after.b
  for (const m of p.marks) met.add(m.trait)
  expect(c.hp).toEqual(p.hp)
  expect(c.giant).toBe(p.left)
  expect(c.locked).toEqual(p.locked)
  if (c.foes) expect(c.foes.map((f) => f.hp)).toEqual(p.foes.map((f) => f.hp))
  for (const n of [...p.hp, ...p.damage, ...p.shield, ...p.hits, ...p.struck, p.left])
    expect(Number.isInteger(n) && n >= 0).toBe(true)
  c.hp.forEach((n, h) => expect(n).toBeLessThanOrEqual(c.maxHp![h]))
  c.foes?.forEach((f) => expect(f.hp).toBeLessThanOrEqual(f.max))
  if (after.mode === 'fight' && c.foes) {
    // The bag, who stands where, and who is stung, as the forecast had it.
    expect(c.gear!.bag).toEqual(p.bag)
    expect(c.plan.order).toEqual(p.next!.order)
    if (p.odd) expect(c.stung).toEqual(p.stung)
    // Nobody is lost or in two places, and a creature hurts only its own lanes.
    const all = [...new Set(c.front!.filter((x) => x !== null)), ...c.queue!]
    expect(new Set(all).size).toBe(all.length)
    expect([...all].sort()).toEqual(c.foes.flatMap((f, id) => (f.hp ? [id] : [])).sort())
    expect(c.front).toHaveLength(c.plan.order.length)
  }
  b.plan.order.forEach((h, lane) => {
    if (b.foes && arrange(b).front![lane] === null) expect(p.loss[h]).toBe(0)
  })
  expect(JSON.stringify(after)).not.toContain('arranged')
  // What a Glow gland shows comes true.
  for (const g of foretell({ ...before.run, b }))
    if (after.mode === 'fight') {
      if (g.part) expect(c.parts[g.id]).toEqual(g.part)
      else expect(c.foes![g.id].stance).toBe(g.stance)
    }
}
// Step a run to its end with random choices everywhere.
export function wander(seed: number, settings: Settings, god = false, most = 400) {
  const r = random(seed * 31 + 7)
  let t = startTrip(seed, settings),
    rounds = 0
  while (t.mode !== 'won' && t.mode !== 'lost') {
    if (t.mode === 'ahead') t = enter(t)
    else if (t.mode === 'piece' || t.mode === 'artifact') {
      const id = pick(r, t.offers),
        own = slotted(t)
      const out = isFull(t) ? pick(r, own) : undefined
      if (r() >= 0.9 || (isFull(t) && !out)) t = t.mode === 'piece' ? takePiece(t) : takeArtifact(t)
      else if (t.mode === 'piece') t = takePiece(t, id, out)
      else t = takeArtifact(t, { id, ...pick(r, artifactHomes(t, id)) }, out)
      const { slots, stack } = carryOf(settings)
      expect(slotted(t).length).toBeLessThanOrEqual(Math.max(own.length, slots))
      if (!settings.bag) expect(stacks(t.bag).every((x) => x.n <= stack)).toBe(true)
    } else {
      // Immortal heroes see every fight, with random play.
      if (god) t = { ...t, run: { ...t.run, b: { ...t.run.b, hp: t.run.b.hp.map((n, h) => (n ? t.run.b.maxHp![h] : 0)) } } }
      const b = randomPlan(t.run.b, r)
      const before = t
      t = playRound({ ...t, run: { ...t.run, b } })
      check(before, b)
      if (rounds % 7 === 0) {
        const plain = clean({ ...before, run: { ...before.run, b } })
        expect(clean(playRound(plain))).toEqual(clean(t))
      }
      if (++rounds > most) return { t, rounds }
    }
  }
  return { t, rounds }
}
