import { hollowCreatures } from '../assets'
import type { Kind } from '../foes'

// Each creature occupies half of the shared sheet.
export function Sprite({ kind }: { kind: Kind }) {
  // A placeholder until the boar has painted art.
  if (kind === 'boar')
    return (
      <svg className="sprite boar" viewBox="0 0 150 72" aria-hidden="true">
        <g fill="#6b4a33" stroke="#2c1c12" strokeWidth="2">
          <path d="M44 52v18h11V56zM70 58v12h11V58zM108 56v14h11V52z" />
          <ellipse cx="88" cy="40" rx="50" ry="24" />
          <path d="M52 24Q20 22 6 50q4 14 26 12 26-2 30-18zM38 28l-4-18 20 14z" />
        </g>
        <g fill="#7fa650">
          <circle cx="66" cy="19" r="9" />
          <circle cx="84" cy="16" r="12" />
          <circle cx="104" cy="19" r="10" />
          <circle cx="119" cy="27" r="7" />
        </g>
        <path
          d="M18 58q-14 0-14-18 5 10 18 10zM34 59q-10-2-8-16 3 9 14 9z"
          fill="#fff1cf"
        />
        <circle cx="31" cy="40" r="3" fill="#ffd36b" />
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
