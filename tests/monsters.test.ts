// The monster lab: what a made-up creature may hold, fights and run layouts,
// saving, the report, and random creatures in random fights with random gear.
import { describe, expect, it } from 'vitest'
import { kinds, type Creature, type Reach } from '../src/creatures'
import { inCategory } from '../src/items'
import {
  copyOf,
  creatureError,
  creatureNotes,
  creatureStrength,
  blankCreature,
  fightError,
  fightNotes,
  finish,
  mine,
  models,
  readCreature,
  readFight,
  without,
  type LabFight,
} from '../src/lab/creatures'
import { mixed } from '../src/lab/fights'
import { recordRun } from '../src/lab/record'
import { reportText, summarize } from '../src/lab/report'
import { freshSetup, layoutError, readSetup, toSettings, toText, usualLayout, type Setup } from '../src/lab/setup'
import { adopt, full, type Library } from '../src/lab/store'
import { random } from '../src/random'
import { traitIds, traits } from '../src/traits'
import { startTrip, type Settings, type Stage } from '../src/trip'
import { met, pick, wander, type Draw } from './wander'

const grub = (more: Partial<Creature> = {}): Creature => ({ ...blankCreature(), name: 'Grub', ...more })
const den: LabFight = { name: 'Den', foes: [{ who: mine('Grub'), hp: 20 }, { who: 'beetle', hp: 9 }] }
const library = (): Library => ({ draft: freshSetup(), heroes: [], creatures: [], fights: [], setups: [], results: [] })
const withDen = (c = grub({ traits: { simmer: { n: 2 } } })): Setup => ({
  ...freshSetup(),
  creatures: [c],
  fights: [den],
  layout: [{ fight: mine('Den'), times: 1.5 }, { fight: 'edge', times: 1 }],
})

