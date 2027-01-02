// The test lab: the simulated player, built heroes, saved setups and the report.
import { describe, it, expect } from 'vitest'
import { preview, type Battle } from '../src/combat'
import { freshGear } from '../src/gear'
import { itemIds, items, type ItemId } from '../src/items'
import { random } from '../src/random'
import {
  aimsFor,
  blankHero,
  builtin,
  effects,
  heroError,
  readHero,
  steady,
  strength,
} from '../src/lab/heroes'
import { habits, playTrip, taste, think, type Habit } from '../src/lab/player'
import { recordRun, strikesOf, type RunRecord, type Strike } from '../src/lab/record'
import { changes, isLarge, reportText, summarize, usualLimits } from '../src/lab/report'
import {
  freshSetup,
  partyError,
  readSetup,
  setNumber,
  toSettings,
  toText,
  type Setup,
} from '../src/lab/setup'
import { adopt, full, type Library } from '../src/lab/store'
import { startTrip, stops, usualCarry } from '../src/trip'

const bruiser = () => ({ ...blankHero('Bruiser'), hp: 14 })
const withBruiser = (): Setup => ({
  ...freshSetup(),
  party: ['Bruiser', 'Warden', 'Cinder'],
  giant: ['Bruiser', 'Warden', 'Cinder', 'Stitch', 'Caller'],
  heroes: [bruiser()],
})
const library = (): Library => ({ draft: freshSetup(), heroes: [], creatures: [], fights: [], setups: [], results: [] })

describe('built heroes', () => {
  it('need a name of their own and an action that always works', () => {
    expect(heroError(blankHero())).toMatch('name')
    expect(heroError(blankHero('pike'))).toMatch('built-in')
    expect(heroError(bruiser())).toBe('')
    const stuck = bruiser()
    stuck.kit[0] = { ...stuck.kit[0], rest: 1 }
    expect(heroError(stuck)).toMatch('rest 0')
  })
  it('only take what the rules support', () => {
    expect(aimsFor('Burn')).toEqual(['here', 'side'])
    expect(aimsFor('Boost')).not.toContain('self')
    const odd = bruiser()
    odd.kit[1] = { ...odd.kit[1], aim: 'all' }
    expect(readHero(odd)).toBeNull()
    expect(readHero({ ...bruiser(), hp: 1e9 })!.hp).toBe(99)
    expect(readHero({ name: 'x', kit: [] })).toBeNull()
  })
  it('are measured beside the five', () => {
    const [pike] = builtin
    const more = { ...pike, kit: pike.kit.map((f) => ({ ...f, power: f.power * 3 })) }
    expect(strength(more).total).toBeGreaterThan(2 * strength(pike).total)
  })
  it('play whole runs, whatever they hold', () => {
    const r = random(5)
    const pick = <T,>(row: T[]) => row[Math.floor(r() * row.length)]
    for (let seed = 1; seed <= 12; seed++) {
      const made = ['One', 'Two'].map((name) => ({
        name,
        hp: 1 + Math.floor(r() * 20),
        kit: Array.from({ length: 6 }, (_, i) => {
          const effect = pick(effects)
          return i
            ? { name: 'a' + i, effect, aim: pick(aimsFor(effect)), power: Math.floor(r() * 9), rest: Math.floor(r() * 3) }
            : { name: 'a0', effect: 'Shield' as const, aim: 'self' as const, power: 2, rest: 0 }
        }),
      }))
      expect(made.every((h) => h.kit.some(steady))).toBe(true)
      const setup = { ...freshSetup(), heroes: made, party: ['One', 'Two', 'Pike'], giant: ['One', 'Two', 'Pike', 'Warden', 'Cinder'] }
      const end = playTrip(seed, 'eager', toSettings(setup))
      expect(['won', 'lost'].includes(end.t.mode) || end.stuck).toBe(true)
    }
  }, 60000)
})

