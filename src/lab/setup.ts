// A lab setup: everything a batch of runs is played with. It is plain JSON, so
// it saves in the browser and moves between devices as text.
import type { Creature } from '../creatures.ts'
import { heroes } from '../faces.ts'
import type { Hero } from '../gear.ts'
import { itemIds, items, usuallyOff, type Amount, type ItemId, type Tuning } from '../items.ts'
import { giantForce, stopName, stops, toughness, usualStages, usualCarry, type Carry, type Settings, type Stage, type Stop } from '../trip.ts'
import {
  fightError,
  memberOf,
  mine,
  nameOfMine,
  readCreature,
  readFight,
  type LabFight,
} from './creatures.ts'
import { builtin, readHero, whole } from './heroes.ts'
import { habits, type Habit } from './player.ts'

export type Setup = {
  off: ItemId[]
  tuning: Tuning
  // How often creatures drop something, and what the party can carry.
  carry: Carry
  // Heroes by name: three for the skirmishes and five against the giant.
  party: string[]
  giant: string[]
  // Built heroes that the parties use.
  heroes: Hero[]
  habit: Habit
  runs: number
  // Made-up creatures and fights that the run uses.
  creatures: Creature[]
  fights: LabFight[]
  // The fights in order: a built-in one by id, or 'my:' and a saved one's name.
  // times multiplies the health of its creatures.
  layout: Row[]
  giantHits: number
  // One fight alone, with this many random items in hand.
  alone: { on: boolean; items: number } & Row
  // Leave each trait off in half of the runs, to compare.
  mix: boolean
}
export type Row = { fight: string; times: number }
export const usualLayout = (): Row[] =>
  stops.map((fight) => ({ fight, times: toughness[fight] }))
export const maxFights = 12
export const freshSetup = (): Setup => ({
  off: [...usuallyOff],
  tuning: {},
  carry: { ...usualCarry },
  party: heroes.slice(0, 3),
  giant: [...heroes],
  heroes: [],
  habit: 'usual',
  runs: 200,
  creatures: [],
  fights: [],
  layout: usualLayout(),
  giantHits: giantForce,
  alone: { on: false, fight: 'edge', times: 1, items: 0 },
  mix: false,
})
export const maxRuns = 5000
const twoPlaces = (n: number, low: number) =>
  Number.isFinite(n) ? Math.min(20, Math.max(low, Math.round(n * 100) / 100)) : 1
export const healthTimes = (n: number) => twoPlaces(n, 0.1)
export const hitTimes = (n: number) => twoPlaces(n, 0)

// Drop numbers are chances, so 0 to 1. The others are whole.
export const carryTop: Carry = { small: 1, boss: 1, stack: 99, slots: 40 }
export const carryNames: Record<keyof Carry, string> = {
  small: 'chance that a small creature drops something',
  boss: 'chance that a boss drops a second one',
  stack: 'most of one resource',
  slots: 'slots for boss pieces and artifacts',
}
export const carryKeys = Object.keys(usualCarry) as (keyof Carry)[]
export function readCarry(x: any): Carry {
  const out = { ...usualCarry }
  for (const k of carryKeys) {
    const n = x?.[k]
    if (typeof n !== 'number' || !Number.isFinite(n)) continue
    const held = Math.min(carryTop[k], Math.max(k === 'stack' ? 1 : 0, n))
    // A third, as it is by default, has to survive the rounding.
    out[k] = carryTop[k] === 1 ? Math.round(held * 1000) / 1000 : Math.round(held)
    if (Math.abs(out[k] - usualCarry[k]) < 0.005) out[k] = usualCarry[k]
  }
  return out
}

export type Side = 'good' | 'bad' | 'recharge'
export const defaultOf = (id: ItemId, side: Side, k?: Amount) => {
  const item = items[id] as (typeof items)[ItemId] & {
    good: Partial<Record<Amount, number>>
    bad: Partial<Record<Amount, number>>
    recharge?: number
  }
  return side === 'recharge' ? item.recharge! : item[side][k!]!
}
// Numbers that stop making sense below 1.
const atLeastOne: Amount[] = ['repeat', 'asleep']
export const lowest = (k?: Amount) => (k && atLeastOne.includes(k) ? 1 : 0)
const clamp = (x: number, k?: Amount) =>
  Math.min(99, Math.max(lowest(k), Math.round(x * 100) / 100))

// Change one number. Its default removes the change.
export function setNumber(
  tuning: Tuning,
  id: ItemId,
  side: Side,
  k: Amount | undefined,
  value: number,
): Tuning {
  const next = clamp(value, k)
  const change = { ...tuning[id] }
  const same = next === defaultOf(id, side, k)
  if (side === 'recharge') {
    if (same) delete change.recharge
    else change.recharge = next
  } else {
    const row = { ...change[side], [k!]: next }
    if (same) delete row[k!]
    if (Object.keys(row).length) change[side] = row
    else delete change[side]
  }
  const out = { ...tuning, [id]: change }
  if (!Object.keys(change).length) delete out[id]
  return out
}

// Who is in each party, or what is wrong.
export function partyError(s: Setup) {
  const known = [...heroes, ...s.heroes.map((h) => h.name)]
  for (const [row, size, label] of [
    [s.party, 3, 'Skirmish party'],
    [s.giant, 5, 'Giant party'],
  ] as const) {
    if (row.length !== size || row.some((n) => !known.includes(n)))
      return label + ': choose ' + size + ' heroes.'
    if (new Set(row).size !== size) return label + ': a hero is in it twice.'
  }
  return ''
}
export const fightName = (fight: string) =>
  nameOfMine(fight) || (stops.includes(fight as Stop) ? stopName(fight as Stop) : fight)
