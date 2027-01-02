import { useEffect, useRef, useState, type ReactNode } from 'react'
import { heroes, isAttack, description, type Face } from './faces'
import {
  choose,
  preview,
  sides,
  type Battle,
  type Choice,
  type Forecast,
} from './combat'
import { Icon } from './Icon'
import { laneName } from './screen/words'

type Detail = { hero: number; slot: number }
type StripProps = {
  b: Battle
  p: Forecast
  active: number
  kit: Face[][]
  open: boolean
  pickHero: (hero: number) => void
  pickFace: (face: Face, slot: number) => void
}

function aimText(f: Face, skirmish = false) {
  return {
    here: skirmish ? 'the creature in front' : 'the part in front of you',
    side: skirmish
      ? 'this lane and one beside it'
      : 'this part and one visible neighbor',
    self: 'yourself',
    any: 'any hero, including yourself',
    near: 'one neighboring ally',
    pair: 'yourself and one neighboring ally',
    ally: 'one other hero',
    all: 'every standing hero',
  }[f.aim]
}

function explanation(f: Face, skirmish: boolean) {
  if (isAttack(f))
    return (
      'Deal ' +
      f.power +
      ' ' +
      f.effect +
      ' to ' +
      aimText(f, skirmish) +
      '.' +
      (f.guard ? ' Also gain ' + f.guard + ' shield.' : '')
    )
  if (f.effect === 'Heal')
    return (
      'Restore up to ' +
      f.power +
      ' HP to ' +
      aimText(f) +
      ' before incoming hits.'
    )
  if (f.effect === 'Boost')
    return `Give another hero +${f.power} attack power (before bonuses are applied).`
  return (
    'Block up to ' +
    f.power +
    ' damage to ' +
    aimText(f) +
    ' this turn. Blocking the entire hit prevents stun.'
  )
}

function targetLabel(f: Face, c: Choice) {
  if (f.aim === 'all') return 'All'
  if (f.aim === 'self') return 'Self'
  if (c.target != null) return (f.aim === 'pair' ? '+ ' : '') + heroes[c.target]
  return ''
}

// A hold only inspects. Capture the pointer so that its release cannot tap
// a different action or dismiss the sheet that just opened above it.
function HoldButton({
  inspect,
  tap,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  inspect?: () => void
  tap: () => void
  children: ReactNode
}) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const suppress = useRef(false)
  function stop() {
    window.clearTimeout(timer.current)
    start.current = null
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <button
      {...props}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        suppress.current = false
        if (!inspect) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        timer.current = window.setTimeout(() => {
          suppress.current = true
          inspect()
        }, 450)
      }}
      onPointerMove={(e) => {
        const a = start.current
        if (
          a &&
          a.id === e.pointerId &&
          Math.hypot(e.clientX - a.x, e.clientY - a.y) > 10
        ) {
          suppress.current = true
          stop()
        }
      }}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => {
        e.preventDefault()
        if (e.button === 2 && inspect) {
          stop()
          suppress.current = true
          inspect()
        }
      }}
      onKeyDown={(e) => {
        if (e.key.toLowerCase() === 'i' && inspect) {
          e.preventDefault()
          inspect()
        }
      }}
      onClick={(e) => {
        if (!suppress.current || e.detail === 0) tap()
        suppress.current = false
      }}
    >
      {children}
    </button>
  )
}

function FaceInfo({
  b,
  p,
  hero,
  slot,
  f,
  close,
}: { b: Battle; p: Forecast; f: Face; close: () => void } & Detail) {
  const j = p.pos[hero],
    cool = b.wait[hero][slot],
    choice = b.plan.choices[hero]
  const here = laneName(b, j)
  const chosen = choice?.slot === slot
  function forecast() {
    if (cool) return 'Resting until turn ' + (b.turn + cool) + '.'
    if (chosen && p.errors[hero]) return p.errors[hero] + '.'
    if (!isAttack(f))
      return chosen
        ? 'Planned for ' +
            (f.aim === 'pair'
              ? heroes[hero] + ' and ' + heroes[choice!.target!]
              : f.aim === 'self'
                ? heroes[hero]
                : f.aim === 'all'
                  ? 'the whole party'
                  : heroes[choice!.target!]) +
            '.'
        : ''
    if (b.parts[j].hidden) return here + ' is hidden. Move to attack.'
    if (b.parts[j].empty && f.aim === 'here')
      return 'Nothing in front. Move to attack.'
    // Preview the candidate in the full plan, including any boosts that
    // become valid when replacing a support action with a strike.
    function damage(side?: number) {
      const next = chosen ? p : preview(choose(b, hero, { slot, side }))
      const target = side ? here + ' + ' + laneName(b, j + side) : here
      return (
        target +
        ' · ' +
        next.damage[hero] +
        ' damage' +
        (next.boost[hero] ? ' including boost' : '')
      )
    }
    if (f.aim === 'side' && !chosen) {
      const open = sides(b.parts, j, f)
      return (
        open.map(damage).join('  /  ') ||
        (b.foes ? 'No creature beside you.' : 'No visible neighbor.')
      )
    }
    return damage(chosen ? choice?.side : undefined)
  }
  const summary = forecast()
  return (
    <div className="info-shade" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={f.name + ' details'}
        className="face-info"
        data-effect={f.effect}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="dismiss"
          autoFocus
          aria-label="Close details"
          onClick={close}
          onKeyDown={(e) => {
            if (e.key === 'Tab') e.preventDefault()
          }}
        >
          <Icon id="close" />
        </button>
        <div className="info-heading">
          <div className="symbol">
            <Icon id={f.effect} />
            {f.power}
          </div>
          <div>
            <small>
              {heroes[hero]} · {f.effect}
            </small>
            <h2>{f.name}</h2>
          </div>
        </div>
        <p>{explanation(f, !!b.foes)}</p>
        {summary && <b>{summary}</b>}
        <div className="recovery">
          <Icon id="rest" />
          {f.rest
            ? 'Rests for ' +
              f.rest +
              ' turn' +
              (f.rest === 1 ? '' : 's') +
              ' after use'
            : 'Ready every turn'}
        </div>
      </div>
    </div>
  )
}

