// Plain placeholders for the pages between fights of a full run: what is ahead,
// the bag, and the choice of boss pieces and artifacts. Codex designs these.
import { useState } from 'react'
import { holder } from './GearSheet'
import { heroes } from './faces'
import { kitOf } from './gear'
import { itemText, tuned, type ItemId } from './items'
import {
  artifactHomes,
  bagRoom,
  bosses,
  enter,
  lootAhead,
  packBag,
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
  const [chosen, choose] = useState<number[]>([])
  const [spot, place] = useState<number | null>(null)
  const item = (id: ItemId) => tuned(t.settings.tuning)[id]
  const stop = stops[t.at]
  const go = (next: Trip) => {
    choose([])
    place(null)
    change(next)
  }
  const row = (id: ItemId, i: number, tap?: () => void) => (
    <button
      key={i}
      className="gearRow"
      aria-label={item(id).name}
      aria-pressed={tap ? chosen.includes(i) : undefined}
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
  if (t.mode === 'ahead') {
    const loot = lootAhead(t)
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
            <>
              <h3>What they carry</h3>
              {loot.map((f, i) => (
                <div key={i}>
                  <p>{f.name}</p>
                  {f.loot.map((id, j) => row(id, j))}
                </div>
              ))}
            </>
          )}
          {!!t.found.length && <p>Found: {names(t.found)}</p>}
          {!!t.bag.length && (
            <p>
              Bag {t.bag.length}/{bagRoom(t)}: {names(t.bag)}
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
  if (t.mode === 'bag') {
    const room = bagRoom(t),
      keep = t.bag.length - chosen.length
    return (
      <section className="paper trip">
        <hgroup>The bag holds {room}</hgroup>
        <h2>Leave {t.bag.length - room} behind</h2>
        <div className="list">
          {t.bag.map((id, i) =>
            row(id, i, () =>
              choose(
                chosen.includes(i)
                  ? chosen.filter((x) => x !== i)
                  : [...chosen, i],
              ),
            ),
          )}
        </div>
        <button
          className="go"
          disabled={keep > room}
          onClick={() =>
            go(packBag(t, t.bag.map((_, i) => i).filter((i) => !chosen.includes(i))))
          }
        >
          {keep > room ? 'Pick ' + (keep - room) + ' more' : 'Leave these'}
        </button>
        {back}
      </section>
    )
  }
  if (t.mode === 'piece' || t.mode === 'artifact') {
    const pieces = t.mode === 'piece',
      id = t.offers[chosen[0]]
    const spots = id && !pieces ? artifactHomes(t, id) : []
    const kit = kitOf(t.run.b)
    const at = spots.length === 1 ? 0 : spot
    return (
      <section className="paper trip">
        <hgroup>{stopName(stop)} is behind you</hgroup>
        <h2>{pieces ? 'Take one piece' : 'Take one artifact'}</h2>
        <div className="list">
          {t.offers.map((x, i) =>
            row(x, i, () => {
              choose([i])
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
                  {holder({ id, ...s }, kit)}
                </button>
              ))}
            </>
          )}
        </div>
        <button
          className="go"
          disabled={!id || (!pieces && at === null)}
          onClick={() =>
            go(pieces ? takePiece(t, id) : takeArtifact(t, { id, ...spots[at!] }))
          }
        >
          {id && !pieces && at === null ? 'Choose where it goes' : 'Take it'}
        </button>
        <div className="bar">
          <button onClick={() => go(pieces ? takePiece(t) : takeArtifact(t))}>
            Take none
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
