import type { CSSProperties } from 'react'
import { hollowStyle } from '../assets'
import { aimedLane, kinds, type Foe } from '../foes'
import { nerveTest, type Battle, type Forecast } from '../combat'
import { Icon } from '../Icon'
import { laneCenter } from './lanes'
import { foeText, hitText, stanceName, weakText } from './words'
import { Nerve, nerveDescription } from './Nerve'
import { Sprite } from './Sprite'

type Props = {
  b: Battle
  p: Forecast
  phase: number
  active: number
  tell: (id: number) => void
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
          flees = phase !== 1 && p.foes[id].fled && !foe.fled,
          test = nerveTest(p, id)
        return (
          <button
            key={id}
            className={
              'waiting' + (enters ? ' enters' : '') + (flees ? ' flees' : '')
            }
            style={{ left: x }}
            aria-label={'Waiting ' + kinds[foe.kind].name}
            aria-description={
              foe.hp +
              ' of ' +
              foe.max +
              ' HP' +
              (p.foes[id].hp > foe.hp ? ', ' + p.foes[id].hp + ' after' : '') +
              ' · ' +
              foeText(foe, b) +
              nerveDescription(test) +
              (enters ? ' · Steps in' : '')
            }
            onClick={() => tell(id)}
          >
            <Sprite kind={foe.kind} stance={foe.stance} />
            <span>
              <em>{stanceName(foe)}</em>
              <b>
                {p.foes[id].hp > foe.hp
                  ? foe.hp + '→' + p.foes[id].hp
                  : foe.hp + ' HP'}
                {foe.hit ? ' · ' + hitText(foe) : ''}
              </b>
              <small>{foe.tough ? foe.tough + ' 1x' : weakText(foe)}</small>
            </span>
            {enters && (
              <i className="enterMark" aria-hidden="true">
                ↓
              </i>
            )}
            <Nerve test={test} />
          </button>
        )
      })}
      {front.map(({ foe, id, lanes, x }) => {
        // A fleeing creature leaves the field with its remaining health.
        const after = p.foes[id].fled
            ? Math.max(0, foe.hp - p.struck[id])
            : p.foes[id].hp,
          left = phase === 1 ? foe.hp : after,
          flees = phase !== 1 && p.foes[id].fled && !foe.fled,
          test = nerveTest(p, id)
        return (
          <button
            key={id}
            className={
              'foe' +
              (lanes.length > 1 ? ' wide' : '') +
              (foe.kind === 'vine' ? ' vine' : '') +
              (flees ? ' flees' : left ? '' : ' falls') +
              (b.entered?.includes(id) ? ' entered' : '') +
              (lanes.includes(p.pos[active]) ? ' faced' : '')
            }
            style={{ left: x } as CSSProperties}
            aria-label={
              kinds[foe.kind].name +
              (lanes.length > 1 ? ' in lanes ' : ' in lane ') +
              lanes.map((n) => n + 1).join(' and ')
            }
            aria-description={
              `${foe.hp} of ${foe.max} HP, ${after} after attacks · ` +
              foeText(foe, b) +
              (foe.stance === 'charge'
                ? ' · Targets lane ' + (aimedLane(foe, b.front!, id) + 1)
                : '') +
              nerveDescription(test) +
              (p.settled[id] === 'dazed' ? ' · Will be dazed' : '')
            }
            onClick={() => tell(id)}
          >
            <Sprite kind={foe.kind} stance={foe.stance} />
            {phase === 2 && p.struck[id] > 0 && (
              <em className="struck">−{p.struck[id]}</em>
            )}
            {phase === 3 && !left && !flees && p.hits[lanes[0]] > 0 && (
              <em className="struck spores">Spores</em>
            )}
            <Nerve test={test} />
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
