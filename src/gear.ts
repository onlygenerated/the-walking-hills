// The gear a party carries and how it changes a round. Pure functions with no
// screen: the board, the run and a simulator all use the same ones.
// preview() in src/combat.ts calls these, so the forecast already holds
// every item effect.
import {
  field,
  lanes,
  reaches,
  sides,
  targets,
  type Battle,
  type Choice,
  type Plan,
} from './combat.ts'
import {
  heroes,
  hpMax,
  isAttack,
  kitFor,
  weapons,
  type Face,
  type Weapon,
} from './faces.ts'
import { basics, kinds, type Foe, type Kind } from './foes.ts'
import { insideOf, traitOf } from './traits.ts'
import {
  items,
  tuned,
  type Amount,
  type ItemId,
  type Trait,
  type Tuned,
  type Tuning,
} from './items.ts'

// A hero made outside the game's own five. A battle with a roster uses it
// instead of the built-in heroes, by the same index.
export type Hero = { name: string; hp: number; kit: Face[] }
// An artifact the party owns, with the hero or action it was put on. fights and
// bosses count from when it was taken, and a boss just beaten counts already.
export type Owned = {
  id: ItemId
  hero?: number
  slot?: number
  fights?: number
  bosses?: number
}
export type Gear = {
  tuning: Tuning
  // Who started the fight, to tell a fallen hero from one who never came.
  party: number[]
  bag: ItemId[]
  // wait counts down like a resting action.
  pieces: { id: ItemId; wait: number }[]
  artifacts: Owned[]
  // The last boss piece used, for Empty shell. It lasts between fights.
  last?: ItemId
  // The rest lasts for one fight, by hero.
  carry: number[] // shield kept from last round
  store: number[] // power waiting for the next strike
  struck: boolean[] // has struck this fight
  // Uses so far of multipliers with a limit: a boss piece by id, an artifact by
  // 'id:hero'. Runs saved before limits have none.
  times?: Record<string, number>
  bound: number[] // rounds without an action
  grown: Record<string, number> // uses of an action, by 'hero:slot'
  bleeds: { id: number; n: number }[] // creature and health lost each round
  // Creatures, or the giant's places, whose next stance is showing.
  glow: number[]
}
export type Spend = { id: ItemId; hero: number }
// One use of a boss piece. Lanes are counted on the board after any creatures
// have traded places. Which fields are set depends on the item's target:
// lane, creature: at. creatures: at and to. weapon: at and weapon.
// waiting: at, and to is the waiting creature. hero: at. heroes: at loses
// health, to strikes. action: at and choice.
export type Use = {
  id: ItemId
  at?: number
  to?: number
  weapon?: Weapon
  choice?: Choice
}

export function freshGear(
  size: number,
  party: number[],
  own: Partial<Pick<Gear, 'tuning' | 'bag' | 'artifacts' | 'last'>> & {
    pieces?: ItemId[]
  } = {},
): Gear {
  const each = <T>(x: T) => Array.from({ length: size }, () => x)
  return {
    tuning: own.tuning ?? {},
    party,
    bag: own.bag ?? [],
    pieces: (own.pieces ?? []).map((id) => ({ id, wait: 0 })),
    artifacts: own.artifacts ?? [],
    last: own.last,
    carry: each(0),
    store: each(0),
    struck: each(false),
    bound: each(0),
    grown: {},
    bleeds: [],
    glow: [],
  }
}
export const itemOf = (g: Gear, id: ItemId) => tuned(g.tuning)[id]
const has = (item: Tuned, trait: Trait) => !!item.does?.includes(trait)

// Heroes, with a roster's in place of the built-in ones.
export const nameOf = (b: Battle, h: number) => b.roster?.[h].name ?? heroes[h]
export const maxOf = (b: Battle, h: number) =>
  b.maxHp?.[h] ?? b.roster?.[h].hp ?? hpMax[h]
