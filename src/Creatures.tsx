import type { CSSProperties } from 'react'
import { kinds, type Foe, type Kind } from './foes'
import { foeHit, type Battle, type Field, type Forecast } from './combat'
import { laneCenter, foeText } from './lanes'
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
    <div className="vista hollow" role="group" aria-label="Creatures">
      <svg className="backdrop" viewBox="0 0 360 220" aria-hidden="true">
        <path d="M0 128Q60 92 130 116t130-6 100 12V220H0Z" />
        <path d="M0 176q90-24 180-8t180-6v58H0Z" />
        <path
          className="trunk"
          d="M22 0q8 70-8 134h34Q36 70 44 0ZM312 0q6 60-6 128h38Q332 60 338 0Z"
        />
        {[70, 104, 236, 268, 352, 8].map((x, i) => (
          <circle key={x} cx={x} cy={64 + ((i * 37) % 52)} r={1.5 + (i % 3)} />
        ))}
      </svg>
      {b.queue!.map((id, i) => {
        const foe = foes[id],
          { x, enters } = spots[i]
        // What it would hit for in the front row as it stands after this turn.
        const hit = foeHit(p.next!.field, id)
        return (
          <button
            key={id}
            className={'waiting' + (enters ? ' enters' : '')}
            style={{ left: x }}
            aria-label={'Waiting ' + kinds[foe.kind].name}
            onClick={() => tell('Waiting · ' + foeText(foe))}
          >
            <Sprite kind={foe.kind} />
            <span>
              <em>{enters ? 'Steps in' : i ? 'Waiting' : 'Next up'}</em>
              <b>
                {foe.hp} HP · hits {hit}
              </b>
              <small>{foe.weak} 2x</small>
            </span>
          </button>
        )
      })}
      {front.map(({ foe, id, lanes, x }) => {
        const left = phase === 1 ? foe.hp : p.foes[id].hp
        return (
          <button
            key={id}
            className={
              'foe' +
              (left ? '' : ' falls') +
              (b.entered?.includes(id) ? ' entered' : '') +
              (lanes.includes(p.pos[active]) ? ' faced' : '')
            }
            style={{ left: x } as CSSProperties}
            aria-label={kinds[foe.kind].name + ' in lane ' + (lanes[0] + 1)}
            aria-description={
              `${foe.hp} of ${foe.max} HP, ${p.foes[id].hp} after attacks, ` +
              `weak to ${foe.weak}, hits ${foeHit(b as Field, id)}`
            }
            onClick={() => tell(foeText(foe))}
          >
            <Sprite kind={foe.kind} />
            {phase === 2 && p.struck[id] > 0 && (
              <em className="struck">−{p.struck[id]}</em>
            )}
            {phase === 3 && p.left > 0 && !left && p.hits[lanes[0]] > 0 && (
              <em className="struck spores">Spores</em>
            )}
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
