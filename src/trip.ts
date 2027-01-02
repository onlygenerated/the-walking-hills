// A full run: seven fights, with loot, boss pieces and artifacts between them.
// It has no screen. The game and a simulator both step it with the functions
// at the bottom, and the seed decides everything the player does not.
import { fresh, setup, type Battle } from './combat.ts'
import { heroes, hpMax } from './faces.ts'
import { kinds, sleepOdds, type Foe, type Kind } from './foes.ts'
import {
  freshGear,
  homes,
  maxHealth,
  up,
  type Gear,
  type Hero,
  type Owned,
} from './gear.ts'
import {
  inCategory,
  items,
  tuned,
  type Item,
  type ItemId,
  type Tuning,
} from './items.ts'
import { random } from './random.ts'
import { commit, health, key, roll, type Run } from './run.ts'
import { fights, party, startSkirmish, type FightId } from './skirmish.ts'

export type Stop = FightId | 'giant'
export const stops: Stop[] = [
  'edge',
  'wallow',
  'hollow',
  'boughs',
  'bank',
  'floor',
  'giant',
]
export const bosses: Partial<Record<Stop, Kind>> = {
  wallow: 'boar',
  boughs: 'vine',
  floor: 'orchid',
}
// How much health the creatures have here, against the same fight on its own.
// Gear makes the party stronger as it goes, so later fights have more.
export const toughness: Record<Stop, number> = {
  edge: 1,
  wallow: 1.1,
  hollow: 1.3,
  boughs: 1.5,
  bank: 1.5,
  floor: 1.7,
  giant: 2,
}
export const stopName = (s: Stop) => (s === 'giant' ? 'Longbarrow' : fights[s].name)
export const tripKey = key + '.trip'
export const bagSize = 6
// Resources each creature carries. A boss carries more.
export const carried = (kind: Kind) =>
  kind === 'boar' || kind === 'vine' || kind === 'orchid' ? 2 : 1
// How often a small fight offers artifacts, and how often a set of three holds
// a mixed or cursed one for certain.
export const smallOffer = 1 / 3
export const riskyOffer = 2 / 3

// What a run is played with. Everything left out is the normal game.
export type Settings = {
  // Items left out of every offer and all loot.
  off?: ItemId[]
  tuning?: Tuning
  // Heroes by index. Leave it out for the game's own five.
  roster?: Hero[]
  // Who fights the skirmishes, and who stands against the giant.
  party?: number[]
  giantParty?: number[]
  // Multiplies every creature's health, on top of toughness.
  tough?: number
  // Gear in hand from the start.
  bag?: ItemId[]
  pieces?: ItemId[]
  artifacts?: Owned[]
}
export type Mode =
  | 'ahead' // the next fight and its loot, before it starts
  | 'fight'
  | 'bag' // too much to carry
  | 'piece' // choose a boss piece
  | 'artifact' // choose an artifact
  | 'won'
  | 'lost'
export type Trip = {
  seed: number
  settings: Settings
  at: number
  mode: Mode
  // The next fight, made before it starts so its loot can be shown.
  run: Run
  bag: ItemId[]
  // What the last fight left, for showing.
  found: ItemId[]
  pieces: ItemId[]
  artifacts: Owned[]
  last?: ItemId
  offers: ItemId[]
  // Whether an artifact choice follows the boss piece.
  then: ItemId[]
  // Rounds each finished fight took.
  lengths: number[]
}

const draw = (trip: { seed: number; at: number }, salt: number) =>
  random(trip.seed + Math.imul(trip.at + 1, 68917) + salt)
function take<T>(r: () => number, from: T[], n: number) {
  const pool = [...from],
    out: T[] = []
  while (out.length < n && pool.length)
    out.push(...pool.splice(Math.floor(r() * pool.length), 1))
  return out
}
const allowed = (s: Settings, id: ItemId) => !s.off?.includes(id)
const sumOf = (t: Pick<Trip, 'artifacts' | 'settings'>, n: 'bag' | 'loot') =>
  up(
    t.artifacts.reduce(
      (x, a) => x + (tuned(t.settings.tuning)[a.id].n[n] ?? 0),
      0,
    ),
  )
export const bagRoom = (t: Pick<Trip, 'artifacts' | 'settings'>) =>
  bagSize + sumOf(t, 'bag')
const resourcesOf = (s: Settings, kind?: Kind) =>
  inCategory('resource').filter(
    (id) => allowed(s, id) && (!kind || (items[id] as Item).from!.includes(kind)),
  )

