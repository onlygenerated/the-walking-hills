import type { Battle, Forecast } from '../combat'
import { Icon } from '../Icon'
import { laneCenter } from './lanes'

type Props = {
  b: Battle
  p: Forecast
  phase: number
  scene: string
  tell: (note: string) => void
}
// Longbarrow's picture, its posture and the strikes that land on it.
export function GiantView({ b, p, phase, scene, tell }: Props) {
  const order = b.plan.order
  return (
    <button
      className="vista"
      aria-label="Inspect posture"
      onClick={() =>
        tell(
          {
            Charge: 'Charge · heavy blows toward the head',
            Sweep: 'Sweep · the Tail hits the Ridge and Tail',
            Stumble: 'Stumble · openings and lighter blows',
            Curl: 'Curl · seek cracks in the stone plates',
          }[b.posture],
        )
      }
    >
      <div
        className={'plate ' + b.posture}
        key={b.posture}
        style={{ backgroundImage: 'url(' + scene + ')' }}
      />
      <div className="pollen">
        {Array.from({ length: 13 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 31 + 8) % 100) + '%',
              animationDelay: -i * 1.43 + 's',
            }}
          />
        ))}
      </div>
      {phase === 2 &&
        order.map(
          (h, j) =>
            p.damage[h] > 0 && (
              <span
                className={'impact ' + p.faces[h]!.effect}
                key={h}
                style={{
                  left: laneCenter(order.length, j) + 'px',
                  animationDelay: j * 0.035 + 's',
                }}
              >
                <Icon id={p.faces[h]!.effect} />
              </span>
            ),
        )}
      {phase > 0 && (
        <b key={phase}>
          {
            ['', 'Prepare', '−' + p.total, p.left ? b.posture : 'Felled'][
              phase
            ]
          }
        </b>
      )}
    </button>
  )
}
