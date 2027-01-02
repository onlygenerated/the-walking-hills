// Play one run and note what happened, for the report.
import { preview, through, type Act, type Battle, type Forecast } from '../combat.ts'
import { kitFor, isAttack } from '../faces.ts'
import { acting, fallen, itemOf, movedLane, maxOf, shifted, unused } from '../gear.ts'
import type { ItemId } from '../items.ts'
import { traitOf } from '../traits.ts'
import { carryOf, isFull, slotted, stagesOf, type Settings } from '../trip.ts'
import { mixed, noteRound, startLog, type FightLog } from './fights.ts'
import { playTrip, type Habit } from './player.ts'

// One strike by one hero that at least one item changed.
export type Strike = {
  stop: number
  hero: number
  slot: number
  damage: number
  // Damage against the same action with the same boosts and no items.
  ratio: number
  items: ItemId[]
}
// What the party carried over a run.
export type Haul = {
  found: number
  // Found but not kept, because the party had as many as it can hold.
  tooMany: number
  spent: number
  // Whether any resource reached that many.
  capped: boolean
  // Choices of a boss piece and of an artifact.
  pieces: number
  artifacts: number
  // Whether every slot was ever full, choices that came while they were, and swaps.
  filled: boolean
  full: number
  swaps: number
}
export type RunRecord = {
  seed: number
  haul: Haul
  won: boolean
  stuck: boolean
  // The stop where the run ended.
  at: number
  // Rounds for each finished fight, and the share of health left after each
  // one that was won.
  rounds: number[]
  health: number[]
  // Boss pieces and artifacts offered and taken.
  offered: ItemId[]
  taken: ItemId[]
  // Resources creatures carried, ones that reached the bag, and uses of both
  // resources and boss pieces.
  carried: Partial<Record<ItemId, number>>
  held: ItemId[]
  used: Partial<Record<ItemId, number>>
  strikes: Strike[]
  // Every fight that was started, and traits left off in this run.
  fights: FightLog[]
  off: string[]
}

// Which items changed this strike. `extra` marks a Tendril action.
function itemsOn(b: Battle, p: Forecast, a: Act, extra: boolean): ItemId[] {
  const g = b.gear!,
    h = a.hero,
    boosted = p.boost[h] > 0,
    moved = movedLane(b, h)
  const out = new Set<ItemId>(a.spent.map((x) => x.id))
  for (const x of p.acts)
    if (x.face.effect === 'Boost' && (x.choice.target === h || x.face.aim === 'all'))
      for (const s of x.spent) if (s.n.boost) out.add(s.id)
  // Shield stored by Moss goes into the first strike, and a Bone helps every
  // strike after its own.
  const before = p.acts.slice(0, p.acts.indexOf(a))
  if (g.store[h] && !before.some((x) => x.hero === h && x.hits.length)) out.add('moss')
  for (const x of p.acts)
    if (x.hits.length && p.pos[x.hero] < p.pos[h])
      for (const s of x.spent) if (s.n.after) out.add(s.id)
  for (const own of g.artifacts) {
    const { n } = itemOf(g, own.id)
    if (own.slot !== undefined) {
      if (own.hero !== h || own.slot !== a.choice.slot) continue
      if (n.moved && !moved) continue
      if (n.hurt && b.hp[h] > maxOf(b, h) / 2) continue
      if (n.grow && !g.grown[h + ':' + own.slot]) continue
      if (n.claw && !a.weak) continue
      if (n.pearl && !boosted) continue
      if (n.repeat && !unused(g, itemOf(g, own.id), own.id + ':' + h)) continue
      out.add(own.id)
    } else if (own.hero !== undefined) {
      if (own.hero !== h) continue
      if ((n.stayed && !moved) || (n.first && !g.struck[h])) out.add(own.id)
    } else if (
      (n.power ?? 0) + (n.perBoss ?? 0) * (own.bosses ?? 0) > 0 ||
      (unused(g, itemOf(g, own.id), own.id + ':' + h) &&
        ((n.times !== undefined && n.times !== 1) ||
          (n.fallen !== undefined && n.fallen !== 1 && fallen(b))))
    )
      out.add(own.id)
  }
  const front = shifted(b).front
  for (const use of b.plan.uses ?? []) {
    const item = acting(g, use)
    if (!item) continue
    const hits =
      item.n.power ||
      (item.target === 'heroes' && use.to === h) ||
      (item.target === 'action' && use.at === h && extra) ||
      (item.does?.includes('weapon') &&
        a.lanes.some((l) => (front ? front[l] === front[use.at!] : l === use.at)))
    if (hits) out.add(use.id)
  }
  return [...out]
}
// What the same strike would deal with the same boosts and no items.
function usual(b: Battle, p: Forecast, a: Act) {
  const kit = b.roster?.map((h) => h.kit) ?? kitFor(b.taken)
  const face = kit[a.hero][a.choice.slot]
  let boost = 0
  for (const x of p.acts)
    if (x.face.effect === 'Boost') {
      const to =
        x.face.aim === 'all' ||
        x.choice.target === a.hero ||
        (x.face.aim === 'pair' && x.hero === a.hero)
      if (to) boost += kit[x.hero][x.choice.slot].power
    }
  // A strike from inside a creature has its own multiplier.
  const inside = a.inside >= 0 && traitOf(b.foes![a.inside], 'swallow')
  if (inside) return inside.times * (face.power + boost) || 1
  const parts = shifted(b).parts,
    at = p.pos[a.hero]
  const lanes = face.aim === 'side' ? [at, at + (a.choice.side ?? 0)] : [at]
  const n = lanes.reduce(
    (sum, l) =>
      sum +
      (parts[l]
        ? Math.ceil(
            through(parts[l], face.effect) *
              (parts[l].less?.times ?? 1) *
              (face.power + boost),
          )
        : 0),
    0,
  )
  return n || face.power + boost || 1
}
export function strikesOf(b: Battle, p: Forecast, stop: number): Strike[] {
  const seen = new Set<number>()
  return p.acts.flatMap((a) => {
    const extra = seen.has(a.hero)
    seen.add(a.hero)
    if (!isAttack(a.face) || !a.hits.length) return []
    const damage = a.hits.reduce((x, y) => x + y, 0)
    const items = itemsOn(b, p, a, extra)
    if (!damage || !items.length) return []
    const ratio = Math.round((damage / usual(b, p, a)) * 100) / 100
    return [{ stop, hero: a.hero, slot: a.choice.slot, damage, ratio, items }]
  })
}

