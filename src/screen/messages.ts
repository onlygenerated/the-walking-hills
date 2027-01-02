// The hint line at the bottom of the board and the messages that taps put there.
import { heroes, hpMax, description, isAttack, type Face } from '../faces'
import type { Battle, Forecast } from '../combat'
import { kinds } from '../foes'
import { laneName, partText } from './words'

// Messages with no numbers in them.
export const say = {
  undone: 'Last change undone',
  reset: 'Opening plan restored',
  pickHero: 'Choose a highlighted hero.',
  vineIntro: 'One of the vines lets go of its branch, and it has eyes.',
  emptyPlace: 'Empty · drag a hero here to move.',
  hidden: 'Hidden · swap places or use a support action.',
  emptyLane: 'Nothing in front · swap, support or strike two lanes.',
  noAlly: 'No eligible ally. Try a different action.',
}
export const pickSide = (skirmish: boolean) =>
  skirmish
    ? 'Tap a highlighted lane to strike both.'
    : 'Tap a visible neighbor to strike both.'
export const noSide = (skirmish: boolean) =>
  (skirmish ? 'No creature beside you.' : 'No visible neighbor.') +
  ' Choose a different action.'
export const lockedHere = (h: number) =>
  heroes[h] + ' is locked here until next turn.'
export const resting = (f: Face, turn: number) =>
  f.name + ' returns on turn ' + turn + '.'
export const heroHealth = (b: Battle, p: Forecast, h: number) =>
  `${heroes[h]} · ${b.hp[h]}/${hpMax[h]} HP now · ${p.hp[h]} after turn`
// After choosing an action. `q` is the forecast with it in the plan.
export function chosen(h: number, f: Face, q: Forecast) {
  const result =
    q.errors[h] || (isAttack(f) ? q.damage[h] + ' damage' : description(f))
  return (
    heroes[h] +
    ' · ' +
    f.name +
    ' · ' +
    result +
    (f.rest ? ' · rests ' + f.rest : '')
  )
}
// After a swap. `d` is the change in damage.
export function moved(from: number, d: number, q: Forecast) {
  const stuck = q.locked.indexOf(true)
  return (
    (d > 0 ? '+' + d : d < 0 ? String(d) : 'Same') +
    ' damage · ' +
    heroes[from] +
    ' at ' +
    q.hp[from] +
    ' HP' +
    (stuck >= 0 ? ' · ' + heroes[stuck] + ' locks' : '')
  )
}
// Tapping a lane in a skirmish. A creature's number opens its card instead.
export function laneNote(b: Battle, lane: number) {
  const h = b.plan.order[lane],
    id = b.front![lane]
  return id === null
    ? 'Cleared lane · ' +
        heroes[h] +
        (b.parts[lane].hit
          ? ' is still hit from beside.'
          : ' takes no hit here.')
    : id
}
// Tapping one of the giant's places.
export function placeNote(b: Battle, p: Forecast, index: number) {
  const h = b.plan.order[index],
    r = b.parts[index],
    name = heroes[h]
  const subject =
    r.from == null ? laneName(b, index) : laneName(b, r.from) + ' sweep'
  return !b.hp[h]
    ? 'Empty · incoming blows miss here.'
    : !p.left
      ? 'The giant falls first. All incoming hits cancel.'
      : !r.hit
        ? laneName(b, index) +
          (r.hidden
            ? ' is hidden. Support still works.'
            : ' is safe · ' + partText(r) + ' · other hits 1x.')
        : subject +
          ' → ' +
          name +
          ' · ' +
          r.hit +
          ' hit' +
          (p.shield[h] ? ' − ' + p.shield[h] + ' shield' : '') +
          (!p.hp[h]
            ? ' · falls'
            : p.locked[h]
              ? ' · locked next'
              : r.stun
                ? ' · stun blocked'
                : '')
}
export type HintState = {
  b: Battle
  p: Forecast
  phase: number
  active: number
  open: boolean
  waiting: Face | null
  dealt: number
}
// The hint when no message is showing.
export function planHint({
  b,
  p,
  phase,
  active,
  open,
  waiting,
  dealt,
}: HintState) {
  const skirmish = !!b.foes
  const count = heroes.filter((_, i) => b.hp[i] && !b.plan.choices[i]).length
  const lethal = p.hp.findIndex((v, i) => !v && b.hp[i])
  const held = p.locked.indexOf(true)
  const runners = p.foes.filter((f, id) => f.fled && !b.foes?.[id].fled)
  const ran =
    runners.map((f) => kinds[f.kind].name).join(' and ') +
    (runners.length > 1 ? ' run away' : runners.length ? ' runs away' : '')
  if (phase)
    return [
      '',
      'Healing, shields and boosts',
      'Strikes · ' + dealt + ' damage',
      skirmish
        ? p.left
          ? 'The creatures strike back'
          : (b.foes!.some((f) => f.kind === 'boar' || f.kind === 'vine')
            ? 'All'
            : 'Hollow') +
            ' cleared · all hits canceled'
        : p.left
          ? 'Longbarrow strikes back'
          : 'Giant falls · all hits canceled',
    ][phase]
  if (open) return heroes[active] + ' · tap to choose, hold for details'
  if (waiting)
    return (
      waiting.name +
      ' · ' +
      (waiting.aim === 'side'
        ? skirmish
          ? 'tap the second lane'
          : 'tap the second place'
        : waiting.aim === 'near' || waiting.aim === 'pair'
          ? 'tap a neighboring hero'
          : waiting.aim === 'ally'
            ? 'tap an ally to boost'
            : 'tap a recipient')
    )
  if (b.locked[active])
    return heroes[active] + ' is locked now · choose an action'
  if (!p.left)
    return skirmish
      ? (ran ? 'None left to fight' : 'All creatures fall') +
          ' · incoming hits canceled'
      : 'Giant falls first · all incoming hits canceled'
  if (lethal >= 0) return heroes[lethal] + ' will fall · heal, shield or move'
  if (count && b.entered?.length)
    return (
      b.entered.map((id) => kinds[b.foes![id].kind].name).join(' and ') +
      (b.entered.length > 1 ? ' step in' : ' steps in') +
      ' and can hit this turn'
    )
  if (count && skirmish && b.turn === 1)
    return 'You hit the lane in front · tap a creature for its stance'
  if (count) return 'Tap a square to choose · drag a hero to move'
  if (held >= 0)
    return dealt + ' damage · ' + heroes[held] + ' locked next turn'
  return dealt + ' damage · ' + (ran || 'everyone survives')
}
// While a hero is dragged over `over`.
export function dragHint(
  b: Battle,
  p: Forecast,
  from: number,
  over: number | null,
) {
  if (over == null || over === from)
    return b.foes
      ? 'Drop on another hero to swap'
      : 'Drop on a hero or empty place'
  if (b.locked[over]) return heroes[over] + ' is locked here'
  return (
    heroes[from] +
    (b.foes ? ' faces ' : ' to ') +
    laneName(b, p.pos[over]) +
    (b.hp[over] ? ' · swap with ' + heroes[over] : '')
  )
}
