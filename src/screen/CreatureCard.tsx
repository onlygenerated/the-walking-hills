import { kinds, type Foe } from '../foes'
import { stanceName, weakText } from './words'
import { Mark } from './Nerve'

export function CreatureCard({ foe, waiting }: { foe: Foe; waiting: boolean }) {
  const kind = kinds[foe.kind]
  return (
    <span className="creatureCard">
      <span>
        <small>{waiting ? 'Waiting' : stanceName(foe)}</small>
        {kind.name}
      </span>
      <span>
        <small>{foe.tough ? 'Rest 0.5x' : 'Weakness'}</small>
        <b>
          <Mark name="weapon" />
          {foe.tough ? foe.tough + ' 1x' : weakText(foe)}
        </b>
      </span>
      <span>
        <small>Hit</small>
        <b>
          <Mark name="hit" />
          {foe.hit}
        </b>
      </span>
      {!!foe.burst && (
        <span>
          <small>Burst</small>
          <b>
            <Mark name="burst" />
            {foe.burst}
          </b>
        </span>
      )}
      {!!kind.nerve && (
        <span>
          <small>Nerve</small>
          <b>
            <Mark name="nerve" />
            {kind.nerve}
          </b>
        </span>
      )}
    </span>
  )
}
