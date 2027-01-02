// Plain placeholders for the pages between fights of a full run: what is ahead,
// the bag, and taking or swapping boss pieces and artifacts. Codex designs these.
import { useState } from 'react'
import { holder } from './GearSheet'
import { heroes } from './faces'
import { basics } from './foes'
import { kitOf } from './gear'
import { itemText, tuned, type ItemId } from './items'
import {
  artifactHomes,
  bosses,
  carryOf,
  enter,
  isFull,
  slotted,
  stacks,
  stopLine,
  stopName,
  stops,
  takeArtifact,
  takePiece,
  type Trip,
} from './trip'

export function TripView({
  t,
  change,
  again,
  home,
}: {
  t: Trip
  change: (t: Trip) => void
  again: () => void
  home: () => void
}) {
  const [chosen, choose] = useState<number | null>(null)
  const [spot, place] = useState<number | null>(null)
  // What to give up for it when every slot is full.
  const [out, giveUp] = useState<ItemId | undefined>()
  const item = (id: ItemId) => tuned(t.settings.tuning)[id]
  const stop = stops[t.at]
  const go = (next: Trip) => {
    choose(null)
    place(null)
    giveUp(undefined)
    change(next)
  }
  const row = (id: ItemId, on: boolean, tap: () => void) => (
    <button
      key={id}
      className="gearRow"
      aria-label={item(id).name}
      aria-pressed={on}
      onClick={tap}
    >
      <strong>{item(id).name}</strong>
      <small>{itemText(item(id))}</small>
      {item(id).category === 'piece' && (
        <small>Rests {item(id).recharge} rounds after use.</small>
      )}
    </button>
  )
  const names = (ids: ItemId[]) => ids.map((id) => item(id).name).join(', ')
  const back = (
    <div className="bar">
      <button onClick={home}>Title</button>
    </div>
  )
  const counted = (ids: ItemId[]) =>
    stacks(ids)
      .map(({ id, n }) => item(id).name + (n > 1 ? ' ×' + n : ''))
      .join(', ')
  const { slots, stack } = carryOf(t.settings)
  // A plain placeholder for the reveal, until request 019.
  const found = (
    <>
      {!!t.found.length && <p>Found: {counted(t.found)}</p>}
      {!!t.tooMany.length && (
        <p>
          Already at {stack}, left behind: {counted(t.tooMany)}
        </p>
      )}
    </>
  )
  if (t.mode === 'ahead') {
    return (
      <section className="paper trip">
        <hgroup>{stopLine(t)}</hgroup>
        <h2>{stopName(stop)}</h2>
        <div className="list">
          {stop === 'giant' ? (
            <p>
              Stitch and Caller come running out of the ferns. The giant walked
              over the place they lived.
            </p>
          ) : (
            <p>{(t.run.b.foes ?? []).map((f) => basics(f).name).join(', ')}</p>
          )}
          {found}
          {!!t.bag.length && (
            <p>Resources: {counted(t.bag)}</p>
          )}
          {!!slotted(t).length && (
            <p>
              Slots: {slotted(t).length} of {slots}
            </p>
          )}
          {!!t.pieces.length && <p>Boss pieces: {names(t.pieces)}</p>}
          {!!t.artifacts.length && (
            <p>Artifacts: {names(t.artifacts.map((a) => a.id))}</p>
          )}
        </div>
        <button className="go" onClick={() => go(enter(t))}>
          Begin
        </button>
        {back}
      </section>
    )
  }
  if (t.mode === 'piece' || t.mode === 'artifact') {
    const pieces = t.mode === 'piece',
      id = chosen === null ? undefined : t.offers[chosen],
      full = isFull(t)
    const spots = id && !pieces ? artifactHomes(t, id) : []
    const kit = kitOf(t.run.b)
    const at = spots.length === 1 ? 0 : spot
    return (
      <section className="paper trip">
        <hgroup>{stopName(stop)} is behind you</hgroup>
        <h2>{pieces ? 'Take one piece' : 'Take one artifact'}</h2>
        <div className="list">
          {found}
          {t.offers.map((x, i) =>
            row(x, chosen === i, () => {
              choose(i)
              place(null)
            }),
          )}
          {spots.length > 1 && (
            <>
              <h3>Put it on</h3>
              {spots.map((s, i) => (
                <button
                  key={i}
                  className="gearRow spot"
                  aria-pressed={spot === i}
                  onClick={() => place(i)}
                >
                  {holder({ id: id!, ...s }, kit)}
                </button>
              ))}
            </>
          )}
          {full && (
            <>
              <h3>All {slots} slots are full. Give up</h3>
              {slotted(t).map((x) => row(x, out === x, () => giveUp(x)))}
            </>
          )}
        </div>
        <button
          className="go"
          disabled={!id || (!pieces && at === null) || (full && !out)}
          onClick={() =>
            go(
              pieces
                ? takePiece(t, id, out)
                : takeArtifact(t, { id: id!, ...spots[at!] }, out),
            )
          }
        >
          {id && !pieces && at === null
            ? 'Choose where it goes'
            : full
              ? id && !out
                ? 'Choose what to swap'
                : 'Swap'
              : 'Take it'}
        </button>
        <div className="bar">
          <button onClick={() => go(pieces ? takePiece(t) : takeArtifact(t))}>
            {full ? 'Keep what I have' : 'Take none'}
          </button>
          <button onClick={home}>Title</button>
        </div>
      </section>
    )
  }
  const win = t.mode === 'won'
  return (
    <section className="paper end trip">
      <hgroup>{win ? 'All seven fights won' : 'The party has fallen'}</hgroup>
      <h2>{win ? 'The hill is still' : 'Lost at ' + stopName(stop)}</h2>
      <div className="list">
        <div className="results">
          {t.lengths.map((n, i) => (
            <div key={i}>
              {stopName(stops[i])}
              <span>
                {n} {n === 1 ? 'turn' : 'turns'}
              </span>
              <b>{!win && i === t.at ? 'Lost' : bosses[stops[i]] ? 'Boss' : 'Clear'}</b>
            </div>
          ))}
        </div>
        {!!t.pieces.length && <p>Boss pieces: {names(t.pieces)}</p>}
        {t.artifacts.map((a) => (
          <p key={a.id}>
            {item(a.id).name} · {holder(a, kitOf(t.run.b))}
          </p>
        ))}
        {win && (
          <p>
            {heroes.filter((_, h) => t.run.b.hp[h]).join(', ')} still standing.
          </p>
        )}
      </div>
      <small>Seed {t.seed}</small>
      <button className="go" onClick={again}>
        New run
      </button>
      {back}
    </section>
  )
}
