// What happened in each fight and to each creature, for the report.
import { field, multiplier, standing, type Battle, type Forecast } from '../combat.ts'
import { basics, stanceOf, type Foe } from '../foes.ts'
import { shifted } from '../gear.ts'
import { items, type ItemId } from '../items.ts'
import { random } from '../random.ts'
import { traits, type TraitId } from '../traits.ts'
import type { Settings, Stage } from '../trip.ts'
import { without } from './creatures.ts'

export type StanceLog = { rounds: number; damage: number; other: number; threat: boolean }
export type FoeLog = {
  // How many there were in front, and the rounds they spent there together.
  seen: number[]
  rounds: number
  fled: number
  // Strikes that reached it, and how many found its weak spot.
  strikes: number
  weak: number
  // By hero: damage it did to them, and damage they did to it.
  hurt: Record<number, number>
  dealt: Record<number, number>
  stances: Record<string, StanceLog>
  // Times each trait did something, and what it came to.
  traits: Partial<Record<TraitId, [times: number, n: number]>>
}
export type FightLog = {
  at: number
  won: boolean
  stuck: boolean
  rounds: number
  // Health the party lost to creatures, and heroes who fell.
  lost: number
  felled: number
  has: ItemId[]
  foes: Record<string, FoeLog>
}
export const nameFoe = (b: Battle, f: Foe) => (b.foes ? basics(f).name : 'Longbarrow')
const add = <K extends PropertyKey>(row: Partial<Record<K, number>>, k: K, n: number) =>
  (row[k] = (row[k] ?? 0) + n)

export const startLog = (at: number, b: Battle): FightLog => ({
  at,
  won: false,
  stuck: true,
  rounds: 0,
  lost: 0,
  felled: 0,
  has: [
    ...b.gear!.bag,
    ...b.gear!.pieces.map((p) => p.id),
    ...b.gear!.artifacts.map((a) => a.id),
  ].filter((id, i, all) => all.indexOf(id) === i),
  foes: {},
})
// Add one planned round.
export function noteRound(log: FightLog, planned: Battle, p: Forecast) {
  const b = shifted(planned),
    row = field(b),
    { order } = b.plan
  const logOf = (name: string) =>
    (log.foes[name] ??= {
      seen: [], rounds: 0, fled: 0, strikes: 0, weak: 0, hurt: {}, dealt: {}, stances: {}, traits: {},
    })
  log.rounds++
  p.hp.forEach((hp, h) => {
    log.lost += p.loss[h]
    if (b.hp[h] && !hp) log.felled++
  })
  for (const id of standing(row)) {
    const f = row.foes[id],
      mine = logOf(nameFoe(b, f))
    if (!mine.seen.includes(id)) mine.seen.push(id)
    mine.rounds++
    const stance = b.foes ? (stanceOf(f)?.name ?? 'Unknown') : b.posture
    const s = (mine.stances[stance] ??= { rounds: 0, damage: 0, other: 0, threat: false })
    s.rounds++
    if (f.hit || f.burst || f.feeds || !b.foes) s.threat = true
    order.forEach((h, lane) => {
      if (row.front[lane] !== id || !p.loss[h]) return
      s.damage += p.loss[h]
      add(mine.hurt, h, p.loss[h])
      if (p.locked[h]) s.other++
    })
    for (const meal of p.fed) if (meal.from === id) s.other += meal.amount
    for (const a of p.acts) {
      const lanes = a.hits.flatMap((n, lane) => (n > 0 && row.front[lane] === id ? [lane] : []))
      if (!lanes.length) continue
      mine.strikes++
      add(mine.dealt, a.hero, lanes.reduce((n, l) => n + a.hits[l], 0))
      const as = [a.face.effect, ...a.spent.flatMap((x) => x.as ?? [])]
      if (a.inside < 0 && lanes.some((l) => as.some((e) => multiplier(b.parts[l], e) > 1)))
        mine.weak++
    }
  }
  p.foes.forEach((f, id) => {
    if (f.fled && !row.foes[id]?.fled) logOf(nameFoe(b, f)).fled++
  })
  for (const { trait, foe, n } of p.marks) {
    // A sting or a shove is not tied to one creature. Any that has it will do.
    const f = p.foes[foe] ?? p.foes.find((x) => x.made?.traits?.[trait])
    if (!f) continue
    const t = (logOf(nameFoe(b, f)).traits[trait] ??= [0, 0])
    t[0]++
    t[1] += n
  }
}

// Every trait in these fights, as 'creature: trait' for the report.
export function traitsIn(stages: Stage[]) {
  const all = new Map<string, TraitId[]>()
  for (const s of stages)
    for (const { made } of s.foes ?? [])
      if (made?.traits) all.set(made.name, Object.keys(made.traits) as TraitId[])
  return [...all].flatMap(([creature, ids]) => ids.map((trait) => ({ creature, trait })))
}
export const traitKey = (creature: string, trait: TraitId) => creature + ': ' + traits[trait].name
// Leave each trait off in half of the runs, so runs with and without compare.
export function mixed(settings: Settings, seed: number): { settings: Settings; off: string[] } {
  if (!settings.stages) return { settings, off: [] }
  const r = random(seed + 61211)
  const gone = traitsIn(settings.stages).filter(() => r() < 0.5)
  const stages = settings.stages.map((s) => ({
    ...s,
    ...(s.foes && {
      foes: s.foes.map((m) => {
        const mine = gone.filter((x) => x.creature === m.made?.name).map((x) => x.trait)
        return mine.length ? { ...m, made: without(m.made!, mine) } : m
      }),
    }),
  }))
  return { settings: { ...settings, stages }, off: gone.map((x) => traitKey(x.creature, x.trait)) }
}

