// The hero builder: a name, health and six actions, saved in this browser.
import { useState } from 'react'
import type { Face } from '../faces.ts'
import type { Hero } from '../gear.ts'
import {
  aimNames,
  aimsFor,
  blankHero,
  builtin,
  effects,
  heroError,
  isStrike,
  readHero,
  strength,
  whole,
} from './heroes.ts'
import type { Library } from './store.ts'
import { useKept } from './useKept.ts'

function Strengths({ rows }: { rows: Hero[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Hero</th>
          <th>Health</th>
          <th>Strike</th>
          <th>Help</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((h, i) => {
          const s = strength(h)
          return (
            <tr key={i}>
              <th>{h.name || 'New hero'}</th>
              <td>{s.health}</td>
              <td>{s.strike}</td>
              <td>{s.help}</td>
              <td>{s.total}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function HeroesTab({
  lib,
  change,
}: {
  lib: Library
  change: (l: Library) => void
}) {
  const [hero, edit] = useKept<Hero>('hero', blankHero)
  // The saved hero being edited, by name.
  const [from, source] = useKept('hero.from', () => '')
  const [said, say] = useState('')
  const [draftNo, redraw] = useState(0)
  const start = (h: Hero, saved = '') => {
    edit(structuredClone(h))
    source(saved)
    say('')
    redraw(draftNo + 1)
  }
  const action = (i: number, f: Partial<Face>) =>
    edit((h) => ({
      ...h,
      kit: h.kit.map((old, n) => {
        if (n !== i) return old
        const next = { ...old, ...f }
        if (!aimsFor(next.effect).includes(next.aim)) next.aim = aimsFor(next.effect)[0]
        if (!isStrike(next.effect)) delete next.guard
        return next
      }),
    }))
  const save = () => {
    const name = hero.name.trim()
    const wrong =
      heroError(hero) ||
      (name !== from && lib.heroes.some((h) => h.name === name)
        ? 'A saved hero is already called ' + name + '.'
        : '')
    if (wrong) return say(wrong)
    const made = readHero(hero)!
    const heroes = from
      ? lib.heroes.map((h) => (h.name === from ? made : h))
      : [...lib.heroes, made]
    const renamed = (row: string[]) => row.map((n) => (from && n === from ? name : n))
    change({
      ...lib,
      heroes,
      draft: {
        ...lib.draft,
        party: renamed(lib.draft.party),
        giant: renamed(lib.draft.giant),
      },
    })
    source(name)
    say(name + ' is saved. Add them on the Party tab.')
  }
  const remove = () => {
    const swap = (row: string[]) => {
      const spare = builtin.map((h) => h.name).find((n) => !row.includes(n))
      return row.map((n) => (n === from ? (spare ?? '') : n))
    }
    change({
      ...lib,
      heroes: lib.heroes.filter((h) => h.name !== from),
      draft: {
        ...lib.draft,
        party: swap(lib.draft.party),
        giant: swap(lib.draft.giant),
      },
    })
    start(blankHero())
  }
  const box = (
    label: string,
    value: number,
    low: number,
    high: number,
    set: (n: number) => void,
  ) => (
    <label className="num">
      <span>{label}</span>
      <input
        key={draftNo + ':' + value}
        type="number"
        inputMode="numeric"
        min={low}
        max={high}
        defaultValue={value}
        onBlur={(e) => {
          const n = whole(e.target.valueAsNumber, low, high, value)
          e.target.value = String(n)
          set(n)
        }}
      />
    </label>
  )
  return (
    <>
      <label>
        Start from
        <select
          value=""
          onChange={(e) => {
            const [kind, name] = e.target.value.split(':')
            if (kind === 'blank') start(blankHero())
            else if (kind === 'built')
              start({ ...builtin.find((h) => h.name === name)!, name: '' })
            else start(lib.heroes.find((h) => h.name === name)!, name)
          }}
        >
          <option value="" disabled>
            Choose
          </option>
          <option value="blank:">A blank hero</option>
          {builtin.map((h) => (
            <option key={h.name} value={'built:' + h.name}>
              A copy of {h.name}
            </option>
          ))}
          {lib.heroes.map((h) => (
            <option key={h.name} value={'saved:' + h.name}>
              Edit saved: {h.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input
          value={hero.name}
          maxLength={16}
          onChange={(e) => edit({ ...hero, name: e.target.value })}
        />
      </label>
      {box('Maximum health', hero.hp, 1, 99, (hp) => edit((h) => ({ ...h, hp })))}
      {hero.kit.map((f, i) => (
        <fieldset key={i}>
          <legend>
            Action {i + 1}: {f.name}
          </legend>
          <label>
            Kind
            <select
              aria-label={'Action ' + (i + 1) + ' kind'}
              value={f.effect}
              onChange={(e) => action(i, { effect: e.target.value as Face['effect'] })}
            >
              {effects.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Aims at
            <select
              aria-label={'Action ' + (i + 1) + ' aim'}
              value={f.aim}
              onChange={(e) => action(i, { aim: e.target.value as Face['aim'] })}
            >
              {aimsFor(f.effect).map((x) => (
                <option key={x} value={x}>
                  {aimNames[x]}
                </option>
              ))}
            </select>
          </label>
          {box('Power', f.power, 0, 99, (power) => action(i, { power }))}
          {box('Rest', f.rest, 0, 9, (rest) => action(i, { rest }))}
          {isStrike(f.effect) &&
            box('Own shield', f.guard ?? 0, 0, 99, (guard) =>
              action(i, { guard: guard || undefined }),
            )}
        </fieldset>
      ))}
      <h3>Strength</h3>
      <Strengths rows={[hero, ...builtin]} />
      <p>
        Strike and help are a round's average over six rounds, picking the
        biggest ready action. Total is health + 3 × strike + 2 × help. It is a
        rough guide: run the party to find out.
      </p>
      <div className="buttons">
        <button className="main" onClick={save}>
          Save hero
        </button>
        {from && <button onClick={remove}>Delete {from}</button>}
      </div>
      <p role="status">{said}</p>
    </>
  )
}