export function maxHealth(
  base: number,
  hero: number,
  artifacts: Owned[],
  tuning: Tuning,
) {
  let add = 0,
    times = 1
  for (const a of artifacts) {
    const { n } = tuned(tuning)[a.id]
    if (a.hero === undefined || a.hero === hero) add += n.hp ?? 0
    add -= (n.hpFight ?? 0) * (a.fights ?? 0)
    times *= n.hpTimes ?? 1
  }
  return Math.max(1, up((base + add) * times))
}
// Halves round up everywhere. The small step back hides float noise in numbers
// such as 1.1 x 10.
export const up = (n: number) => Math.ceil(n - 1e-9) || 0

// Multipliers on one strike multiply each other, so two 2x make 4x. What keeps
// them rare is how few items have one and how often each can be used.
export const stack = (times: number[]) => times.reduce((n, x) => n * x, 1)
// Whether a multiplier with a limit has any uses left this fight.
export const unused = (g: Gear, { n }: Tuned, key: string, more = 0) =>
  !n.limit || (g.times?.[key] ?? 0) + more < n.limit

// What the artifacts do for the whole party. They only change between fights.
type PartyWide = {
  power: number
  times: Tuned[]
  cost: number
  heals: number
  fallen: Tuned[]
  nerve: number
  carry: number
}
const nobodys = (): PartyWide => ({ power: 0, times: [], cost: 0, heals: 1, fallen: [], nerve: 0, carry: 0 })
function partyWide(g: Gear) {
  const all = nobodys()
  for (const a of g.artifacts) {
    const item = itemOf(g, a.id),
      { n } = item
    all.power += (n.power ?? 0) + (n.perBoss ?? 0) * (a.bosses ?? 0)
    if (n.times !== undefined) all.times.push(item)
    all.cost += n.cost ?? 0
    all.heals *= n.heals ?? 1
    if (n.fallen !== undefined) all.fallen.push(item)
    all.nerve += n.nerve ?? 0
    all.carry = Math.max(all.carry, n.carry ?? 0)
  }
  return all
}
const wide = new WeakMap<Owned[], { tuning: Tuning; all: PartyWide }>()
const nothing = nobodys()
export function partyGear(b: Battle) {
  const g = b.gear
  if (!g) return nothing
  const known = wide.get(g.artifacts)
  if (known?.tuning === g.tuning) return known.all
  const all = partyWide(g)
  wide.set(g.artifacts, { tuning: g.tuning, all })
  return all
}
export const fallen = (b: Battle) =>
  !!b.gear && b.gear.party.some((h) => !b.hp[h])
// The sum of one number over the artifacts on a hero. An artifact with no hero
// is the party's and is counted in partyGear.
export function heroGear(b: Battle, h: number, amount: Amount) {
  let n = 0
  for (const a of b.gear?.artifacts ?? [])
    if (a.hero === h && a.slot === undefined)
      n += itemOf(b.gear!, a.id).n[amount] ?? 0
  return n
}
export const nerveOf = (b: Battle, who: Kind | Foe) => {
  const { nerve } = typeof who === 'string' ? kinds[who] : basics(who)
  return nerve && Math.max(1, nerve - partyGear(b).nerve)
}
export const movedLane = (b: Battle, h: number) =>
  b.plan.order.indexOf(h) !== b.start.order.indexOf(h)

