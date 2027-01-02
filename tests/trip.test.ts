// A full run from the first fight to the giant, by hand and with random play.
import { describe, it, expect } from 'vitest'
import { homes, type Hero, type Owned } from '../src/gear'
import { itemIds, items, inCategory, usuallyOff, type ItemId } from '../src/items'
import { random } from '../src/random'
import {
  afterRound,
  artifactHomes,
  dropsOf,
  enter,
  isFull,
  playRound,
  slotted,
  spoils,
  stacks,
  startTrip,
  stops,
  stow,
  takeArtifact,
  takePiece,
  type Settings,
  type Stop,
  type Trip,
} from '../src/trip'
import { pick, randomPlan, wander, type Draw } from './wander'

it('goes through seven fights with a choice after each boss', () => {
  // Play it with very strong heroes so every stop is reached.
  const settings: Settings = { tuning: { waspNest: { good: { power: 60 }, bad: { cost: 0 } } }, artifacts: [{ id: 'waspNest' }] }
  for (let seed = 1; seed <= 12; seed++) {
    const r = random(seed)
    let t = startTrip(seed, settings)
    const seen: string[] = []
    while (t.mode !== 'won' && t.mode !== 'lost') {
      if (t.mode === 'ahead') {
        seen.push(stops[t.at])
        t = enter(t)
      } else if (t.mode === 'piece') {
        seen.push('piece')
        expect(t.offers.length).toBe(3)
        t = takePiece(t, t.offers[0], isFull(t) ? slotted(t).at(-1) : undefined)
      } else if (t.mode === 'artifact') {
        expect(t.offers.length).toBe(3)
        seen.push('artifact')
        t = takeArtifact(t, { id: t.offers[0], ...artifactHomes(t, t.offers[0])[0] }, isFull(t) ? slotted(t).at(-1) : undefined)
      } else t = playRound({ ...t, run: { ...t.run, b: randomPlan(t.run.b, r) } })
    }
    if (t.mode === 'lost') continue
    expect(seen.filter((s) => stops.includes(s as never))).toEqual(stops)
    expect(seen.filter((s) => s === 'piece')).toHaveLength(3)
    for (const boss of ['wallow', 'boughs', 'floor'])
      expect(seen.slice(seen.indexOf(boss) + 1, seen.indexOf(boss) + 3)).toEqual(['piece', 'artifact'])
    expect(t.pieces).toHaveLength(3)
    expect(t.lengths).toHaveLength(7)
    // Everyone is at the giant, and nobody is before it.
    expect(t.run.b.gear!.party).toEqual([0, 1, 2, 3, 4])
  }
})
it('leaves the loot of a creature that ran', () => {
  const t = startTrip(3, { carry: { small: 1 } })
  const foes = t.run.b.foes!.map((f, i) => ({ ...f, hp: 0, fled: i === 0 }))
  const s = { ...t, run: { ...t.run, b: { ...t.run.b, foes } } }
  expect(spoils(s)).toEqual(foes.slice(1).flatMap((f) => f.loot))
})
it('is the same run for the same seed, and leaves out what is off', () => {
  expect(startTrip(9)).toEqual(startTrip(9))
  const off = itemIds.filter((id) => id !== 'resin' && items[id].category === 'resource')
  const t = startTrip(9, { off, carry: { small: 1 } })
  expect(t.run.b.foes!.map((f) => f.loot)).toEqual(
    t.run.b.foes!.map((f) => (f.kind === 'beetle' ? ['resin'] : [])),
  )
})
it('leaves out what is usually off, until the setting says otherwise', () => {
  expect(usuallyOff).toEqual(['longTail'])
  let seen = 0
  for (const off of [undefined, []])
    for (let seed = 1; seed <= 30; seed++) {
      let t = startTrip(seed, { ...(off && { off }), stages: [{ name: 'Snake', stop: 'boughs', tough: 1 }, { name: 'End', stop: 'edge', tough: 1 }] })
      t = enter(t)
      const foes = t.run.b.foes!.map((f) => ({ ...f, hp: 0 }))
      t = afterRound(t, { ...t.run, mode: 'won', b: { ...t.run.b, foes } })
      expect(t.mode).toBe('piece')
      if (off) seen += +t.offers.includes('longTail')
      else expect(t.offers).not.toContain('longTail')
      // The boss just beaten counts for Hungry seed.
      const next = takePiece(t)
      if (next.mode !== 'artifact' || !next.offers.includes('hungrySeed')) continue
      expect(takeArtifact(next, { id: 'hungrySeed' }).artifacts[0]).toMatchObject({ bosses: 1, fights: 1 })
    }
  expect(seen).toBeGreaterThan(0)
})
it('does not save between fights what only lasts for one', () => {
  const { t } = wander(2, {}, true)
  expect(t.at).toBeGreaterThan(0)
  expect(t.run.b.turn).toBeGreaterThan(1)
})

