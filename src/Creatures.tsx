import { hollowStyle } from './assets'
import type { CSSProperties } from 'react'
import { kinds, type Foe, type Kind } from './foes'
import type { Battle, Forecast } from './combat'
import {
  laneCenter,
  foeText,
  hitText,
  scareText,
  stanceName,
  weakText,
} from './lanes'
import { Icon } from './Icon'
import { hollowCreatures } from './assets'

type Props = {
  b: Battle
  p: Forecast
  phase: number
  active: number
  tell: (text: string) => void
}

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

// A waiting creature moves over the lane it is about to enter. The rest keep
// to the middle and never cover it.
function waitingSpots(b: Battle, p: Forecast) {
  const lanes = p.next?.order.length ?? 0
  const spots = b.queue!.map((id) => {
    const lane = p.next && p.left ? p.next.field.front.indexOf(id) : -1
    // Lanes of heroes who fall are still on screen until the turn ends.
    const kept = b.plan.order.filter((h) => p.hp[h])
    return lane < 0 || lane >= lanes
      ? null
      : laneCenter(b.plan.order.length, b.plan.order.indexOf(kept[lane]))
  })
  const free = [180, 60, 300]
  return spots.map((x, i) => {
    if (x !== null) return { x, enters: true }
    const at =
      free.find((n) =>
        spots.every((s) => s === null || Math.abs(s - n) > 100),
      ) ?? 180
    spots[i] = at
    return { x: at, enters: false }
  })
}

function Health({ foe, left }: { foe: Foe; left: number }) {
  return (
    <span className="bossBar foeBar">
      <i style={{ width: (foe.hp / foe.max) * 100 + '%' }} />
      <span
        className="remaining"
        style={{ width: (left / foe.max) * 100 + '%' }}
      />
      <span className="hpText">
        <b>{left}</b> / {foe.max} HP
      </span>
    </span>
  )
}

export function Creatures({ b, p, phase, active, tell }: Props) {
  const foes = b.foes!,
    order = b.plan.order
  const spots = waitingSpots(b, p)
  // An enemy across several lanes is drawn once, over the middle of them.
  const front = foes.flatMap((foe, id) => {
    const lanes = b.front!.flatMap((x, lane) => (x === id ? [lane] : []))
    if (!lanes.length) return []
    const x =
      (laneCenter(order.length, lanes[0]) +
        laneCenter(order.length, lanes.at(-1)!)) /
      2
    return [{ foe, id, lanes, x }]
  })
  return (
    <div
      className="vista hollow"
      style={hollowStyle}
      role="group"
      aria-label="Creatures"
    >
      {b.queue!.map((id, i) => {
        const foe = foes[id],
          { x, enters } = spots[i],
          flees = phase !== 1 && p.foes[id].fled,
          badge = enters ? 'Steps in' : scareText(b, p, id)
        return (
          <button
            key={id}
            className={
              'waiting' + (enters ? ' enters' : '') + (flees ? ' flees' : '')
            }
            style={{ left: x }}
            aria-label={'Waiting ' + kinds[foe.kind].name}
            aria-description={foeText(foe) + (badge ? ' · ' + badge : '')}
            onClick={() => tell('Waiting · ' + foeText(foe))}
          >
            <Sprite kind={foe.kind} />
            <span>
              <em>{stanceName(foe)}</em>
              <b>
                {foe.hp} HP · {hitText(foe)}
              </b>
              <small>{foe.tough ? foe.tough + ' 1x' : weakText(foe)}</small>
            </span>
            {badge && <i className="nerve">{badge}</i>}
          </button>
        )
      })}
      {front.map(({ foe, id, lanes, x }) => {
        const left = phase === 1 ? foe.hp : p.foes[id].hp,
          flees = phase !== 1 && p.foes[id].fled,
          badge = scareText(b, p, id)
        return (
          <button
            key={id}
            className={
              'foe' +
              (lanes.length > 1 ? ' wide' : '') +
              (flees ? ' flees' : left ? '' : ' falls') +
              (b.entered?.includes(id) ? ' entered' : '') +
              (lanes.includes(p.pos[active]) ? ' faced' : '')
            }
            style={{ left: x } as CSSProperties}
            aria-label={kinds[foe.kind].name + ' in lane ' + (lanes[0] + 1)}
            aria-description={
              `${foe.hp} of ${foe.max} HP, ${p.foes[id].hp} after attacks · ` +
              foeText(foe) +
              (badge ? ' · ' + badge : '') +
              (p.settled[id] === 'dazed' ? ' · Will be dazed' : '')
            }
            onClick={() => tell(foeText(foe))}
          >
            <Sprite kind={foe.kind} />
            {phase === 2 && p.struck[id] > 0 && (
              <em className="struck">−{p.struck[id]}</em>
            )}
            {phase === 3 && !left && !flees && p.hits[lanes[0]] > 0 && (
              <em className="struck spores">Spores</em>
            )}
            {badge && phase !== 2 && <i className="nerve">{badge}</i>}
            <Health foe={foe} left={left} />
          </button>
        )
      })}
      {phase === 2 &&
        order.map((h, lane) => {
          const side = b.plan.choices[h]?.side ?? 0
          const at = b.parts[lane].empty ? lane + side : lane
          return (
            p.damage[h] > 0 && (
              <span
                className={'impact ' + p.faces[h]!.effect}
                key={h}
                style={{
                  left: laneCenter(order.length, at),
                  animationDelay: lane * 0.035 + 's',
                }}
              >
                <Icon id={p.faces[h]!.effect} />
              </span>
            )
          )
        })}
    </div>
  )
}