const builtin = new WeakMap<number[], Face[][]>()
// Every hero's six actions as they are right now, artifacts included. Use this
// instead of kitFor wherever a battle is at hand.
export function kitOf(b: Battle): Face[][] {
  let kit = b.roster?.map((h) => h.kit)
  if (!kit) {
    kit = builtin.get(b.taken)
    if (!kit) builtin.set(b.taken, (kit = kitFor(b.taken)))
  }
  const g = b.gear
  if (!g?.artifacts.some((a) => a.slot !== undefined)) return kit
  kit = [...kit]
  const own = new Set<number>(),
    still = new Set<Face>()
  for (const { id, hero, slot } of g.artifacts) {
    if (slot === undefined || hero === undefined) continue
    const item = itemOf(g, id),
      { n } = item
    if (!own.has(hero)) kit[hero] = kit[hero].map((f) => ({ ...f }))
    own.add(hero)
    const f = kit[hero][slot]
    if (has(item, 'split') && f.aim === 'here') f.aim = 'side'
    if (has(item, 'tireless')) still.add(f)
    f.power = Math.max(
      0,
      f.power -
        (n.weaker ?? 0) +
        (n.grow ?? 0) * (g.grown[hero + ':' + slot] ?? 0) +
        (n.moved && movedLane(b, hero) ? n.moved : 0) +
        (n.hurt && b.hp[hero] <= maxOf(b, hero) / 2 ? n.hurt : 0),
    )
    f.rest += up(n.rest ?? 0)
    if (n.repeat && unused(g, item, id + ':' + hero)) f.repeat = (f.repeat ?? 1) * up(n.repeat)
    if (n.pearl) f.pearl = (f.pearl ?? 1) * n.pearl
    if (n.claw) f.claw = Math.max(f.claw ?? 2, n.claw)
  }
  for (const f of still) {
    f.rest = 0
    f.tireless = true
  }
  return kit
}
// Actions an artifact can go on, as they are without it.
export function homes(b: Battle, id: ItemId): { hero?: number; slot?: number }[] {
  const { home } = items[id] as Tuned,
    party = b.gear!.party
  if (home === 'party') return [{}]
  if (home === 'hero') return party.map((hero) => ({ hero }))
  const kit = kitOf(b)
  return party.flatMap((hero) =>
    kit[hero].flatMap((f, slot) =>
      (home === 'strike' && !isAttack(f)) ||
      (home === 'single' && f.aim !== 'here') ||
      (home === 'resting' && !f.rest)
        ? []
        : [{ hero, slot }],
    ),
  )
}

// Resources.
export const spentOn = (b: Battle, h: number) =>
  (b.plan.spends ?? []).filter((s) => s.hero === h)
export const fits = (id: ItemId, f?: Face) => {
  const on = (items[id] as Tuned).fits
  return !!f && (on === 'any' || (on === 'strike' ? isAttack(f) : f.effect === on))
}
// What is left in the bag with this plan.
export function unspent(b: Battle) {
  const bag = [...b.gear!.bag]
  for (const s of [...(b.plan.spends ?? []), ...(b.plan.throws ?? [])]) {
    const i = bag.indexOf(s.id)
    if (i >= 0) bag.splice(i, 1)
  }
  return bag
}
// What Seed pod leaves in the bag: all but what can only be used once.
export function saved(b: Battle) {
  const bag = [...b.gear!.bag]
  for (const s of b.plan.spends ?? [])
    if (has(itemOf(b.gear!, s.id), 'gone')) bag.splice(bag.indexOf(s.id), 1)
  return bag
}
export const canMove = (b: Battle, h: number) =>
  !b.locked[h] ||
  (!!b.gear && spentOn(b, h).some((s) => has(itemOf(b.gear!, s.id), 'free')))
const change = (b: Battle, plan: Partial<Plan>): Battle => ({
  ...b,
  plan: { ...b.plan, ...plan },
  history: [...b.history, b.plan],
})
export function spend(b: Battle, id: ItemId, hero: number): Battle {
  const choice = b.plan.choices[hero]
  if (!choice || !unspent(b).includes(id)) return b
  if (!fits(id, kitOf(b)[hero][choice.slot])) return b
  return change(b, { spends: [...(b.plan.spends ?? []), { id, hero }] })
}
export function unspend(b: Battle, index: number): Battle {
  const spends = (b.plan.spends ?? []).filter((_, i) => i !== index)
  return change(b, { spends })
}

// Greedy creatures. One resource each keeps them eating for the round.
export const canThrow = (b: Battle) =>
  [...new Set(b.front)].filter(
    (id): id is number =>
      id !== null &&
      !!traitOf(b.foes![id], 'greedy') &&
      !b.plan.throws?.some((x) => x.foe === id),
  )
export function throwTo(b: Battle, id: ItemId, foe: number): Battle {
  if (!unspent(b).includes(id) || !canThrow(b).includes(foe)) return b
  return change(b, { throws: [...(b.plan.throws ?? []), { id, foe }] })
}
// What is wrong with the throws in this plan, on the board as it stands.
export function throwError(b: Battle) {
  const all = b.plan.throws ?? []
  const open = canThrow({ ...b, plan: { ...b.plan, throws: [] } })
  const fine = all.every(
    (x, i) => open.includes(x.foe) && all.findIndex((y) => y.foe === x.foe) === i,
  )
  return fine ? '' : 'Throw it to a greedy creature in front'
}

