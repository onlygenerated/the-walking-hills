// What each of the 60 items does to a round. One small fight per item, with
// the numbers read from the forecast and, where it lasts, from the next round.
import { describe, it, expect } from 'vitest'
import { preview, resolve, setupSkirmish, swap, type Battle, type Choice } from '../src/combat'
import { commit, foretell, start, type Run } from '../src/run'
import {
  arrange,
  freshGear,
  homes,
  kitOf,
  maxHealth,
  options,
  spend,
  stack,
  unspend,
  usePiece,
  dropPiece,
  useOptions,
  type Gear,
  type Owned,
  type Use,
} from '../src/gear'
import { itemIds, items, itemText, inCategory, tuned, type Item, type ItemId, type Tuning } from '../src/items'
import type { Foe } from '../src/foes'
import { foe, guard, plan, strike, team } from './helpers'

type Kit = {
  bag?: ItemId[]
  pieces?: ItemId[]
  artifacts?: Owned[]
  last?: ItemId
  tuning?: Tuning
}
function fight(foes: Foe[], own: Kit = {}, more: Partial<Gear> = {}): Battle {
  const b = setupSkirmish(team, foes)
  return { ...b, gear: { ...freshGear(5, team, own), ...more } }
}
const three = (extra: Partial<Foe> = {}) => [
  foe('puffcap', 40, extra),
  foe('puffcap', 40, extra),
  foe('puffcap', 40, extra),
]
const choices = (...row: (Choice | null)[]) => row
const spent = (b: Battle, ...on: [ItemId, number][]) =>
  on.reduce((s, [id, h]) => {
    const next = spend(s, id, h)
    expect(next).not.toBe(s)
    return next
  }, b)
const using = (b: Battle, ...uses: Use[]) => uses.reduce(usePiece, b)
const dealt = (b: Battle) => preview(b).struck
// Pike Jab 2, Warden Knock 2, Cinder Spark 2, one in each lane.
const one = (id: ItemId, hero = 0, foes = three(), row: (Choice | null)[] = strike) =>
  spent(plan(fight(foes, { bag: [id] }), row), [id, hero])

it('has 20 items in each category, each with a code, text and a home', () => {
  for (const [category, letter] of [['resource', 'R'], ['piece', 'B'], ['artifact', 'A']] as const) {
    const ids = inCategory(category)
    expect(ids.map((id) => items[id].code)).toEqual(
      Array.from({ length: 20 }, (_, i) => letter + (i + 1)),
    )
  }
  for (const id of itemIds) {
    const item: Item = items[id]
    const text = itemText(tuned()[id])
    expect(text).not.toMatch(/[{}[\]]|undefined|NaN|—/)
    if (item.temper === 'good') expect(item.bad).toEqual({})
    if (item.category === 'resource') expect(item.from!.length).toBeGreaterThan(0)
    if (item.category === 'piece') expect(item.recharge).toBeGreaterThan(0)
  }
})
it('changes nothing when the gear is empty', () => {
  const bare = plan(setupSkirmish(team, three({ weak: 'Crush' })), strike)
  const geared = { ...bare, gear: freshGear(5, team) }
  const { ...a } = preview(bare),
    { ...c } = preview(geared)
  expect(c).toEqual(a)
})