// Put a party, its health and its gear into a fight that has just been made.
function equip(b: Battle, t: Trip, who: number[], order: number[]): Battle {
  const { roster } = t.settings,
    tuning = t.settings.tuning ?? {}
  const size = Math.max(roster?.length ?? heroes.length, ...order.map((h) => h + 1))
  const all = Array.from({ length: size }, (_, h) => h)
  const maxHp = all.map((h) =>
    maxHealth(roster ? (roster[h]?.hp ?? 1) : hpMax[h], h, t.artifacts, tuning),
  )
  const gear: Gear = freshGear(size, who, {
    tuning,
    bag: t.bag,
    pieces: t.pieces,
    artifacts: t.artifacts,
    last: t.last,
  })
  const plan = fresh(order, size)
  return {
    ...b,
    plan,
    start: plan,
    hp: all.map((h) => (who.includes(h) ? maxHp[h] : 0)),
    locked: all.map(() => false),
    wait: all.map(() => Array(6).fill(0)),
    gear,
    maxHp,
    ...(roster && { roster }),
  }
}
// Loot belongs to a creature and is dealt out before the fight.
function load(foes: Foe[], t: Trip): Foe[] {
  const r = draw(t, 40127)
  return foes.map((f) => ({
    ...f,
    loot: take(r, resourcesOf(t.settings, f.kind), carried(f.kind)),
  }))
}
// The giant's fight always has five places. A smaller party leaves gaps, as
// fallen heroes do, and a made-up roster too short to fill them is padded.
const nobody: Hero = { name: 'Nobody', hp: 1, kit: [] }
function makeFight(t: Trip): { run: Run; settings: Settings } {
  const stop = stops[t.at]
  const seed = (t.seed + Math.imul(t.at, 7919)) >>> 0
  const settings = t.settings
  const tough = (hp: number) =>
    Math.round(hp * toughness[stop] * (settings.tough ?? 1))
  if (stop !== 'giant') {
    const who = settings.party ?? party
    const often = t.artifacts.reduce(
      (n, a) => Math.max(n, 1 / (tuned(settings.tuning)[a.id].n.asleep ?? Infinity)),
      sleepOdds,
    )
    const run = startSkirmish(seed, stop, often, who)
    const foes = load(run.b.foes!, t).map((f) => {
      const hp = tough(f.hp)
      return { ...f, hp, max: hp }
    })
    const giant = foes.reduce((n, f) => n + f.hp, 0)
    const b = { ...run.b, foes, giant, max: giant }
    return { settings, run: { ...run, b: equip(b, t, who, who) } }
  }
  const who = settings.giantParty ?? heroes.map((_, h) => h)
  let roster = settings.roster
  while (roster && roster.length < 5) roster = [...roster, nobody]
  const others = (roster ?? heroes).map((_, h) => h).filter((h) => !who.includes(h))
  const order = [...who, ...others].slice(0, 5)
  const made = { ...settings, ...(roster && { roster }) }
  const stage = 2
  const b = equip(
    setup({ posture: 'Stumble', parts: [] }, tough(health[stage])),
    { ...t, settings: made },
    who,
    order,
  )
  const run: Run = {
    seed,
    stage,
    b: { ...b, ...roll(seed, stage, b) },
    mode: 'fight',
    lengths: [],
    offers: [],
  }
  return { settings: made, run }
}
// Count the fight on artifacts that grow or cost by the fight, then make it.
function goTo(t: Trip, at: number): Trip {
  const artifacts = t.artifacts.map((a) => ({ ...a, fights: (a.fights ?? 0) + 1 }))
  const next = { ...t, at, artifacts, mode: 'ahead' as Mode, offers: [], then: [] }
  return { ...next, ...makeFight(next) }
}
export function startTrip(seed: number, settings: Settings = {}): Trip {
  return goTo(
    {
      seed,
      settings,
      at: 0,
      mode: 'ahead',
      // goTo makes the first fight.
      run: null as never,
      bag: settings.bag ?? [],
      found: [],
      pieces: settings.pieces ?? [],
      artifacts: settings.artifacts ?? [],
      offers: [],
      then: [],
      lengths: [],
    },
    0,
  )
}
export const enter = (t: Trip): Trip => ({ ...t, mode: 'fight' })

