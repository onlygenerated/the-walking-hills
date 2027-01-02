import { aimedLane } from '../foes'
import type { Battle, Forecast } from '../combat'
import { kinds } from '../foes'
import { laneThreat, laneTitle, partText, placeThreat, quiet } from './words'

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
        const stopped = Math.min(p.hits[j], p.shield[h])
        const threat =
          target && !blocked && p.hits[j]
            ? 'Hits ' +
              p.hits[j] +
              (stopped ? ' · ' + stopped + ' blocked' : '')
            : b.foes
              ? laneThreat(b, p, j)
              : placeThreat(b, p, j)
        const part = partText(r)
        const unsaid = [part, threat].filter((t) => quiet(t) !== t)
        return (
          <button
            key={j}
            className={
              (r.hidden ? 'hidden ' : '') +
              (active === h ? 'facing' : '') +
              (target ? (blocked ? ' chargeBlocked' : ' chargeTarget') : '')
            }
            onClick={() => tap(j)}
            aria-description={unsaid.join(', ') || undefined}
          >
            <strong>
              {target && (
                <span aria-hidden="true">{blocked ? '✓ ' : '▾ '}</span>
              )}
              {foe?.stance === 'charge' && !target
                ? kinds.boar.name
                : laneTitle(b, j)}
            </strong>
            <span>{quiet(part) || '\u00a0'}</span>
            <b
              className={
                !p.canceled && b.hp[h] && p.hits[j]
                  ? r.stun && !b.foes
                    ? 'stun'
                    : 'hit'
                  : 'safe'
              }
            >
              {quiet(threat) || '\u00a0'}
            </b>
          </button>
        )
      })}
    </div>
  )
}