export function ActionStrip({
  b,
  p,
  active,
  kit,
  open,
  pickHero,
  pickFace,
}: StripProps) {
  const [details, show] = useState<Detail | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const last = useRef<HTMLElement | null>(null)
  function inspect(hero: number, slot: number) {
    last.current =
      strip.current?.querySelector<HTMLElement>(
        open ? '[data-slot="' + slot + '"]' : '[data-hero="' + hero + '"]',
      ) ?? null
    show({ hero, slot })
  }
  function close() {
    show(null)
    last.current?.focus({ preventScroll: true })
  }
  return (
    <div
      ref={strip}
      className="action-strip"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && details) {
          e.stopPropagation()
          close()
        }
      }}
    >
      {!open ? (
        <div className="row moves" role="group" aria-label="Planned actions">
          {b.plan.order.map((h, j) => {
            const f = p.faces[h],
              c = b.plan.choices[h],
              error = c && p.errors[h]
            return (
              <HoldButton
                key={h}
                data-hero={h}
                data-effect={f?.effect}
                className={
                  (active === h ? 'focus ' : '') + (error ? 'bad' : '')
                }
                aria-expanded={false}
                aria-label={
                  b.hp[h]
                    ? heroes[h] + ' action'
                    : 'Empty action at ' + laneName(b, j)
                }
                aria-description={
                  f && c
                    ? f.name +
                      ' · ' +
                      description(f) +
                      ' · ' +
                      (error ||
                        (isAttack(f)
                          ? p.damage[h] + ' damage'
                          : targetLabel(f, c))) +
                      ' · Hold for details'
                    : 'Choose an action'
                }
                disabled={!b.hp[h] || !!b.gear?.bound[h]}
                inspect={c ? () => inspect(h, c.slot) : undefined}
                tap={() => pickHero(h)}
              >
                {!b.hp[h] || b.gear?.bound[h] ? (
                  '·'
                ) : f && c ? (
                  <>
                    <span className="symbol">
                      <Icon id={f.effect} />
                      {f.power}
                    </span>
                    <small>
                      {error ? (
                        'Revise'
                      ) : isAttack(f) ? (
                        <>
                          {c.side ? (c.side === 1 ? '→ ' : '← ') : ''}
                          {p.damage[h]} dmg
                        </>
                      ) : (
                        targetLabel(f, c)
                      )}
                    </small>
                  </>
                ) : (
                  <span className="add">
                    <Icon id="plus" />
                  </span>
                )}
              </HoldButton>
            )
          })}
        </div>
      ) : (
        <div
          className="choices"
          role="group"
          aria-label={heroes[active] + ' actions'}
        >
          {kit[active].map((f, n) => {
            const cooldown = b.wait[active][n]
            const here = b.parts[p.pos[active]]
            const hidden = isAttack(f) && here.hidden
            // A cleared lane leaves direct attacks with no target.
            const empty =
              isAttack(f) &&
              here.empty &&
              !(f.aim === 'side' && sides(b.parts, p.pos[active], f).length)
            const blocked = hidden ? 'Hidden' : empty ? 'No foe' : ''
            const selected = b.plan.choices[active]?.slot === n
            return (
              <HoldButton
                key={n}
                data-slot={n}
                data-effect={f.effect}
                aria-pressed={selected}
                aria-label={f.name}
                aria-description={
                  description(f) +
                  ' · ' +
                  aimText(f, !!b.foes) +
                  ' · ' +
                  (cooldown
                    ? 'Back in ' + cooldown
                    : blocked || 'Rest ' + f.rest) +
                  ' · Hold for details'
                }
                aria-disabled={!!cooldown || !!blocked}
                inspect={() => inspect(active, n)}
                tap={() => pickFace(f, n)}
              >
                {selected && (
                  <i className="picked">
                    <Icon id="check" />
                  </i>
                )}
                <span className="symbol">
                  <Icon id={f.effect} />
                  {f.power}
                </span>
                <small>
                  {cooldown ? (
                    <>
                      <Icon id="rest" />T{b.turn + cooldown}
                    </>
                  ) : blocked ? (
                    blocked
                  ) : (
                    <>
                      {f.guard ? (
                        <>
                          <Icon id="Shield" />
                          {f.guard}
                        </>
                      ) : f.aim !== 'here' ? (
                        <Icon id={f.aim} />
                      ) : null}
                      {f.rest > 0 && (
                        <span>
                          <Icon id="rest" />
                          {f.rest}
                        </span>
                      )}
                    </>
                  )}
                </small>
              </HoldButton>
            )
          })}
        </div>
      )}
      {details && (
        <FaceInfo
          {...details}
          b={b}
          p={p}
          f={kit[details.hero][details.slot]}
          close={close}
        />
      )}
    </div>
  )
}
