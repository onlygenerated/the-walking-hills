// A full run: seven fights, or any others the lab lines up, with loot, boss pieces and artifacts between them.
// It has no screen. The game and a simulator both step it with the functions
// at the bottom, and the seed decides everything the player does not.
import { fresh, setup, type Battle } from './combat.ts'
import { heroes, hpMax } from './faces.ts'
import {
  basics,
  sleepOdds,
  type Creature,
  type Foe,
  type Kind,
} from './foes.ts'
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
  usuallyOff,
  type Item,
  type ItemId,
  type Tuning,
} from './items.ts'
import { random } from './random.ts'
import { commit, health, key, roll, type Run } from './run.ts'
import { begin, fights, party, startSkirmish, type FightId } from './skirmish.ts'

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
  edge: 1.1,
  wallow: 1.5,
  hollow: 1.8,
  boughs: 1.9,
  bank: 2.3,
  floor: 2.3,
  giant: 1.3,
}
// The giant's hits here, against its last fight in the journey.
export const giantForce = 1.75
export const stopName = (s: Stop) => (s === 'giant' ? 'Longbarrow' : fights[s].name)
// Runs from before the six slots had another bag, so their saves are left behind.
export const tripKey = key + '.trip.2'
// One creature of a fight built in the lab.
export type Member = { kind: Kind; hp: number; made?: Creature }
// One fight of a run: a built-in one, or a row of creatures in order.
export type Stage = {
  name: string
  stop?: Stop
  foes?: Member[]
  // Multiplies the health of its creatures, like toughness above.
  tough: number
}
export const usualStages: Stage[] = stops.map((stop) => ({
  name: stopName(stop),
  stop,
  tough: toughness[stop],
}))
// How often a small fight offers artifacts, and how often a set of three holds
// a mixed or cursed one for certain.
export const smallOffer = 1 / 3
export const riskyOffer = 2 / 3
// What the party can carry, and how often creatures leave something.
export type Carry = {
  // The chance that a small creature drops each resource it carries.
  small: number
  // A boss always drops one. This is the chance for each after that.
  boss: number
  // The most of one resource. There is no limit on how many kinds.
  stack: number
  // Boss pieces and artifacts share these.
  slots: number
}
export const usualCarry: Carry = { small: 1 / 3, boss: 1 / 2, stack: 5, slots: 6 }

// What a run is played with. Everything left out is the normal game.
export type Settings = {
  // Items left out of every offer and all loot, in place of the usual ones.
  off?: ItemId[]
  tuning?: Tuning
  // Any of these numbers, in place of the usual ones.
  carry?: Partial<Carry>
  // Heroes by index. Leave it out for the game's own five.
  roster?: Hero[]
  // Who fights the skirmishes, and who stands against the giant.
  party?: number[]
  giantParty?: number[]
  // Multiplies every creature's health, on top of toughness.
  tough?: number
  // The fights of the run, in order. The giant can only come last.
  stages?: Stage[]
  // Multiplies the giant's hits, in place of giantForce.
  giantHits?: number
  // This many random items in hand from the start.
  random?: number
  // Gear in hand from the start.
  bag?: ItemId[]
  pieces?: ItemId[]
  artifacts?: Owned[]
}
export type Mode =
  | 'ahead' // the next fight and its loot, before it starts
  | 'fight'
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
  // What the last fight left and went in the bag, and what did not because
  // there were as many of it as the party can hold.
  found: ItemId[]
  tooMany: ItemId[]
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
export const stagesOf = (s: Settings) => s.stages ?? usualStages
export const stageOf = (t: Pick<Trip, 'settings' | 'at'>) =>
  stagesOf(t.settings)[t.at]
const allowed = (s: Settings, id: ItemId) => !(s.off ?? usuallyOff).includes(id)
const extraLoot = (t: Trip) =>
  up(t.artifacts.reduce((n, a) => n + (tuned(t.settings.tuning)[a.id].n.loot ?? 0), 0))