// The loot a fight left: everything carried by creatures that did not run.
export function spoils(t: Trip): ItemId[] {
  const won = (t.run.b.foes ?? []).flatMap((f) =>
    f.hp || f.fled ? [] : (f.loot ?? []),
  )
  const extra = t.run.kind ? sumOf(t, 'loot') : 0
  const r = draw(t, 91033),
    any = resourcesOf(t.settings)
  for (let i = 0; i < extra && any.length; i++)
    won.push(any[Math.floor(r() * any.length)])
  return won
}
// The pieces any boss can leave only work with another piece in hand.
function pieceOffers(t: Trip): ItemId[] {
  const boss = bosses[stops[t.at]]
  if (!boss) return []
  const open = inCategory('piece').filter((id) => {
    const { from } = items[id] as Item
    return (
      allowed(t.settings, id) &&
      !t.pieces.includes(id) &&
      (from ? from.includes(boss) : t.pieces.length > 0)
    )
  })
  return take(draw(t, 55207), open, 3)
}
function artifactOffers(t: Trip): ItemId[] {
  const boss = !!bosses[stops[t.at]],
    r = draw(t, 77419)
  if (!(r() < (boss ? 1 : smallOffer))) return []
  const open = inCategory('artifact').filter(
    (id) =>
      allowed(t.settings, id) &&
      !t.artifacts.some((a) => a.id === id) &&
      homes(t.run.b, id).length > 0,
  )
  const risky = open.filter((id) => items[id].temper !== 'good')
  const first = r() < riskyOffer ? take(r, risky, 1) : []
  return [...first, ...take(r, open.filter((id) => !first.includes(id)), 3 - first.length)]
}
// Where the run goes once the bag is settled, and after each choice.
function onward(t: Trip): Trip {
  const pieces = pieceOffers(t),
    artifacts = artifactOffers(t)
  if (pieces.length) return { ...t, mode: 'piece', offers: pieces, then: artifacts }
  if (artifacts.length) return { ...t, mode: 'artifact', offers: artifacts, then: [] }
  return goTo(t, t.at + 1)
}
// Take in a round that commit() has just played.
export function afterRound(t: Trip, run: Run): Trip {
  const next = { ...t, run }
  if (run.mode === 'fight') return next
  const g = run.b.gear!
  const done: Trip = {
    ...next,
    bag: g.bag,
    last: g.last,
    lengths: [...t.lengths, run.b.turn - 1],
  }
  if (run.mode === 'lost') return { ...done, mode: 'lost' }
  if (stops[t.at] === 'giant') return { ...done, mode: 'won' }
  if (bosses[stops[t.at]])
    done.artifacts = done.artifacts.map((a) => ({
      ...a,
      bosses: (a.bosses ?? 0) + 1,
    }))
  done.found = spoils(done)
  done.bag = [...done.bag, ...done.found]
  return done.bag.length > bagRoom(done) ? { ...done, mode: 'bag' } : onward(done)
}
export const playRound = (t: Trip) => afterRound(t, commit(t.run))
// Keep these items, by their place in the bag, and leave the rest.
export function packBag(t: Trip, keep: number[]): Trip {
  if (t.mode !== 'bag' || keep.length > bagRoom(t)) throw Error('Too much to carry')
  return onward({ ...t, bag: t.bag.filter((_, i) => keep.includes(i)) })
}
// Take a boss piece, or none.
export function takePiece(t: Trip, id?: ItemId): Trip {
  if (t.mode !== 'piece' || (id && !t.offers.includes(id))) throw Error('Not offered')
  const next = { ...t, pieces: id ? [...t.pieces, id] : t.pieces }
  return next.then.length
    ? { ...next, mode: 'artifact', offers: next.then, then: [] }
    : goTo(next, t.at + 1)
}
// Where an offered artifact can go: nowhere in particular, a hero or an action.
export const artifactHomes = (t: Trip, id: ItemId) => homes(t.run.b, id)
export function takeArtifact(
  t: Trip,
  pick?: { id: ItemId; hero?: number; slot?: number },
): Trip {
  if (t.mode !== 'artifact') throw Error('Not offered')
  if (!pick) return goTo(t, t.at + 1)
  const fits = artifactHomes(t, pick.id).some(
    (x) => x.hero === pick.hero && x.slot === pick.slot,
  )
  if (!t.offers.includes(pick.id) || !fits) throw Error('Not offered')
  return goTo({ ...t, artifacts: [...t.artifacts, { ...pick }] }, t.at + 1)
}
export const stopLine = (t: Trip) =>
  'Fight ' + (t.at + 1) + ' of ' + stops.length
// The creatures of the next fight and what each carries.
export const lootAhead = (t: Trip) =>
  (t.run.b.foes ?? []).map((f) => ({ name: kinds[f.kind].name, loot: f.loot ?? [] }))
