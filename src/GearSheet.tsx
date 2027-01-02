// A plain placeholder for the bag during a fight: boss pieces to use, resources
// to spend and artifacts to read. Codex designs the real one.
import { useState } from 'react'
import { preview, type Battle } from './combat'
import { heroes } from './faces'
import {
  arrange,
  dropPiece,
  fits,
  itemOf,
  kitOf,
  pieceWait,
  spend,
  unspend,
  unspent,
  usePiece,
  useOptions,
  type Gear,
  type Owned,
  type Use,
} from './gear'
import { kinds } from './foes'
import { itemText, type ItemId } from './items'
import { laneName } from './screen/words'

// Where an artifact was put.
export const holder = (a: Owned, kit: { name: string }[][]) =>
  a.hero === undefined
    ? 'Party'
    : heroes[a.hero] +
      (a.slot === undefined ? '' : ' · ' + kit[a.hero][a.slot].name)
// What a boss piece was pointed at. `b` is the board with this plan on it.
function aimed(b: Battle, use: Use, g: Gear) {
  const target = itemOf(g, use.id).does?.includes('echo')
    ? g.last && itemOf(g, g.last).target
    : itemOf(g, use.id).target
  const lane = (n = 0) => 'Lane ' + (n + 1) + ' · ' + laneName(b, n)
  switch (target) {
    case 'lane':
    case 'creature':
      return lane(use.at)
    case 'creatures':
      return lane(use.at) + ' and ' + lane(use.to).toLowerCase()
    case 'weapon':
      return lane(use.at) + ' · weak to ' + use.weapon
    case 'waiting':
      return b.foes
        ? kinds[b.foes[use.to!].kind].name + ' for lane ' + (use.at! + 1)
        : lane(use.at)
    case 'hero':
      return heroes[use.at!]
    case 'heroes':
      return heroes[use.at!] + ' loses health · ' + heroes[use.to!] + ' strikes'
    case 'action': {
      const c = use.choice!
      return (
        heroes[use.at!] +
        ' · ' +
        kitOf(b)[use.at!][c.slot].name +
        (c.target !== undefined ? ' on ' + heroes[c.target] : '') +
        (c.side ? (c.side > 0 ? ' →' : ' ←') : '')
      )
    }
  }
  return 'This round'
}

export function GearSheet({
  raw,
  seen,
  change,
  close,
}: {
  raw: Battle
  seen: string[]
  change: (b: Battle) => void
  close: () => void
}) {
  const [open, show] = useState('')
  const g = raw.gear!,
    b = arrange(raw),
    p = preview(raw),
    kit = kitOf(raw)
  const { spends = [], uses = [], choices, order } = raw.plan
  const left = unspent(raw)
  const toggle = (id: string) => show(open === id ? '' : id)
  const done = (s: Battle) => {
    show('')
    change(s)
  }
  const whoFits = (id: ItemId) =>
    order.filter((h) => {
      const c = choices[h]
      return raw.hp[h] && c && fits(id, kit[h][c.slot])
    })
  const need = (id: ItemId) => {
    const on = itemOf(g, id).fits
    return on === 'any'
      ? 'Plan an action first.'
      : 'Plan a ' + (on === 'strike' ? 'strike' : on!.toLowerCase()) + ' first.'
  }
  return (
    <div className="gearSheet" role="dialog" aria-label="Bag">
      <p className="sum">
        {p.total} damage · {p.left} HP left
      </p>
      {seen.map((s) => (
        <p key={s}>{s}</p>
      ))}
      {!!g.pieces.length && <h3>Boss pieces</h3>}
      {g.pieces.map(({ id }) => {
        const item = itemOf(g, id),
          use = uses.find((u) => u.id === id),
          wait = pieceWait(raw, id),
          ways = use ? [] : useOptions(raw, id)
        return (
          <div key={id}>
            <button
              className="gearRow"
              aria-pressed={!!use}
              aria-label={item.name}
              disabled={!use && !ways.length}
              onClick={() =>
                use
                  ? done(dropPiece(raw, id))
                  : ways.length === 1
                    ? done(usePiece(raw, ways[0]))
                    : toggle(id)
              }
            >
              <strong>{item.name}</strong>
              <small>{itemText(item)}</small>
              <small>
                {use
                  ? 'Planned · ' + aimed(b, use, g)
                  : wait === Infinity
                    ? 'Used up this fight'
                  : wait
                    ? 'Ready on turn ' + (raw.turn + wait)
                    : ways.length
                      ? 'Ready · rests ' + item.recharge + ' after'
                      : 'Needs a target'}
                {item.does?.includes('echo') && g.last
                  ? ' · repeats ' + itemOf(g, g.last).name
                  : ''}
              </small>
            </button>
            {open === id &&
              ways.map((u, i) => (
                <button
                  key={i}
                  className="gearRow way"
                  onClick={() => done(usePiece(raw, u))}
                >
                  {aimed(b, u, g)}
                </button>
              ))}
          </div>
        )
      })}
      <h3>
        Resources · {left.length} in the bag
      </h3>
      {spends.map((s, i) => (
        <button
          key={'spent' + i}
          className="gearRow"
          aria-pressed
          aria-label={'Take back ' + itemOf(g, s.id).name}
          onClick={() => done(unspend(raw, i))}
        >
          <strong>
            {itemOf(g, s.id).name} on {heroes[s.hero]}
          </strong>
          <small>Tap to take it back</small>
        </button>
      ))}
      {[...new Set(left)].map((id) => {
        const item = itemOf(g, id),
          count = left.filter((x) => x === id).length,
          who = whoFits(id)
        return (
          <div key={id}>
            <button
              className="gearRow"
              aria-label={item.name}
              onClick={() => toggle(id)}
            >
              <strong>
                {item.name}
                {count > 1 && ' ×' + count}
              </strong>
              <small>{itemText(item)}</small>
            </button>
            {open === id &&
              (who.length ? (
                who.map((h) => (
                  <button
                    key={h}
                    className="gearRow way"
                    onClick={() => done(spend(raw, id, h))}
                  >
                    {heroes[h]} · {kit[h][choices[h]!.slot].name}
                  </button>
                ))
              ) : (
                <p>{need(id)}</p>
              ))}
          </div>
        )
      })}
      {!!g.artifacts.length && <h3>Artifacts</h3>}
      {g.artifacts.map((a) => (
        <p key={a.id}>
          <b>{itemOf(g, a.id).name}</b> · {holder(a, kit)}
          <br />
          {itemText(itemOf(g, a.id))}
        </p>
      ))}
      <button className="go close" onClick={close}>
        Back to the fight
      </button>
    </div>
  )
}
