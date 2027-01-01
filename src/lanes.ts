import type { Battle, Forecast, Part } from './combat.ts'
import { places } from './faces.ts'
import {
  aimedLane,
  breakAt,
  kinds,
  stances,
  type Foe,
  type StanceId,
} from './foes.ts'

// Five lanes fill the 360 pixel board. Smaller parties get wider lanes.
export const laneWidth = (count: number) => Math.min(120, 360 / count)
export const laneCenter = (count: number, lane: number) =>
  180 + (lane - (count - 1) / 2) * laneWidth(count)
// What a hero in this lane faces.
export function laneName(b: Battle, lane: number) {
  if (!b.foes || !b.front) return places[lane]
  const id = b.front[lane]
  return id === null ? 'the cleared lane' : kinds[b.foes[id].kind].name
}
export function laneTitle(b: Battle, lane: number) {
  const id = b.front?.[lane]
  if (b.parts[lane].empty) return 'Clear'
  return b.foes && id != null ? stanceName(b.foes[id]) : laneName(b, lane)
}
export function weakText(p: Pick<Part, 'weak' | 'tough' | 'resist'>) {
  return p.weak
    ? p.weak + ' 2x'
    : p.tough
      ? p.tough + ' 1x · rest 0.5x'
      : p.resist
        ? p.resist + ' 0x'
        : 'All 1x'
}
export const hitText = (f: Foe) => (f.hit ? 'hits ' + f.hit : 'no hit')
export const stanceName = (f: Foe) =>
  f.stance ? stances[f.stance].name : kinds[f.kind].name
// What a boar's stance leads to, in place of a nerve it does not have.
const boarText: Partial<Record<StanceId, string>> = {
  swing: 'hits 4 in both lanes · paws next',
  paw: 'no hit · charges unless it takes ' + breakAt,
  charge: 'hits 7 in one lane · block all 7 to daze',
  dazed: 'no hit',
}
export function foeText(f: Foe) {
  const { name, nerve } = kinds[f.kind]
  return [
    name + (f.stance ? ', ' + stanceName(f).toLowerCase() : ''),
    weakText(f),
    f.kind === 'boar' ? boarText[f.stance!] : hitText(f),
    f.burst ? 'bursts ' + f.burst + ' if it falls' : '',
    nerve ? 'runs at ' + nerve + ' spare damage' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
// How far the plan is from dazing a boar in front.
export function dazeText(b: Battle, p: Forecast, id: number) {
  const foe = b.foes![id]
  if (foe.kind !== 'boar' || !p.foes[id].hp) return ''
  if (p.settled[id] === 'dazed') return 'Will be dazed'
  if (foe.stance === 'paw') return p.struck[id] + ' of ' + breakAt + ' to daze'
  if (foe.stance !== 'charge') return ''
  const hero = b.plan.order[aimedLane(foe, b.front!, id)]
  return p.shield[hero] + ' of ' + foe.hit + ' blocked'
}
// The one thing worth knowing about a creature's nerve right now.
export function scareText(b: Battle, p: Forecast, id: number) {
  const { kind, fled, hp } = p.foes[id]
  if (fled) return 'Runs away'
  if (!hp || !p.left) return ''
  const tests = p.scares.filter((s) => s.id === id)
  if (tests.length)
    return (
      Math.max(...tests.map((s) => s.spare)) +
      ' of ' +
      tests[0].nerve +
      ' to run'
    )
  // Nobody has fallen yet. Show who would be tested.
  const { nerve } = kinds[kind]
  const next = b.queue!.length
    ? b.queue!.find((n) => kinds[b.foes![n].kind].nerve) === id
    : b.front!.some((n) => n !== null && n !== id)
  return nerve && next && !p.scares.length ? 'Runs at ' + nerve : ''
}
