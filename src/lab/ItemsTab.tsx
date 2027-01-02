// Switch items on and off and change their numbers.
import { inCategory, itemText, tuned, type Amount, type Category, type ItemId } from '../items.ts'
import { usualCarry } from '../trip.ts'
import { carryKeys, carryNames, carryTop, defaultOf, lowest, readCarry, setNumber, type Setup, type Side } from './setup.ts'

const amountNames: Record<Amount, string> = {
  power: 'added damage',
  times: 'damage multiplier',
  after: 'added to later strikes',
  splash: 'share of spare damage',
  beside: 'share to the extra lane',
  scare: 'scare multiplier',
  drain: 'share healed',
  mend: 'health healed',
  restOnWeak: 'rest after a weak spot',
  store: 'share of shield kept as damage',
  shield: 'shield',
  boost: 'added boost',
  carry: 'share of shield kept',
  rest: 'extra rest',
  cost: 'health lost',
  lane: 'damage to the lane',
  reflect: 'share dealt back',
  takes: 'share of damage taken',
  bleed: 'health lost a round',
  hitLess: 'taken off each hit',
  hitTimes: 'share of its hit kept',
  shields: 'share of shields kept',
  bind: 'rounds held',
  foesHeal: 'creature healing',
  repeat: 'times it happens',
  pearl: 'boost multiplier',
  weaker: 'damage taken off',
  grow: 'added each use',
  moved: 'added after moving',
  claw: 'weak spot multiplier',
  hurt: 'added at half health',
  hp: 'maximum health',
  neighbors: 'shield to neighbors',
  stayed: 'added when staying',
  first: 'first strike multiplier',
  asleep: 'asleep 1 time in',
  nerve: 'nerve taken off',
  loot: 'extra resources',
  hpTimes: 'maximum health multiplier',
  hpFight: 'maximum health lost a fight',
  perBoss: 'added damage a boss',
  fallen: 'damage multiplier after a fall',
  heals: 'share of healing that works',
  limit: 'uses a fight',
}
const categories: [Category, string][] = [
  ['resource', 'Resources'],
  ['piece', 'Boss pieces'],
  ['artifact', 'Artifacts'],
]

function NumberBox({
  label,
  value,
  usual,
  min,
  max = 99,
  set,
}: {
  label: string
  value: number
  usual: number
  min: number
  max?: number
  set: (n: number) => void
}) {
  const changed = value !== usual
  return (
    <label className={'num' + (changed ? ' changed' : '')}>
      <span>
        {label}
        {changed && <small> default {usual}</small>}
      </span>
      <input
        key={value}
        type="number"
        inputMode="decimal"
        step="any"
        min={min}
        max={max}
        defaultValue={value}
        onBlur={(e) => {
          const n = e.target.valueAsNumber
          if (Number.isFinite(n)) set(n)
          e.target.value = String(value)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )
}

export function ItemsTab({
  setup,
  change,
}: {
  setup: Setup
  change: (s: Partial<Setup>) => void
}) {
  const table = tuned(setup.tuning)
  const toggle = (ids: ItemId[], on: boolean) =>
    change({
      off: [
        ...setup.off.filter((id) => !ids.includes(id)),
        ...(on ? [] : ids),
      ],
    })
  const number = (id: ItemId, side: Side, k: Amount | undefined, n: number) =>
    change({ tuning: setNumber(setup.tuning, id, side, k, n) })
  return (
    <>
      <p>
        {Object.keys(setup.tuning).length} items with changed numbers,{' '}
        {setup.off.length} switched off.
      </p>
      <div className="buttons">
        <button onClick={() => change({ tuning: {}, carry: { ...usualCarry } })}>Default numbers</button>
        <button onClick={() => change({ off: [] })}>All items on</button>
      </div>
      <details>
        <summary>Loot and slots</summary>
        <p>A chance is 0 to 1. A boss always drops its first resource.</p>
        {carryKeys.map((k) => (
          <NumberBox
            key={k}
            label={carryNames[k]}
            value={Math.round(setup.carry[k] * 100) / 100}
            usual={Math.round(usualCarry[k] * 100) / 100}
            min={k === 'stack' ? 1 : 0}
            max={carryTop[k]}
            set={(n) => change({ carry: readCarry({ ...setup.carry, [k]: n }) })}
          />
        ))}
      </details>
      {categories.map(([category, title]) => {
        const ids = inCategory(category)
        const on = ids.filter((id) => !setup.off.includes(id)).length
        const edited = ids.filter((id) => setup.tuning[id]).length
        return (
          <details key={category}>
            <summary>
              {title}: {on} of {ids.length} on
              {!!edited && <b className="mark"> · {edited} changed</b>}
            </summary>
            <div className="buttons">
              <button onClick={() => toggle(ids, true)}>All {title.toLowerCase()} on</button>
              <button onClick={() => toggle(ids, false)}>All off</button>
            </div>
            {ids.map((id) => {
              const item = table[id],
                off = setup.off.includes(id)
              const rows = (['good', 'bad'] as const).flatMap((side) =>
                (Object.keys(item[side]) as Amount[]).map((k) => ({ side, k })),
              )
              return (
                <div key={id} className={'item' + (off ? ' off' : '')} data-item={id}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!off}
                      onChange={(e) => toggle([id], e.target.checked)}
                    />
                    <b>{item.name}</b>
                    {item.temper !== 'good' && <small> {item.temper}</small>}
                  </label>
                  <p>{itemText(item)}</p>
                  {rows.map(({ side, k }) => (
                    <NumberBox
                      key={side + k}
                      label={amountNames[k] + (side === 'bad' ? ' (downside)' : '')}
                      value={item[side][k]!}
                      usual={defaultOf(id, side, k)}
                      min={lowest(k)}
                      set={(n) => number(id, side, k, n)}
                    />
                  ))}
                  {item.recharge !== undefined && (
                    <NumberBox
                      label="rounds to recharge"
                      value={item.recharge}
                      usual={defaultOf(id, 'recharge')}
                      min={0}
                      set={(n) => number(id, 'recharge', undefined, n)}
                    />
                  )}
                  {(!!rows.length || item.recharge !== undefined) && (
                    <button
                      disabled={!setup.tuning[id]}
                      onClick={() => {
                        const { [id]: _, ...rest } = setup.tuning
                        change({ tuning: rest })
                      }}
                    >
                      Default {item.name}
                    </button>
                  )}
                </div>
              )
            })}
          </details>
        )
      })}
    </>
  )
}
