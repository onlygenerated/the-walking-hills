// Turn run records into the numbers on the report. No screen.
import { kits } from '../faces.ts'
import { itemIds, items, tuned, type Category, type ItemId } from '../items.ts'
import { stopName, stops } from '../trip.ts'
import { habits } from './player.ts'
import type { RunRecord, Strike } from './record.ts'
import { defaultOf, toSettings, type Setup } from './setup.ts'

// What counts as a large combo, and as a runaway strike.
export type Limits = { items: number; times: number; runaway: number }
export const usualLimits: Limits = { items: 3, times: 3, runaway: 6 }
export const isLarge = (s: Strike, l: Limits) =>
  s.items.length >= l.items || s.ratio >= l.times
// Fewer runs than this on either side says little.
export const fewRuns = 30

export type Split = { n: number; won: number }
export type ItemRow = {
  id: ItemId
  name: string
  category: Category
  // Runs that saw it, got it and used it, and total uses.
  offered: number
  taken: number
  used: number
  uses: number
  with: Split
  without: Split
}
export type Summary = {
  runs: number
  asked: number
  won: number
  stuck: number
  habit: string
  party: string
  giant: string
  off: string[]
  changed: string[]
  stops: {
    name: string
    reached: number
    lost: number
    rounds: number
    health: number | null
  }[]
  items: ItemRow[]
  limits: Limits
  combos: {
    // Runs with at least one large combo, and large combos in all.
    runs: number
    strikes: number
    runawayRuns: number
    makers: [string, number][]
    pairs: [string, number][]
  }
  biggest: {
    damage: number
    ratio: number
    hero: string
    action: string
    stop: string
    items: string[]
    seed: number
  }[]
}

const mean = (row: number[]) =>
  row.length ? row.reduce((a, b) => a + b, 0) / row.length : 0
const top = (counts: Map<string, number>, n: number) =>
  [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n)
const split = (runs: RunRecord[]): Split => ({
  n: runs.length,
  won: runs.filter((r) => r.won).length,
})

export function changes(setup: Setup) {
  const table = tuned(setup.tuning)
  return itemIds.flatMap((id) => {
    const c = setup.tuning[id]
    if (!c) return []
    const rows = (['good', 'bad'] as const).flatMap((side) =>
      Object.entries(c[side] ?? {}).map(
        ([k, v]) => `${k} ${defaultOf(id, side, k as never)} to ${v}`,
      ),
    )
    if (c.recharge !== undefined)
      rows.push(`recharge ${defaultOf(id, 'recharge')} to ${c.recharge}`)
    return [`${table[id].name}: ${rows.join(', ')}`]
  })
}

