import { hollowCreatures, mossBoar } from '../assets'
import type { Kind, StanceId } from '../foes'

export function Sprite({ kind, stance }: { kind: Kind; stance?: StanceId }) {
  // Until the sleeping poses are painted, a sleeper is its usual picture, faded.
  const opacity = stance === 'asleep' ? 0.55 : undefined
  if (kind === 'boar') {
    const y = stance === 'dazed' ? -144 : stance === 'charge' ? -72 : 0
    return (
      <svg className="sprite boar" viewBox="0 0 150 72" opacity={opacity} aria-hidden="true">
        <image href={mossBoar} y={y} width="150" height="216" />
      </svg>
    )
  }
  // A placeholder until the vine snake has painted art. It spans three lanes,
  // with its head over the middle one.
  if (kind === 'vine')
    return (
      <svg className="sprite vine" viewBox="0 0 324 72" opacity={opacity} aria-hidden="true">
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
  // Placeholders until the orchid and its roots are painted.
  if (kind === 'orchid')
    return (
      <svg className="sprite orchid" viewBox="0 0 100 72" opacity={opacity} aria-hidden="true">
        <path d="M50 70V36" stroke="#b9d65a" strokeWidth="6" />
        <g fill="#f08ac0">
          {stance === 'bloom' ? (
            <>
              <ellipse cx="50" cy="12" rx="10" ry="12" />
              <ellipse cx="29" cy="28" rx="19" ry="9" />
              <ellipse cx="71" cy="28" rx="19" ry="9" />
              <ellipse cx="50" cy="44" rx="10" ry="11" />
            </>
          ) : (
            <ellipse cx="50" cy="24" rx="14" ry="20" />
          )}
        </g>
        <circle cx="50" cy="28" r="5" fill="#ffd36b" />
        {stance === 'vineLash' && (
          <path
            d="M50 56Q4 56 12 8M50 56Q96 56 88 8"
            fill="none"
            stroke="#b9d65a"
            strokeWidth="5"
          />
        )}
      </svg>
    )
  if (kind === 'root')
    return (
      <svg className="sprite root" viewBox="0 0 100 72" opacity={opacity} aria-hidden="true">
        <path
          d={
            stance === 'feeding'
              ? 'M20 70q0-46 30-46t30 46M50 24v46'
              : 'M50 70V8M50 52L22 30M50 38L80 18M50 60l28-16M50 26L30 10'
          }
          fill="none"
          stroke="#d8b98a"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    )
  return (
    <svg className={'sprite ' + kind} viewBox="0 0 100 72" opacity={opacity} aria-hidden="true">
      <image
        href={hollowCreatures}
        x={kind === 'beetle' ? 0 : -100}
        width="200"
        height="72"
      />
    </svg>
  )
}
