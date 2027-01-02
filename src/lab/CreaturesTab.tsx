// The monster lab: a creature, its stances and its traits, saved in this browser.
import { useState } from 'react'
import { kinds, type Creature, type Kind, type Reach, type Stance } from '../creatures.ts'
import { plainParts } from '../foes.ts'
import { weapons } from '../faces.ts'
import { traitIds, traits, traitText, type TraitId } from '../traits.ts'
import {
  blankCreature,
  blankStance,
  copyOf,
  creatureError,
  creatureNotes,
  creatureStrength,
  followNames,
  freeStanceId,
  maxStances,
  mine,
  models,
  reachNames,
  readCreature,
  shared,
  traitNumber,
} from './creatures.ts'
import { Check, Num, Pick } from './Num.tsx'
import type { Library } from './store.ts'
import { useKept } from './useKept.ts'

const groups = { attack: 'Attacks', guard: 'Protection', weakness: 'Weaknesses' }
const without = <T extends object>(x: T, k: keyof T) => {
  const { [k]: _, ...rest } = x
  return rest as T
}

// A wide creature's own part names, or the plain ones.
const partsShown = (c: Creature) =>
  c.parts?.length === c.wide ? c.parts! : plainParts(c.wide ?? 1)

export function CreaturesTab({
  lib,
  change,
}: {
  lib: Library
  change: (l: Library) => void
}) {
  const [c, edit] = useKept<Creature>('creature', blankCreature)
  // The saved creature being edited, by name.
  const [from, source] = useKept('creature.from', () => '')
  const [said, say] = useState('')
  const start = (next: Creature, saved = '') => {
    edit(structuredClone(next))
    source(saved)
    say('')
  }
  const set = (x: Partial<Creature>) => edit((c) => ({ ...c, ...x }))
  const stance = (id: string, s: Partial<Stance>) =>
    edit((c) => ({ ...c, stances: { ...c.stances, [id]: { ...c.stances[id], ...s } } }))
  const drop = (id: string) =>
    edit((c) => ({
      ...c,
      stances: Object.fromEntries(
        Object.entries(c.stances)
          .filter(([x]) => x !== id)
          .map(([x, s]) => [x, s.then?.to === id ? without(s, 'then') : s]),
      ),
    }))
  const toggle = (id: TraitId, on: boolean) =>
    edit((c) => ({
      ...c,
      traits: on
        ? { ...c.traits, [id]: { ...traits[id].n } }
        : without(c.traits ?? {}, id),
    }))
  const save = () => {
    const name = c.name.trim()
    const wrong =
      creatureError(c) ||
      (name !== from && lib.creatures.some((x) => x.name === name)
        ? 'A saved creature is already called ' + name + '.'
        : '')
    if (wrong) return say(wrong)
    const made = readCreature(c)!
    const now = (who: string) => (from && who === mine(from) ? mine(name) : who)
    change({
      ...lib,
      creatures: from
        ? lib.creatures.map((x) => (x.name === from ? made : x))
        : [...lib.creatures, made],
      fights: lib.fights.map((f) => ({
        ...f,
        foes: f.foes.map((x) => ({ ...x, who: now(x.who) })),
      })),
    })
    source(name)
    say(name + ' is saved. Put it in a fight on the Fights tab.')
  }
  const remove = () => {
    const used = lib.fights.filter((f) => f.foes.some((x) => x.who === mine(from)))
    if (used.length)
      return say('First take it out of ' + used.map((f) => f.name).join(', ') + '.')
    change({ ...lib, creatures: lib.creatures.filter((x) => x.name !== from) })
    start(blankCreature())
  }
  const ids = Object.keys(c.stances)
  const names: [string, string][] = [
    ...ids.map((id): [string, string] => [id, c.stances[id].name]),
    ...Object.entries(shared).filter(([id]) => !c.stances[id]),
  ]
  const notes = creatureNotes(c)
  const weapon = [['', 'nothing'], ...weapons.map((w) => [w, w])] as [string, string][]
  return (
    <>
      <Pick
        label="Start from"
        value=""
        from={[
          ['', 'Choose'],
          ['blank:', 'A blank creature'],
          ...models.map((k): [string, string] => ['copy:' + k, 'A copy of ' + kinds[k].name]),
          ...lib.creatures.map((x): [string, string] => ['saved:' + x.name, 'Edit saved: ' + x.name]),
        ]}
        set={(x) => {
          const at = x.indexOf(':'),
            kind = x.slice(0, at),
            name = x.slice(at + 1)
          if (kind === 'blank') start(blankCreature())
          else if (kind === 'copy') start({ ...copyOf(name as Kind), name: '' })
          else if (kind === 'saved') start(lib.creatures.find((y) => y.name === name)!, name)
        }}
      />
      <label>
        Name
        <input value={c.name} maxLength={20} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <Num label="Health" value={c.hp} low={1} high={999} set={(hp) => set({ hp })} />
      <Num label="Lanes it fills" value={c.wide ?? 1} low={1} high={3} set={(wide) => set({ wide })} />
      {(c.wide ?? 1) > 1 &&
        partsShown(c).map((part, i) => (
          <label key={i}>
            Body part in lane {i + 1}
            <input
              value={part}
              maxLength={12}
              onChange={(e) =>
                set({
                  parts: partsShown(c).map((x, j) => (j === i ? e.target.value : x)),
                  // Typed names stand for every stance.
                  poses: undefined,
                })
              }
            />
          </label>
        ))}
      <Num
        label="Runs at this much spare damage, 0 for never"
        name="Runs at"
        value={c.nerve ?? 0}
        set={(nerve) => set({ nerve })}
      />
      <Check label="Can start asleep" on={!c.wakeful} set={(on) => set({ wakeful: !on })} />
      <Check
        label="Can take the same stance twice running"
        on={!!c.repeats}
        set={(repeats) => set({ repeats })}
      />
      <Check label="The others wither when it falls" on={!!c.heart} set={(heart) => set({ heart })} />
      <Check label="Is a boss, and leaves a piece and an artifact" on={!!c.boss} set={(boss) => set({ boss })} />
      <Pick
        label="Loot like"
        value={c.like ?? ''}
        from={[['', 'anything'], ...models.map((k): [string, string] => [k, kinds[k].name])]}
        set={(like) => set({ like: (like || undefined) as Kind | undefined })}
      />
      <Num label="Resources it carries" value={c.carries ?? 1} high={3} set={(carries) => set({ carries })} />

      <h3>Stances</h3>
      {ids.map((id, i) => {
        const s = c.stances[id],
          n = 'Stance ' + (i + 1) + ' '
        return (
          <fieldset key={id}>
            <legend>{s.name || 'Stance ' + (i + 1)}</legend>
            <label>
              Name
              <input
                aria-label={n + 'name'}
                value={s.name}
                maxLength={20}
                onChange={(e) => stance(id, { name: e.target.value })}
              />
            </label>
            <Num
              label="Chance, against the others"
              name={n + 'chance'}
              value={s.odds}
              whole={false}
              set={(odds) => stance(id, { odds })}
            />
            <Num label="Hit" name={n + 'hit'} value={s.hit} set={(hit) => stance(id, { hit })} />
            <Pick
              label="Hits"
              name={n + 'lanes'}
              value={s.reach ?? 'all'}
              from={Object.entries(reachNames)}
              set={(reach) => stance(id, { reach: reach as Reach })}
            />
            <Pick
              label="2x from"
              name={n + 'weak spot'}
              value={s.weak ?? ''}
              from={[...weapon, ['All', 'everything']]}
              set={(weak) => stance(id, { weak: (weak || undefined) as Stance['weak'] })}
            />
            <Pick
              label="0.5x from all but"
              name={n + 'shell'}
              value={s.tough ?? ''}
              from={weapon}
              set={(tough) => stance(id, { tough: (tough || undefined) as Stance['tough'] })}
            />
            <Num
              label="Burst when it falls"
              name={n + 'burst'}
              value={s.burst ?? 0}
              set={(burst) => stance(id, { burst })}
            />
            <Num
              label="Heals another creature"
              name={n + 'healing'}
              value={s.feeds ?? 0}
              set={(feeds) => stance(id, { feeds })}
            />
            <Check
              label="Holds a hero if the hit gets through"
              on={!!s.holds}
              set={(holds) => stance(id, { holds })}
            />
            <Pick
              label="Followed by"
              name={n + 'followed by'}
              value={s.then?.to ?? ''}
              from={[['', 'any stance'], ...names]}
              set={(to) =>
                stance(id, { then: to ? { when: s.then?.when ?? 'always', to } : undefined })
              }
            />
            {s.then && (
              <Pick
                label="When"
                name={n + 'followed when'}
                value={s.then.when}
                from={Object.entries(followNames)}
                set={(when) =>
                  stance(id, { then: { ...s.then!, when: when as 'always' | 'held' | 'blocked' } })
                }
              />
            )}
            {ids.length > 1 && <button onClick={() => drop(id)}>Remove {s.name}</button>}
          </fieldset>
        )
      })}
      {ids.length < maxStances && (
        <button
          onClick={() =>
            set({ stances: { ...c.stances, [freeStanceId(c)]: blankStance('Stance ' + (ids.length + 1)) } })
          }
        >
          Add a stance
        </button>
      )}

      <h3>Traits</h3>
      {(['attack', 'guard', 'weakness'] as const).map((group) => (
        <details key={group}>
          <summary>
            {groups[group]}:{' '}
            {traitIds.filter((id) => traits[id].group === group && c.traits?.[id]).length} on
          </summary>
          {traitIds
            .filter((id) => traits[id].group === group)
            .map((id) => {
              const own = c.traits?.[id]
              return (
                <div key={id} className="item" data-trait={id}>
                  <Check label={traits[id].name} on={!!own} set={(on) => toggle(id, on)} />
                  <p>{traitText(id, own)}</p>
                  {own &&
                    Object.entries(traits[id].labels as Record<string, string>).map(([k, label]) => (
                      <Num
                        key={k}
                        label={label}
                        name={traits[id].name + ' ' + label}
                        value={own[k]}
                        whole={false}
                        set={(n) =>
                          edit((c) => ({
                            ...c,
                            traits: {
                              ...c.traits,
                              [id]: { ...c.traits![id], [k]: traitNumber(id, k, n) },
                            },
                          }))
                        }
                      />
                    ))}
                </div>
              )
            })}
        </details>
      ))}

      <h3>Strength</h3>
      <table>
        <thead>
          <tr>
            <th>Creature</th>
            <th>Health</th>
            <th>Hit</th>
            <th>Heal</th>
            <th>Traits</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {[c, ...models.map(copyOf)].map((x, i) => {
            const s = creatureStrength(x)
            return (
              <tr key={i}>
                <th>{x.name || 'New creature'}</th>
                <td>{s.health}</td>
                <td>{s.hit}</td>
                <td>{s.heal}</td>
                <td>{s.traits}</td>
                <td>{s.total}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>
        Hit and heal are an average round, over every lane it hits. Total is
        health + 3 × hit + 2 × heal + a fixed amount for each trait. It is a
        rough guide: run a fight to find out.
      </p>
      {notes.map((x) => (
        <p key={x} className="changed">
          {x}
        </p>
      ))}
      <div className="buttons">
        <button className="main" onClick={save}>
          Save creature
        </button>
        {from && <button onClick={remove}>Delete {from}</button>}
      </div>
      <p role="status">{said}</p>
    </>
  )
}
