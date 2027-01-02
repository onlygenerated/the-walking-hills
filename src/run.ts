import {
  type Battle,
  type Forecast,
  lanes,
  preview,
  type Part,
  type Posture,
  type Roll,
  setup,
  resolve,
  multiplier,
} from './combat.ts'
import { rollStances, type StanceId } from './foes.ts'
import { kitOf, shifted, up } from './gear.ts'
import type { FightId } from './skirmish.ts'
import { random } from './random.ts'
import { heroes, upgrades, weapons } from './faces.ts'
export const chapters = ['The Crossing', 'The Turning Hill', 'The Last Ascent']
export const health = [149, 157, 167]
export const key =
  'walking-hills.field-guide.1' +
  (typeof location === 'undefined'
    ? ''
    : (location.pathname.match(/\/(dev|claude|codex)\//)?.[1] ?? ''))
export type Run = {
  // Missing on journeys, whose saves predate skirmishes.
  kind?: FightId
  seed: number
  stage: number
  b: Battle
  mode: 'fight' | 'reward' | 'won' | 'lost'
  lengths: number[]
  offers: number[]
}

// The seed, encounter and turn address each draw independently of UI events.
const postures: Posture[] = ['Stumble', 'Charge', 'Sweep', 'Curl']
export function roll(seed: number, stage: number, b: Battle): Roll {
  const r = random(seed + Math.imul(973733, stage) + Math.imul(b.turn, 51137))
  const pick = <T>(items: T[]) => items[Math.floor(r() * items.length)]
  const range = (low: number, high: number) =>
    Math.floor(r() * (high - low + 1)) + low
  const first = b.turn === 1
  const weights = [
    [38, 32, 18, 12],
    [23, 31, 25, 21],
    [12, 32, 34, 22],
  ][stage].map((w, i) => (!first && b.posture === postures[i] ? w * 0.27 : w))
  let ball = r() * weights.reduce((x, y) => x + y)
  const posture =
    first && !stage
      ? 'Stumble'
      : postures[weights.findIndex((w) => (ball -= w) < 0)]
  const parts: Part[] = heroes.map(() => ({ hit: 0 }))
  const open = (idx: number) => {
    parts[idx].weak = pick([...weapons])
  }
  const stun = (i: number) => {
    if (
      (first && stage === 0) ||
      (!first && b.parts[i].stun) ||
      b.locked[b.plan.order[i]]
    )
      return
    parts[i].stun = true
  }
  const hide = (i: number) => {
    if (!b.locked[b.plan.order[i]]) parts[i].hidden = true
  }
  const hit = (i: number, lo: number, hi: number) => {
    parts[i].hit = range(lo, hi)
  }
  switch (posture) {
    case 'Stumble': {
      for (let i = 0; i < 5; i++) if (r() < 0.74 || first) open(i)
      const i = range(0, 4)
      hit(i, 2, 3 + stage)
      hit((i + range(1, 4)) % 5, 1, 2 + stage)
      if (first && !stage) {
        parts[0].weak = 'Pierce'
        parts[1].weak = 'Crush'
        parts[2].weak = 'Burn'
      }
      break
    }
    case 'Charge': {
      open(0)
      open(1)
      if (r() < 0.7) open(2)
      if (r() < 0.48) open(3)
      if (r() < 0.6) hide(4)
      hit(0, 4 + stage, 5 + stage)
      const next = pick([1, 1, 2])
      hit(next, 2, 3 + stage)
      if (stage) hit(next === 1 ? 2 : 3, 1 + stage, 3 + stage)
      if (stage === 2 && !parts[4].hidden && r() < 0.55) hit(4, 2, 4)
      if (stage || b.turn > 3) stun(0)
      if (stage === 2 && r() < 0.36) stun(next)
      break
    }
    case 'Sweep': {
      if (r() < 0.68) hide(1)
      open(3)
      open(4)
      if (r() < 0.6) open(0)
      if (r() < 0.36) open(2)
      const force = range(2 + stage, stage === 2 ? 6 : 3 + stage)
      for (const i of [3, 4]) {
        parts[i].hit = force
        parts[i].from = 4
      }
      const lead = pick([0, 2])
      hit(lead, 1 + stage, 3 + stage)
      if (stage) stun(pick([3, 4, lead]))
      if (stage === 2 && r() < 0.6) hit(lead === 0 ? 2 : 0, 2, 3)
      break
    }
    case 'Curl': {
      const weak = pick([...weapons])
      for (const i of [3, 4]) parts[i].weak = weak
      parts[0].resist = pick([...weapons])
      parts[1].resist = pick([...weapons])
      if (r() < 0.5) parts[2].weak = weak
      hit(0, 2, 3 + stage)
      hit(2, 2 + stage, 3 + stage)
      hit(pick([3, 4]), 2, 3 + stage)
      if (stage) stun(2)
      if (stage === 2) hit(1, 3, 5)
      break
    }
  }
  if (stage === 2 && posture !== 'Stumble' && r() < 0.65) {
    // Shifting scree threatens even the edge of an opening on the last ascent.
    for (const part of parts)
      if (!part.hit && !part.hidden) part.hit = range(2, 4)
  }
  if (b.hitTimes !== undefined)
    for (const part of parts) part.hit = up(part.hit * b.hitTimes)
  // A locked survivor always has a usable basic strike in their lane.
  const kit = kitOf(b)
  b.plan.order.forEach((h, i) => {
    if (b.locked[h] && !multiplier(parts[i], kit[h][0].effect)) {
      delete parts[i].resist
      delete parts[i].hidden
    }
  })
  return { posture, parts }
}
function encounter(seed: number, stage: number, taken: number[]) {
  const b = setup({ posture: 'Stumble', parts: [] }, health[stage], taken)
  return { ...b, ...roll(seed, stage, b) }
}
export function start(seed: number): Run {
  return {
    seed,
    stage: 0,
    b: encounter(seed, 0, []),
    mode: 'fight',
    lengths: [],
    offers: [],
  }
}
function drawOffers(run: Run) {
  const r = random(run.seed + 241333 * run.stage + 98217)
  const candidates = upgrades
    .map((_, i) => i)
    .filter((i) => !run.b.taken.includes(i))
  const offered: number[] = []
  while (offered.length < 3) {
    const alive = candidates.filter(
      (i) => !offered.some((j) => upgrades[i].hero === upgrades[j].hero),
    )
    offered.push(alive[Math.floor(alive.length * r())])
  }
  return offered
}
// What the giant's places do next round, after any item that decides one.
function nextRoll(run: Run, b: Battle, p: Forecast): Roll {
  const next = roll(run.seed, run.stage, b)
  const was = shifted(run.b).parts
  return {
    ...next,
    parts: next.parts.map((part, lane) => {
      const held = b.locked[b.plan.order[lane]]
      if (p.places[lane] === 'keep')
        return { ...was[lane], ...(held && { stun: false }) }
      return p.places[lane] ? { hit: 0, weak: 'All' } : part
    }),
  }
}
const nextFoes = (run: Run, p: Forecast, foes = p.foes) =>
  rollStances(
    foes,
    run.seed,
    run.b.turn + 1,
    [...shifted(run.b).front!, ...p.born],
    p.settled,
    p.keeps,
    p.gripping,
  )
export function commit(run: Run): Run {
  if (run.mode !== 'fight') throw Error('No turn to commit')
  const b = resolve(run.b)
  const p = preview(run.b)
  const next = { ...run, b }
  const standing = b.hp.some(Boolean)
  const over = !b.giant || !standing
  const won = !b.giant && standing
  if (run.kind) {
    if (over)
      return { ...next, lengths: [run.b.turn], mode: won ? 'won' : 'lost' }
    // Creatures that spent the round in front change stance. Waiting ones keep
    // theirs, so a newcomer arrives in the stance the player already saw.
    const { queue, front } = b
    const foes = nextFoes(run, p, b.foes)
    const parts = lanes({ foes, front: front!, queue: queue! })
    return { ...next, b: { ...b, foes, parts } }
  }
  if (!over) return { ...next, b: { ...b, ...nextRoll(run, b, p) } }
  const lengths = [...run.lengths, run.b.turn]
  const mode = !won ? 'lost' : run.stage === 2 ? 'won' : 'reward'
  return {
    ...next,
    lengths,
    mode,
    offers: mode === 'reward' ? drawOffers(run) : [],
  }
}
// What a Glow gland shows: what each creature it hit does next round if the
// round goes as planned. On the giant it is a place, by lane.
export type Glimpse = { id: number; stance?: StanceId; part?: Part }
export function foretell(run: Run): Glimpse[] {
  const { b } = run
  if (!b.gear?.glow.length || run.mode !== 'fight') return []
  const p = preview(b)
  if (run.kind) {
    const foes = nextFoes(run, p)
    return b.gear.glow
      .filter((id) => foes[id].hp && shifted(b).front!.includes(id))
      .map((id) => ({ id, stance: foes[id].stance }))
  }
  const after = { ...b, locked: p.locked, turn: b.turn + 1 }
  const { parts } = nextRoll(run, after, p)
  return b.gear.glow.map((id) => ({ id, part: parts[id] }))
}
export function upgrade(run: Run, id: number): Run {
  if (run.mode !== 'reward' || !run.offers.includes(id))
    throw Error('Invalid reward')
  const stage = run.stage + 1
  return {
    ...run,
    stage,
    b: encounter(run.seed, stage, [...run.b.taken, id]),
    offers: [],
    mode: 'fight',
  }
}