// Boss pieces.
// The item a use plays out as. Empty shell becomes the piece it repeats.
export function acting(g: Gear, use: Use): Tuned | undefined {
  const item = itemOf(g, use.id)
  return has(item, 'echo') ? g.last && itemOf(g, g.last) : item
}
export const usesWith = (b: Battle, trait: Trait) =>
  (b.plan.uses ?? []).filter((u) => {
    const item = acting(b.gear!, u)
    return item && has(item, trait)
  })
export function pieceWait(b: Battle, id: ItemId) {
  const g = b.gear!
  const own = g.pieces.find((p) => p.id === id)
  if (!own || !unused(g, itemOf(g, id), id)) return Infinity
  const freed = (b.plan.uses ?? []).some((u) => {
    const item = acting(g, u)
    return (
      u.id !== id &&
      item &&
      has(item, 'ready') &&
      !g.pieces.find((p) => p.id === u.id)?.wait
    )
  })
  return freed ? 0 : own.wait
}
const rearranges = (item?: Tuned) =>
  !!item && (has(item, 'trade') || has(item, 'pull'))
const pointsAtLane = (item?: Tuned) =>
  !!item &&
  ['lane', 'creature', 'creatures', 'weapon', 'waiting'].includes(item.target!)
// Add a piece to the plan. Moving creatures drops earlier picks of a lane,
// because those pointed at what stood there before.
export function usePiece(b: Battle, use: Use): Battle {
  const g = b.gear!
  const kept = (b.plan.uses ?? []).filter(
    (u) =>
      u.id !== use.id &&
      !(rearranges(acting(g, use)) && pointsAtLane(acting(g, u))),
  )
  return change(b, { uses: [...kept, use] })
}
export function dropPiece(b: Battle, id: ItemId): Battle {
  const g = b.gear!,
    gone = (b.plan.uses ?? []).find((u) => u.id === id)
  const moved = !!gone && rearranges(acting(g, gone))
  const next = change(b, {
    uses: (b.plan.uses ?? []).filter(
      (u) => u.id !== id && !(moved && pointsAtLane(acting(g, u))),
    ),
  })
  // A piece that was only ready because of this one goes too.
  const uses = next.plan.uses!.filter((u) => pieceWait(next, u.id) === 0)
  return { ...next, plan: { ...next.plan, uses } }
}

// The creatures in front as blocks, so a wide one moves whole.
function blocks(front: (number | null)[]) {
  const out: { id: number | null; from: number; wide: number }[] = []
  front.forEach((id, lane) => {
    const last = out.at(-1)
    if (id !== null && last?.id === id) last.wide++
    else out.push({ id, from: lane, wide: 1 })
  })
  return out
}
function tradeLanes(b: Battle, at: number, to: number): Battle {
  if (!b.front) {
    const parts = [...b.parts]
    ;[parts[at], parts[to]] = [parts[to], parts[at]]
    return { ...b, parts }
  }
  const row = blocks(b.front)
  const find = (lane: number) =>
    row.findIndex((x) => lane >= x.from && lane < x.from + x.wide)
  const i = find(at),
    j = find(to)
  ;[row[i], row[j]] = [row[j], row[i]]
  return {
    ...b,
    front: row.flatMap((x) => Array<number | null>(x.wide).fill(x.id)),
  }
}
function pullIn(b: Battle, lane: number, id?: number): Battle {
  // The giant has nobody waiting. A hidden place is pulled into view instead.
  if (!b.front)
    return {
      ...b,
      parts: b.parts.map((p, i) => (i === lane ? { ...p, hidden: false } : p)),
    }
  const old = b.front[lane]!
  return {
    ...b,
    front: b.front.map((x, i) => (i === lane ? id! : x)),
    queue: b.queue!.map((x) => (x === id ? old : x)),
  }
}
// Move the creatures this plan moves, and say what is wrong with each piece.
// Pieces that move creatures go first, in the order picked. The rest point at
// the board as it stands after that.
function play(b: Battle) {
  let s = b
  const uses = b.plan.uses ?? [],
    errors = uses.map(() => '')
  uses.forEach((use, i) => {
    const item = acting(b.gear!, use)
    if (!rearranges(item)) return
    errors[i] = useError(s, use, b)
    if (errors[i]) return
    s = has(item!, 'trade')
      ? tradeLanes(s, use.at!, use.to!)
      : pullIn(s, use.at!, use.to)
  })
  uses.forEach((use, i) => {
    if (!rearranges(acting(b.gear!, use))) errors[i] = useError(s, use, b)
  })
  if (s !== b && s.front)
    s = { ...s, parts: lanes({ foes: s.foes!, front: s.front, queue: s.queue! }) }
  return { s, errors }
}
// The board after this plan's creatures have traded places.
export const shifted = (b: Battle): Battle =>
  b.gear && !b.arranged && b.plan.uses?.length ? play(b).s : b