describe('setups', () => {
  it('go to text and back', () => {
    const setup = { ...withBruiser(), off: ['resin' as const], habit: 'careful' as const, runs: 7 }
    setup.tuning = setNumber({}, 'tuskChip', 'good', 'power', 9)
    setup.tuning = setNumber(setup.tuning, 'blackSap', 'bad', 'rest', 1)
    setup.tuning = setNumber(setup.tuning, 'tusk', 'recharge', undefined, 1)
    expect(readSetup(toText(setup))).toEqual(setup)
  })
  it('forget a change that is set back to its default', () => {
    const changed = setNumber({}, 'tuskChip', 'good', 'power', 9)
    expect(setNumber(changed, 'tuskChip', 'good', 'power', items.tuskChip.good.power!)).toEqual({})
  })
  it('refuse other text and hold numbers to limits', () => {
    expect(() => readSetup('hello')).toThrow()
    expect(() => readSetup('{"a":1}')).toThrow()
    const read = readSetup(
      JSON.stringify({
        walkingHillsSetup: 1,
        off: ['nothing', 'resin'],
        tuning: { tuskChip: { good: { power: 1e9, made: 4 } }, curledQuill: { good: { repeat: 0 } }, nothing: {} },
        runs: -3,
        habit: 'nobody',
        heroes: [{ name: 'Bad' }, { ...bruiser(), name: 'Pike' }],
      }),
    )
    expect(read.off).toEqual(['resin'])
    expect(read.tuning).toEqual({ tuskChip: { good: { power: 99 } }, curledQuill: { good: { repeat: 1 } } })
    expect(read).toMatchObject({ runs: 1, habit: 'usual', heroes: [] })
  })
  it('say what is wrong with a party', () => {
    expect(partyError(freshSetup())).toBe('')
    expect(partyError(withBruiser())).toBe('')
    expect(partyError({ ...freshSetup(), party: ['Pike', 'Pike', 'Cinder'] })).toMatch('twice')
    expect(partyError({ ...freshSetup(), party: ['Gone', 'Pike', 'Cinder'] })).toMatch('choose')
  })
  it('bring their heroes along, renaming one that clashes', () => {
    const mine = { ...library(), heroes: [{ ...bruiser(), hp: 3 }] }
    const got = adopt(mine, readSetup(toText(withBruiser())))
    expect(got.heroes.map((h) => [h.name, h.hp])).toEqual([['Bruiser', 3], ['Bruiser 2', 14]])
    expect(got.draft.party[0]).toBe('Bruiser 2')
    expect(full(got).heroes.map((h) => h.hp)).toEqual([14])
    expect(adopt(got, readSetup(toText(full(got)))).heroes).toHaveLength(2)
  })
  it('put built heroes in the run', () => {
    const t = startTrip(1, toSettings(withBruiser()))
    expect(t.run.b.roster!.map((h) => h.name)).toContain('Bruiser')
    expect(t.run.b.plan.order).toEqual([5, 1, 2])
    expect(t.run.b.maxHp![5]).toBe(14)
  })
})

describe('the simulated player and the record', () => {
  it('plays the same run the same way', () => {
    for (const habit of Object.keys(habits) as Habit[])
      expect(recordRun(3, habit, {})).toEqual(recordRun(3, habit, {}))
  }, 30000)
  it('takes and uses gear, unless told not to', () => {
    const geared = [1, 2, 3, 4, 5].map((s) => recordRun(s, 'usual', {}))
    expect(geared.some((r) => r.taken.length && Object.keys(r.used).length && r.strikes.length)).toBe(true)
    const bare = recordRun(1, 'bare', {})
    expect([bare.taken, bare.used, bare.strikes]).toEqual([[], {}, []])
    for (const r of [1, 2, 3, 4, 5].map((s) => recordRun(s, 'careful', {})))
      expect(r.taken.every((id) => items[id].category !== 'artifact' || items[id].temper === 'good')).toBe(true)
  }, 30000)
  it('uses every kind of item, also the ones that pay later', () => {
    const used = new Set<string>()
    for (let seed = 1; seed <= 60; seed++) {
      const r = recordRun(seed, 'choosy', {})
      for (const id of Object.keys(r.used)) used.add(id)
    }
    for (const id of ['resin', 'moss', 'fiber', 'glowGland', 'vineTwine'])
      expect([...used]).toContain(id)
  }, 60000)
  it('finds a use for Vine, Seed pod and Loose heartstring', () => {
    const settings = { pieces: ['vine', 'seedPod', 'looseHeartstring', 'tusk', 'fang'] as ItemId[] }
    const used = new Set([1, 2, 3, 4, 5, 6].flatMap((s) => Object.keys(recordRun(s, 'usual', settings).used)))
    for (const id of ['vine', 'seedPod', 'looseHeartstring']) expect([...used]).toContain(id)
  }, 60000)
  it('does not know the luck to come', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { run } = startTrip(seed, { bag: ['vineTwine', 'sleepPollen', 'resin'], pieces: ['vine'] })
      const a = think(run.b, 'usual', { run }),
        b = think(run.b, 'usual', { run: { ...run, seed: run.seed + 999 } })
      expect(a.plan).toEqual(b.plan)
    }
  })
  it('chooses by its own list, which holds every item worth taking', () => {
    expect(new Set(taste).size).toBe(taste.length)
    expect(itemIds.filter((id) => items[id].category !== 'resource' && !taste.includes(id))).toEqual(['knottedRoot'])
    for (const s of [1, 2, 3, 4, 5])
      expect(recordRun(s, 'choosy', {}).taken).not.toContain('knottedRoot')
  }, 30000)
  it('leaves switched-off items out of a run', () => {
    const off = itemIds.filter((id) => id !== 'tuskChip')
    for (const seed of [1, 2, 3]) {
      const r = recordRun(seed, 'eager', { off })
      expect([...r.held, ...r.taken, ...r.offered].filter((id) => id !== 'tuskChip')).toEqual([])
    }
  }, 30000)
  it('notes what changed a strike and by how much', () => {
    const t = startTrip(1, { bag: ['tuskChip'] })
    const b: Battle = {
      ...t.run.b,
      parts: t.run.b.parts.map(() => ({ hit: 0 })),
      gear: freshGear(5, [0, 1, 2], { bag: ['tuskChip'] }),
    }
    // Pike's Jab, 2 damage, with Tusk chip's 6 more.
    b.plan = { order: b.plan.order, choices: b.plan.choices.map((_, h) => (h ? null : { slot: 0 })), spends: [{ id: 'tuskChip', hero: 0 }] }
    expect(strikesOf(b, preview(b), 0)).toEqual([
      { stop: 0, hero: 0, slot: 0, damage: 8, ratio: 4, items: ['tuskChip'] },
    ])
  })
})