const maker = (r: Draw): Hero => ({
  name: 'Maker',
  hp: 4 + Math.floor(r() * 12),
  kit: Array.from({ length: 6 }, (_, i) => {
    const effect = pick(r, ['Pierce', 'Crush', 'Burn', 'Heal', 'Shield', 'Boost'] as const)
    const strike = ['Pierce', 'Crush', 'Burn'].includes(effect)
    return {
      name: 'Act ' + i,
      effect,
      power: 1 + Math.floor(r() * 8),
      rest: Math.floor(r() * 3),
      aim: strike ? pick(r, ['here', 'side'] as const)
        : effect === 'Boost' ? 'ally' as const
          : pick(r, ['self', 'ally', 'any', 'near', 'pair', 'all'] as const),
    }
  }),
})
describe('random runs never break', () => {
  it('with the normal game', () => {
    for (let seed = 1; seed <= 40; seed++) wander(seed, {})
  })
  // Any pieces and artifacts, many at once, with refilled bags.
  it('with random gear sets', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const r = random(seed + 5000)
      const some = (c: 'resource' | 'piece' | 'artifact', n: number) =>
        inCategory(c).filter(() => r() < n / 20)
      const base = startTrip(seed)
      const artifacts: Owned[] = some('artifact', 6).map((id) => ({ id, ...pick(r, homes(base.run.b, id)) }))
      wander(seed, { bag: some('resource', 12), pieces: some('piece', 6), artifacts }, seed % 2 === 0)
    }
  }, 60000)
  it('with made-up heroes and odd numbers', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = random(seed + 9000)
      const roster = Array.from({ length: 2 + Math.floor(r() * 5) }, () => maker(r))
      const ids = roster.map((_, i) => i)
      const party = ids.slice(0, 1 + Math.floor(r() * 3)),
        giantParty = ids.slice(0, 5)
      const tuning = Object.fromEntries(
        itemIds.map((id: ItemId) => {
          const odd = (row: object) =>
            Object.fromEntries(Object.entries(row).map(([k, n]) => [k, Math.round(n * r() * 30) / 10]))
          return [id, { good: odd(items[id].good), bad: odd(items[id].bad) }]
        }),
      )
      // Counts stay whole numbers of 1 or more.
      tuning.curledQuill.good = { repeat: 1 + Math.floor(r() * 3) }
      tuning.softStep.good = { asleep: 1 + Math.floor(r() * 3) }
      for (const id of ['tightCoil', 'blackSap', 'curledQuill']) 
        tuning[id].bad = { [id === 'tightCoil' ? 'bind' : 'rest']: Math.floor(r() * 3) }
      wander(seed, { roster, party, giantParty, tuning, bag: inCategory('resource'), pieces: inCategory('piece').filter(() => r() < 0.3) }, seed % 2 === 0)
    }
  }, 60000)
})

