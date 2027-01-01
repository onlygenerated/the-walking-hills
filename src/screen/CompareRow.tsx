import { heroes, type Face } from '../faces'
import { attack, reaches, type Battle, type Forecast } from '../combat'
import { Icon } from '../Icon'

type Props = {
  b: Battle
  p: Forecast
  active: number
  // The action shown, and the same action while it still needs a target.
  compared: Face
  waiting: Face | null
  showDamage: boolean
  eligible: (lane: number) => boolean
}
// What the selected hero's action does in each lane.
export function CompareRow({
  b,
  p,
  active,
  compared,
  waiting,
  showDamage,
  eligible,
}: Props) {
  const order = b.plan.order,
    c = b.plan.choices[active]
  return (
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
        return (
          <span
            key={j}
            className={
              (showDamage && (b.locked[h] || no) ? 'dim ' : '') +
              (active === h ? 'facing' : '')
            }
          >
            {waiting ? (
              eligible(j) ? (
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
  )
}