describe('loot and slots', () => {
  it('are numbers in a setup, held to sensible limits', () => {
    expect(toSettings(freshSetup()).carry).toBeUndefined()
    const s = { ...freshSetup(), carry: { small: 0.5, boss: 0, stack: 2, slots: 3 } }
    expect(readSetup(toText(s)).carry).toEqual(s.carry)
    expect(toSettings(s).carry).toEqual(s.carry)
    expect(changes(s)).toHaveLength(4)
    const odd = JSON.stringify({ ...JSON.parse(toText(s)), carry: { small: 7, boss: 'x', stack: 0, slots: 2.4 } })
    expect(readSetup(odd).carry).toEqual({ small: 1, boss: 0.5, stack: 1, slots: 2 })
    // A setup saved before these numbers gets the usual ones, a third included.
    expect(readSetup(JSON.stringify({ walkingHillsSetup: 1 })).carry).toEqual(usualCarry)
    expect(readSetup(toText(freshSetup())).carry).toEqual(usualCarry)
  })
  it('bind the simulated player, which swaps when its slots are full', () => {
    const carry = { small: 1, boss: 1, stack: 1, slots: 1 }
    for (const habit of ['usual', 'choosy'] as const) {
      let swaps = 0
      for (let seed = 1; seed <= 6; seed++) {
        const { haul } = recordRun(seed, habit, { carry })
        expect(haul.capped).toBe(true)
        swaps += haul.swaps
      }
      expect(swaps).toBeGreaterThan(0)
    }
    expect(recordRun(2, 'usual', { carry: { slots: 0 } }).taken).toEqual([])
  })
})

describe('the report', () => {
  const strike = (items: Strike['items'], ratio: number): Strike => ({ stop: 0, hero: 0, slot: 0, damage: 10, ratio, items })
  const run = (seed: number, more: Partial<RunRecord>): RunRecord => ({
    seed, haul: { found: 0, tooMany: 0, spent: 0, capped: false, pieces: 0, artifacts: 0, filled: false, full: 0, swaps: 0 }, won: false, stuck: false, at: 0, rounds: [], health: [], offered: [], taken: [], carried: {}, held: [], used: {}, strikes: [], fights: [], off: [], ...more,
  })
  const last = stops.length - 1
  const runs = [
    run(1, { won: true, at: last, offered: ['tusk', 'vine'], taken: ['tusk'], used: { tusk: 3, resin: 1 }, held: ['resin'], carried: { resin: 2 } }),
    run(2, { at: last, offered: ['tusk', 'vine'], taken: ['vine'], strikes: [strike(['bone', 'thorn', 'resin'], 1), strike(['bone'], 8)] }),
    run(3, { strikes: [strike(['bone'], 1.5)] }),
  ]
  const s = summarize(runs, { ...freshSetup(), runs: 10 })
  const row = (id: string) => s.items.find((x) => x.id === id)!
  it('counts wins and where runs end', () => {
    expect([s.runs, s.asked, s.won]).toEqual([3, 10, 1])
    expect(s.stops[0]).toMatchObject({ reached: 3, lost: 1 })
    expect(s.stops[last]).toMatchObject({ reached: 2, lost: 1 })
  })
  it('compares like with like for each item', () => {
    expect(row('tusk')).toMatchObject({ offered: 2, taken: 1, used: 1, uses: 3, with: { n: 1, won: 1 }, without: { n: 1, won: 0 } })
    // Resources count only runs that reached the giant.
    expect(row('resin')).toMatchObject({ offered: 1, taken: 1, used: 1, with: { n: 1, won: 1 }, without: { n: 1, won: 0 } })
  })
  it('counts large combos as the limits say', () => {
    expect(isLarge(strike(['bone', 'thorn', 'resin'], 1), usualLimits)).toBe(true)
    expect(isLarge(strike(['bone'], 2.9), usualLimits)).toBe(false)
    expect(s.combos).toMatchObject({ runs: 1, strikes: 2, runawayRuns: 1, runaways: 1, runawayPairs: [] })
    expect(s.combos.makers[0]).toEqual(['Bone', 2])
    expect(summarize(runs, freshSetup(), { items: 1, times: 99, runaway: 99 }).combos).toMatchObject({ runs: 2, strikes: 3, runawayRuns: 0 })
  })
  it('reads as text', () => {
    expect(reportText(s)).toContain('3 runs of 10 (stopped early). Won 33%')
    expect(reportText(s)).not.toContain('—')
  })
})