it('drops nothing until a creature falls', () => {
  const [alive, ran, felled] = startTrip(3, { carry: { small: 1 } }).run.b.foes!
  expect(dropsOf(alive)).toEqual([])
  expect(dropsOf({ ...ran, hp: 0, fled: true })).toEqual([])
  expect(dropsOf({ ...felled, hp: 0 })).toEqual(felled.loot)
})

describe('what the party can carry', () => {
  // Every creature but the last fight's, felled at once.
  const beat = (t: Trip) => {
    const foes = t.run.b.foes!.map((f) => ({ ...f, hp: 0 }))
    return afterRound(t, { ...t.run, mode: 'won', b: { ...t.run.b, foes } })
  }
  const one = (stop: Stop, settings: Settings = {}): Settings => ({
    ...settings,
    stages: [{ name: 'One', stop, tough: 1 }, { name: 'End', stop: 'edge', tough: 1 }],
  })
  it('gets nothing from some small creatures, and always something from a boss', () => {
    let small = 0,
      dropped = 0
    for (let seed = 1; seed <= 300; seed++) {
      const foes = startTrip(seed, one('wallow')).run.b.foes!
      for (const f of foes)
        if (f.kind === 'boar') expect([1, 2]).toContain(f.loot!.length)
        else [small, dropped] = [small + 1, dropped + f.loot!.length]
    }
    expect(dropped / small).toBeCloseTo(1 / 3, 1)
    const none = startTrip(1, one('wallow', { carry: { small: 0, boss: 0 } }))
    expect(none.run.b.foes!.map((f) => f.loot!.length).sort()).toEqual([0, 0, 1])
  })
  it('holds any number of resources, up to the limit for each', () => {
    expect(stow(['moss', 'moss'], ['moss', 'bone', 'moss'], 3)).toEqual({
      bag: ['moss', 'moss', 'moss', 'bone'],
      found: ['moss', 'bone'],
      tooMany: ['moss'],
    })
    expect(stacks(['moss', 'bone', 'moss'])).toEqual([{ id: 'moss', n: 2 }, { id: 'bone', n: 1 }])
    const bag = inCategory('resource')
    const t = beat(startTrip(4, one('edge', { bag, carry: { small: 1, stack: 1 } })))
    expect(t.bag).toEqual(bag)
    expect([t.found.length, t.tooMany.length]).toEqual([0, 3])
  })
  it('swaps one thing for another when all six slots are full, and never otherwise', () => {
    const pieces: ItemId[] = ['tusk', 'skull', 'fang']
    const artifacts: Owned[] = [{ id: 'waspNest' }, { id: 'softStep' }, { id: 'packedMoss' }]
    const t = { ...beat(startTrip(5, one('boughs', { pieces, artifacts }))), last: 'tusk' as ItemId }
    expect([t.mode, isFull(t)]).toEqual(['piece', true])
    const [id] = t.offers
    expect(() => takePiece(t, id)).toThrow()
    expect(() => takePiece(t, id, 'bloom')).toThrow()
    // Passing keeps everything.
    expect(slotted(takePiece(t))).toEqual(slotted(t))
    const next = takePiece(t, id, 'waspNest')
    expect(slotted(next)).toEqual([...pieces, id, 'softStep', 'packedMoss'])
    expect(next.last).toBe('tusk')
    // A piece that is gone is not repeated by Empty shell.
    expect(takePiece(t, id, 'tusk').last).toBeUndefined()
    expect(next.mode).toBe('artifact')
    const pick = { id: next.offers[0], ...artifactHomes(next, next.offers[0])[0] }
    expect(() => takeArtifact(next, pick)).toThrow()
    expect(slotted(takeArtifact(next, pick, id))).toEqual([...pieces, 'softStep', 'packedMoss', pick.id])
    const room = beat(startTrip(5, one('boughs', { pieces })))
    expect(() => takePiece(room, room.offers[0], 'tusk')).toThrow()
  })
})