// What is wrong with each boss piece in the plan, or ''.
export const pieceErrors = (b: Battle) =>
  b.plan.uses?.length
    ? play(b.arranged ? { ...b.arranged, plan: b.plan } : b).errors
    : []
// The board as this plan leaves it before anyone strikes: places traded, weak
// spots set and hits softened. The screen draws this one. Arranging it again
// changes nothing.
export function arrange(b: Battle): Battle {
  if (!b.gear || b.arranged || !b.plan.uses?.length) return b
  const { s, errors } = play(b)
  let parts = s.parts,
    foes = s.foes
  for (const [i, use] of b.plan.uses.entries()) {
    const item = acting(b.gear, use)
    if (!item || errors[i]) continue
    const { at } = use
    if (has(item, 'weapon')) {
      const { weapon } = use
      const id = s.front?.[at!]
      parts = parts.map((p, lane) =>
        s.front ? (s.front[lane] === id ? { ...p, weak: weapon } : p)
          : lane === at ? { ...p, weak: weapon, resist: undefined } : p,
      )
      foes = foes?.map((f, n) => (n === id ? { ...f, weak: weapon } : f))
    }
    if (item.n.hitTimes !== undefined || item.n.hitLess)
      parts = parts.map((p, lane) => ({
        ...p,
        hit: soften(p.hit, item, covers(s, at, lane)),
      }))
  }
  return { ...s, parts, foes, arranged: b }
}
// Whether a pick of lane `at` covers this lane too. A wide creature is one
// pick. On the giant each place is its own.
const covers = (b: Battle, at: number | undefined, lane: number) =>
  at === undefined ||
  at === lane ||
  (!!b.front && b.front[at] !== null && b.front[at] === b.front[lane])
function soften(hit: number, { n }: Tuned, here: boolean) {
  const left = here ? hit * (n.hitTimes ?? 1) : hit
  return Math.max(0, up(left - (n.hitLess ?? 0)))
}
// A hit or burst in this lane after the pieces that soften it.
export function softened(b: Battle, lane: number, hit: number) {
  for (const use of b.plan.uses ?? []) {
    const item = acting(b.gear!, use)
    if (item && (item.n.hitTimes !== undefined || item.n.hitLess))
      hit = soften(hit, item, covers(b, use.at, lane))
  }
  return hit
}

