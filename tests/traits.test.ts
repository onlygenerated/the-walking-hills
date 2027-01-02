// What each of the 20 creature traits does to a round. Numbers are read from
// the forecast, and from the next round where a trait lasts.
import { describe, expect, it } from 'vitest'
import { preview, resolve, setupSkirmish, swap, type Battle, type Choice } from '../src/combat'
import { pose, type Creature, type Foe, type StanceId } from '../src/foes'
import { canThrow, freshGear, options, spend, throwTo, unspent, usePiece } from '../src/gear'
import type { ItemId } from '../src/items'
import { finish } from '../src/lab/creatures'
import { commit, type Run } from '../src/run'
import { traitIds, traits, traitText, type Numbers, type TraitId } from '../src/traits'
import { foe, guard, plan, strike, team } from './helpers'

type Own = Partial<Record<TraitId, Numbers>>
const grub = (own: Own, more: Partial<Creature> = {}, extra: Partial<Foe> = {}): Foe => {
  const made = finish({
    name: 'Grub',
    hp: 40,
    stances: { s1: { name: 'Bite', odds: 1, hit: 2 } },
    traits: Object.fromEntries(Object.entries(own).map(([id, n]) => [id, { ...traits[id as TraitId].n, ...n }])),
    ...more,
  })
  return pose({ kind: 'made', made, hp: made.hp, max: made.hp, hit: 0, wide: made.wide, ...extra }, (extra.stance ?? 's1') as StanceId)
}
const dull = (hp = 40) => foe('puffcap', hp, { hit: 0, burst: 0 })
function fight(foes: Foe[], row: (Choice | null)[] = strike, bag: ItemId[] = [], pieces: ItemId[] = []): Battle {
  const b = setupSkirmish(team, foes)
  return plan({ ...b, gear: freshGear(5, team, { bag, pieces }) }, row)
}
const trio = (own: Own, more?: Partial<Creature>) => [grub(own, more), dull(), dull()]
const next = (b: Battle, row: (Choice | null)[] = strike) => plan(resolve(b), row)
const went = (b: Battle): Run => commit({ kind: 'edge', seed: 4, stage: 0, b, mode: 'fight', lengths: [], offers: [] })
// Quake, from Warden in lane 2, to the left.
const quake = [{ slot: 2 }, { slot: 5, side: -1 }, { slot: 3 }]

