// Build a fight, and set which fights a run has or try one alone.
import { useState } from 'react'
import { kinds } from '../creatures.ts'
import { giantForce, stops, type Stop } from '../trip.ts'
import {
  fightError,
  fightNotes,
  maxFoes,
  memberOf,
  mine,
  models,
  readFight,
  usualHealth,
  type LabFight,
} from './creatures.ts'
import { Check, Num, Pick } from './Num.tsx'
import {
  fightName,
  healthTimes,
  hitTimes,
  maxFights,
  usualLayout,
  type Setup,
} from './setup.ts'
import type { Library } from './store.ts'
import { useKept } from './useKept.ts'

const blank = (): LabFight => ({ name: '', foes: [{ who: 'beetle', hp: 16 }] })

export function FightsTab({
  lib,
  change,
  wrong,
}: {
  lib: Library
  change: (l: Library) => void
  wrong: string
}) {
  const [f, edit] = useKept<LabFight>('fight', blank)
  const [from, source] = useKept('fight.from', () => '')
  const [said, say] = useState('')
  const { draft } = lib
  const set = (s: Partial<Setup>) => change({ ...lib, draft: { ...draft, ...s } })
  const who: [string, string][] = [
    ...models.map((k): [string, string] => [k, kinds[k].name]),
    ...lib.creatures.map((c): [string, string] => [mine(c.name), c.name]),
  ]
  const health = (x: string) =>
    lib.creatures.find((c) => mine(c.name) === x)?.hp ?? usualHealth[x as 'beetle'] ?? 16
  const wide = (x: LabFight['foes'][number]) => {
    const m = memberOf(x, lib.creatures)
    return (m?.made ?? (m && kinds[m.kind]))?.wide ?? 1
  }
  // Who starts in front: the first ones that fit three lanes.
  let room = 3
  const front = f.foes.map((x) => {
    const fits = wide(x) <= room
    if (fits) room -= wide(x)
    return fits
  })
  const member = (i: number, x: Partial<LabFight['foes'][number]>) =>
    edit({ ...f, foes: f.foes.map((y, n) => (n === i ? { ...y, ...x } : y)) })
  const swap = <T,>(row: T[], i: number, j: number) =>
    row.map((x, n) => (n === i ? row[j] : n === j ? row[i] : x))
  const save = () => {
    const name = f.name.trim()
    const error =
      fightError(f, lib.creatures) ||
      (stops.some((s) => fightName(s).toLowerCase() === name.toLowerCase())
        ? name + ' is a built-in fight. Use another name.'
        : name !== from && lib.fights.some((x) => x.name === name)
          ? 'A saved fight is already called ' + name + '.'
          : '')
    if (error) return say(error)
    const made = readFight(f)!
    const now = <T extends { fight: string }>(x: T): T =>
      from && x.fight === mine(from) ? { ...x, fight: mine(name) } : x
    change({
      ...lib,
      fights: from ? lib.fights.map((x) => (x.name === from ? made : x)) : [...lib.fights, made],
      draft: { ...draft, layout: draft.layout.map(now), alone: now(draft.alone) },
    })
    source(name)
    say(name + ' is saved. Add it to the run below, or try it alone.')
  }
  const remove = () => {
    change({
      ...lib,
      fights: lib.fights.filter((x) => x.name !== from),
      draft: {
        ...draft,
        layout: draft.layout.filter((x) => x.fight !== mine(from)),
        alone:
          draft.alone.fight === mine(from) ? { ...draft.alone, fight: 'edge' } : draft.alone,
      },
    })
    edit(blank())
    source('')
    say('Deleted.')
  }
  // The giant can only end a run, so it is only offered for the last fight.
  const fights = (giant: boolean): [string, string][] => [
    ...stops
      .filter((s: Stop) => giant || s !== 'giant')
      .map((s): [string, string] => [s, fightName(s)]),
    ...lib.fights.map((x): [string, string] => [mine(x.name), x.name]),
  ]
  const { layout, alone } = draft
  const hasGiant = layout.at(-1)?.fight === 'giant'
  const order = (row: Setup['layout']) => set({ layout: row })
  return (
    <>
      <h2>Build a fight</h2>
      <Pick
        label="Start from"
        value=""
        from={[
          ['', 'Choose'],
          ['blank:', 'A new fight'],
          ...lib.fights.map((x): [string, string] => ['saved:' + x.name, 'Edit saved: ' + x.name]),
        ]}
        set={(x) => {
          const saved = lib.fights.find((y) => 'saved:' + y.name === x)
          edit(saved ? structuredClone(saved) : blank())
          source(saved?.name ?? '')
          say('')
        }}
      />
      <label>
        Fight name
        <input value={f.name} maxLength={24} onChange={(e) => edit({ ...f, name: e.target.value })} />
      </label>
      {f.foes.map((x, i) => (
        <fieldset key={i}>
          <legend>
            {i + 1}. {front[i] ? 'In front' : 'Waiting'}
          </legend>
          <Pick
            label="Creature"
            name={'Creature ' + (i + 1)}
            value={x.who}
            from={who.some(([w]) => w === x.who) ? who : [[x.who, 'Choose'], ...who]}
            set={(w) => member(i, { who: w, hp: health(w) })}
          />
          <Num
            label="Health"
            name={'Creature ' + (i + 1) + ' health'}
            value={x.hp}
            low={1}
            high={999}
            set={(hp) => member(i, { hp })}
          />
          <div className="buttons">
            {i > 0 && (
              <button onClick={() => edit({ ...f, foes: swap(f.foes, i, i - 1) })}>Earlier</button>
            )}
            {f.foes.length > 1 && (
              <button onClick={() => edit({ ...f, foes: f.foes.filter((_, n) => n !== i) })}>
                Remove
              </button>
            )}
          </div>
        </fieldset>
      ))}
      {fightNotes(f, lib.creatures).map((x) => (
        <p key={x} className="changed">
          {x}
        </p>
      ))}
      <div className="buttons">
        {f.foes.length < maxFoes && (
          <button onClick={() => edit({ ...f, foes: [...f.foes, { who: 'beetle', hp: 16 }] })}>
            Add a creature
          </button>
        )}
        <button className="main" onClick={save}>
          Save fight
        </button>
        {from && <button onClick={remove}>Delete {from}</button>}
      </div>
      <p role="status">{said}</p>

      <h2>What to simulate</h2>
      <Check
        label="One fight alone, which is quicker"
        on={alone.on}
        set={(on) => set({ alone: { ...alone, on } })}
      />
      {alone.on ? (
        <>
          <Pick
            label="Fight"
            name="Fight to try alone"
            value={alone.fight}
            from={fights(true)}
            set={(fight) => set({ alone: { ...alone, fight } })}
          />
          <Num
            label="Creature health multiplier"
            value={alone.times}
            low={0.1}
            high={20}
            whole={false}
            set={(n) => set({ alone: { ...alone, times: healthTimes(n) } })}
          />
          <Num
            label="Random items to start with"
            value={alone.items}
            high={30}
            set={(items) => set({ alone: { ...alone, items } })}
          />
          <p>Each run draws its own items, so the report can compare them.</p>
        </>
      ) : (
        <>
          <p>
            The number beside each fight multiplies the health of its creatures.
            It stays in place when you move a fight.
          </p>
          {layout.map((x, i) => (
            <fieldset key={i}>
              <legend>Fight {i + 1}</legend>
              <Pick
                label="Fight"
                name={'Run fight ' + (i + 1)}
                value={x.fight}
                from={fights(i === layout.length - 1)}
                set={(fight) => order(layout.map((y, n) => (n === i ? { ...y, fight } : y)))}
              />
              <Num
                label="Health multiplier"
                name={'Run fight ' + (i + 1) + ' health'}
                value={x.times}
                low={0.1}
                high={20}
                whole={false}
                set={(n) =>
                  order(layout.map((y, m) => (m === i ? { ...y, times: healthTimes(n) } : y)))
                }
              />
              <div className="buttons">
                {i > 0 && x.fight !== 'giant' && (
                  <button
                    onClick={() => {
                      const names = swap(layout.map((y) => y.fight), i, i - 1)
                      order(layout.map((y, n) => ({ ...y, fight: names[n] })))
                    }}
                  >
                    Earlier
                  </button>
                )}
                {layout.length > 1 && (
                  <button onClick={() => order(layout.filter((_, n) => n !== i))}>Remove</button>
                )}
              </div>
            </fieldset>
          ))}
          <div className="buttons">
            {layout.length < maxFights && (
              <button
                onClick={() => {
                  const at = hasGiant ? layout.length - 1 : layout.length
                  const times = layout[at - 1]?.times ?? 1
                  order([...layout.slice(0, at), { fight: 'edge', times }, ...layout.slice(at)])
                }}
              >
                Add a fight
              </button>
            )}
            <button onClick={() => set({ layout: usualLayout(), giantHits: giantForce })}>
              Back to the usual run
            </button>
          </div>
        </>
      )}
      {(alone.on ? alone.fight === 'giant' : hasGiant) && (
        <Num
          label="Giant hit multiplier"
          value={draft.giantHits}
          high={20}
          whole={false}
          set={(n) => set({ giantHits: hitTimes(n) })}
        />
      )}
      <Check
        label="Leave each trait off in half the runs, to compare"
        on={draft.mix}
        set={(mix) => set({ mix })}
      />
      <p className="error">{wrong}</p>
    </>
  )
}
