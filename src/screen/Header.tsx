import type { Battle, Forecast } from '../combat'
import { Icon } from '../Icon'

type Props = {
  b: Battle
  p: Forecast
  stage: number
  title: string
  dealt: number
  menu: () => void
  tell: (note: string) => void
}
export function Header({ b, p, stage, title, dealt, menu, tell }: Props) {
  const skirmish = !!b.foes
  const alive = b.foes?.filter((f) => f.hp).length ?? 1
  const foes = alive + (alive === 1 ? ' creature' : ' creatures')
  return (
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
  )
}