export type FoeRow = {
  name: string
  // Rounds each one lasted in front, and damage by one of them in a fight.
  lasted: number
  damage: number
  // Share of them scared off, and of strikes that found the weak spot.
  fled: number
  weak: number
  hurt: [hero: string, n: number][]
  dealt: [hero: string, n: number][]
  stances: { name: string; rounds: number; damage: number; other: number }[]
}
export type FightRow = {
  name: string
  fights: number
  won: number
  stuck: number
  rounds: { mean: number; spread: [rounds: number, fights: number][] }
  lost: number
  felled: number
  foes: FoeRow[]
  // Health each item saved against going without it, best first.
  helped: [item: string, saved: number][]
  hindered: [item: string, saved: number][]
  flags: string[]
}
// Fewer fights than this on either side says too little about an item.
const enough = 15
const mean = (row: number[]) => (row.length ? row.reduce((a, b) => a + b, 0) / row.length : 0)
export function fightRow(name: string, logs: FightLog[], heroName: (h: number) => string): FightRow {
  const won = logs.filter((x) => x.won),
    stuck = logs.filter((x) => x.stuck).length
  const spread = new Map<number, number>()
  for (const x of won) spread.set(x.rounds, (spread.get(x.rounds) ?? 0) + 1)
  const names = [...new Set(logs.flatMap((x) => Object.keys(x.foes)))]
  const flags: string[] = []
  const foes = names.map((who): FoeRow => {
    const mine = logs.flatMap((x) => x.foes[who] ?? [])
    const all = (of: (f: FoeLog) => number) => mine.reduce((n, f) => n + of(f), 0)
    const there = all((f) => f.seen.length)
    const byHero = (k: 'hurt' | 'dealt') => {
      const row: Record<number, number> = {}
      for (const f of mine) for (const h in f[k]) add(row, +h, f[k][h])
      return Object.entries(row)
        .map(([h, n]): [string, number] => [heroName(+h), n / logs.length])
        .sort((a, b) => b[1] - a[1])
    }
    const stances = new Map<string, StanceLog>()
    for (const f of mine)
      for (const [id, s] of Object.entries(f.stances)) {
        const t = stances.get(id) ?? { rounds: 0, damage: 0, other: 0, threat: false }
        stances.set(id, {
          rounds: t.rounds + s.rounds,
          damage: t.damage + s.damage,
          other: t.other + s.other,
          threat: t.threat || s.threat,
        })
      }
    for (const [id, s] of stances)
      if (s.threat && s.rounds >= enough && !s.damage && !s.other)
        flags.push(`${who}: ${id} never mattered in ${s.rounds} rounds.`)
    return {
      name: who,
      lasted: there ? all((f) => f.rounds) / there : 0,
      damage: there ? all((f) => Object.values(f.hurt).reduce((a, b) => a + b, 0)) / there : 0,
      // Creatures can run while waiting, so count those too.
      fled: all((f) => f.fled) / Math.max(1, there + all((f) => f.fled)),
      weak: all((f) => f.weak) / Math.max(1, all((f) => f.strikes)),
      hurt: byHero('hurt'),
      dealt: byHero('dealt'),
      stances: [...stances]
        .map(([name, { rounds, damage, other }]) => ({ name, rounds, damage, other }))
        .sort((a, b) => b.damage - a.damage),
    }
  })
  const rounds = mean(won.map((x) => x.rounds))
  if (logs.length >= enough) {
    if (won.length === logs.length) flags.unshift('Nobody lost this fight.')
    if (!won.length) flags.unshift('Nobody won this fight.')
  }
  if (rounds > 8) flags.push(`It drags on: ${rounds.toFixed(1)} rounds to win.`)
  if (stuck) flags.push(`${stuck} never finished.`)
  const saved = [...new Set(logs.flatMap((x) => x.has))].flatMap((id): [string, number][] => {
    const withIt = logs.filter((x) => x.has.includes(id)),
      none = logs.filter((x) => !x.has.includes(id))
    if (withIt.length < enough || none.length < enough) return []
    return [[items[id].name, mean(none.map((x) => x.lost)) - mean(withIt.map((x) => x.lost))]]
  })
  saved.sort((a, b) => b[1] - a[1])
  return {
    name,
    fights: logs.length,
    won: won.length,
    stuck,
    rounds: { mean: rounds, spread: [...spread].sort((a, b) => a[0] - b[0]) },
    lost: mean(logs.map((x) => x.lost)),
    felled: mean(logs.map((x) => x.felled)),
    foes,
    helped: saved.filter((x) => x[1] > 0).slice(0, 3),
    hindered: saved.filter((x) => x[1] < 0).slice(-3).reverse(),
    flags,
  }
}
