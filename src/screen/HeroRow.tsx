import { heroes, type Face } from '../faces'
import type { Battle, Forecast } from '../combat'
import type { useFormationDrag } from '../useFormationDrag'
import { canMove, maxOf } from '../gear'
import { Icon } from '../Icon'
import { laneName } from './words'
import { Bind } from './Bind'

type Props = Pick<
  ReturnType<typeof useFormationDrag>,
  'team' | 'drag' | 'bind'
> & {
  b: Battle
  p: Forecast
  phase: number
  active: number
  compared: Face | undefined
  waiting: Face | null
  eligible: (lane: number) => boolean
}
// The party, with each hero's forecast health, effects and lock.
export function HeroRow({
  b,
  p,
  phase,
  active,
  compared,
  waiting,
  eligible,
  team,
  drag,
  bind,
}: Props) {
  const order = b.plan.order
  return (
    <div className="row team" ref={team}>
      {order.map((h, j) => {
        const target = !!waiting && eligible(j)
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
              (lock ? ', locked ' + lock : '') +
              (b.gear?.bound[h] ? ', cannot act' : '') +
              (p.bound[h] ? ', cannot act next round' : '')
            }
            className={
              'hero ' +
              (target ? 'target ' : '') +
              (active === h ? 'focus ' : '') +
              (drag?.from === h ? 'lifting ' : '') +
              (drag?.over === h && drag.from !== h
                ? !canMove(b, h)
                  ? 'blocked '
                  : 'dropping '
                : '') +
              (!v ? 'fallen' : '')
            }
            data-effect={
              target || active === h ? compared?.effect : undefined
            }
            aria-pressed={active === h}
            {...bind(h, !!b.hp[h] && !waiting && !phase && canMove(b, h))}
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
                  {!!lock && (
                    <Bind vine={!!b.foes} soft={lock === 'Next'} />
                  )}
                  {(!!b.gear?.bound[h] || p.bound[h]) && (
                    <Bind vine={false} soft={!b.gear?.bound[h]} />
                  )}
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
                      width: (Math.max(v, b.hp[h]) / maxOf(b, h)) * 100 + '%',
                    }}
                  />
                  <b
                    style={{
                      width: (Math.min(v, b.hp[h]) / maxOf(b, h)) * 100 + '%',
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
  )
}