describe('made-up creatures', () => {
  it('need a name of their own, a stance that can be rolled and no loose ends', () => {
    expect(creatureError(blankCreature())).toMatch('name')
    expect(creatureError(grub({ name: 'moss boar' }))).toMatch('built-in')
    expect(creatureError(grub())).toBe('')
    expect(creatureError(grub({ stances: { s1: { name: 'A', odds: 0, hit: 1 } } }))).toMatch('chance')
    expect(creatureError(grub({ stances: { s1: { name: 'A', odds: 1, hit: 1, then: { when: 'always', to: 's9' } } } }))).toMatch('gone')
  })
  it('come from text with every number held to its limits', () => {
    const c = readCreature({
      name: 'X', hp: 1e9, wide: 8, nerve: -4, carries: 50, like: 'dragon',
      stances: { constructor: {}, s1: { hit: 500, odds: 'x', weak: 'Ice', reach: 'far', then: { when: 'always', to: 'nowhere' } } },
      traits: { swallow: { times: 1e6, free: 'x' }, flight: {} },
    })!
    expect(c).toEqual({
      name: 'X', hp: 999, wide: 3, carries: 3,
      stances: { s1: { name: 'Stance 1', odds: 1, hit: 99 } },
      traits: { swallow: { times: 99, free: 8 } },
    })
    expect(readCreature({ name: 'X', stances: {} })).toBeNull()
    expect(readCreature(7)).toBeNull()
  })
  it('start from a copy of each built-in one, unchanged by saving', () => {
    for (const kind of models) {
      const c = { ...copyOf(kind), name: 'Copy' }
      expect(creatureError(c)).toBe('')
      expect(creatureNotes(c)).toEqual([])
      const { short, ...rest } = c
      expect(readCreature(JSON.parse(JSON.stringify(c)))).toEqual(rest)
      expect(creatureStrength(c).total).toBeGreaterThan(c.hp)
    }
  })
  it('say plainly when something cannot work', () => {
    const under = grub({ stances: {}, traits: { burrow: { odds: 1, hit: 3 } } })
    expect(creatureNotes(under).join()).toMatch('two lanes')
    const meek = grub({ stances: { s1: { name: 'A', odds: 1, hit: 0, holds: true } } })
    expect(creatureNotes(meek).join()).toMatch(/never hurts.*holds no one/)
    expect(fightNotes({ name: 'F', foes: [1, 2, 3].map(() => ({ who: mine('Grub'), hp: 9 })) },
      [grub({ stances: { s1: { name: 'A', odds: 1, hit: 0, feeds: 9 } } })]).join()).toMatch('heal about 27')
  })
  it('gain and lose the Burrowed stance with the trait', () => {
    const c = finish(grub({ traits: { burrow: { odds: 2, hit: 0 }, sap: { n: 1 } } }))
    expect(c.stances.burrowed).toMatchObject({ odds: 2, under: true })
    const less = without(c, ['burrow'])
    expect(less.stances.burrowed).toBeUndefined()
    expect(less.traits).toEqual({ sap: { n: 1 } })
  })
})
describe('fights and runs', () => {
  it('hold one to six creatures that exist', () => {
    expect(fightError(den, [grub()])).toBe('')
    expect(fightError(den, [])).toMatch('Grub')
    expect(readFight({ name: 'F', foes: Array(9).fill({ who: 'beetle', hp: 3 }) })!.foes).toHaveLength(6)
    expect(readFight({ name: 'F', foes: [{ who: 'dragon', hp: 3 }] })).toBeNull()
  })
  it('say what is wrong with a run', () => {
    expect(layoutError(freshSetup())).toBe('')
    expect(layoutError(withDen())).toBe('')
    expect(layoutError({ ...withDen(), fights: [] })).toMatch('Fight 1 is gone')
    expect(layoutError({ ...freshSetup(), layout: [] })).toMatch('no fights')
    expect(layoutError({ ...freshSetup(), layout: [...usualLayout()].reverse() })).toMatch('last')
  })
  it('leave the normal game alone', () => {
    expect(toSettings(freshSetup()).stages).toBeUndefined()
  })
  it('are played in order, with their health', () => {
    const t = startTrip(1, { ...toSettings(withDen()), carry: { small: 1 } })
    expect(t.run.b.foes!.map((f) => f.hp)).toEqual([30, 14])
    expect(t.run.b.foes![0].loot).toHaveLength(1)
    const end = recordRun(1, 'usual', toSettings(withDen()))
    expect(end.fights.map((f) => f.at)).toEqual(end.won ? [0, 1] : end.fights.map((_, i) => i))
  })
  it('can be one fight alone, with random items in hand', () => {
    const s: Setup = { ...withDen(), alone: { on: true, fight: mine('Den'), times: 1, items: 9 } }
    const t = startTrip(4, toSettings(s)), g = t.run.b.gear!
    expect(g.bag.length + g.pieces.length + g.artifacts.length).toBe(9)
    expect(recordRun(4, 'usual', toSettings(s)).fights).toHaveLength(1)
  })
  it('can scale the health and hits of the giant', () => {
    const at = (times: number, giantHits: number) => startTrip(5, toSettings({
      ...freshSetup(), giantHits, layout: [{ fight: 'giant', times }],
    })).run.b
    expect(at(3, 2).giant).toBe(3 * at(1, 1).giant)
    expect(at(1, 2).parts.map((p) => p.hit)).toEqual(at(1, 1).parts.map((p) => 2 * p.hit))
  })
})
describe('saving', () => {
  it('goes to text and back with creatures, fights and the run', () => {
    const s = { ...withDen(), giantHits: 1.5, mix: true, alone: { on: true, fight: 'floor', times: 2, items: 3 } }
    expect(readSetup(toText(s))).toEqual(s)
    // A setup from before the monster lab still loads.
    const { creatures, fights, layout, giantHits, alone, mix, ...old } = freshSetup()
    expect(readSetup(JSON.stringify({ walkingHillsSetup: 1, ...old }))).toEqual(freshSetup())
  })
  it('brings creatures and fights along, renaming ones that clash', () => {
    const own = { ...library(), creatures: [grub({ hp: 3 })], fights: [{ name: 'Den', foes: [{ who: 'boar', hp: 4 }] }] }
    const got = adopt(own, readSetup(toText(withDen())))
    expect(got.creatures.map((c) => c.name)).toEqual(['Grub', 'Grub 2'])
    expect(got.fights.map((f) => f.foes[0].who)).toEqual(['boar', mine('Grub 2')])
    expect(got.draft.layout[0].fight).toBe(mine('Den 2'))
    expect(layoutError(full(got))).toBe('')
    expect(full(got).creatures.map((c) => c.name)).toEqual(['Grub 2'])
    expect(adopt(got, full(got)).creatures).toHaveLength(2)
  })
})
describe('the report', () => {
  const setup: Setup = {
    ...withDen(grub({ stances: { s1: { name: 'Bite', odds: 1, hit: 5 }, s2: { name: 'Rest', odds: 1, hit: 0 } }, traits: { simmer: { n: 2 }, sting: { n: 1 } } })),
    alone: { on: true, fight: mine('Den'), times: 1, items: 4 },
    mix: true,
    runs: 40,
  }
  const runs = Array.from({ length: 40 }, (_, i) => recordRun(i + 1, 'usual', toSettings(setup), true))
  const s = summarize(runs, setup)
  it('covers each fight, creature, stance and trait', () => {
    const [f] = s.fights!
    expect(f).toMatchObject({ name: 'Den', fights: 40 })
    expect(f.rounds.spread.reduce((n, [, x]) => n + x, 0)).toBe(f.won)
    const c = f.foes.find((x) => x.name === 'Grub')!
    expect(c.stances.map((x) => x.name).sort()).toEqual(expect.arrayContaining(['Bite', 'Rest']))
    expect(c.dealt.length).toBe(3)
    expect(c.lasted).toBeGreaterThan(0.9)
    const simmer = s.traits!.find((x) => x.name === 'Grub: Simmer')!
    expect(simmer.with.n + simmer.without.n).toBe(40)
    expect(Math.min(simmer.with.n, simmer.without.n)).toBeGreaterThan(8)
    expect(reportText(s)).toContain('Grub: Simmer')
    expect(reportText(s)).not.toMatch(/NaN|undefined|—/)
  })
  it('flags a fight that goes one way', () => {
    expect(s.fights![0].flags.join()).toMatch(s.won === 40 ? 'Nobody lost' : /^(?!.*Nobody)/)
    const hard = { ...setup, creatures: [grub({ hp: 400, stances: { s1: { name: 'Bite', odds: 1, hit: 90 } } })], alone: { ...setup.alone, times: 20 } }
    const lost = Array.from({ length: 15 }, (_, i) => recordRun(i + 1, 'usual', toSettings(hard)))
    expect(summarize(lost, hard).fights![0].flags[0]).toMatch('Nobody won')
  })
  it('only leaves traits off made-up creatures', () => {
    const settings = toSettings(setup)
    const all = Array.from({ length: 30 }, (_, i) => mixed(settings, i).off.length)
    expect(new Set(all)).toEqual(new Set([0, 1, 2]))
    expect(mixed({}, 1)).toEqual({ settings: {}, off: [] })
  })
})

