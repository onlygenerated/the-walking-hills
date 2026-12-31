import { useState } from 'react'
import {
  heroes,
  hpMax,
  places,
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
  type Battle,
  type Choice,
  type Part,
} from './combat'
import { useFormationDrag } from './useFormationDrag'
import { Icon } from './Icon'

type Props = {
  b: Battle
  stage: number
  scene: string
  change: (b: Battle) => void
  commit: () => void
  menu: () => void
  phase?: number
  skip?: () => void
}
const rest = (n: number) => (n ? 'Rest ' + n : 'Always')
function match(p: Part) {
  return p.hidden
    ? 'Hidden'
    : p.weak
      ? p.weak + ' ×2'
      : p.resist
        ? p.resist + ' ×0'
        : 'All ×1'
}
function recipient(f: Face, c: Choice) {
  if (f.aim === 'side') return c.side === 1 ? ' →' : ' ←'
  if (f.aim === 'all') return 'everyone'
  if (f.aim === 'self') return 'self'
  if (c.target != null)
    return (f.aim === 'pair' ? '+ ' : 'to ') + heroes[c.target]
  return ''
}
export function Board({
  b,
  scene,
  stage,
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
  const lethal = p.hp.findIndex((v, i) => !v && b.hp[i])
  const held = p.locked.indexOf(true)
  function clear(msg = '') {
    setPending(null)
    tell(msg)
  }
  function apply(s: Battle, msg = '') {
    change(s)
    clear(msg)
  }
  function inspect(index: number) {
    const h = order[index],
      r = b.parts[index],
      name = heroes[h]
    const subject = r.from == null ? places[index] : places[r.from] + ' sweep'
    tell(
      !b.hp[h]
        ? 'Empty · incoming blows miss here.'
        : !p.left
          ? 'The giant falls first. All incoming hits cancel.'
          : !r.hit
            ? places[index] +
              (r.hidden
                ? ' is hidden. Support still works.'
                : ' is safe · ' + match(r) + ' · other hits ×1.')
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
  function act(slot: number, extra: Partial<Choice> = {}) {
    const f = kit[active][slot]
    const s = choose(b, active, { slot, ...extra })
    const q = preview(s)
    const result = isAttack(f) ? q.damage[active] + ' damage' : description(f)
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
        if (Math.abs(side) !== 1 || b.parts[p.pos[h]].hidden)
          return tell('Tap a visible neighbor to strike both.')
        return act(pending, { side })
      }
      if (!ok.includes(h)) return tell('Choose a highlighted hero.')
      return act(pending, { target: h })
    }
    if (!b.hp[h]) return tell('Empty · drag a hero here to move.')
    select(h)
    clear()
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
      d = q.total - p.total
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
      return tell('Hidden · swap places or use a support face.')
    if (['self', 'here', 'all'].includes(f.aim)) return act(n)
    if (f.aim === 'side') {
      if (![at - 1, at + 1].some((j) => b.parts[j] && !b.parts[j].hidden))
        return tell('No visible neighbor. Choose a different face.')
    } else if (!targets(f, active, b, at).length)
      return tell('No eligible ally. Try a different face.')
    setPending(n)
    tell('')
  }
  function hint() {
    if (phase)
      return [
        '',
        'Healing, shields and boosts',
        'Strikes · ' + p.total + ' damage',
        p.left ? 'Longbarrow strikes back' : 'Giant falls · all hits canceled',
      ][phase]
    if (waiting)
      return (
        waiting.name +
        ' · ' +
        (waiting.aim === 'side'
          ? 'tap the second place'
          : waiting.aim === 'near' || waiting.aim === 'pair'
            ? 'tap a neighboring hero'
            : waiting.aim === 'ally'
              ? 'tap an ally to boost'
              : 'tap a recipient')
      )
    if (b.locked[active])
      return heroes[active] + ' is locked now · choose a face'
    if (!p.left) return 'Giant falls first · all incoming hits canceled'
    if (lethal >= 0) return heroes[lethal] + ' will fall · heal, shield or move'
    if (count) return heroes[active] + ' · tap an action or drag a hero to move'
    if (held >= 0)
      return p.total + ' damage · ' + heroes[held] + ' locked next turn'
    return p.total + ' damage · everyone survives'
  }
  const old = b.history.at(-1)
  return (
    <div className={'board stage' + stage + ' step' + phase}>
      <header>
        <button className="square" aria-label="Menu" onClick={menu}>
          <Icon id="menu" />
        </button>
        <button
          className="heading"
          onClick={() =>
            tell(
              'Fight ' +
                (stage + 1) +
                ' of 3 · ' +
                b.posture +
                ' · turn ' +
                b.turn,
            )
          }
        >
          <strong>Longbarrow</strong>
          <small>
            {stage + 1} / 3 · {b.posture} · T{b.turn}
          </small>
        </button>
        <button
          className="giantHp"
          aria-label={`Longbarrow health, ${b.giant} of ${b.max} HP, ${p.left} after attacks`}
          onClick={() =>
            tell(
              b.giant +
                ' HP now · ' +
                p.total +
                ' damage · ' +
                p.left +
                ' left',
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
                    left: j * 20 + 10 + '%',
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
              <strong>{places[j]}</strong>
              <span>{match(r)}</span>
              <b
                className={
                  p.left && b.hp[h] && r.hit
                    ? r.stun
                      ? 'stun'
                      : 'hit'
                    : 'safe'
                }
              >
                {!p.left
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
        <div className="action-label">{heroes[active]}’s actions</div>
      ) : (
        <div
          className={
            'row compare ' +
            (showDamage ? 'damage' : waiting ? 'targeting' : 'support')
          }
          data-effect={compared.effect}
        >
          {order.map((h, j) => {
            const second = b.parts[j + (c?.side ?? 0)]
            const no =
              b.parts[j].hidden ||
              (compared.aim === 'side' && (!second || second.hidden))
            const receiving =
              c?.target === h ||
              compared.aim === 'all' ||
              (active === h && ['pair', 'self'].includes(compared.aim))
            const eligible =
              waiting?.aim === 'side'
                ? Math.abs(j - at) === 1 && !b.parts[j].hidden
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
                      ? '—'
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
      <div
        className="choices"
        role="group"
        aria-label={heroes[active] + ' actions'}
        inert={!!phase}
      >
        {kit[active].map((f, n) => {
          const cooldown = b.wait[active][n],
            off = cooldown > 0 || (isAttack(f) && b.parts[at].hidden)
          return (
            <button
              key={n}
              data-effect={f.effect}
              aria-pressed={pending === n || (!waiting && c?.slot === n)}
              aria-label={f.name}
              aria-description={
                description(f) +
                ' · ' +
                (cooldown ? 'Back in ' + cooldown : rest(f.rest))
              }
              aria-disabled={off}
              onClick={() => chooseFace(f, n)}
            >
              <strong>
                {!waiting && c?.slot === n && <Icon id="check" />}
                {f.name}
                {f.rest > 0 && (
                  <small>
                    <Icon id="rest" />
                    {cooldown || f.rest}
                  </small>
                )}
              </strong>
              <span>
                <Icon id={f.effect} />
                {cooldown ? (
                  'Back T' + (b.turn + cooldown)
                ) : off ? (
                  'Hidden'
                ) : f.guard ? (
                  <>
                    {f.effect} {f.power} + <Icon id="Shield" /> {f.guard}
                  </>
                ) : (
                  description(f)
                )}
              </span>
            </button>
          )
        })}
      </div>
      <div className="row moves">
        {order.map((h) => {
          const f = p.faces[h],
            choice = b.plan.choices[h]
          return (
            <button
              key={h}
              data-hero={h}
              data-effect={f?.effect}
              className={
                (choice && p.errors[h] ? 'bad ' : '') +
                (active === h ? 'focus' : '')
              }
              onClick={() => {
                if (waiting) return tapHero(h)
                if (!b.hp[h]) return tapHero(h)
                select(h)
                setPending(null)
                tell(
                  p.errors[h] && choice
                    ? p.errors[h]
                    : f && choice
                      ? f.name +
                        ' · ' +
                        description(f) +
                        ' ' +
                        recipient(f, choice) +
                        ' · ' +
                        rest(f.rest)
                      : '',
                )
              }}
            >
              {!b.hp[h] ? (
                '—'
              ) : f && choice ? (
                <>
                  <span>
                    {!isAttack(f) && <Icon id={f.effect} />}
                    {f.effect} {f.power}
                    {f.aim === 'side' ? recipient(f, choice) : ''}
                  </span>
                  <b>
                    {p.errors[h] ? (
                      'Revise'
                    ) : isAttack(f) ? (
                      <>
                        <Icon id={f.effect} />
                        {p.damage[h]} dmg
                      </>
                    ) : (
                      recipient(f, choice)
                    )}
                  </b>
                </>
              ) : (
                <span className="add">+ Pick</span>
              )}
            </button>
          )
        })}
      </div>
      <div className="row team" ref={team}>
        {order.map((h, j) => {
          const eligible =
            waiting &&
            (waiting.aim === 'side'
              ? Math.abs(j - at) === 1 && !b.parts[j].hidden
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
              aria-label={b.hp[h] ? heroes[h] : 'Empty ' + places[j]}
              aria-description={
                places[j] +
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
                    {b.hp[h]}/{hpMax[h]}
                    <Icon id="arrow" />
                    <b>{v}</b>
                  </div>
                  <div className="meter">
                    <i style={{ width: (b.hp[h] / hpMax[h]) * 100 + '%' }} />
                    <b style={{ width: (v / hpMax[h]) * 100 + '%' }} />
                  </div>
                  <div className={'lock ' + lock}>
                    {!v ? (
                      'Falls'
                    ) : lock ? (
                      <>
                        <Icon id="lock" />
                        {lock}
                      </>
                    ) : p.shield[h] ? (
                      <>
                        <Icon id="Shield" />
                        {p.shield[h]}
                      </>
                    ) : p.mended[h] > b.hp[h] ? (
                      '+' + (p.mended[h] - b.hp[h]) + ' heal'
                    ) : p.boost[h] ? (
                      '+' + p.boost[h] + ' hit'
                    ) : (
                      ''
                    )}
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
            ? 'Drop on a hero or empty place'
            : b.locked[drag.over]
              ? heroes[drag.over] + ' is locked here'
              : heroes[drag.from] +
                ' to ' +
                places[p.pos[drag.over]] +
                (b.hp[drag.over] ? ' · swap with ' + heroes[drag.over] : '')
          : phase
            ? hint()
            : note ||
              (!waiting && invalid >= 0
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
        {waiting ? (
          <button className="go" onClick={() => clear()}>
            <Icon id="close" />
            Cancel
          </button>
        ) : (
          <button className="go" disabled={!p.valid} onClick={commit}>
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
