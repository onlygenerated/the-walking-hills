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
        return (
          <button
            key={j}
            className={
              (r.hidden ? 'hidden ' : '') + (active === h ? 'facing' : '')
            }
            onClick={() => tap(j)}
          >
            <strong>{laneTitle(b, j)}</strong>
            <span>{partText(r)}</span>
            <b
              className={
                p.left && b.hp[h] && p.hits[j]
                  ? r.stun
                    ? 'stun'
                    : 'hit'
                  : 'safe'
              }
            >
              {b.foes ? laneThreat(b, p, j) : placeThreat(b, p, j)}
            </b>
          </button>
        )
      })}
    </div>
  )
}
