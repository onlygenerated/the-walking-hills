// The simulated player. It is the only place that decides how a run is played,
// so a better player can replace it without touching the lab or the report.
//
// It builds plans that look good this round, then plays the best few one round
// further with made-up luck. It prices what a creature's trait leaves behind,
// such as a sting or a growing hit. Only the choosy habit picks items by what
// they are worth. HANDOFF.md says where it plays worse than a person.
import { lanes, preview, type Battle, type Choice, type Forecast } from '../combat.ts'
import { isAttack, type Face } from '../faces.ts'
import { basics, pose } from '../foes.ts'
import {
  arrange,
  canMove,
  canThrow,
  fits,
  itemOf,
  kitOf,
  maxOf,
  options,
  shifted,
  spend,
  throwTo,
  unspent,
  usePiece,
  useOptions,
  type Owned,
} from '../gear.ts'
import { items, type Item, type ItemId, type Trait } from '../items.ts'
import { random } from '../random.ts'
import { commit, foretell, type Run } from '../run.ts'
import type { TraitId } from '../traits.ts'
import {
  afterRound,
  artifactHomes,
  carryOf,
  enter,
  isFull,
  lootAhead,
  slotted,
  stagesOf,
  startTrip,
  takeArtifact,
  takePiece,
  type Settings,
  type Trip,
} from '../trip.ts'

export const habits = {
  usual: {
    name: 'Takes what it is offered',
    text: 'Always takes a boss piece and an artifact, picked at random, and puts the artifact where it does most. Spends a resource when it clearly helps this round.',
    resource: 4,
    piece: 1,
    gear: true,
    risk: true,
  },
  choosy: {
    name: 'Chooses well',
    text: 'Takes the item it rates highest, puts it where it does most, and leaves the ones that did more harm than good. Closest to a careful person, but it makes the comparison of items unfair.',
    resource: 4,
    piece: 1,
    gear: true,
    risk: true,
    choosy: true,
  },
  careful: {
    name: 'Avoids risk',
    text: 'The same, but leaves mixed and cursed artifacts.',
    resource: 4,
    piece: 1,
    gear: true,
    risk: false,
  },
  eager: {
    name: 'Spends freely',
    text: 'Spends a resource as soon as it helps at all.',
    resource: 0.5,
    piece: 0.5,
    gear: true,
    risk: true,
  },
  bare: {
    name: 'Ignores gear',
    text: 'Takes and uses nothing, to show what the party does without gear.',
    resource: 0,
    piece: 0,
    gear: false,
    risk: false,
  },
}
export type Habit = keyof typeof habits
// What the choosy player takes first, and keeps longest when every slot is full.
// Boss pieces and artifacts are in one list, because they share the slots. The
// order comes from comparing thousands of runs at the default numbers, so changed
// numbers can make it out of date. Knotted root is missing, so it is left behind.
export const taste: ItemId[] = [
  'bloom', 'curledQuill', 'tusk', 'longTooth', 'waspNest', 'skull', 'shedSkin',
  'drinkingSeed', 'hookedClaw', 'splitStone', 'bogPearl', 'thickBark',
  'packedMoss', 'root', 'emptyShell', 'hotBlood', 'tendril', 'hollowBone',
  'seedPouch', 'beetleWing', 'antler', 'mossyHide', 'fang', 'deepRoot',
  'growthRing', 'pollen', 'slitEye', 'softStep', 'amberBead',
  'looseHeartstring', 'vine', 'tightCoil', 'dryHusk', 'bristle', 'hungrySeed',
  'stampede', 'hoof', 'seedPod', 'longTail',
]
// A run this long in one fight is counted as unfinished.
export const roundCap = 60