export function recordRun(
  seed: number,
  habit: Habit,
  all: Settings,
  mix = false,
): RunRecord {
  const { settings, off } = mix ? mixed(all, seed) : { settings: all, off: [] }
  const fights: FightLog[] = []
  const haul: Haul = {
    found: 0, tooMany: 0, spent: 0, capped: false,
    pieces: 0, artifacts: 0, filled: false, full: 0, swaps: 0,
  }
  const { stack } = carryOf(settings)
  const offered: ItemId[] = [],
    taken: ItemId[] = [],
    carried: RunRecord['carried'] = {},
    used: RunRecord['used'] = {},
    held = new Set<ItemId>(),
    rounds: number[] = [],
    health: number[] = [],
    strikes: Strike[] = []
  const share = (b: Battle) => {
    const party = b.gear!.party
    const most = party.reduce((n, h) => n + maxOf(b, h), 0)
    return party.reduce((n, h) => n + b.hp[h], 0) / most
  }
  const { t, stuck } = playTrip(seed, habit, settings, {
    ahead: (_, loot) => {
      for (const id of loot as ItemId[]) carried[id] = (carried[id] ?? 0) + 1
    },
    offered: (t) => {
      offered.push(...t.offers)
      haul[t.mode === 'piece' ? 'pieces' : 'artifacts']++
      if (isFull(t)) haul.full++
    },
    taken: (_, id, out) => {
      taken.push(id as ItemId)
      if (out) haul.swaps++
    },
    round: (t, b) => {
      haul.spent += b.plan.spends?.length ?? 0
      haul.capped ||= b.gear!.bag.some((id, _, bag) => bag.filter((x) => x === id).length >= stack)
      haul.filled ||= isFull(t) && slotted(t).length > 0
      for (const id of b.gear!.bag) held.add(id)
      for (const x of [...(b.plan.spends ?? []), ...(b.plan.uses ?? [])])
        used[x.id] = (used[x.id] ?? 0) + 1
      const p = preview(b)
      strikes.push(...strikesOf(b, p, t.at))
      if (fights.at(-1)?.at !== t.at) fights.push(startLog(t.at, b))
      noteRound(fights.at(-1)!, b, p)
    },
    fought: (_, after, end) => {
      haul.found += after.found.length
      haul.tooMany += after.tooMany.length
      const log = fights.at(-1)!
      log.stuck = false
      log.won = after.mode !== 'lost'
      rounds.push(after.lengths.at(-1)!)
      if (after.mode !== 'lost') health.push(share(end))
    },
  })
  return {
    seed,
    haul,
    won: t.mode === 'won',
    stuck,
    at: Math.min(t.at, stagesOf(settings).length - 1),
    rounds,
    health,
    offered,
    taken,
    carried,
    held: [...held],
    used,
    strikes,
    fights,
    off,
  }
}
