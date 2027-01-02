import { stances } from './foes'
import { useState, type CSSProperties } from 'react'
import { heroes, isAttack, kitFor, type Face } from './faces'
import {
  preview,
  targets,
  swap,
  choose,
  undo,
  reset,
  reaches,
  sides,
  type Battle,
  type Choice,
} from './combat'
import { useFormationDrag } from './useFormationDrag'
import { ActionStrip } from './ActionStrip'
import { Icon } from './Icon'
import { Header } from './screen/Header'
import { GiantView } from './screen/GiantView'
import { Creatures } from './screen/Creatures'
import { CreatureCard } from './screen/CreatureCard'
import { LaneRow } from './screen/LaneRow'
import { CompareRow } from './screen/CompareRow'
import { HeroRow } from './screen/HeroRow'
import {
  say,
  chosen,
  dragHint,
  heroHealth,
  laneNote,
  lockedHere,
  moved,
  noSide,
  pickSide,
  placeNote,
  planHint,
  resting,
} from './screen/messages'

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
// Holds the plan being made and what each tap does to it. The parts of the
// screen are in src/screen and the words are in src/screen/messages.ts.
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
  const [note, tell] = useState<string | number>('')
  const p = preview(b),
    order = b.plan.order,
    kit = kitFor(b.taken)
  const at = p.pos[active]
  const face = p.faces[active]
  const waiting = pending !== null ? kit[active][pending] : null
  const ok = waiting ? targets(waiting, active, b, at) : []
  const compared = waiting ?? face
  const showDamage = !waiting && isAttack(face)
  const invalid = p.errors.findIndex((x, i) => x && b.plan.choices[i])
  const count = heroes.filter((_, i) => b.hp[i] && !b.plan.choices[i]).length
  const skirmish = !!b.foes
  // Overkill on one creature never carries to another, so show real damage.
  const dealt = skirmish ? p.dealt : p.total
  // Whether the action waiting for a target can take the hero in this lane.
  const eligible = (lane: number) =>
    waiting?.aim === 'side'
      ? Math.abs(lane - at) === 1 && reaches(b.parts, at, waiting, lane - at)
      : ok.includes(order[lane])
  function clear(msg = '') {
    expand(false)
    setPending(null)
    tell(msg)
  }
  function apply(s: Battle, msg = '') {
    change(s)
    clear(msg)
  }
  function inspect(lane: number) {
    expand(false)
    tell(skirmish ? laneNote(b, lane) : placeNote(b, p, lane))
  }
  function act(slot: number, extra: Partial<Choice> = {}) {
    const s = choose(b, active, { slot, ...extra })
    apply(s, chosen(active, kit[active][slot], preview(s)))
  }
  function tapHero(h: number) {
    if (waiting && pending !== null) {
      if (waiting.aim === 'side') {
        const side = p.pos[h] - at
        if (!reaches(b.parts, at, waiting, side) || Math.abs(side) !== 1)
          return tell(pickSide(skirmish))
        return act(pending, { side })
      }
      if (!ok.includes(h)) return tell(say.pickHero)
      return act(pending, { target: h })
    }
    if (!b.hp[h]) return tell(say.emptyPlace)
    select(h)
    clear(b.locked[h] ? '' : heroHealth(b, p, h))
  }
  const { team, drag, bind } = useFormationDrag(tapHero, moveHero)
  function moveHero(from: number, h: number) {
    if (waiting || !b.hp[from] || phase) return
    if (b.locked[from] || b.locked[h])
      return tell(lockedHere(b.locked[from] ? from : h))
    select(from)
    const s = swap(b, from, h),
      q = preview(s),
      d = skirmish ? q.dealt - p.dealt : q.total - p.total
    apply(s, moved(from, d, q))
  }
  function chooseFace(f: Face, n: number) {
    setPending(null)
    if (b.wait[active][n]) return tell(resting(f, b.turn + b.wait[active][n]))
    if (isAttack(f) && b.parts[at].hidden) return tell(say.hidden)
    if (f.aim === 'here' && b.parts[at].empty) return tell(say.emptyLane)
    if (['self', 'here', 'all'].includes(f.aim)) return act(n)
    if (f.aim === 'side') {
      if (!sides(b.parts, at, f).length) return tell(noSide(skirmish))
    } else if (!targets(f, active, b, at).length) return tell(say.noAlly)
    expand(false)
    setPending(n)
    tell('')
  }
  const hint = () => planHint({ b, p, phase, active, open, waiting, dealt })
  const old = b.history.at(-1)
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
      <Header
        b={b}
        p={p}
        stage={stage}
        title={title}
        dealt={dealt}
        menu={menu}
        tell={tell}
      />
      {skirmish ? (
        <Creatures b={b} p={p} phase={phase} active={active} tell={tell} />
      ) : (
        <GiantView b={b} p={p} phase={phase} scene={scene} tell={tell} />
      )}
      <LaneRow
        b={b}
        p={p}
        active={active}
        tap={(lane) =>
          waiting?.aim === 'side' ? tapHero(order[lane]) : inspect(lane)
        }
      />
      {!compared ? (
        <div className="action-label">
          {open ? heroes[active] + '’s actions' : count + ' to plan'}
        </div>
      ) : (
        <CompareRow
          b={b}
          p={p}
          active={active}
          compared={compared}
          waiting={waiting}
          showDamage={showDamage}
          eligible={eligible}
        />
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
      <HeroRow
        b={b}
        p={p}
        phase={phase}
        active={active}
        compared={compared}
        waiting={waiting}
        eligible={eligible}
        team={team}
        drag={drag}
        bind={bind}
      />
      <div className="hint" role="status">
        {drag ? (
          dragHint(b, p, drag.from, drag.over)
        ) : phase ? (
          hint()
        ) : typeof note === 'number' && b.foes?.[note] ? (
          <CreatureCard b={b} p={p} id={note} />
        ) : (
          note ||
          (!open && !waiting && invalid >= 0
            ? heroes[invalid] + ' · ' + p.errors[invalid]
            : b.turn === 1 &&
                b.foes?.some((f) => f.kind === 'boar') &&
                !open &&
                !waiting &&
                !b.history.length
              ? `Block all ${stances.charge.hit} charge damage to daze the boar`
              : b.turn === 1 &&
                  b.foes?.some((f) => f.kind === 'vine') &&
                  !open &&
                  !waiting &&
                  !b.history.length
                ? say.vineIntro
                : b.turn === 1 &&
                    b.foes?.some((f) => f.kind === 'orchid') &&
                    !open &&
                    !waiting &&
                    !b.history.length
                  ? say.floorIntro
                  : hint())
        )}
      </div>
      <footer>
        <button disabled={!old} onClick={() => apply(undo(b), say.undone)}>
          <Icon id="undo" />
          Undo
        </button>
        <button disabled={!old} onClick={() => apply(reset(b), say.reset)}>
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
