// Names and short labels for lanes and creatures, including the longer text for
// screen readers. Hints and tap messages are in messages.ts.
import type { Battle, Forecast, Part } from '../combat.ts'
import type { Glimpse, Run } from '../run.ts'
import { places } from '../faces.ts'
import { nerveOf } from '../gear.ts'
import {
  aimedLane,
  kinds,
  partName,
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
  if (!b.foes || id == null) return laneName(b, lane)
  // A creature across several lanes names the body part in each. Its stance is
  // on its card. A placeholder until Codex designs it.
  return partName(b.foes[id], b.front!, id, lane) ?? stanceName(b.foes[id])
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
  if (p.canceled) return 'Canceled'
  const { hp, fled, burst } = p.foes[id],
    hit = p.hits[lane]
  if (fled) return 'No hit'
  if (!hp) return hit ? 'Bursts ' + hit : 'Falls'
  const meal = p.fed.find((x) => x.from === id)
  if (meal)
    return (
      'Heals ' + kinds[b.foes![meal.to].kind].short + ' ' + meal.amount
    )
  if (
    p.settled[id] === 'dazed' &&
    lane === aimedLane(b.foes![id], b.front!, id)
  )
    return 'Blocked · dazed'
  const hero = b.plan.order[lane]
  if (b.foes![id].stance === 'coil' && p.locked[hero])
    return 'Hits ' + hit + ' · holds'
  return (hit ? 'Hits ' + hit : 'No hit') + (burst ? ' · burst ' + burst : '')
}
// The same line for one of the giant's places.
export function placeThreat(b: Battle, p: Forecast, lane: number) {
  const r = b.parts[lane]
  return p.canceled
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
// The board shows only what will happen. Screen readers still get the words
// for what will not.
export function quiet(text: string) {
  const rest = text.replace(
    /^(No hit|No target|All 1x|Safe|Miss|Canceled)( · |$)/,
    '',
  )
  return rest && rest[0].toUpperCase() + rest.slice(1)
}
export const hitText = (f: Foe) => (f.hit ? 'hits ' + f.hit : 'no hit')
export const stanceName = (f: Foe) =>
  f.stance ? stances[f.stance].name : kinds[f.kind].name
// Stances that need more than their hit to be understood.
const stanceText: Partial<Record<StanceId, string>> = {
  swing: 'hits 2 in both lanes',
  charge: 'hits 7 in one lane · block all 7 to daze',
  dazed: 'no hit',
  lash: 'hits 6 in its left and right lanes',
  coil: 'hits 6 in its middle lane · holds if it gets through',
  squeeze: 'hits 8 on the held hero',
  asleep: 'no hit · wakes next round',
  feeding: 'no hit · heals the orchid 4 if left standing',
}
export function foeText(f: Foe, b: Battle) {
  const { name } = kinds[f.kind],
    nerve = nerveOf(b, f.kind)
  const fed = b.foes?.some((x) => kinds[x.kind].heart)
  return [
    name + (f.stance ? ', ' + stanceName(f).toLowerCase() : ''),
    weakText(f),
    (f.feeds && !fed ? '' : stanceText[f.stance!]) || hitText(f),
    f.burst ? 'bursts ' + f.burst + ' if it falls' : '',
    nerve ? 'runs at ' + nerve + ' spare damage' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
// What a Glow gland shows, one line for each creature or place.
export const heardOf = (run: Run, row: Glimpse[]) =>
  row.map(({ id, stance, part }) =>
    stance
      ? kinds[run.b.foes![id].kind].name + ' next: ' + stances[stance].name
      : places[id] +
        ' next: ' +
        [partText(part!), part!.hit ? 'hits ' + part!.hit : '']
          .filter(Boolean)
          .join(', '),
  )