const does = (id: ItemId, trait: Trait) => !!(items[id] as Item).does?.includes(trait)
const set = (b: Battle, plan: Partial<Battle['plan']>): Battle => ({
  ...b,
  plan: { ...b.plan, ...plan },
})
// Who could stand where, one swap at most. A held hero can move with a Fiber.
function* orders(b: Battle): Generator<Battle> {
  const row = b.plan.order
  const free = b.gear?.bag.find((id) => does(id, 'free'))
  yield b
  for (let i = 0; i < row.length; i++)
    for (let j = i + 1; j < row.length; j++) {
      if (!b.hp[row[i]] && !b.hp[row[j]]) continue
      const held = [row[i], row[j]].filter((h) => !canMove(b, h))
      if (held.length > (free ? 1 : 0)) continue
      const order = [...row]
      ;[order[i], order[j]] = [order[j], order[i]]
      yield set(b, {
        order,
        ...(held.length && { spends: [{ id: free!, hero: held[0] }] }),
      })
    }
}
type Mind = {
  // What spending one resource has to be worth.
  price: number
}
// What one round is worth. `deep` leaves out the guesses about the next round,
// for when that round is played out as well.
function score(b: Battle, mind: Mind, deep = false) {
  const p = preview(b)
  if (!p.valid) return -1e9
  let v = b.giant - p.left + (p.left ? 0 : 100)
  for (const a of p.acts) {
    let rest = a.face.tireless ? 0 : a.face.rest
    for (const { n } of a.spent) {
      rest += n.rest ?? 0
      if (n.restOnWeak !== undefined && a.weak) rest = Math.min(rest, n.restOnWeak)
    }
    v -= 0.02 * rest
    // A strong action that rests is missed for as long as the fight goes on.
    const wide = a.face.aim === 'side' ? 2 : 1
    if (p.left) v -= 0.12 * a.face.power * wide * Math.max(0, rest - (deep ? 1 : 0))
  }
  p.foes.forEach((f, id) => (v += !f.hp && b.foes?.[id].hp ? 2 : 0))
  if (!deep) {
    // A harmless creature next round is worth about one hit.
    for (const s of [...Object.values(p.settled), ...Object.values(p.places)])
      v += s === 'asleep' || s === 'dazed' ? 6 : 0
    // Shield kept as power for the next strike.
    if (p.left)
      for (const a of p.acts) {
        const spare = Math.max(0, p.shield[a.hero] - p.hits[p.pos[a.hero]])
        for (const { n } of a.spent) v += spare * (n.store ?? 0)
      }
  }
  // Health matters most in the long fight against the giant.
  p.hp.forEach((hp, h) => {
    if (b.hp[h]) v += (b.foes ? 1.2 : 1.8) * (hp - b.hp[h]) - (hp ? (hp < 3 ? 2 : 0) : 12)
  })
  // Resources are worth keeping, unless a Seed pod saves them this round.
  const spent = b.gear ? b.gear.bag.length - p.bag.length : 0
  v -= mind.price * spent
  return p.odd ? v + foresight(b, p) : v
}
// What creature traits leave for later rounds, which this round's health does
// not show. A creature that comes back was still worth felling.
const worth: Partial<Record<TraitId, number>> = {
  swallow: -6,
  pluck: -3,
  sap: -1,
  shove: -0.5,
  simmer: -1.5,
  shed: 1,
  cracks: 1,
}
function foresight(b: Battle, p: Forecast) {
  let v = 0
  for (const { trait, n } of p.marks) v += (worth[trait] ?? 0) * n
  for (const n of p.stung) v -= 2.5 * n
  b.foes?.forEach((f, id) => {
    if (!f.ate) return
    const left = p.foes[id].hp ? (p.foes[id].ate?.left ?? 0) : 0
    v += 0.4 * (f.ate.left - left) + (left ? 0 : 4)
  })
  return v
}
function improve(s: Battle, best: number, mind: Mind): [Battle, number] {
  const kit = kitOf(s)
  for (const h of s.plan.order) {
    if (!s.hp[h]) continue
    for (const c of options(arrange(s), h, kit)) {
      if (s.plan.spends?.some((x) => x.hero === h && !fits(x.id, kit[h][c.slot])))
        continue
      const t = set(s, {
        choices: s.plan.choices.map((x, i) => (i === h ? c : x)),
      })
      const v = score(t, mind)
      if (v > best) [s, best] = [t, v]
    }
  }
  return [s, best]
}
// A plan for heroes who stay where they are: strong strikes, then one change
// for each hero that helps.
function settleOn(s: Battle, mind: Mind): [Battle, number] {
  const kit = kitOf(s)
  const choices = s.hp.map((_, h): Choice | null => {
    const row = options(s, h, kit)
    const of = (c: Choice) =>
      kit[h][c.slot].power * (kit[h][c.slot].aim === 'side' ? 2 : 1)
    return (
      row
        .filter((c) => isAttack(kit[h][c.slot]))
        .sort((x, y) => of(y) - of(x))[0] ??
      row.find((c) => ['self', 'all'].includes(kit[h][c.slot].aim)) ??
      row[0] ??
      null
    )
  })
  const t = set(s, { choices })
  return improve(t, score(t, mind), mind)
}
// This round and a guess at the next one. The next stances are made up from
// seeds of its own, so it knows no more than a player does, apart from what a
// Glow gland shows.
const guesses = [1, 2]
function farther(s: Battle, mind: Mind, run?: Run) {
  const now = score(s, mind, true)
  if (now <= -1e8 || !preview(s).left) return now
  const real: Run = {
    seed: 0, stage: 2, mode: 'fight', lengths: [], offers: [],
    ...(s.foes && { kind: 'made' as Run['kind'] }),
    ...run,
    b: { ...s, history: [] },
  }
  const seen = run ? foretell(real) : []
  let after = 0
  for (const n of guesses) {
    const next = commit({ ...real, seed: 90001 * n + 17 * s.turn })
    if (next.mode !== 'fight') {
      after += next.mode === 'won' ? 100 : -100
      continue
    }
    let b = next.b
    if (seen.length) {
      const foes = b.foes?.map((f, id) => {
        const known = seen.find((x) => x.id === id)?.stance
        return known && f.hp ? pose(f, known) : f
      })
      b = foes
        ? { ...b, foes, parts: lanes({ foes, front: b.front!, queue: b.queue! }) }
        : { ...b, parts: b.parts.map((p, lane) => seen.find((x) => x.id === lane)?.part ?? p) }
    }
    after += settleOn(b, mind)[1]
  }
  return now + (0.9 * after) / guesses.length
}
// What happens around the fight that bears on how freely to spend.
// `stack` is the most of one resource the party can hold.
export type Around = { run?: Run; last?: boolean; stack?: number }
// The plan for this round.
export function think(b: Battle, habit: Habit = 'usual', { run, last, stack }: Around = {}): Battle {
  const how = habits[habit],
    bag = b.gear?.bag ?? []
  // Nothing is worth keeping in the last fight, and less is when there is plenty
  // or no room for more of something.
  const plenty =
    bag.length > 4 || bag.some((id) => bag.filter((x) => x === id).length >= (stack ?? Infinity))
  const price = last
    ? Math.min(0.5, how.resource)
    : how.resource * (plenty ? 0.5 : 1)
  const mind: Mind = { price }
  const starts = [...orders(b)]
    .filter((s) => how.gear || !s.plan.spends)
    .map((s) => settleOn(s, mind))
    .sort((x, y) => y[1] - x[1])
  const plans = how.gear
    ? starts.slice(0, 2).map(([s, v]) => equip(s, v, mind, how.piece))
    : starts.slice(0, 3).map(([s]) => s)
  const pool = [...new Set([...plans, starts[0][0]])]
  if (how.gear) pool.push(...patient(plans[0], bag))
  let top = -Infinity,
    win = pool[0]
  for (const s of pool) {
    const v = farther(s, mind, run)
    if (v > top) [win, top] = [s, v]
  }
  return how.gear ? peek(win, last || plenty) : win
}
// A Glow gland costs the strike nothing. Use it against a boss, in the last
// fight or when there is plenty in the bag, and plan around what it shows.
function peek(s: Battle, freely?: boolean): Battle {
  const id = unspent(s).find((x) => does(x, 'glimpse'))
  const big = freely || !s.foes || s.foes.some((f) => f.hp && basics(f).boss)
  const p = preview(s)
  if (!id || !p.left || !big) return s
  const open = ways(s, id).filter((t) => preview(t).valid)
  // The one it hits that has the most health left.
  const most = (t: Battle) => {
    const hero = t.plan.spends!.at(-1)!.hero
    const lanes = p.acts.find((a) => a.hero === hero)?.lanes ?? []
    const front = shifted(s).front
    return Math.max(0, ...lanes.map((l) => (front ? p.foes[front[l]!]?.hp : p.left) ?? 0))
  }
  return open.sort((x, y) => most(y) - most(x))[0] ?? s
}
// Every way to spend one resource on this plan. One that suits a shield or a
// boost may change what the hero does.
function ways(s: Battle, id: ItemId): Battle[] {
  const kit = kitOf(s)
  const on = (items[id] as Item).fits
  const out = s.plan.order.flatMap((h) => {
    const row = [spend(s, id, h)]
    if (on !== 'strike' && s.hp[h] && !s.plan.spends?.some((x) => x.hero === h))
      for (const c of options(arrange(s), h, kit))
        if (!isAttack(kit[h][c.slot]))
          row.push(
            spend(set(s, { choices: s.plan.choices.map((x, i) => (i === h ? c : x)) }), id, h),
          )
    return row.filter((t) => t.plan.spends?.length !== s.plan.spends?.length)
  })
  if (s.foes) out.push(...canThrow(s).map((foe) => throwTo(s, id, foe)))
  return out.filter((t) => t !== s)
}
// Add the boss pieces and resources that help enough this round.
function equip(s: Battle, v: number, mind: Mind, piece: number): Battle {
  const fill = (win: Battle, top: number): [Battle, number] => {
    const use = () => {
      for (const { id } of b.gear!.pieces) {
        let best = win,
          high = top + piece
        for (const u of useOptions(win, id)) {
          const t = usePiece(win, u),
            v = score(t, mind)
          if (v > high) [best, high] = [t, v]
        }
        if (best !== win) [win, top] = [best, high]
      }
    }
    use()
    for (let more = true; more; ) {
      more = false
      let best = win,
        high = top
      for (const id of new Set(unspent(win)))
        for (const t of ways(win, id)) {
          const v = score(t, mind)
          if (v > high) [best, high] = [t, v]
        }
      if (best !== win) [win, top, more] = [best, high, true]
    }
    use()
    return improve(win, top, mind)
  }
  const b = s
  let [win, top] = fill(s, v)
  // Some pieces only pay through what else is used in the same round.
  for (const { id, wait } of b.gear!.pieces) {
    if (wait || !(does(id, 'saved') || does(id, 'ready'))) continue
    if (does(id, 'saved') ? !b.gear!.bag.length : !b.gear!.pieces.some((p) => p.wait))
      continue
    const t = usePiece(s, { id })
    const [other, high] = fill(t, score(t, mind))
    if (high > top + piece) [win, top] = [other, high]
  }
  return win
}
// The same plan with one more item whose use comes later: keeping a stance,
// sleep, less rest, or shield stored up. The next round decides if it pays.
function patient(s: Battle, bag: ItemId[]): Battle[] {
  const later = (id: ItemId) => {
    const { n } = itemOf(s.gear!, id)
    return (
      does(id, 'keep') || does(id, 'sleep') || does(id, 'glimpse') ||
      n.restOnWeak !== undefined || !!n.store || !!n.carry
    )
  }
  const mind: Mind = { price: 0 }
  const row: Battle[] = []
  for (const id of new Set(unspent(s))) {
    if (!bag.includes(id) || !later(id)) continue
    const all = ways(s, id)
      .map((t) => [t, score(t, mind)] as const)
      .sort((x, y) => y[1] - x[1])
    row.push(...all.slice(0, does(id, 'keep') ? 2 : 1).map(([t]) => t))
  }
  for (const { id } of s.gear!.pieces)
    if (does(id, 'keep') && !s.plan.uses?.some((u) => u.id === id))
      row.push(...useOptions(s, id).map((u) => usePiece(s, u)))
  return row
}

