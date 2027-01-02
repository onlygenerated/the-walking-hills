import { hollowCreatures, mossBoar } from '../assets'
import type { Kind, StanceId } from '../foes'

export function Sprite({ kind, stance }: { kind: Kind; stance?: StanceId }) {
  if (kind === 'boar') {
    const y = stance === 'dazed' ? -144 : stance === 'charge' ? -72 : 0
    return (
      <svg className="sprite boar" viewBox="0 0 150 72" aria-hidden="true">
        <image href={mossBoar} y={y} width="150" height="216" />
      </svg>
    )
  }
  // A placeholder until the vine snake has painted art.
  if (kind === 'vine')
    return (
      <svg className="sprite vine" viewBox="0 0 100 72" aria-hidden="true">
        <path
          d={
            stance === 'lash'
              ? 'M50 2v20q0 20-20 20T6 58M50 22q0 20 20 20t24 16'
              : stance === 'squeeze'
                ? 'M50 2v12q-26 6 0 14t0 14q-26 6 0 14t6 12'
                : 'M50 2v26q28 4 22 22T36 62q-16-8 2-18t20 2'
          }
          fill="none"
          stroke="#b9d65a"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <g fill="#ffd36b">
          <circle cx="47" cy="12" r="3" />
          <circle cx="55" cy="12" r="3" />
        </g>
      </svg>
    )
  return (
    <svg className={'sprite ' + kind} viewBox="0 0 100 72" aria-hidden="true">
      <image
        href={hollowCreatures}
        x={kind === 'beetle' ? 0 : -100}
        width="200"
        height="72"
      />
    </svg>
  )
}
