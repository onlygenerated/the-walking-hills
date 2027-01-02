// A lab setup: everything a batch of runs is played with. It is plain JSON, so
// it saves in the browser and moves between devices as text.
import { heroes } from '../faces.ts'
import type { Hero } from '../gear.ts'
import { itemIds, items, type Amount, type ItemId, type Tuning } from '../items.ts'
import type { Settings } from '../trip.ts'
import { builtin, readHero, whole } from './heroes.ts'
import { habits, type Habit } from './player.ts'

export type Setup = {
  off: ItemId[]
  tuning: Tuning
  // Heroes by name: three for the skirmishes and five against the giant.
  party: string[]
  giant: string[]
  // Built heroes that the parties use.
  heroes: Hero[]
  habit: Habit
  runs: number
}
export const freshSetup = (): Setup => ({
  off: [],
  tuning: {},
  party: heroes.slice(0, 3),
  giant: [...heroes],
  heroes: [],
  habit: 'usual',
  runs: 200,
})
export const maxRuns = 5000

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
export function toSettings(s: Setup): Settings {
  const used = s.heroes.filter(
    (h) => s.party.includes(h.name) || s.giant.includes(h.name),
  )
  const all = [...builtin, ...used]
  const index = (name: string) => all.findIndex((h) => h.name === name)
  return {
    off: s.off,
    tuning: s.tuning,
    ...(used.length && { roster: all }),
    party: s.party.map(index),
    giantParty: s.giant.map(index),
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
  const names = (row: unknown, or: string[]) =>
    Array.isArray(row) ? row.map(String).slice(0, or.length) : or
  return {
    off: itemIds.filter((id) => Array.isArray(x.off) && x.off.includes(id)),
    tuning,
    party: names(x.party, base.party),
    giant: names(x.giant, base.giant),
    heroes: made,
    habit: Object.keys(habits).includes(x.habit) ? x.habit : base.habit,
    runs: whole(x.runs, 1, maxRuns, base.runs),
  }
}