// Roughly what an artifact adds in one place, to compare places with each other.
function gain(t: Trip, id: ItemId, at: Omit<Owned, 'id'>): number {
  const { b } = t.run,
    h = at.hero
  if (h === undefined) return 0
  const g = b.gear!
  const { n } = itemOf(g, id)
  const calm = { ...b, plan: b.start }
  const before = kitOf(calm)[h]
  const size = (f: Face) =>
    isAttack(f) ? f.power * (f.aim === 'side' ? 1.9 : 1) * (f.repeat ?? 1)
      : f.power * (f.repeat ?? 1) * (f.effect === 'Boost' ? 1.3 : 0.7)
  // Six rounds of the strongest action that is ready.
  const total = (kit: Face[], extra: (f: Face, slot: number, uses: number) => number) => {
    const wait = kit.map(() => 0),
      uses = kit.map(() => 0)
    let sum = 0
    for (let round = 0; round < 6; round++) {
      const worth = kit.map((f, i) => (wait[i] ? -1 : size(f) + extra(f, i, uses[i])))
      const i = worth.indexOf(Math.max(...worth))
      sum += worth[i]
      wait.forEach((w, j) => (wait[j] = Math.max(0, w - 1)))
      wait[i] = kit[i].rest
      uses[i]++
    }
    return sum
  }
  const base = total(before, () => 0)
  if (at.slot === undefined) {
    const strongest = Math.max(...before.filter(isAttack).map(size), 0)
    const shields = before.filter((f) => f.effect === 'Shield').length
    return (
      (n.hp ?? 0) / maxOf(b, h) + (n.neighbors ?? 0) * shields +
      (n.stayed ?? 0) * base + (n.first ?? 0) * strongest
    )
  }
  const own = { ...calm, gear: { ...g, artifacts: [...g.artifacts, { id, ...at }] } }
  return (
    total(kitOf(own)[h], (f, slot, uses) => {
      if (slot !== at.slot) return 0
      const wide = f.aim === 'side' ? 1.9 : isAttack(f) ? 1 : 0.7
      return (
        wide * ((n.grow ?? 0) * uses + (n.moved ?? 0) * 0.6 + (n.hurt ?? 0) * 0.3 + (n.pearl ? 1.5 : 0)) +
        (n.claw ? size(f) * 0.3 * (n.claw - 2) : 0)
      )
    }) - base
  )
}
// The best place for an artifact.
const bestHome = (t: Trip, id: ItemId) =>
  artifactHomes(t, id).reduce((x, y) => (gain(t, id, y) > gain(t, id, x) ? y : x))

