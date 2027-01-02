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
