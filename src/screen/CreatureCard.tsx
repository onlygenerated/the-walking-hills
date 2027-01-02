import { aimedLane, hitOn, kinds, stances } from '../foes'
import { nerveOf } from '../gear'
import { stanceName, weakText } from './words'
import { Mark } from './Nerve'

import type { Battle, Forecast } from '../combat'

export function CreatureCard({
  b,
  p,
  id,
}: {
  b: Battle
  p: Forecast
  id: number
}) {
  const foe = b.foes![id]
  const waiting = b.queue?.includes(id)
  const charging = foe.stance === 'charge'
  const target = charging ? aimedLane(foe, b.front!, id) : -1
  const blocked = p.settled[id] === 'dazed'
  const kind = kinds[foe.kind],
    nerve = nerveOf(b, foe.kind)
  // The lanes a snake's stance goes to, counted as the board shows them.
  const struck =
    foe.kind === 'vine'
      ? b.front!.flatMap((_, lane) =>
          hitOn(foe, b.front!, id, lane) ? [lane + 1] : [],
        )
      : []
  const meal = p.fed.find((x) => x.from === id)
  const where = (struck.length > 1 ? 'lanes ' : 'lane ') + struck.join(' + ')
  return (
    <span className="creatureCard">
      <span>
        <small>{waiting ? 'Waiting' : stanceName(foe)}</small>
        {kind.name}
      </span>
      <span>
        <small>{foe.tough ? 'Rest 0.5x' : 'Weakness'}</small>
        <b>
          <Mark name="weapon" />
          {foe.tough ? foe.tough + ' 1x' : weakText(foe)}
        </b>
      </span>
      {!!foe.hit && (
        <span>
          <small>
            {charging
              ? 'Lane ' + (target + 1)
              : foe.stance === 'swing'
                ? 'Each lane'
                : foe.stance === 'lash'
                  ? 'L' + where.slice(1)
                  : foe.stance === 'coil'
                    ? 'Grabs ' + where
                    : foe.stance === 'squeeze'
                      ? 'Held hero'
                      : 'Hit'}
          </small>
          <b>
            <Mark name="hit" />
            {foe.hit}
          </b>
        </span>
      )}
      {foe.kind === 'boar' && (
        <span className="boarRule">
          <small>
            {blocked ? 'Blocked' : 'Block all ' + stances.charge.hit}
          </small>
          {blocked ? 'Dazed next' : 'Daze boar'}
        </span>
      )}
      {!!meal && (
        <span>
          <small>Heals {kinds[b.foes![meal.to].kind].short}</small>
          <b>+{meal.amount}</b>
        </span>
      )}
      {!!foe.burst && (
        <span>
          <small>Burst</small>
          <b>
            <Mark name="burst" />
            {foe.burst}
          </b>
        </span>
      )}
      {!!nerve && (
        <span>
          <small>Nerve</small>
          <b>
            <Mark name="nerve" />
            {nerve}
          </b>
        </span>
      )}
    </span>
  )
}
