import { aimedLane } from '../foes'
import type { Battle, Forecast } from '../combat'
import { laneThreat, laneTitle, partText, placeThreat } from './words'

type Props = {
  b: Battle
  p: Forecast
  active: number
  tap: (lane: number) => void
}
// What each hero faces: its name, its weakness and what it will do.
export function LaneRow({ b, p, active, tap }: Props) {
  const order = b.plan.order
  return (
    <div className="row parts">
      {b.parts.map((r, j) => {
        const h = order[j]
        const id = b.front?.[j]
        const foe = id == null ? undefined : b.foes?.[id]
        const target =
          id != null &&
          foe?.stance === 'charge' &&
          aimedLane(foe, b.front!, id) === j
        const blocked = target && p.settled[id] === 'dazed'
        return (
          <button
            key={j}
            className={
              (r.hidden ? 'hidden ' : '') +
              (active === h ? 'facing' : '') +
              (target ? (blocked ? ' chargeBlocked' : ' chargeTarget') : '')
            }
            onClick={() => tap(j)}
          >
            <strong>
              {target && (
                <span aria-hidden="true">{blocked ? '✓ ' : '▾ '}</span>
              )}
              {foe?.stance === 'charge' && !target
                ? 'Clear of charge'
                : laneTitle(b, j)}
            </strong>
            <span>{partText(r)}</span>
            <b
              className={
                p.left && b.hp[h] && p.hits[j]
                  ? r.stun && !b.foes
                    ? 'stun'
                    : 'hit'
                  : 'safe'
              }
            >
              {target && !blocked && p.hits[j]
                ? 'Hits ' +
                  p.hits[j] +
                  ' · ' +
                  Math.min(p.hits[j], p.shield[h]) +
                  ' blocked'
                : b.foes
                  ? laneThreat(b, p, j)
                  : placeThreat(b, p, j)}
            </b>
          </button>
        )
      })}
    </div>
  )
}
