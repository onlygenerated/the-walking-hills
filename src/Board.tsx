import { useState, type CSSProperties } from 'react'
import {
  heroes,
  hpMax,
  isAttack,
  kitFor,
  description,
  type Face,
} from './faces'
import {
  preview,
  targets,
  swap,
  choose,
  undo,
  reset,
  attack,
  reaches,
  sides,
  type Battle,
  type Choice,
  type Part,
} from './combat'
import { useFormationDrag } from './useFormationDrag'
import { ActionStrip } from './ActionStrip'
import { Icon } from './Icon'
import { Creatures } from './Creatures'
import { laneName, laneTitle, laneCenter, foeText, weakText } from './lanes'
import { aimedLane, kinds, stances } from './foes'

type Props = {
  b: Battle
  stage: number
  scene: string
  title?: string
  change: (b: Battle) => void
  commit: () => void
  menu: () => void
  phase?: number
  skip?: () => void
}
function match(p: Part) {
  return p.empty ? 'No target' : p.hidden ? 'Hidden' : weakText(p)
}
export function Board({
  b,
  scene,
  stage,
  title = 'Longbarrow',
  change,
  commit,
  menu,
  phase = 0,
  skip,
}: Props) {
  const [active, select] = useState(
    () =>
      b.plan.order.find((h) => b.hp[h] && !b.plan.choices[h]) ??
      b.plan.order.find((h) => b.hp[h]) ??
      0,
  )
  const [open, expand] = useState(false)
  const [pending, setPending] = useState<number | null>(null)
  const [note, tell] = useState('')
  const p = preview(b),
    order = b.plan.order,
    kit = kitFor(b.taken)
  const at = p.pos[active]
  const face = p.faces[active],
    c = b.plan.choices[active]
  const waiting = pending !== null ? kit[active][pending] : null
  const ok = waiting ? targets(waiting, active, b, at) : []
  const compared = waiting ?? face
  const showDamage = !waiting && isAttack(face)
  const invalid = p.errors.findIndex((x, i) => x && b.plan.choices[i])
  const count = heroes.filter((_, i) => b.hp[i] && !b.plan.choices[i]).length
  const skirmish = !!b.foes
  // Overkill on one creature never carries to another, so show real damage.
  const dealt = skirmish ? p.dealt : p.total
  const lethal = p.hp.findIndex((v, i) => !v && b.hp[i])
  const held = p.locked.indexOf(true)
  const runners = p.foes.filter((f, id) => f.fled && !b.foes?.[id].fled)
  const ran =
    runners.map((f) => kinds[f.kind].name).join(' and ') +
    (runners.length > 1 ? ' run away' : runners.length ? ' runs away' : '')
  function clear(msg = '') {
    expand(false)
    setPending(null)
    tell(msg)
  }
  function apply(s: Battle, msg = '') {
    change(s)
    clear(msg)
  }
  // Everything that hits the hero in this lane, written as a short sum.
  function inspectLane(lane: number) {
    const h = order[lane],
      id = b.front![lane]
    if (id === null)
      return tell('Cleared lane · ' + heroes[h] + ' takes no hit here.')
    const hit = p.hits[lane],
      falls = !p.foes[id].hp
    if (p.foes[id].fled)
      return tell(laneName(b, lane) + ' runs away · no hit, no burst')
    tell(
      !p.left || !hit
        ? foeText(p.foes[id])
        : (falls ? 'Spores' : laneName(b, lane)) +
            ' → ' +
            heroes[h] +
            ' · ' +
            hit +
            ' hit' +
            (p.shield[h] ? ' − ' + p.shield[h] + ' shield' : '') +
            (p.hp[h] ? '' : ' · falls'),
    )
  }
  function inspect(index: number) {
    expand(false)
    if (skirmish) return inspectLane(index)
    const h = order[index],
      r = b.parts[index],
      name = heroes[h]
    const subject =
      r.from == null ? laneName(b, index) : laneName(b, r.from) + ' sweep'
    tell(
      !b.hp[h]
        ? 'Empty · incoming blows miss here.'
        : !p.left
          ? 'The giant falls first. All incoming hits cancel.'
          : !r.hit
            ? laneName(b, index) +
              (r.hidden
                ? ' is hidden. Support still works.'
                : ' is safe · ' + match(r) + ' · other hits 1x.')
            : subject +
              ' → ' +
              name +
              ' · ' +
              r.hit +
              ' hit' +
              (p.shield[h] ? ' − ' + p.shield[h] + ' shield' : '') +
              (!p.hp[h]
                ? ' · falls'
                : p.locked[h]
                  ? ' · locked next'
                  : r.stun
                    ? ' · stun blocked'
                    : ''),
    )
  }
  function laneThreat(lane: number) {
    const id = b.front![lane]
    if (id === null) return 'No hit'
    if (!p.left) return 'Canceled'
    const { hp, fled, burst } = p.foes[id],
      hit = p.hits[lane]
    if (fled) return 'Runs away'
    if (!hp) return hit ? 'Bursts ' + hit : 'Falls'
    const foe = b.foes![id]
    if (foe.stance === 'paw' && lane === aimedLane(foe, b.front!, id))
      return p.settled[id] === 'dazed'
        ? 'Charge stopped'
        : 'Charge ' + stances.charge.hit + ' next'
    return (hit ? 'Hits ' + hit : 'No hit') + (burst ? ' · burst ' + burst : '')
  }
  function act(slot: number, extra: Partial<Choice> = {}) {
    const f = kit[active][slot]
    const s = choose(b, active, { slot, ...extra })
    const q = preview(s)
    const result =
      q.errors[active] ||
      (isAttack(f) ? q.damage[active] + ' damage' : description(f))
    apply(
      s,
      heroes[active] +
        ' · ' +
        f.name +
        ' · ' +
        result +
        (f.rest ? ' · rests ' + f.rest : ''),
    )
  }
  function tapHero(h: number) {
    if (waiting && pending !== null) {
      if (waiting.aim === 'side') {
        const side = p.pos[h] - at
        if (!reaches(b.parts, at, waiting, side) || Math.abs(side) !== 1)
          return tell(
            skirmish
              ? 'Tap a highlighted lane to strike both.'
              : 'Tap a visible neighbor to strike both.',
          )
        return act(pending, { side })
      }
      if (!ok.includes(h)) return tell('Choose a highlighted hero.')
      return act(pending, { target: h })
    }
    if (!b.hp[h]) return tell('Empty · drag a hero here to move.')
    select(h)
    clear(
      b.locked[h]
        ? ''
        : `${heroes[h]} · ${b.hp[h]}/${hpMax[h]} HP now · ${p.hp[h]} after turn`,
    )
  }
  const { team, drag, bind } = useFormationDrag(tapHero, moveHero)
  function moveHero(from: number, h: number) {
    if (waiting || !b.hp[from] || phase) return
    if (b.locked[from] || b.locked[h])
      return tell(
        heroes[b.locked[from] ? from : h] + ' is locked here until next turn.',
      )
    select(from)
    const s = swap(b, from, h),
      q = preview(s),
      d = skirmish ? q.dealt - p.dealt : q.total - p.total
    const stuck = q.locked.indexOf(true)
    apply(
      s,
      (d > 0 ? '+' + d : d < 0 ? String(d) : 'Same') +
        ' damage · ' +
        heroes[from] +
        ' at ' +
        q.hp[from] +
        ' HP' +
        (stuck >= 0 ? ' · ' + heroes[stuck] + ' locks' : ''),
    )
  }
  function chooseFace(f: Face, n: number) {
    setPending(null)
    if (b.wait[active][n])
      return tell(
        f.name + ' returns on turn ' + (b.turn + b.wait[active][n]) + '.',
      )
    if (isAttack(f) && b.parts[at].hidden)
      return tell('Hidden · swap places or use a support action.')
    if (f.aim === 'here' && b.parts[at].empty)
      return tell('Nothing in front · swap, support or strike two lanes.')
    if (['self', 'here', 'all'].includes(f.aim)) return act(n)
    if (f.aim === 'side') {
      if (!sides(b.parts, at, f).length)
        return tell(
          (skirmish ? 'No creature beside you.' : 'No visible neighbor.') +
            ' Choose a different action.',
        )
    } else if (!targets(f, active, b, at).length)
      return tell('No eligible ally. Try a different action.')
    expand(false)
    setPending(n)
    tell('')
  }
  function hint() {
    if (phase)
      return [
        '',
        'Healing, shields and boosts',
        'Strikes · ' + dealt + ' damage',
        skirmish
          ? p.left
            ? 'The creatures strike back'
            : (b.foes!.some((f) => f.kind === 'boar') ? 'All' : 'Hollow') +
              ' cleared · all hits canceled'
          : p.left
            ? 'Longbarrow strikes back'
            : 'Giant falls · all hits canceled',
      ][phase]
    if (open) return heroes[active] + ' · tap to choose, hold for details'
    if (waiting)
      return (
        waiting.name +
        ' · ' +
        (waiting.aim === 'side'
          ? skirmish
            ? 'tap the second lane'
            : 'tap the second place'
          : waiting.aim === 'near' || waiting.aim === 'pair'
            ? 'tap a neighboring hero'
            : waiting.aim === 'ally'
              ? 'tap an ally to boost'
              : 'tap a recipient')
      )
    if (b.locked[active])
      return heroes[active] + ' is locked now · choose an action'
    if (!p.left)
      return skirmish
        ? (ran ? 'None left to fight' : 'All creatures fall') +
            ' · incoming hits canceled'
        : 'Giant falls first · all incoming hits canceled'
    if (lethal >= 0) return heroes[lethal] + ' will fall · heal, shield or move'
    if (count && b.entered?.length)
      return (
        b.entered.map((id) => kinds[b.foes![id].kind].name).join(' and ') +
        (b.entered.length > 1 ? ' step in' : ' steps in') +
        ' and can hit this turn'
      )
    if (count && skirmish && b.turn === 1)
      return 'You hit the lane in front · tap a creature for its stance'
    if (count) return 'Tap a square to choose · drag a hero to move'
    if (held >= 0)
      return dealt + ' damage · ' + heroes[held] + ' locked next turn'
    return dealt + ' damage · ' + (ran || 'everyone survives')
  }
  const old = b.history.at(-1)
  const alive = b.foes?.filter((f) => f.hp).length ?? 1
  const foes = alive + (alive === 1 ? ' creature' : ' creatures')
  return (
    <div
      className={
        'board stage' +
        stage +
        ' step' +
        phase +
        (open ? ' choosing' : '') +
        (skirmish ? ' skirmish' : '')
      }
      style={{ '--lanes': order.length } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === 'Escape') clear()
      }}
      // Dismiss after the target handles its click. Switching Cancel to
      // Commit during capture could resolve a finished plan on dismissal.
      onClick={(e) => {
        if (open && !(e.target as Element).closest('.action-strip'))
          expand(false)
      }}
    >
      <header>
        <button className="square" aria-label="Menu" onClick={menu}>
          <Icon id="menu" />
        </button>
        <button
          className="heading"
          onClick={() =>
            tell(
              skirmish
                ? foes + ' to clear · turn ' + b.turn
                : 'Fight ' +
                    (stage + 1) +
                    ' of 3 · ' +
                    b.posture +
                    ' · turn ' +
                    b.turn,
            )
          }
        >
          <strong>{title}</strong>
          <small>
            {skirmish ? foes : stage + 1 + ' / 3 · ' + b.posture} · Turn{' '}
            {b.turn}
          </small>
        </button>
        <button
          className="giantHp"
          aria-label={`${skirmish ? 'Total' : 'Longbarrow'} health, ${b.giant} of ${b.max} HP, ${p.left} after attacks`}
          onClick={() =>
            tell(
              b.giant + ' HP now · ' + dealt + ' damage · ' + p.left + ' left',
            )
          }
        >
          <span className="bossBar">
            <i style={{ width: (b.giant / b.max) * 100 + '%' }} />
            <span
              className="remaining"
              style={{ width: (p.left / b.max) * 100 + '%' }}
            />
            <span className="hpText">
              <b>{p.left}</b> / {b.max} HP
            </span>
          </span>
        </button>
      </header>
      {skirmish ? (
        <Creatures b={b} p={p} phase={phase} active={active} tell={tell} />
      ) : (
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
      )}
      <div className="row parts">
        {b.parts.map((r, j) => {
          const h = order[j]
          return (
            <button
              key={j}
              className={
                (r.hidden ? 'hidden ' : '') + (active === h ? 'facing' : '')
              }
              onClick={() =>
                waiting?.aim === 'side' ? tapHero(h) : inspect(j)
              }
            >
              <strong>{laneTitle(b, j)}</strong>
              <span>{match(r)}</span>
              <b
                className={
                  p.left && b.hp[h] && p.hits[j]
                    ? r.stun
                      ? 'stun'
                      : 'hit'
                    : 'safe'
                }
              >
                {skirmish
                  ? laneThreat(j)
                  : !p.left
                    ? 'Canceled'
                    : !b.hp[h]
                      ? 'Miss'
                      : !r.hit
                        ? 'Safe'
                        : r.stun
                          ? r.hit + ' + stun'
                          : r.from != null
                            ? 'Sweep ' + r.hit
                            : 'Hits ' + r.hit}
              </b>
            </button>
          )
        })}
      </div>
      {!compared ? (
        <div className="action-label">
          {open ? heroes[active] + '’s actions' : count + ' to plan'}
        </div>
      ) : (
        <div
          className={
            'row compare ' +
            (showDamage ? 'damage' : waiting ? 'targeting' : 'support')
          }
          data-effect={compared.effect}
        >
          {order.map((h, j) => {
            const no = !reaches(b.parts, j, compared, c?.side)
            const receiving =
              c?.target === h ||
              compared.aim === 'all' ||
              (active === h && ['pair', 'self'].includes(compared.aim))
            const eligible =
              waiting?.aim === 'side'
                ? Math.abs(j - at) === 1 &&
                  reaches(b.parts, at, waiting, j - at)
                : ok.includes(h)
            return (
              <span
                key={j}
                className={
                  (showDamage && (b.locked[h] || no) ? 'dim ' : '') +
                  (active === h ? 'facing' : '')
                }
              >
                {waiting ? (
                  eligible ? (
                    waiting.aim === 'side' ? (
                      'Strike'
                    ) : (
                      heroes[h]
                    )
                  ) : (
                    '·'
                  )
                ) : showDamage ? (
                  <>
                    {b.locked[h] ? (
                      <Icon id="lock" />
                    ) : (
                      !no && <Icon id={compared.effect} />
                    )}
                    {no
                      ? '·'
                      : attack(b.parts, j, compared, p.boost[active], c?.side)}
                  </>
                ) : receiving && b.hp[h] && !p.errors[active] ? (
                  <>
                    <Icon id={compared.effect} />
                    {compared.power}
                  </>
                ) : (
                  '·'
                )}
              </span>
            )
          })}
        </div>
      )}
      <ActionStrip
        b={b}
        p={p}
        active={active}
        kit={kit}
        open={open}
        pickHero={(h) => {
          if (waiting) return tapHero(h)
          select(h)
          tell('')
          expand(true)
        }}
        pickFace={chooseFace}
      />
      <div className="row team" ref={team}>
        {order.map((h, j) => {
          const eligible =
            waiting &&
            (waiting.aim === 'side'
              ? Math.abs(j - at) === 1 && reaches(b.parts, at, waiting, j - at)
              : ok.includes(h))
          const lock = b.locked[h] ? 'Now' : p.locked[h] ? 'Next' : ''
          const v = phase === 1 || phase === 2 ? p.mended[h] : p.hp[h]
          const delta =
            phase === 1
              ? p.mended[h] - b.hp[h]
                ? '+' + (p.mended[h] - b.hp[h])
                : p.shield[h]
                  ? '◆ ' + p.shield[h]
                  : p.boost[h]
                    ? '↑ ' + p.boost[h]
                    : ''
              : phase === 2 && p.damage[h]
                ? String(p.damage[h])
                : phase === 3 && p.loss[h]
                  ? '−' + p.loss[h]
                  : ''
          return (
            <button
              key={h}
              aria-label={b.hp[h] ? heroes[h] : 'Empty ' + laneName(b, j)}
              aria-description={
                laneName(b, j) +
                ', ' +
                b.hp[h] +
                ' to ' +
                v +
                ' HP' +
                (lock ? ', locked ' + lock : '')
              }
              className={
                'hero ' +
                (eligible ? 'target ' : '') +
                (active === h ? 'focus ' : '') +
                (drag?.from === h ? 'lifting ' : '') +
                (drag?.over === h && drag.from !== h
                  ? b.locked[h]
                    ? 'blocked '
                    : 'dropping '
                  : '') +
                (!v ? 'fallen' : '')
              }
              data-effect={
                eligible || active === h ? compared?.effect : undefined
              }
              aria-pressed={active === h}
              {...bind(h, !!b.hp[h] && !waiting && !phase && !b.locked[h])}
            >
              {b.hp[h] ? (
                <>
                  <div
                    className="figure"
                    style={{
                      backgroundPositionX: h * 25 + '%',
                      transform:
                        drag?.from === h
                          ? `translate(${drag.dx}px, ${drag.dy - 12}px)`
                          : undefined,
                    }}
                  >
                    {!!delta && <em key={phase}>{delta}</em>}
                  </div>
                  <strong>{heroes[h]}</strong>
                  <div className="life">
                    <b>{v} HP</b>
                    {v !== b.hp[h] && (
                      <span className={v > b.hp[h] ? 'gain' : 'loss'}>
                        {v > b.hp[h] ? '+' : '−'}
                        {Math.abs(v - b.hp[h])}
                      </span>
                    )}
                  </div>
                  <div className={v > b.hp[h] ? 'meter healing' : 'meter'}>
                    <i
                      style={{
                        width: (Math.max(v, b.hp[h]) / hpMax[h]) * 100 + '%',
                      }}
                    />
                    <b
                      style={{
                        width: (Math.min(v, b.hp[h]) / hpMax[h]) * 100 + '%',
                      }}
                    />
                  </div>
                  <div className="effects">
                    {p.heals[h] > 0 && (
                      <span
                        data-effect="Heal"
                        aria-label={'Heal ' + p.heals[h]}
                      >
                        <Icon id="Heal" />
                        {p.heals[h]}
                      </span>
                    )}
                    {p.shield[h] > 0 && (
                      <span
                        data-effect="Shield"
                        aria-label={'Shield ' + p.shield[h]}
                      >
                        <Icon id="Shield" />
                        {p.shield[h]}
                      </span>
                    )}
                    {p.boost[h] > 0 && (
                      <span
                        data-effect="Boost"
                        aria-label={'Boost ' + p.boost[h]}
                      >
                        <Icon id="Boost" />
                        {p.boost[h]}
                      </span>
                    )}
                  </div>
                  <div className={'lock ' + lock}>
                    {!v ? (
                      'Falls'
                    ) : lock ? (
                      <>
                        <Icon id="lock" />
                        {lock}
                      </>
                    ) : null}
                  </div>
                </>
              ) : (
                <span>Empty</span>
              )}
            </button>
          )
        })}
      </div>
      <div className="hint" role="status">
        {drag
          ? drag.over == null || drag.over === drag.from
            ? skirmish
              ? 'Drop on another hero to swap'
              : 'Drop on a hero or empty place'
            : b.locked[drag.over]
              ? heroes[drag.over] + ' is locked here'
              : heroes[drag.from] +
                (skirmish ? ' faces ' : ' to ') +
                laneName(b, p.pos[drag.over]) +
                (b.hp[drag.over] ? ' · swap with ' + heroes[drag.over] : '')
          : phase
            ? hint()
            : note ||
              (!open && !waiting && invalid >= 0
                ? heroes[invalid] + ' · ' + p.errors[invalid]
                : hint())}
      </div>
      <footer>
        <button
          disabled={!old}
          onClick={() => apply(undo(b), 'Last change undone')}
        >
          <Icon id="undo" />
          Undo
        </button>
        <button
          disabled={!old}
          onClick={() => apply(reset(b), 'Opening plan restored')}
        >
          <Icon id="reset" />
          Reset
        </button>
        {waiting || open ? (
          <button key="cancel" className="go" onClick={() => clear()}>
            <Icon id="close" />
            Cancel
          </button>
        ) : (
          <button
            key="commit"
            className="go"
            disabled={!p.valid}
            onClick={commit}
          >
            {p.valid ? 'Commit' : invalid >= 0 ? 'Revise' : count + ' left'}{' '}
            <Icon id="arrow" />
          </button>
        )}
      </footer>
      {phase > 0 && (
        <button className="skip" onClick={skip} aria-label="Skip resolution" />
      )}
    </div>
  )
}