// The rows this setup plays.
export const playing = (s: Setup): Row[] => (s.alone.on ? [s.alone] : s.layout)
// What is wrong with the fights, or ''.
export function layoutError(s: Setup) {
  const rows = playing(s)
  if (!rows.length) return 'The run has no fights. Add one on the Fights tab.'
  for (const [i, { fight }] of rows.entries()) {
    if (fight === 'giant' && i < rows.length - 1) return 'The giant can only come last.'
    if (stops.includes(fight as Stop)) continue
    const made = s.fights.find((f) => mine(f.name) === fight)
    if (!made) return 'Fight ' + (i + 1) + ' is gone. Choose another on the Fights tab.'
    const wrong = fightError(made, s.creatures)
    if (wrong) return made.name + ': ' + wrong
  }
  return ''
}
export const setupError = (s: Setup) => partyError(s) || layoutError(s)
function stagesFor(s: Setup): Stage[] {
  return playing(s).map(({ fight, times }) => {
    const made = s.fights.find((f) => mine(f.name) === fight)
    return {
      name: fightName(fight),
      tough: times,
      ...(made
        ? { foes: made.foes.flatMap((x) => memberOf(x, s.creatures) ?? []) }
        : { stop: fight as Stop }),
    }
  })
}
const plainLayout = (s: Setup) =>
  !s.alone.on && JSON.stringify(s.layout) === JSON.stringify(usualLayout())
export const stagesIn = (s: Setup) => (plainLayout(s) ? usualStages : stagesFor(s))
export function toSettings(s: Setup): Settings {
  const used = s.heroes.filter(
    (h) => s.party.includes(h.name) || s.giant.includes(h.name),
  )
  const all = [...builtin, ...used]
  const index = (name: string) => all.findIndex((h) => h.name === name)
  return {
    off: s.off,
    tuning: s.tuning,
    ...(carryKeys.some((k) => s.carry[k] !== usualCarry[k]) && { carry: s.carry }),
    ...(used.length && { roster: all }),
    party: s.party.map(index),
    giantParty: s.giant.map(index),
    ...(!plainLayout(s) && { stages: stagesFor(s) }),
    ...(s.giantHits !== giantForce && { giantHits: s.giantHits }),
    ...(s.alone.on && s.alone.items && { random: s.alone.items }),
  }
}

export const toText = (s: Setup) =>
  JSON.stringify({ walkingHillsSetup: 1, ...s })
// A setup from pasted or saved text. Anything unknown is dropped, and numbers
// are held to sensible limits. Throws if it is not a setup at all.
export function readSetup(text: string): Setup {
  let x: any
  try {
    x = JSON.parse(text.trim())
  } catch {
    throw Error('That text is not a setup. Copy all of it and try again.')
  }
  if (x?.walkingHillsSetup !== 1)
    throw Error('That text is not a setup from this lab.')
  const base = freshSetup()
  let tuning: Tuning = {}
  for (const id of itemIds) {
    const change = x.tuning?.[id]
    if (!change) continue
    const item = items[id] as { good: object; bad: object; recharge?: number }
    for (const side of ['good', 'bad'] as const)
      for (const k of Object.keys(item[side]) as Amount[]) {
        const n = change[side]?.[k]
        if (typeof n === 'number' && Number.isFinite(n))
          tuning = setNumber(tuning, id, side, k, n)
      }
    if (item.recharge !== undefined && Number.isFinite(change.recharge))
      tuning = setNumber(tuning, id, 'recharge', undefined, change.recharge)
  }
  const made: Hero[] = []
  for (const row of Array.isArray(x.heroes) ? x.heroes : []) {
    const h = readHero(row)
    const taken = [...heroes, ...made.map((m) => m.name)]
    if (h && !taken.includes(h.name)) made.push(h)
  }
  const creatures: Creature[] = []
  for (const row of Array.isArray(x.creatures) ? x.creatures : []) {
    const c = readCreature(row)
    if (c && !creatures.some((m) => m.name === c.name)) creatures.push(c)
  }
  const fights: LabFight[] = []
  for (const row of Array.isArray(x.fights) ? x.fights : []) {
    const f = readFight(row)
    if (f && !fights.some((m) => m.name === f.name)) fights.push(f)
  }
  const times = (n: unknown, or: number) =>
    typeof n === 'number' && Number.isFinite(n) ? healthTimes(n) : or
  const known = (fight: unknown): fight is string =>
    typeof fight === 'string' && (stops.includes(fight as Stop) || !!nameOfMine(fight))
  const layout = (Array.isArray(x.layout) ? x.layout : base.layout)
    .filter((row: any) => known(row?.fight))
    .slice(0, maxFights)
    .map((row: any) => ({ fight: row.fight, times: times(row.times, 1) }))
  const names = (row: unknown, or: string[]) =>
    Array.isArray(row) ? row.map(String).slice(0, or.length) : or
  return {
    off: itemIds.filter((id) => Array.isArray(x.off) && x.off.includes(id)),
    tuning,
    carry: readCarry(x.carry),
    party: names(x.party, base.party),
    giant: names(x.giant, base.giant),
    heroes: made,
    habit: Object.keys(habits).includes(x.habit) ? x.habit : base.habit,
    runs: whole(x.runs, 1, maxRuns, base.runs),
    creatures,
    fights,
    layout,
    giantHits: typeof x.giantHits === 'number' ? hitTimes(x.giantHits) : base.giantHits,
    alone: {
      on: x.alone?.on === true,
      fight: known(x.alone?.fight) ? x.alone.fight : base.alone.fight,
      times: times(x.alone?.times, 1),
      items: whole(x.alone?.items, 0, 30, 0),
    },
    mix: x.mix === true,
  }
}