describe('resources', () => {
  it('Resin skips the rest only on a weak spot', () => {
    const hit = (weak: Foe['weak']) =>
      resolve(one('resin', 0, three({ weak }), choices({ slot: 1 }, { slot: 0 }, { slot: 0 })))
    expect(hit('Pierce').wait[0][1]).toBe(0)
    expect(hit('Crush').wait[0][1]).toBe(1)
    expect(hit('Pierce').gear!.bag).toEqual([])
  })
  it('Spore sac sends spare damage to both sides', () => {
    const foes = [foe('puffcap', 40), foe('puffcap', 1), foe('puffcap', 40)]
    expect(dealt(one('sporeSac', 1, foes))).toEqual([3, 2, 3])
  })
  it('Bone helps strikes to its right', () => {
    expect(dealt(one('bone', 0))).toEqual([2, 4, 4])
    expect(dealt(one('bone', 1))).toEqual([2, 2, 4])
  })
  it('Moss saves unused shield for the next strike', () => {
    let b = resolve(one('moss', 0, three({ hit: 1 }), guard))
    expect(b.gear!.store[0]).toBe(2)
    b = plan(b, strike)
    expect(dealt(b)[0]).toBe(4)
    expect(resolve(b).gear!.store[0]).toBe(0)
  })
  it('Sinew reaches one more lane at half', () => {
    expect(dealt(one('sinew', 0))).toEqual([2, 3, 2])
    // It picks the lane where it hurts most.
    const foes = [foe('puffcap', 40), foe('puffcap', 40), foe('puffcap', 40, { weak: 'Crush' })]
    expect(dealt(one('sinew', 1, foes))).toEqual([2, 2, 4])
  })
  it('Fiber lets a held hero move, and only with it', () => {
    const held = { ...plan(fight(three(), { bag: ['fiber'] }), strike), locked: [true, false, false, false, false] }
    expect(swap(held, 0, 1)).toBe(held)
    const b = swap(spend(held, 'fiber', 0), 0, 1)
    expect(b.plan.order).toEqual([1, 0, 2])
    expect(preview(b).valid).toBe(true)
    expect(preview(unspend(b, 0)).errors[0]).toMatch(/held/)
  })
  it('Heartwood adds shield and carries what is left', () => {
    const b = one('heartwood', 0, three({ hit: 2 }), guard)
    expect(preview(b).shield[0]).toBe(5)
    const next = resolve(b)
    expect(next.gear!.carry.slice(0, 3)).toEqual([3, 0, 0])
    expect(preview(plan(next, strike)).shield[0]).toBe(3)
  })
  it.each([['chippedStone', 'Crush'], ['thorn', 'Pierce'], ['fireSap', 'Burn']] as const)(
    '%s makes a strike count as %s too', (id, weak) => {
      const hero = weak === 'Pierce' ? 1 : 0
      const b = one(id, hero, three({ weak }))
      expect(dealt(b)[hero]).toBe(4)
      expect(preview(b).acts[hero].weak).toBe(true)
    },
  )
  it('Petal heals on a kill and Root tip on damage', () => {
    const hurt = (b: Battle) => ({ ...b, hp: [3, 12, 8, 0, 0] })
    const kill = [foe('puffcap', 1, { burst: 0 }), foe('puffcap', 40), foe('puffcap', 40)]
    expect(preview(hurt(one('petal', 0, kill))).hp[0]).toBe(8)
    expect(preview(hurt(one('petal', 0, three({ hit: 0 })))).hp[0]).toBe(3)
    expect(preview(hurt(one('rootTip', 0, three({ hit: 0 })))).hp[0]).toBe(4)
  })
  it('Nectar strengthens a boost', () => {
    const row = choices({ slot: 0 }, { slot: 0 }, { slot: 5, target: 0 })
    expect(preview(one('nectar', 2, three(), row)).boost[0]).toBe(5)
  })
  it('Puffcap skin triples spare damage for scaring', () => {
    const foes = [foe('puffcap', 1), foe('puffcap', 40), foe('puffcap', 40), foe('beetle', 9)]
    expect(preview(plan(fight(foes), strike)).scares[0].runs).toBe(false)
    expect(preview(one('puffcapSkin', 0, foes)).scares[0]).toMatchObject({ spare: 3, runs: true })
  })
  it('Tusk chip, Black sap and Blister moss hit harder at a price', () => {
    expect(dealt(one('tuskChip'))[0]).toBe(8)
    expect(dealt(one('blackSap'))[0]).toBe(4)
    expect(resolve(one('blackSap')).wait[0][0]).toBe(3)
    const b = one('blisterMoss', 0, three({ hit: 0 }))
    expect(dealt(b)[0]).toBe(8)
    expect(preview(b).hp[0]).toBe(7)
    // An item never takes the last health.
    expect(preview({ ...b, hp: [1, 12, 8, 0, 0] }).hp[0]).toBe(1)
  })
  it('added power comes before the weakness, multipliers after', () => {
    const b = spent(
      plan(fight(three({ weak: 'Pierce' }), { bag: ['tuskChip', 'blackSap'] }), strike),
      ['tuskChip', 0], ['blackSap', 0],
    )
    expect(dealt(b)[0]).toBe(32)
  })
  it('multipliers multiply each other', () => {
    expect([stack([]), stack([2]), stack([2, 2]), stack([2, 2, 2]), stack([2, 1.5]), stack([2, 2, 0])]).toEqual([1, 2, 4, 8, 3, 0])
    const twice = spent(
      plan(fight(three(), { bag: ['blackSap', 'blackSap'] }), strike),
      ['blackSap', 0], ['blackSap', 0],
    )
    expect(dealt(twice)[0]).toBe(8)
  })
  it('only goes where it fits, and comes back when the action changes', () => {
    const b = plan(fight(three(), { bag: ['tuskChip'] }), guard)
    expect(spend(b, 'tuskChip', 0)).toBe(b)
    expect(spend(one('tuskChip'), 'tuskChip', 1).plan.spends).toHaveLength(1)
  })
})
describe('what the next round holds', () => {
  // Real creatures, so stances roll.
  const run = (own: Kit, row = strike, seed = 5): Run => {
    const foes = (['beetle', 'puffcap', 'beetle'] as const).map((kind) => ({
      ...foe(kind, 40), stance: kind === 'beetle' ? 'watchful' as const : 'standing' as const,
    }))
    const b = plan(fight(foes, own), row)
    return { kind: 'edge', seed, stage: 0, b, mode: 'fight', lengths: [], offers: [] }
  }
  const go = (r: Run, b: Battle) => commit({ ...r, b })
  it('Vine twine and Vine keep a stance that never repeats by itself', () => {
    const r = run({ bag: ['vineTwine'], pieces: ['vine'] })
    expect(commit(r).b.foes!.map((f) => f.stance)).not.toContain('watchful')
    expect(go(r, spend(r.b, 'vineTwine', 0)).b.foes![0].stance).toBe('watchful')
    expect(go(r, usePiece(r.b, { id: 'vine', at: 1 })).b.foes![1].stance).toBe('standing')
  })
  it('Sleep pollen and Bloom put a creature to sleep', () => {
    const r = run({ bag: ['sleepPollen'], pieces: ['bloom'] })
    const b = spend(r.b, 'sleepPollen', 0)
    expect(dealt(b)[0]).toBe(0)
    expect(go(r, b).b.foes![0]).toMatchObject({ stance: 'asleep', hit: 0, weak: 'All' })
    expect(go(r, usePiece(r.b, { id: 'bloom', at: 1 })).b.parts[1]).toMatchObject({ hit: 0, weak: 'All' })
  })
  it('Skull dazes a creature whose hit was fully blocked', () => {
    const r = run({ pieces: ['skull'] }, guard)
    const next = go(r, usePiece(r.b, { id: 'skull' }))
    // Warden, 5 shield, blocks the 3 of the puffcap. So does everyone here.
    expect(next.b.foes!.map((f) => f.stance)).toEqual(['dazed', 'dazed', 'dazed'])
  })
  it('Glow gland shows the stance after next, and is right', () => {
    for (let seed = 1; seed < 30; seed++) {
      const r = run({ bag: ['glowGland'] }, strike, seed)
      expect(foretell(r)).toEqual([])
      const next = go(r, spend(r.b, 'glowGland', 0))
      const b = plan(next.b, strike)
      const [seen] = foretell({ ...next, b })
      expect(seen.id).toBe(0)
      const then = commit({ ...next, b })
      expect(then.b.foes![0].stance).toBe(seen.stance)
      expect(foretell(then)).toEqual([])
    }
  })
  it('Slit eye lasts one round, even on a kept stance', () => {
    const r = run({ pieces: ['slitEye', 'vine'] })
    const b = using(r.b, { id: 'slitEye', at: 0, weapon: 'Pierce' }, { id: 'vine', at: 0 })
    expect(dealt(b)[0]).toBe(4)
    expect(go(r, b).b.foes![0].weak).toBe('Crush')
  })
})
describe('boss pieces', () => {
  const with1 = (id: ItemId, use: Omit<Use, 'id'> = {}, foes = three(), row: Choice[] = strike) =>
    usePiece(plan(fight(foes, { pieces: [id] }), row), { id, ...use })
  it('deals, shields, and then recharges', () => {
    const b = with1('tusk', { at: 1 }, three({ weak: 'Pierce' }))
    expect(dealt(b)).toEqual([4, 14, 2])
    const next = resolve(b)
    expect(next.gear!.pieces).toEqual([{ id: 'tusk', wait: 3 }])
    expect(useOptions(next, 'tusk')).toEqual([])
    expect(next.gear!.last).toBe('tusk')
    expect(preview(with1('mossyHide')).shield).toEqual([2, 2, 2, 0, 0])
  })
  it('Hoof trades lanes, wide creatures whole, and softens hits', () => {
    const foes = [foe('boar', 30, { wide: 2, hit: 2 }), foe('beetle', 9, { hit: 6 })]
    const b = with1('hoof', { at: 0, to: 2 }, foes)
    expect(arrange(b).front).toEqual([1, 0, 0])
    expect(preview(b).hits).toEqual([5, 1, 1])
    expect(dealt(b)).toEqual([4, 2])
    expect(resolve(b).front).toEqual([1, 0, 0])
  })
  it('Long tail brings a waiting creature forward', () => {
    const foes = [...three(), foe('beetle', 9, { hit: 6 })]
    const b = with1('longTail', { at: 1, to: 3 }, foes)
    expect(preview(b).hits[1]).toBe(0)
    const next = resolve(b)
    expect(next.front).toEqual([0, 3, 2])
    expect(next.queue).toEqual([1])
    expect(next.foes![3].hp).toBe(7)
  })
  it('moving creatures drops picks that pointed at the old lanes', () => {
    const b = plan(fight(three(), { pieces: ['tusk', 'hoof', 'mossyHide'] }), strike)
    const s = using(b, { id: 'tusk', at: 0 }, { id: 'mossyHide' }, { id: 'hoof', at: 0, to: 1 })
    expect(s.plan.uses!.map((u) => u.id)).toEqual(['mossyHide', 'hoof'])
  })
  it('Bristle deals the damage back', () => {
    const b = with1('bristle', { at: 0 }, three({ hit: 5 }))
    expect(preview(b).foes.map((f) => f.hp)).toEqual([28, 38, 38])
  })
  it('a creature felled by Bristle ends the fight', () => {
    const b = with1('bristle', { at: 0 }, [foe('puffcap', 6, { hit: 5 })], guard)
    const s = plan(b, [{ slot: 0 }, { slot: 4 }, { slot: 3 }])
    expect(preview({ ...s, plan: { ...s.plan, uses: b.plan.uses } })).toMatchObject({ left: 0, canceled: false })
  })
  it('Hot blood trades shields for power', () => {
    const b = with1('hotBlood', {}, three(), [{ slot: 0 }, { slot: 4 }, { slot: 0 }])
    expect(dealt(b)).toEqual([4, 0, 4])
    expect(preview(b).shield).toEqual([0, 0, 0, 0, 0])
  })
  it('Shed skin stops all damage, Fang bites every round', () => {
    expect(preview(with1('shedSkin', { at: 2 }, three({ hit: 7 }))).hp[2]).toBe(8)
    const b = with1('fang', { at: 0 })
    expect(preview(b).foes[0].hp).toBe(35)
    expect(preview(plan(resolve(b), strike)).foes[0].hp).toBe(30)
  })
  it('Tight coil stops a hit, and its hero sits out the next round', () => {
    const b = with1('tightCoil', { at: 0 }, three({ hit: 5 }))
    expect(preview(b).hits).toEqual([0, 5, 5])
    const next = resolve(b)
    expect(options(next, 0)).toEqual([])
    const s = plan(next, [null, { slot: 0 }, { slot: 0 }])
    expect(preview(s).valid).toBe(true)
    expect(options(resolve(s), 0).length).toBeGreaterThan(0)
  })
  it('Root heals for damage dealt, Pollen softens every hit', () => {
    const b = { ...with1('root', { at: 0 }, three({ hit: 0 })), hp: [3, 12, 8, 0, 0] }
    expect(preview(b).hp[0]).toBe(5)
    expect(preview(with1('pollen', {}, three({ hit: 3 }))).hits).toEqual([1, 1, 1])
  })
  it('Seed pod keeps what was spent', () => {
    const b = spend(with1('seedPod'), 'tuskChip', 0)
    const s = { ...b, gear: { ...b.gear!, bag: ['tuskChip'] as ItemId[] } }
    const paid = spend(s, 'tuskChip', 0)
    expect(dealt(paid)[0]).toBe(8)
    expect(resolve(paid).gear!.bag).toEqual(['tuskChip'])
  })
  it('Tendril adds a second action with its own rest', () => {
    const b = with1('tendril', { at: 0, choice: { slot: 1 } })
    expect(dealt(b)[0]).toBe(6)
    expect(resolve(b).wait[0][1]).toBe(1)
    // The same action twice is not on offer.
    expect(useOptions(plan(b, strike), 'tendril').some((u) => u.at === 0 && u.choice!.slot === 0)).toBe(false)
  })
  it('Drinking seed moves health into another hero’s strike', () => {
    const p = preview(with1('drinkingSeed', { at: 1, to: 0 }, three({ hit: 0 })))
    expect(p.struck).toEqual([4, 2, 2])
    expect(p.hp.slice(0, 3)).toEqual([9, 9, 8])
  })
  it('Drinking seed works once a fight, whatever else is used', () => {
    const go = (b: Battle, use: Use) => usePiece(plan(b, strike), use)
    const seed = { id: 'drinkingSeed' as ItemId, at: 1, to: 0 }
    const b = fight(three({ hit: 0 }), { pieces: ['drinkingSeed', 'looseHeartstring', 'emptyShell'], last: 'tusk' })
    const after = resolve(go(b, seed))
    expect(after.gear).toMatchObject({ last: 'tusk', times: { drinkingSeed: 1 } })
    const freed = plan(after, strike)
    expect(useOptions(usePiece(freed, { id: 'looseHeartstring' }), 'drinkingSeed')).toEqual([])
    const rested = resolve(plan(resolve(plan(resolve(freed), strike)), strike))
    expect(useOptions(plan(rested, strike), 'drinkingSeed')).toEqual([])
    // The lab can lift the limit.
    const free = { ...rested, gear: { ...rested.gear!, tuning: { drinkingSeed: { bad: { limit: 0 } } } } }
    expect(useOptions(plan(free, strike), 'drinkingSeed')).not.toEqual([])
  })
  it('Seed pod cannot keep Black sap', () => {
    const b = plan(fight(three(), { bag: ['blackSap', 'tuskChip'], pieces: ['seedPod'] }), strike)
    const s = usePiece(spent(b, ['blackSap', 0], ['tuskChip', 1]), { id: 'seedPod' })
    expect(resolve(s).gear!.bag).toEqual(['tuskChip'])
  })
  it('Empty shell repeats the last piece', () => {
    const b = plan(fight(three(), { pieces: ['emptyShell'], last: 'tusk' }), strike)
    const s = usePiece(b, { id: 'emptyShell', at: 2 })
    expect(dealt(s)).toEqual([2, 2, 8])
    expect(resolve(s).gear).toMatchObject({ last: 'tusk', pieces: [{ id: 'emptyShell', wait: 2 }] })
    expect(useOptions(plan(fight(three(), { pieces: ['emptyShell'] }), strike), 'emptyShell')).toEqual([])
  })
  it('Loose heartstring readies the others and heals the creatures', () => {
    const b = plan(fight(three(), { pieces: ['tusk', 'looseHeartstring'] }), strike)
    const tired = resolve(usePiece(b, { id: 'tusk', at: 0 }))
    const s = using(plan(tired, strike), { id: 'looseHeartstring' }, { id: 'tusk', at: 0 })
    expect(preview(s).valid).toBe(true)
    // 40, less 2 + 6, twice, and 3 back.
    expect(preview(s).foes[0].hp).toBe(27)
    expect(dropPiece(s, 'looseHeartstring').plan.uses).toEqual([])
  })
})
describe('artifacts', () => {
  const own = (a: Owned, foes = three(), row: (Choice | null)[] = strike, more: Partial<Gear> = {}) =>
    plan(fight(foes, { artifacts: [a] }, more), row)
  const jab = (id: ItemId): Owned => ({ id, hero: 0, slot: 0 })
  it('Curled quill does it twice, once a fight', () => {
    const b = own({ id: 'curledQuill', hero: 0, slot: 1 }, three(), [{ slot: 1 }, { slot: 0 }, { slot: 0 }])
    expect(dealt(b)[0]).toBe(8)
    const next = resolve(b)
    expect(next.wait[0][1]).toBe(1)
    // Once a fight.
    const again = plan(resolve(plan(next, strike)), [{ slot: 1 }, { slot: 0 }, { slot: 0 }])
    expect(dealt(again)[0]).toBe(4)
  })
  it('Bog pearl doubles boosts on it', () => {
    const row = [{ slot: 0 }, { slot: 0 }, { slot: 5, target: 0 }]
    expect(dealt(own(jab('bogPearl'), three(), row))[0]).toBe(6)
  })
  it('Amber bead never rests, even after Black sap', () => {
    const b = own({ id: 'amberBead', hero: 0, slot: 5 }, three(), [{ slot: 5 }, { slot: 0 }, { slot: 0 }])
    b.gear!.bag = ['blackSap']
    const s = spend(b, 'blackSap', 0)
    expect(dealt(s)[0]).toBe(10)
    expect(resolve(s).wait[0][5]).toBe(0)
  })
  it('Split stone turns one lane into two', () => {
    const b = own({ id: 'splitStone', hero: 0, slot: 1 }, three(), [{ slot: 1, side: 1 }, { slot: 0 }, { slot: 0 }])
    expect(dealt(b)).toEqual([2, 4, 2])
  })
  it('Growth ring grows within a fight', () => {
    const b = resolve(own(jab('growthRing')))
    expect(dealt(plan(b, strike))[0]).toBe(3)
  })
  it('Beetle wing wants a move, Deep root wants none', () => {
    const wing = own(jab('beetleWing'))
    expect(dealt(wing)[0]).toBe(2)
    expect(dealt(swap(wing, 0, 1))[1]).toBe(4)
    const rooted = own({ id: 'deepRoot', hero: 0 })
    expect(dealt(rooted)[0]).toBe(4)
    expect(dealt(swap(rooted, 0, 1))[1]).toBe(2)
  })
  it('Hooked claw, Dry husk and Long tooth', () => {
    expect(dealt(own(jab('hookedClaw'), three({ weak: 'Pierce' })))[0]).toBe(6)
    const husk = own(jab('dryHusk'))
    expect(dealt(husk)[0]).toBe(2)
    expect(dealt({ ...husk, hp: [4, 12, 8, 0, 0] })[0]).toBe(5)
    const tooth = own({ id: 'longTooth', hero: 0 })
    expect(dealt(tooth)[0]).toBe(3)
    expect(dealt(plan(resolve(tooth), strike))[0]).toBe(2)
  })
  it('changes maximum health', () => {
    const hp = (...row: Owned[]) => maxHealth(9, 0, row, {})
    expect(hp({ id: 'thickBark', hero: 0 })).toBe(14)
    expect(hp({ id: 'thickBark', hero: 1 })).toBe(9)
    expect(hp({ id: 'hollowBone' })).toBe(6)
    expect(hp({ id: 'hungrySeed', fights: 3 })).toBe(6)
    expect(hp({ id: 'hungrySeed', fights: 30 })).toBe(1)
  })
  it('Antler shields the neighbors', () => {
    const b = own({ id: 'antler', hero: 1 }, three(), [{ slot: 0 }, { slot: 4 }, { slot: 0 }])
    expect(preview(b).shield).toEqual([1, 5, 1, 0, 0])
  })
  it('Packed moss keeps half, rounded up', () => {
    expect(resolve(own({ id: 'packedMoss' }, three({ hit: 0 }), guard)).gear!.carry.slice(0, 3)).toEqual([2, 3, 2])
  })
  it('Stampede lowers every nerve', () => {
    const foes = [foe('puffcap', 1), foe('puffcap', 40), foe('puffcap', 40), foe('beetle', 9)]
    expect(preview(own({ id: 'stampede' }, foes)).scares[0]).toMatchObject({ nerve: 1, runs: true })
  })
  it('the cursed ones cut both ways', () => {
    const nest = preview(own({ id: 'waspNest' }, three({ hit: 0 })))
    expect(nest.struck).toEqual([5, 5, 5])
    expect(nest.hp.slice(0, 3)).toEqual([8, 11, 7])
    expect(dealt(own({ id: 'hollowBone' }))).toEqual([4, 4, 4])
    expect(dealt(own({ id: 'hungrySeed', bosses: 2 }))).toEqual([4, 4, 4])
    const row = [null, { slot: 0 }, { slot: 0 }]
    const fell = { ...own({ id: 'knottedRoot' }, three({ hit: 0 }), row), hp: [0, 12, 4, 0, 0] }
    expect(dealt(fell)).toEqual([0, 4, 4])
    // One strike for each of the others.
    expect(dealt(plan(resolve(fell), row))).toEqual([0, 2, 2])
    const mend = { ...own({ id: 'knottedRoot' }, three({ hit: 0 }), [{ slot: 3 }, { slot: 0 }, { slot: 0 }]), hp: [3, 12, 8, 0, 0] }
    expect(preview(mend).hp[0]).toBe(3 + Math.ceil(kitOf(mend)[0][3].power / 2))
  })
  it('only goes on actions that can use it', () => {
    const b = fight(three())
    const kit = kitOf(b)
    for (const { hero, slot } of homes(b, 'splitStone')) expect(kit[hero!][slot!].aim).toBe('here')
    for (const { hero, slot } of homes(b, 'amberBead')) expect(kit[hero!][slot!].rest).toBeGreaterThan(0)
    expect(homes(b, 'antler')).toEqual(team.map((hero) => ({ hero })))
    expect(homes(b, 'softStep')).toEqual([{}])
  })
})
it('reads good and bad numbers from a tuning, each side alone', () => {
  const tuning: Tuning = { blisterMoss: { bad: { cost: 5 } }, tusk: { good: { lane: 1 }, recharge: 1 } }
  const b = spend(plan(fight(three({ hit: 0 }), { bag: ['blisterMoss'], pieces: ['tusk'], tuning }), strike), 'blisterMoss', 0)
  expect(preview(b)).toMatchObject({ struck: [8, 2, 2] })
  expect(preview(b).hp[0]).toBe(4)
  const s = usePiece(b, { id: 'tusk', at: 1 })
  expect(dealt(s)[1]).toBe(3)
  expect(resolve(s).gear!.pieces[0].wait).toBe(1)
  expect(itemText(tuned(tuning).blisterMoss)).toContain('loses 5 health')
})
describe('on the giant, a place counts as a creature', () => {
  const all = [0, 1, 2, 3, 4]
  const giant = (own: Kit): Run => {
    const r = start(101)
    const b = { ...r.b, gear: freshGear(5, all, own) }
    return { ...r, b: { ...b, plan: { ...b.plan, choices: all.map(() => ({ slot: 0 })) } } }
  }
  it('sleeps, keeps and shows places', () => {
    const r = giant({ bag: ['sleepPollen', 'vineTwine', 'glowGland'] })
    const b = spent(r.b, ['sleepPollen', 0], ['vineTwine', 1], ['glowGland', 2])
    const next = commit({ ...r, b })
    expect(next.b.parts[0]).toEqual({ hit: 0, weak: 'All' })
    expect(next.b.parts[1]).toMatchObject({ hit: r.b.parts[1].hit, weak: r.b.parts[1].weak })
    const planned = { ...next, b: { ...next.b, plan: { ...next.b.plan, choices: [2, 4, 3, 1, 2].map((slot, h) => (h === 3 ? { slot, target: 3 } : { slot })) } } }
    const [seen] = foretell(planned)
    expect(commit(planned).b.parts[2]).toEqual(seen.part)
  })
  it('trades and uncovers places', () => {
    const r = giant({ pieces: ['hoof', 'longTail'] })
    const s = usePiece(r.b, { id: 'hoof', at: 0, to: 4 })
    expect(arrange(s).parts[0]).toEqual(r.b.parts[4])
    const parts = r.b.parts.map((p, i) => (i === 2 ? { ...p, hidden: true } : p))
    const hid = { ...r.b, parts }
    expect(useOptions(hid, 'longTail')).toEqual([{ id: 'longTail', at: 2 }])
    expect(arrange(usePiece(hid, { id: 'longTail', at: 2 })).parts[2].hidden).toBe(false)
  })
})