export const carryOf = (s: Settings): Carry => ({ ...usualCarry, ...s.carry })
// Everything that fills a slot, and whether a new one means giving one up.
export const slotted = (t: Trip): ItemId[] => [...t.pieces, ...t.artifacts.map((a) => a.id)]
export const isFull = (t: Trip) => slotted(t).length >= carryOf(t.settings).slots
// The bag as stacks, in the order each kind was first found.
export const stacks = (bag: ItemId[]) =>
  [...new Set(bag)].map((id) => ({ id, n: bag.filter((x) => x === id).length }))
// Put resources in the bag up to the limit for each. Any left in the bag stay.
export function stow(bag: ItemId[], found: ItemId[], stack: number) {
  const out = { bag: [...bag], found: [] as ItemId[], tooMany: [] as ItemId[] }
  for (const id of found) {
    const room = out.bag.filter((x) => x === id).length < stack
    if (room) out.bag.push(id)
    out[room ? 'found' : 'tooMany'].push(id)
  }
  return out
}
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
// Loot belongs to a creature and is decided before the fight, in secret. Often
// a small creature has none.
function load(foes: Foe[], t: Trip): Foe[] {
  const r = draw(t, 40127),
    luck = draw(t, 60493),
    { small, boss } = carryOf(t.settings)
  return foes.map((f) => {
    const { carries = 1, boss: big } = basics(f)
    const all = take(r, resourcesOf(t.settings, f.made ? f.made.like : f.kind), carries)
    return {
      ...f,
      loot: all.filter((_, i) => luck() < (!big ? small : i ? boss : 1)),
    }
  })
}
// The giant's fight always has five places. A smaller party leaves gaps, as
// fallen heroes do, and a made-up roster too short to fill them is padded.
const nobody: Hero = { name: 'Nobody', hp: 1, kit: [] }
function makeFight(t: Trip): { run: Run; settings: Settings } {
  const { stop, foes: row = [], tough: times } = stageOf(t)
  const seed = (t.seed + Math.imul(t.at, 7919)) >>> 0
  const settings = t.settings
  const tough = (hp: number) =>
    Math.max(1, Math.round(hp * times * (settings.tough ?? 1)))
  if (stop !== 'giant') {
    const who = settings.party ?? party
    const often = t.artifacts.reduce(
      (n, a) => Math.max(n, 1 / (tuned(settings.tuning)[a.id].n.asleep ?? Infinity)),
      sleepOdds,
    )
    const run = stop
      ? startSkirmish(seed, stop, often, who)
      : begin(
          row.map(({ kind, hp, made }) => {
            const f = { kind, hp, max: hp, hit: 0, ...(made && { made }) }
            return { ...f, wide: basics(f).wide }
          }),
          seed,
          undefined,
          often,
          who,
        )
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
  const b = {
    ...equip(
      setup({ posture: 'Stumble', parts: [] }, tough(health[stage])),
      { ...t, settings: made },
      who,
      order,
    ),
    hitTimes: settings.giantHits ?? giantForce,
  }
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
  const t = begun(seed, settings)
  return settings.random ? handed(t, settings.random) : t
}
// Random items from the start, as if the party had already come some way.
function handed(t: Trip, n: number): Trip {
  const r = draw(t, 30011)
  const ids = take(
    r,
    (Object.keys(items) as ItemId[]).filter((id) => allowed(t.settings, id)),
    n,
  )
  const of = (category: Item['category']) =>
    ids.filter((id) => items[id].category === category)
  const artifacts = of('artifact').flatMap((id): Owned[] => {
    const [home] = take(r, homes(t.run.b, id), 1)
    return home ? [{ id, ...home }] : []
  })
  return begun(t.seed, {
    ...t.settings,
    bag: [...t.bag, ...of('resource')],
    pieces: [...t.pieces, ...of('piece')],
    artifacts: [...(t.settings.artifacts ?? []), ...artifacts],
  })
}
function begun(seed: number, settings: Settings): Trip {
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
      tooMany: [],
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

// What a creature has dropped. Nothing until it falls, and a runner keeps it.
// The screen never says sooner.
export const dropsOf = (f: Foe): ItemId[] => (f.hp || f.fled ? [] : (f.loot ?? []))
// The loot a fight left: everything carried by creatures that did not run.
export function spoils(t: Trip): ItemId[] {
  const won = (t.run.b.foes ?? []).flatMap(dropsOf)
  const extra = t.run.kind ? extraLoot(t) : 0
  const r = draw(t, 91033),
    any = resourcesOf(t.settings)
  for (let i = 0; i < extra && any.length; i++)
    won.push(any[Math.floor(r() * any.length)])
  return won
}
// The bosses in this fight, by whose pieces they leave. None means anyone's.
const bossesIn = (t: Trip) =>
  (t.run.b.foes ?? []).flatMap((f) =>
    !basics(f).boss ? [] : [f.made ? f.made.like : f.kind],
  )
// The pieces any boss can leave need another piece in hand that they can use
// again, so not one with a limit.
function pieceOffers(t: Trip): ItemId[] {
  const bosses = bossesIn(t)
  if (!bosses.length) return []
  const open = inCategory('piece').filter((id) => {
    const { from } = items[id] as Item
    return (
      allowed(t.settings, id) &&
      !t.pieces.includes(id) &&
      (from
        ? bosses.some((x) => !x || from.includes(x))
        : t.pieces.some((x) => !tuned(t.settings.tuning)[x].n.limit))
    )
  })
  return take(draw(t, 55207), open, 3)
}
function artifactOffers(t: Trip): ItemId[] {
  const boss = bossesIn(t).length > 0,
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
// Where the run goes after a fight is won.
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
    found: [],
    tooMany: [],
    last: g.last,
    lengths: [...t.lengths, run.b.turn - 1],
  }
  if (run.mode === 'lost') return { ...done, mode: 'lost' }
  if (t.at === stagesOf(t.settings).length - 1) return { ...done, mode: 'won' }
  if (bossesIn(done).length)
    done.artifacts = done.artifacts.map((a) => ({
      ...a,
      bosses: (a.bosses ?? 0) + 1,
    }))
  return onward({ ...done, ...stow(done.bag, spoils(done), carryOf(done.settings).stack) })
}
export const playRound = (t: Trip) => afterRound(t, commit(t.run))
// Give up one thing for the one being taken. With every slot full there has to
// be one, and at any other time there cannot be.
function giveUp(t: Trip, out?: ItemId): Trip {
  if (isFull(t) ? !out || !slotted(t).includes(out) : out) throw Error('Cannot swap that')
  return {
    ...t,
    pieces: t.pieces.filter((id) => id !== out),
    artifacts: t.artifacts.filter((a) => a.id !== out),
    // Empty shell cannot repeat a piece that is gone.
    last: t.last === out ? undefined : t.last,
  }
}
// Take a boss piece, or none. When isFull(t), `out` is what to give up for it.
export function takePiece(t: Trip, id?: ItemId, out?: ItemId): Trip {
  if (t.mode !== 'piece' || (id && !t.offers.includes(id))) throw Error('Not offered')
  const kept = id ? giveUp(t, out) : t
  const next = { ...kept, pieces: id ? [...kept.pieces, id] : kept.pieces }
  return next.then.length
    ? { ...next, mode: 'artifact', offers: next.then, then: [] }
    : goTo(next, t.at + 1)
}
// Where an offered artifact can go: nowhere in particular, a hero or an action.
export const artifactHomes = (t: Trip, id: ItemId) => homes(t.run.b, id)
export function takeArtifact(
  t: Trip,
  pick?: { id: ItemId; hero?: number; slot?: number },
  out?: ItemId,
): Trip {
  if (t.mode !== 'artifact') throw Error('Not offered')
  if (!pick) return goTo(t, t.at + 1)
  const fits = artifactHomes(t, pick.id).some(
    (x) => x.hero === pick.hero && x.slot === pick.slot,
  )
  if (!t.offers.includes(pick.id) || !fits) throw Error('Not offered')
  // The boss that was just beaten counts already.
  const bosses = bossesIn(t).length ? 1 : 0
  const kept = giveUp(t, out)
  return goTo({ ...kept, artifacts: [...kept.artifacts, { ...pick, bosses }] }, t.at + 1)
}
export const stopLine = (t: Trip) =>
  'Fight ' + (t.at + 1) + ' of ' + stagesOf(t.settings).length
// The creatures of the next fight and what each carries. For the test lab's
// report only: the player is never told.
export const lootAhead = (t: Trip) =>
  (t.run.b.foes ?? []).map((f) => ({ name: basics(f).name, loot: f.loot ?? [] }))