it('has 20 traits with their numbers in their text', () => {
  expect(traitIds.map((id) => traits[id].code)).toEqual(Array.from({ length: 20 }, (_, i) => 'M' + (i + 1)))
  for (const id of traitIds) {
    expect(traitText(id)).not.toMatch(/[{}]|undefined|—/)
    expect(Object.keys(traits[id].labels)).toEqual(Object.keys(traits[id].n))
  }
})
describe('attacks', () => {
  it('Swallow holds a hero inside until it takes enough damage', () => {
    let b = resolve(fight(trio({ swallow: {} })))
    expect(b.foes![0].ate).toEqual({ hero: 0, left: 8 })
    expect(b.locked[0]).toBe(true)
    expect(swap(plan(b, strike), 0, 1).plan.order).toEqual([0, 1, 2])
    // Only strikes, two lanes or one, always on it and for 2x.
    expect(options(b, 0).map((c) => c.slot)).toEqual([0, 1, 5])
    expect(preview(plan(b, guard)).errors[0]).toMatch('inside')
    b = plan(b, [{ slot: 1 }, { slot: 0 }, { slot: 0 }])
    expect(preview(b).struck[0]).toBe(8)
    const free = resolve(b)
    expect(free.foes![0].ate).toBeUndefined()
    expect(free.locked[0]).toBe(false)
  })
  it('Swallow needs the hit to get through', () => {
    expect(resolve(fight(trio({ swallow: {} }), guard)).foes![0].ate).toBeUndefined()
  })
  it('Pluck takes a resource, and a beaten creature leaves it with its loot', () => {
    const b = fight(trio({ pluck: {} }), strike, ['resin', 'moss'])
    const after = resolve(b)
    expect(after.gear!.bag).toEqual(['moss'])
    expect(after.foes![0].loot).toEqual(['resin'])
    // Spending comes first.
    expect(resolve(spend(b, 'resin', 1)).foes![0].loot).toEqual(['moss'])
  })
  it('Sap adds rest to the action that was used', () => {
    expect(resolve(fight(trio({ sap: {} }))).wait.slice(0, 3).map((w) => w[0])).toEqual([1, 0, 0])
  })
  it('Shove trades the hero with a neighbor', () => {
    expect(resolve(fight(trio({ shove: {} }))).plan.order).toEqual([1, 0, 2])
    expect(resolve(fight([dull(), dull(), grub({ shove: {} })])).plan.order).toEqual([0, 2, 1])
  })
  it('Needle gets 1 past any shield', () => {
    expect(preview(fight(trio({ needle: {} }), guard)).loss[0]).toBe(1)
    expect(preview(fight(trio({ needle: {} }))).loss[0]).toBe(2)
  })
  it('Sting lasts until any healing', () => {
    let b = next(fight(trio({ sting: {} })), guard)
    expect(b.stung![0]).toBe(1)
    expect(b.hp[0]).toBe(7)
    expect(preview(b).hp[0]).toBe(6)
    b = { ...b, plan: { ...b.plan, choices: b.plan.choices.map((c, h) => (h ? c : { slot: 3 })) } }
    // Mend 2, no sting this round, then hit for 2 and stung again.
    expect(preview(b).hp[0]).toBe(7)
    expect(preview({ ...b, hp: [1, 12, 8, 0, 0], plan: { ...b.plan, choices: guard.concat([]) } } as Battle).hp[0]).toBe(1)
  })
  it('Simmer grows while nothing hurts it', () => {
    const b = resolve(fight(trio({ simmer: {} }), guard))
    expect(went(fight(trio({ simmer: {} }), guard)).b.parts[0].hit).toBe(4)
    expect(resolve(plan(b, strike)).foes![0].heat).toBe(2)
    expect(resolve(plan(b, guard)).foes![0].heat).toBe(4)
  })
})
describe('guards', () => {
  it('Thorny hide costs the striker', () => {
    expect(preview(fight(trio({ thorny: { n: 2 } }))).hp[0]).toBe(5)
    expect(preview(fight(trio({ thorny: {} }), guard)).cost[0]).toBe(0)
  })
  it('Bark plates halve the first strike only', () => {
    // Warden's Quake reaches lane 1 after Pike's Jab.
    const b = fight(trio({ bark: {} }), [{ slot: 1 }, { slot: 5, side: -1 }, { slot: 0 }])
    expect(preview(b).struck).toEqual([5, 3, 2])
    expect(preview(fight(trio({ bark: {} }), quake)).struck[0]).toBe(2)
  })
  it('Shed brings it back once, weak to everything', () => {
    const b = fight([grub({ shed: {} }, {}, { hp: 1 }), dull(), dull()])
    const p = preview(b)
    expect(p.foes[0]).toMatchObject({ hp: 14, shed: true, weak: 'All' })
    expect(p.hits[0]).toBe(0)
    expect(went(b).b.parts[0].weak).toBe('All')
    const again = { ...b, foes: [{ ...b.foes![0], shed: true }, ...b.foes!.slice(1)] }
    expect(preview(again).foes[0].hp).toBe(0)
  })
  it('Split makes two, into its own lanes or the waiting line', () => {
    const wide = resolve(fight([grub({ split: {} }, { wide: 2 }, { hp: 21 }), dull()]))
    expect(wide.foes!.map((f) => f.hp)).toEqual([9, 38, 8])
    expect(wide.front).toEqual([0, 2, 1])
    const small = resolve(fight([grub({ split: {} }, {}, { hp: 20 }), dull(), dull()]))
    expect(small.queue).toEqual([3])
    expect(small.foes!.map((f) => f.hp)).toEqual([9, 38, 38, 9])
    // Halves never split again.
    expect(preview(plan(small, strike)).foes).toHaveLength(4)
  })
  it('Burrow is a stance only two lanes can reach', () => {
    const under = [grub({ burrow: {} }, {}, { stance: 'burrowed' as StanceId }), dull(), dull()]
    const b = fight(under, quake)
    expect(options(b, 0).every((c) => c.slot >= 2 && c.slot <= 4)).toBe(true)
    expect(preview(b).struck).toEqual([3, 3, 0])
    expect(preview(usePiece(fight(under, quake, [], ['tusk']), { id: 'tusk', at: 0 })).struck[0]).toBe(3)
  })
  it('Shelter halves damage beside it', () => {
    expect(preview(fight([dull(), grub({ shelter: {} }), dull()])).struck).toEqual([1, 2, 1])
  })
  it('Harden halves the weapon that hurt it most', () => {
    const b = resolve(fight(trio({ harden: {} })))
    expect(b.foes![0].hard).toBe('Pierce')
    expect(went(fight(trio({ harden: {} }))).b.parts[0].hard).toEqual({ as: 'Pierce', times: 0.5 })
    expect(preview(next(fight(trio({ harden: {} })))).struck[0]).toBe(1)
  })
})
describe('weaknesses', () => {
  it('Greedy eats a resource instead of hitting', () => {
    const b = fight(trio({ greedy: {} }), strike, ['resin'])
    expect(canThrow(b)).toEqual([0])
    const fed = throwTo(b, 'resin', 0)
    expect(unspent(fed)).toEqual([])
    expect(preview(fed)).toMatchObject({ valid: true })
    expect(preview(fed).hits[0]).toBe(0)
    expect(resolve(fed).gear!.bag).toEqual([])
    expect(throwTo(fed, 'resin', 0)).toBe(fed)
    expect(preview({ ...b, plan: { ...b.plan, throws: [{ id: 'resin', foe: 1 }] } }).valid).toBe(false)
  })
  it('Top-heavy falls over from a two-lane strike, and not twice running', () => {
    const b = went(fight(trio({ topHeavy: {} }), quake)).b
    expect(b.parts[0]).toMatchObject({ hit: 0, weak: 'All' })
    expect(preview(plan({ ...b, wait: b.wait.map(() => Array(6).fill(0)) }, quake)).settled[0]).toBeUndefined()
    expect(preview(fight(trio({ topHeavy: {} }))).settled[0]).toBeUndefined()
  })
  it('Drowsy falls asleep when left alone, then wakes', () => {
    const b = went(fight(trio({ drowsy: {} }), guard)).b
    expect(b.foes![0].stance).toBe('asleep')
    expect(went(plan(b, guard)).b.foes![0].stance).toBe('s1')
    expect(preview(fight(trio({ drowsy: {} }))).settled[0]).toBeUndefined()
  })
  it('a Skittish herd runs together', () => {
    const shy = () => grub({ herd: {} }, { nerve: 1 })
    const b = fight([foe('beetle', 1), shy(), dull(), shy(), grub({}, { name: 'Other' })])
    expect(preview(b).foes.map((f) => !!f.fled)).toEqual([false, true, false, true, false])
  })
  it('Cracks add to every later strike', () => {
    const b = fight(trio({ cracks: {} }, { stances: { s1: { name: 'Bite', odds: 1, hit: 2, weak: 'Pierce' } } }))
    expect(preview(b).struck[0]).toBe(4)
    expect(preview(next(b)).struck[0]).toBe(5)
    // Left to right within a round too.
    expect(preview(plan(b, [{ slot: 0 }, { slot: 5, side: -1 }, { slot: 0 }])).struck[0]).toBe(8)
  })
  it('Dry tinder spreads Burn to both sides', () => {
    const b = fight([dull(), grub({ tinder: {} }), dull()], [{ slot: 2 }, { slot: 4 }, { slot: 1 }])
    expect(preview(plan(b, [{ slot: 2 }, { slot: 4 }, { slot: 1 }], [0, 2, 1])).struck).toEqual([2, 3, 2])
    expect(preview(fight([dull(), grub({ tinder: {} }), dull()])).struck).toEqual([2, 2, 2])
  })
})