export function summarize(
  records: RunRecord[],
  setup: Setup,
  limits: Limits = usualLimits,
): Summary {
  // The order runs finish in depends on the device, so sort by seed.
  const runs = [...records].sort((a, b) => a.seed - b.seed)
  const name = (id: ItemId) => items[id].name
  const settings = toSettings(setup)
  const kit = (h: number) => settings.roster?.[h].kit ?? kits[h]
  const heroName = (h: number) =>
    settings.roster?.[h].name ?? ['Pike', 'Warden', 'Cinder', 'Stitch', 'Caller'][h]

  const rows = itemIds
    .filter((id) => !setup.off.includes(id))
    .map((id): ItemRow => {
      const category = items[id].category
      const resource = category === 'resource'
      const offered = runs.filter((r) =>
        resource ? r.carried[id] : r.offered.includes(id),
      )
      const got = (r: RunRecord) =>
        resource ? r.held.includes(id) : r.taken.includes(id)
      const used = runs.filter((r) =>
        category === 'artifact'
          ? r.strikes.some((s) => s.items.includes(id))
          : r.used[id],
      )
      // Boss pieces and artifacts are chosen at random, so compare runs that
      // were offered one. Resources are only loot, so compare runs that all
      // reached the giant, and had the same fights to find them in.
      const pool = resource
        ? runs.filter((r) => r.at === stops.length - 1)
        : offered
      return {
        id,
        name: name(id),
        category,
        offered: offered.length,
        taken: runs.filter(got).length,
        used: used.length,
        uses: runs.reduce(
          (n, r) =>
            n +
            (category === 'artifact'
              ? r.strikes.filter((s) => s.items.includes(id)).length
              : (r.used[id] ?? 0)),
          0,
        ),
        with: split(pool.filter(got)),
        without: split(pool.filter((r) => !got(r))),
      }
    })

  const makers = new Map<string, number>(),
    pairs = new Map<string, number>()
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
  let large = 0,
    largeRuns = 0,
    runawayRuns = 0
  const all: { s: Strike; seed: number }[] = []
  for (const r of runs) {
    const big = r.strikes.filter((s) => isLarge(s, limits))
    large += big.length
    if (big.length) largeRuns++
    if (r.strikes.some((s) => s.ratio >= limits.runaway)) runawayRuns++
    for (const s of big) {
      const names = s.items.map(name).sort()
      names.forEach((a, i) => {
        bump(makers, a)
        for (const b of names.slice(i + 1)) bump(pairs, a + ' + ' + b)
      })
    }
    for (const s of r.strikes) all.push({ s, seed: r.seed })
  }
  all.sort((a, b) => b.s.damage - a.s.damage || a.seed - b.seed)

  return {
    runs: runs.length,
    asked: setup.runs,
    won: runs.filter((r) => r.won).length,
    stuck: runs.filter((r) => r.stuck).length,
    habit: habits[setup.habit].name,
    party: setup.party.join(', '),
    giant: setup.giant.join(', '),
    off: setup.off.map(name),
    changed: changes(setup),
    stops: stops.map((stop, i) => {
      const reached = runs.filter((r) => r.at >= i)
      const health = runs.flatMap((r) =>
        r.health[i] === undefined ? [] : [r.health[i]],
      )
      return {
        name: stopName(stop),
        reached: reached.length,
        lost: reached.filter((r) => r.at === i && !r.won && !r.stuck).length,
        rounds: mean(
          runs.flatMap((r) => (r.rounds[i] === undefined ? [] : [r.rounds[i]])),
        ),
        health: health.length ? mean(health) : null,
      }
    }),
    items: rows,
    limits,
    combos: {
      runs: largeRuns,
      strikes: large,
      runawayRuns,
      makers: top(makers, 10),
      pairs: top(pairs, 8),
    },
    biggest: all.slice(0, 5).map(({ s, seed }) => ({
      damage: s.damage,
      ratio: s.ratio,
      hero: heroName(s.hero),
      action: kit(s.hero)[s.slot].name,
      stop: stopName(stops[s.stop]),
      items: s.items.map(name),
      seed,
    })),
  }
}

export const percent = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) + '%' : '-'
// How far a win rate from this many runs could be off by luck, in points.
export const margin = (won: number, n: number) => {
  if (!n) return 0
  const p = (won + 2) / (n + 4)
  return Math.round(196 * Math.sqrt((p * (1 - p)) / (n + 4)))
}
export const splitText = (s: Split) =>
  s.n ? `${percent(s.won, s.n)} of ${s.n}` : 'no runs'

// The whole report as text, for pasting somewhere else.
export function reportText(s: Summary) {
  const out = [
    `Walking Hills gear lab`,
    `${s.runs} runs${s.runs < s.asked ? ' of ' + s.asked + ' (stopped early)' : ''}. Won ${percent(s.won, s.runs)}, give or take ${margin(s.won, s.runs)} points. ${s.stuck} unfinished.`,
    `Play habit: ${s.habit}.`,
    `Skirmishes: ${s.party}. Giant: ${s.giant}.`,
    `Items off: ${s.off.join(', ') || 'none'}.`,
    `Changed numbers: ${s.changed.join('; ') || 'none'}.`,
    '',
    'Fights: reached, lost there, rounds, health left',
    ...s.stops.map(
      (x) =>
        `${x.name}: ${x.reached}, ${x.lost}, ${x.rounds.toFixed(1)}, ${x.health === null ? '-' : Math.round(x.health * 100) + '%'}`,
    ),
    '',
    `Large combo: ${s.limits.items} or more items on one strike, or ${s.limits.times}x usual damage.`,
    `${s.combos.runs} of ${s.runs} runs had one. ${s.combos.strikes} in all. ${s.combos.runawayRuns} runs had a strike of ${s.limits.runaway}x or more.`,
    `Items in large combos: ${s.combos.makers.map(([n, c]) => n + ' ' + c).join(', ') || 'none'}.`,
    `Pairs: ${s.combos.pairs.map(([n, c]) => n + ' ' + c).join(', ') || 'none'}.`,
    'Biggest strikes:',
    ...s.biggest.map(
      (x) =>
        `${x.damage} (${x.ratio}x) ${x.hero} ${x.action} at ${x.stop}, seed ${x.seed}: ${x.items.join(', ')}`,
    ),
    '',
    'Items: offered, taken, used, uses, won with, won without',
    ...s.items.map(
      (x) =>
        `${x.name}: ${x.offered}, ${x.taken}, ${x.used}, ${x.uses}, ${splitText(x.with)}, ${splitText(x.without)}`,
    ),
  ]
  return out.join('\n')
}