// Why a piece cannot be used like this, or ''. `s` is the board as it stands
// after any creatures have moved, and `b` the battle with the whole plan.
export function useError(s: Battle, use: Use, b = s): string {
  const g = b.gear!,
    own = itemOf(g, use.id),
    item = acting(g, use)
  if (pieceWait(b, use.id)) return own.name + ' is resting'
  if (!item) return 'No boss piece used yet'
  const { at, to } = use
  const lane = (n?: number) =>
    n !== undefined && !!s.parts[n] && !s.parts[n].empty && !s.parts[n].hidden
  const hero = (h?: number) => h !== undefined && !!b.hp[h]
  const bad = own.name + ' needs a new target'
  switch (item.target) {
    case 'lane':
    case 'creature':
      return lane(at) ? '' : bad
    case 'weapon':
      return lane(at) && use.weapon ? '' : bad
    case 'creatures':
      if (at === undefined || to === undefined || at === to) return bad
      if (!s.front) return s.parts[at] && s.parts[to] ? '' : bad
      return lane(at) && lane(to) && s.front[at] !== s.front[to] ? '' : bad
    case 'waiting':
      if (at === undefined) return bad
      if (!s.front) return s.parts[at]?.hidden ? '' : bad
      return lane(at) &&
        s.front.filter((id) => id === s.front![at]).length === 1 &&
        to !== undefined &&
        s.queue!.includes(to) &&
        s.foes![to].hp > 0 &&
        (s.foes![to].wide ?? 1) === 1
        ? ''
        : bad
    case 'hero':
      return hero(at) ? '' : bad
    case 'heroes':
      return hero(at) && hero(to) && at !== to ? '' : bad
    case 'action': {
      const c = use.choice
      if (!hero(at) || !c || g.bound[at!]) return bad
      if (b.wait[at!][c.slot] || b.plan.choices[at!]?.slot === c.slot) return bad
      const other = (b.plan.uses ?? []).some(
        (u) => u !== use && u.id !== use.id && u.at === at && u.choice?.slot === c.slot,
      )
      return other ? bad : ''
    }
  }
  return ''
}
// Every legal choice for one hero where they stand.
export function options(b: Battle, h: number, kit = kitOf(b)): Choice[] {
  if (!b.hp[h] || b.gear?.bound[h]) return []
  const at = b.plan.order.indexOf(h),
    inside = insideOf(b, h) >= 0
  return kit[h].flatMap((f, slot): Choice[] => {
    if (b.wait[h][slot]) return []
    if (inside)
      return !isAttack(f) ? []
        : [f.aim === 'side' ? { slot, side: at ? -1 : 1 } : { slot }]
    if (isAttack(f))
      return f.aim === 'side'
        ? sides(b.parts, at, f).map((side) => ({ slot, side }))
        : reaches(b.parts, at, f)
          ? [{ slot }]
          : []
    if (f.aim === 'self' || f.aim === 'all') return [{ slot }]
    return targets(f, h, b, at).map((target) => ({ slot, target }))
  })
}
// Every legal way to use one of the party's boss pieces with this plan.
export function useOptions(b: Battle, id: ItemId): Use[] {
  const g = b.gear!,
    item = acting(g, { id })
  if (!item || pieceWait(b, id)) return []
  const s = shifted({
    ...b,
    plan: { ...b.plan, uses: (b.plan.uses ?? []).filter((u) => u.id !== id) },
  })
  const at = s.parts.map((_, i) => i),
    alive = b.plan.order.filter((h) => b.hp[h])
  // A wide creature is one pick, by its left lane.
  const first = at.filter(
    (i) => !s.front || s.front[i] === null || s.front.indexOf(s.front[i]) === i,
  )
  const all: Use[] = {
    none: () => [{ id }],
    lane: () => at.map((at) => ({ id, at })),
    // Tight coil binds the hero in the lane picked, so each lane counts there.
    creature: () =>
      (item.n.bind ? at : first).map((at) => ({ id, at })),
    creatures: () =>
      first.flatMap((a) =>
        first.filter((c) => c > a).map((to) => ({ id, at: a, to })),
      ),
    weapon: () =>
      first.flatMap((at) => weapons.map((weapon) => ({ id, at, weapon }))),
    waiting: () =>
      at.flatMap((at) =>
        s.front ? s.queue!.map((to) => ({ id, at, to })) : [{ id, at }],
      ),
    hero: () => alive.map((at) => ({ id, at })),
    heroes: () =>
      alive.flatMap((at) =>
        alive.filter((to) => to !== at).map((to) => ({ id, at, to })),
      ),
    action: () =>
      alive.flatMap((at) =>
        options(arrange(b), at).map((choice) => ({ id, at, choice })),
      ),
  }[item.target ?? 'none']()
  return all.filter((use) => !useError(s, use, b))
}
// The creature in a lane, or the giant.
export const foeAt = (b: Battle, lane: number): Foe | undefined => {
  const f = field(b),
    id = f.front[lane]
  return id === null || id === undefined ? undefined : f.foes[id]
}
