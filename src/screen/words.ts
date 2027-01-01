// Names and short labels for lanes and creatures, including the longer text for
// screen readers. Hints and tap messages are in messages.ts.
import type { Battle, Forecast, Part } from '../combat.ts'
import { places } from '../faces.ts'
import {
  aimedLane,
  kinds,
  stances,
  type Foe,
  type StanceId,
} from '../foes.ts'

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
export function partText(p: Part) {
  return p.empty ? 'No target' : p.hidden ? 'Hidden' : weakText(p)
}
// The bottom line of a lane card in a skirmish.
export function laneThreat(b: Battle, p: Forecast, lane: number) {
  const id = b.front![lane]
  if (id === null) return 'No hit'
  if (!p.left) return 'Canceled'
  const { hp, fled, burst } = p.foes[id],
    hit = p.hits[lane]
  if (fled) return 'No hit'
  if (!hp) return hit ? 'Bursts ' + hit : 'Falls'
  if (
    p.settled[id] === 'dazed' &&
    lane === aimedLane(b.foes![id], b.front!, id)
  )
    return 'Blocked · dazed'
  return (hit ? 'Hits ' + hit : 'No hit') + (burst ? ' · burst ' + burst : '')
}
// The same line for one of the giant's places.
export function placeThreat(b: Battle, p: Forecast, lane: number) {
  const r = b.parts[lane]
  return !p.left
    ? 'Canceled'
    : !b.hp[b.plan.order[lane]]
      ? 'Miss'
      : !r.hit
        ? 'Safe'
        : r.stun
          ? r.hit + ' + stun'
          : r.from != null
            ? 'Sweep ' + r.hit
            : 'Hits ' + r.hit
}
export const hitText = (f: Foe) => (f.hit ? 'hits ' + f.hit : 'no hit')
export const stanceName = (f: Foe) =>
  f.stance ? stances[f.stance].name : kinds[f.kind].name
// What a boar's stance leads to, in place of a nerve it does not have.
const boarText: Partial<Record<StanceId, string>> = {
  swing: 'hits 2 in both lanes',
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