// What someone watching a run can note down.
export type Watch = {
  // Resources carried by the next fight's creatures.
  ahead?: (t: Trip, loot: string[]) => void
  offered?: (t: Trip) => void
  // `out` is what was given up for it, when every slot was full.
  taken?: (t: Trip, id: string, out?: string) => void
  // A planned round, before it is played.
  round?: (t: Trip, planned: Battle) => void
  // A fight has ended, won or lost: the board as it finished and the run after.
  fought?: (before: Trip, after: Trip, end: Battle) => void
}
export type Played = { t: Trip; stuck: boolean }

// Play a whole run. The seed and the settings decide everything.
export function playTrip(
  seed: number,
  habit: Habit = 'usual',
  settings: Settings = {},
  watch: Watch = {},
): Played {
  const r = random(seed + 4242)
  const how = habits[habit]
  const any = <T>(row: T[]) => row[Math.floor(r() * row.length)]
  const choosy = 'choosy' in how
  const favorite = (row: ItemId[]) => taste.find((id) => row.includes(id))
  // With every slot full, what to give up for an item, or null to pass on it.
  // Choosing well means giving up the least, and only for something better.
  const swapFor = (t: Trip, id: ItemId) => {
    if (!isFull(t)) return undefined
    const own = slotted(t)
    if (!own.length) return null
    if (!choosy) return any(own)
    const rank = (x: ItemId) => (taste.indexOf(x) + 1 || Infinity)
    const least = own.reduce((x, y) => (rank(y) > rank(x) ? y : x))
    return rank(id) < rank(least) ? least : null
  }
  let t = startTrip(seed, settings)
  while (t.mode !== 'won' && t.mode !== 'lost') {
    if (t.mode === 'ahead') {
      watch.ahead?.(t, lootAhead(t).flatMap((f) => f.loot))
      t = enter(t)
    } else if (t.mode === 'piece') {
      watch.offered?.(t)
      const id = !how.gear ? undefined : choosy ? favorite(t.offers) : any(t.offers)
      const out = id && swapFor(t, id)
      if (!id || out === null) t = takePiece(t)
      else {
        watch.taken?.(t, id, out)
        t = takePiece(t, id, out)
      }
    } else if (t.mode === 'artifact') {
      watch.offered?.(t)
      const open = how.gear
        ? t.offers.filter((x) => how.risk || items[x].temper === 'good')
        : []
      const id = choosy ? favorite(open) : any(open)
      const out = id && swapFor(t, id)
      if (!id || out === null) t = takeArtifact(t)
      else {
        const at = bestHome(t, id)
        watch.taken?.(t, id, out)
        t = takeArtifact(t, { id, ...at }, out)
      }
    } else {
      const last = t.at === stagesOf(settings).length - 1
      const s = think(t.run.b, habit, { run: t.run, last, stack: carryOf(settings).stack })
      if (!preview(s).valid || s.turn > roundCap) return { t, stuck: true }
      watch.round?.(t, s)
      const was = t
      const run = commit({ ...t.run, b: { ...s, history: [] } })
      t = afterRound(t, run)
      if (run.mode !== 'fight') watch.fought?.(was, t, run.b)
    }
  }
  return { t, stuck: false }
}