// Any creature the builder allows, with traits combined.
const weapon = (r: Draw) => pick(r, [undefined, 'Pierce', 'Crush', 'Burn'] as const)
export const maker = (r: Draw, name: string): Creature => {
  const n = 1 + Math.floor(r() * 6)
  const ids = Array.from({ length: n }, (_, i) => 's' + (i + 1))
  const c = {
    name,
    hp: 1 + Math.floor(r() * 40),
    wide: 1 + Math.floor(r() * 3),
    nerve: Math.floor(r() * 6),
    repeats: r() < 0.5,
    heart: r() < 0.15,
    wakeful: r() < 0.3,
    boss: r() < 0.2,
    carries: Math.floor(r() * 4),
    like: pick(r, [undefined, ...models]),
    stances: Object.fromEntries(ids.map((id, i) => [id, {
      name: id,
      odds: i ? Math.floor(r() * 3) : 1,
      hit: Math.floor(r() * 9),
      weak: r() < 0.2 ? 'All' : weapon(r),
      tough: weapon(r),
      burst: Math.floor(r() * 6),
      feeds: r() < 0.3 ? Math.floor(r() * 5) : 0,
      reach: pick(r, ['all', 'outer', 'middle', 'one'] as Reach[]),
      holds: r() < 0.4,
      ...(r() < 0.5 && { then: { when: pick(r, ['always', 'held', 'blocked'] as const), to: pick(r, [...ids, 'dazed', 'asleep']) } }),
    }])),
    traits: Object.fromEntries(traitIds.filter(() => r() < 0.3).map((id) => [id,
      Object.fromEntries(Object.entries(traits[id].n).map(([k, x]) => [k, r() < 0.6 ? x : Math.round(x * r() * 30) / 10])),
    ])),
  }
  return finish(readCreature(c)!)
}
const fights = (r: Draw): Stage[] => {
  const made = ['One', 'Two', 'Three'].map((name) => maker(r, name))
  return Array.from({ length: 3 }, (_, i) => ({
    name: 'Fight ' + i,
    tough: 1,
    foes: Array.from({ length: 1 + Math.floor(r() * 6) }, () => {
      const m = r() < 0.8 ? pick(r, made) : undefined
      return m ? { kind: 'made' as const, hp: m.hp, made: m } : { kind: pick(r, models), hp: 12 }
    }),
  }))
}
describe('random creatures never break a fight', () => {
  it.each([0, 1, 2, 3])('with random gear, part %i', (part) => {
    for (let seed = part * 60 + 1; seed <= part * 60 + 60; seed++) {
      const r = random(seed + 777)
      const settings: Settings = { stages: fights(r), random: Math.floor(r() * 16), bag: inCategory('resource').filter(() => r() < 0.3) }
      // Some creatures can outlast random play for good, so stop after a while.
      wander(seed, settings, seed % 2 === 0, 60)
    }
  }, 60000)
  it('has seen every trait do something', () => {
    expect(traitIds.filter((id) => !met.has(id))).toEqual([])
  })
  it('and the simulated player copes with them', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const r = random(seed + 4040)
      const end = recordRun(seed, 'eager', { stages: fights(r), random: 5 })
      expect(end.fights.length).toBeGreaterThan(0)
    }
  }, 60000)
})
it('no built-in creature has a trait', () => {
  for (const k of Object.values(kinds)) expect(k).not.toHaveProperty('traits')
})
