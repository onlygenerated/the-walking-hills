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
  // A placeholder until the vine snake has painted art. It spans three lanes,
  // with its head over the middle one.
  if (kind === 'vine')
    return (
      <svg className="sprite vine" viewBox="0 0 324 72" aria-hidden="true">
        <path
          d={
            stance === 'lash'
              ? 'M162 2v14q-80-6-118 46M162 16q80-6 118 46'
              : stance === 'squeeze'
                ? 'M162 2v14c-60 0-60 18 0 18s60 16 0 16s-60 16 10 18'
                : 'M162 2v8q46 4 30 24t-54 18q-22 14 24 16t62-14'
          }
          fill="none"
          stroke="#b9d65a"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <g fill="#ffd36b">
          <circle cx="157" cy="12" r="3" />
          <circle cx="167" cy="12" r="3" />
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
