import { useEffect, useState, useRef } from 'react'
import { audio as enableSound, tapSound, cue } from './sound'
import { Board } from './Board'
import { Icon } from './Icon'
import { cover, finale, hollowStyle, scenes } from './assets'
import {
  key,
  chapters,
  start,
  commit,
  foretell,
  upgrade,
  type Run,
} from './run'
import { afterRound, dropsOf, startTrip, tripKey, type Trip } from './trip'
import { tuned } from './items'
import { TripView } from './TripView'
import { heardOf } from './screen/words'
import { heroes, kits, upgrades, description, type Face } from './faces'
import { preview, type Battle } from './combat'
import {
  party,
  startSkirmish,
  fights,
  fightIds,
  fightKey,
  type FightId,
} from './skirmish'
import { Sprite } from './screen/Sprite'

// What the creatures felled so far in this fight have dropped.
function droppedOf(r: Run, t: Trip) {
  const ids = (r.b.foes ?? []).flatMap(dropsOf),
    all = tuned(t.settings.tuning)
  return ids.length ? ['Dropped: ' + ids.map((id) => all[id].name).join(', ')] : []
}

type Page = 'title' | 'game' | 'menu' | 'guide' | 'restart'
// The journey and each skirmish save side by side. None replaces another.
type Single = 'journey' | FightId
const modes: Single[] = ['journey', ...fightIds]
// A full run keeps its own save, with the fight it is in inside it.
type Mode = Single | 'trip'
function savedTrip(): Trip | null {
  try {
    const t: Trip = JSON.parse(localStorage.getItem(tripKey) || 'null')
    if (t?.run.b.gear && Array.isArray(t.bag)) {
      preview(t.run.b)
      return t
    }
  } catch {}
  return null
}
const slot = (mode: Single) => (mode === 'journey' ? key : fightKey(mode))
function saved(mode: Single): Run | null {
  try {
    const s = JSON.parse(localStorage.getItem(slot(mode)) || 'null')
    if (
      s &&
      ['fight', 'won', 'lost', 'reward'].includes(s.mode) &&
      (mode === 'journey' ? s.b.parts.length === 5 : s.b.foes.length > 0)
    ) {
      preview(s.b)
      return s
    }
  } catch {}
  return null
}
const guides = [
  [
    'Read the hill',
    'The giant rolls its body. Your party chooses.',
    'Every column is a place. The upper number shows a weapon opening. Pierce 2x doubles a spear. Crush 0x stops a hammer. Other attacks deal normal damage.',
    'The red line predicts the hit below it. Tap a place for details. A hidden place is safe for support, but you cannot attack from it.',
  ],
  [
    'Plan the crossing',
    'Pick one action for each standing hero.',
    'Tap the square above a hero to see six actions. Drag the hero onto another hero or gap to move. A lock marked NOW holds that hero in place. They can still act. A fallen hero leaves an empty place.',
    'Tap an action to choose it. Hold for details. The sandglass shows rest turns. T5 means ready on turn 5. Tap a planned square to revise. Undo steps back once. Reset restores the opening plan.',
  ],
  [
    'Read the forecast',
    'The striped part is planned damage.',
    'The bar shows the giant’s HP after your attacks, out of its maximum. Tap it for current HP. Gold marks attacks, blue shields, purple boosts and green healing. Effects received appear below each hero.',
    'Shields protect this turn only. NEXT means a blow will lock the hero next turn. Block all damage to prevent it. A lethal strike cancels every incoming hit.',
  ],
  [
    'Keep them together',
    'Choose a recipient when prompted.',
    'Heals and boosts follow their recipient. Warden must stay beside the ally he protects. Hold fast shields both. An invalid choice must be revised before Commit.',
    'Healing caps at maximum HP. Then shields and boosts land. Boosts add attack power to every part hit before each part’s bonus is applied. The party strikes before the giant.',
  ],
  [
    'Three encounters',
    'One journey through a living landscape.',
    'Finish all three fights to reach the shelter. Between fights choose a permanent improvement for this run. Everyone recovers, even fallen heroes.',
    'Each edit saves your plan on this device. Choose Continue journey on the title screen to pick up where you left off.',
  ],
  [
    'Skirmishes',
    'Your place decides what you hit and what hits you.',
    'Attacks only reach the lane in front, and a creature only hits the hero in front of it. When one falls, the next in line steps in and acts from the next turn. If a hero falls, their lane closes.',
    'In a cleared lane you take no hit. Shield, heal, boost, strike two lanes or swap. A puffcap that falls bursts on the hero in front. Shields block it.',
  ],
  [
    'Stances and nerve',
    'A creature’s stance is its plan for the round.',
    'The stance sets its hit and its weakness. Creatures in front change stance every round and never repeat one. Waiting creatures hold theirs until they have fought a round.',
    'Damage past a creature’s last HP is spare. Enough of it scares the next one waiting, or the weakest in front if none waits. Beetles run at 3 and puffcaps at 5. A runner does no harm.',
  ],
]
function Guide({ leave, first }: { leave: () => void; first: number }) {
  const [i, set] = useState(first)
  const last = guides.length - 1
  const [title, lead, ...copy] = guides[i]
  return (
    <section className="paper guide">
      <hgroup>
        <Icon id="book" />
        Field notes · {i + 1} / {guides.length}
      </hgroup>
      <h2>{title}</h2>
      <img src={i > 2 && i < 5 ? finale : cover} alt="Longbarrow" />
      <h3>{lead}</h3>
      {copy.map((s) => (
        <p key={s}>{s}</p>
      ))}
      <div className="bar">
        <button onClick={leave}>Close</button>
        <button disabled={!i} onClick={() => set(i - 1)}>
          Back
        </button>
        <button
          className="go"
          onClick={() => (i === last ? leave() : set(i + 1))}
        >
          {i === last ? 'Done' : 'Next'}
          <Icon id="arrow" />
        </button>
      </div>
    </section>
  )
}
function FaceLabel({ f }: { f: Face }) {
  return (
    <div className="label">
      <strong>{f.name}</strong>
      <span data-effect={f.effect}>{description(f)}</span>
      <small>
        {f.rest
          ? 'Rest ' + f.rest + ' turn' + (f.rest === 1 ? '' : 's')
          : 'Always ready'}
      </small>
    </div>
  )
}
function Reward({ r, pick }: { r: Run; pick: (n: number) => void }) {
  const [chosen, set] = useState<number>()
  return (
    <section className="paper rewards">
      <hgroup>
        <Icon id="mask" />
        {chapters[r.stage]} · {r.lengths.at(-1)} turns
      </hgroup>
      <h2>Make camp</h2>
      <p>Everyone recovers. Replace one action for the rest of this journey.</p>
      <div className="offers">
        {r.offers.map((n) => {
          const { hero, slot, face } = upgrades[n]
          return (
            <button key={n} aria-pressed={chosen === n} onClick={() => set(n)}>
              <div className="token">
                <div style={{ backgroundPositionX: hero * 25 + '%' }} />
                {heroes[hero]}
              </div>
              <FaceLabel f={kits[hero][slot]} />
              <Icon id="arrow" />
              <FaceLabel f={face} />
            </button>
          )
        })}
      </div>
      <button
        disabled={chosen == null}
        className="go"
        onClick={() => chosen != null && pick(chosen)}
      >
        Continue to {chapters[r.stage + 1]} <Icon id="arrow" />
      </button>
    </section>
  )
}
function loadNumber(k: string) {
  try {
    return Number(localStorage.getItem(key + k)) || 0
  } catch {
    return 0
  }
}
export function App() {
  const [runs, store] = useState(
    () =>
      Object.fromEntries(modes.map((m) => [m, saved(m)])) as Record<
        Single,
        Run | null
      >,
  )
  const [trip, keepTrip] = useState(savedTrip)
  const [mode, enter] = useState<Mode>('journey')
  const full = mode === 'trip'
  const skirmish = mode !== 'journey' && !full
  const [page, show] = useState<Page>('title')
  const [back, returnTo] = useState<Page>('title')
  const [speed, fast] = useState(() => loadNumber('.quick'))
  const [audio, sound] = useState(() => loadNumber('.sound'))
  const [noSave, warn] = useState(false)
  const [playing, animate] = useState<Run | null>(null)
  const [phase, step] = useState(0)
  const busy = useRef(false)
  const r = playing || (full ? (trip?.run ?? null) : runs[mode])
  const { journey } = runs
  const tripLive = trip && !['won', 'lost'].includes(trip.mode)
  const live = journey && ['reward', 'fight'].includes(journey.mode)
  function write(k: string, value: unknown) {
    try {
      localStorage.setItem(key + k, JSON.stringify(value))
    } catch {
      warn(true)
    }
  }
  function saveTrip(t: Trip) {
    keepTrip(t)
    write(tripKey.slice(key.length), t)
  }
  function save(x: Run) {
    if (full) return saveTrip(afterRound(trip!, x))
    const to = x.kind ?? 'journey'
    store((old) => ({ ...old, [to]: x }))
    write(slot(to).slice(key.length), x)
  }
  function begin(
    seed: number = crypto.getRandomValues(new Uint32Array(1))[0],
    to: Mode = mode,
  ) {
    if (to === 'trip') saveTrip(startTrip(seed))
    else {
      const x = to === 'journey' ? start(seed) : startSkirmish(seed, to)
      store((old) => ({ ...old, [to]: x }))
      write(slot(to).slice(key.length), x)
    }
    resume(to)
  }
  function resume(to: Mode) {
    enter(to)
    show('game')
  }
  function home() {
    show('title')
  }
  function guide() {
    returnTo(page)
    show('guide')
  }
  function skip() {
    animate(null)
    step(0)
    busy.current = false
  }
  function play() {
    if (!r || busy.current) return
    const next = commit(r)
    busy.current = true
    save(next)
    animate(r)
    step(1)
  }
  useEffect(() => {
    if (!playing) return
    const delay =
      speed || matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 115
        : 560
    const timer = setTimeout(
      () => (phase === 3 ? skip() : step(phase + 1)),
      delay,
    )
    return () => clearTimeout(timer)
  }, [playing, phase, speed])
  const audioButton = (
    <button
      className="action"
      onClick={() => {
        const n = 1 - audio
        sound(n)
        enableSound(!!n)
        write('.sound', n)
      }}
    >
      <Icon id={audio ? 'sound' : 'mute'} />
      Sound {audio ? 'on' : 'off'}
    </button>
  )
  const guideButton = (
    <button className="action" onClick={guide}>
      <Icon id="book" />
      Field notes
    </button>
  )
  useEffect(() => {
    const visible = () => {
      if (document.hidden) enableSound(false)
      else if (audio) enableSound(true)
    }
    document.addEventListener('visibilitychange', visible)
    return () => document.removeEventListener('visibilitychange', visible)
  }, [audio])
  useEffect(() => {
    if (playing && audio) {
      const p = preview(playing.b)
      cue(phase, p.faces, !p.left)
    }
  }, [playing, phase, audio])
  const skirmishEnd = ({ b, mode: result, seed, kind }: Run) => {
    const win = result === 'won',
      turns = b.turn - 1,
      // Winning a skirmish leads on to the next one, if there is one.
      onward = win ? fightIds[fightIds.indexOf(kind!) + 1] : undefined,
      boar = kind === 'wallow',
      boughs = kind === 'boughs',
      floor = kind === 'floor'
    return (
      <section className="paper end">
        <hgroup>{win ? 'Skirmish won' : 'The party has fallen'}</hgroup>
        <h2>
          {!win
            ? 'Lost in the glow'
            : boar
              ? 'The boar is down'
              : boughs
                ? 'The boughs hang still'
              : floor
                ? 'The orchid withers'
              : kind === 'edge'
                ? 'The way in is clear'
                : 'The hollow goes dark'}
        </h2>
        <div className="hollow" style={hollowStyle} aria-hidden="true">
          {(boar
            ? (['boar'] as const)
            : boughs
              ? (['vine'] as const)
              : floor
              ? (['orchid', 'root'] as const)
              : (['beetle', 'puffcap'] as const)
          ).map((kind) => (
            <div key={kind} className={win ? 'down' : ''}>
              <Sprite kind={kind} stance={boar ? 'dazed' : undefined} />
            </div>
          ))}
        </div>
        <p>
          {!win
            ? 'The creatures still had ' +
              b.giant +
              ' HP between them. Try sharing the hits.'
            : boar
              ? 'The boar lies still. Its moss keeps moving.'
              : boughs
                ? 'Every vine left on the branches is only a vine.'
              : floor
                ? 'Every root goes slack. The floor still beats.'
              : kind === 'edge'
                ? 'The ferns settle. Deeper in, something else is glowing.'
                : 'The last light goes out. The path through the ferns is quiet again.'}
        </p>
        <div className="results">
          <div>
            Turns
            <span />
            <b>{turns}</b>
          </div>
          {heroes.map((name, h) =>
            party.includes(h) ? (
              <div key={name}>
                {name}
                <span />
                <b>{b.hp[h] ? b.hp[h] + ' HP' : 'Fell'}</b>
              </div>
            ) : null,
          )}
        </div>
        <button
          className="go"
          onClick={() => begin(undefined, onward ?? mode)}
        >
          {onward ? 'On to ' + fights[onward].name : 'New skirmish'}{' '}
          <Icon id="arrow" />
        </button>
        <div className="bar">
          {onward && <button onClick={() => begin()}>Again</button>}
          <button onClick={() => begin(seed)}>Same setup</button>
          <button onClick={home}>Title</button>
        </div>
      </section>
    )
  }
  const game = () => {
    if (!r) return null
    const { mode, b, stage } = r
    if (full && !playing && trip!.mode !== 'fight')
      return (
        <TripView
          key={trip!.at + trip!.mode}
          t={trip!}
          change={saveTrip}
          again={() => begin()}
          home={home}
        />
      )
    if (r.kind && mode !== 'fight') return skirmishEnd(r)
    if (mode === 'reward')
      return <Reward r={r} pick={(n) => save(upgrade(r, n))} />
    if (mode === 'won' || mode === 'lost') {
      const win = mode === 'won'
      return (
        <section className="paper end">
          <hgroup>
            {win ? 'Expedition complete' : 'The party has fallen'}
          </hgroup>
          <h2>{win ? 'The hill is still' : 'Lost in the mist'}</h2>
          <img src={win ? finale : cover} alt="" />
          <p>
            {win
              ? 'At dusk the rider lights a lamp. The path up Longbarrow is a road again. By morning, someone will have built a house.'
              : 'Longbarrow walks on with ' +
                b.giant +
                ' HP. Its trail is already disappearing into the ferns.'}
          </p>
          <div className="results">
            {r.lengths.map((n, i) => (
              <div key={i}>
                {chapters[i]}
                <span>
                  {n} {n === 1 ? 'turn' : 'turns'}
                </span>
                <b>{!win && i === stage ? 'Lost' : 'Clear'}</b>
              </div>
            ))}
          </div>
          <small>Seed {r.seed}</small>
          <button className="go" onClick={() => begin()}>
            New journey <Icon id="arrow" />
          </button>
          <div className="bar">
            <button onClick={() => begin(r.seed)}>Replay seed</button>
            <button onClick={home}>Title</button>
          </div>
        </section>
      )
    }
    return (
      <Board
        key={[r.kind, r.seed, stage, b.turn].join('-')}
        title={r.kind && fights[r.kind].name}
        b={b}
        stage={stage}
        scene={scenes[stage]}
        change={(b: Battle) => save({ ...r, b })}
        commit={play}
        menu={() => show('menu')}
        phase={phase}
        skip={skip}
        // A placeholder until request 019 designs the reveal.
        seen={full ? [...droppedOf(r, trip!), ...heardOf(r, foretell(r))] : undefined}
      />
    )
  }
  return (
    <main
      onClickCapture={() => {
        if (audio) {
          enableSound(true)
          tapSound()
        }
      }}
    >
      {r && page !== 'title' && <div inert={page !== 'game'}>{game()}</div>}
      {page === 'title' && (
        <section className="cover">
          <hgroup>
            <Icon id="mask" />A field guide to living landscapes
          </hgroup>
          <h1>
            <span>The</span>Walking Hills
          </h1>
          <div className="painting short">
            <img src={cover} alt="A horned hillside walks through the fog" />
          </div>
          <p>
            {live
              ? 'Encounter ' +
                (journey.stage + 1) +
                ' · ' +
                chapters[journey.stage]
              : 'Five travelers. One wandering mountain.'}
          </p>
          <button
            className="go"
            onClick={() =>
              live ? resume('journey') : begin(undefined, 'journey')
            }
          >
            {live ? 'Continue journey' : 'Begin journey'} <Icon id="arrow" />
          </button>
          <div className="pair">
            <button
              className="second"
              aria-label={(tripLive ? 'Continue ' : '') + 'Full run'}
              onClick={() => (tripLive ? resume('trip') : begin(undefined, 'trip'))}
            >
              Full run
              <small>{tripLive ? 'Continue' : 'Seven fights'}</small>
            </button>
            {fightIds.map((id, i) => {
              const live = runs[id]?.mode === 'fight'
              return (
                <button
                  key={id}
                  className="second"
                  aria-label={(live ? 'Continue ' : '') + fights[id].name}
                  onClick={() => (live ? resume(id) : begin(undefined, id))}
                >
                  {fights[id].name}
                  <small>{live ? 'Continue' : 'Skirmish ' + (i + 1)}</small>
                </button>
              )
            })}
          </div>
          <div className="bar">
            {guideButton}
            {audioButton}
            <a className="labLink" href="?lab">
              Test lab
            </a>
          </div>
        </section>
      )}
      {page === 'menu' && r && (
        <section className="paper menu">
          <hgroup>
            <Icon id="mask" />
            {r.kind ? fights[r.kind].name : chapters[r.stage]}
          </hgroup>
          <h2>Take a breath</h2>
          <p>
            {full ? 'Run' : skirmish ? 'Skirmish' : 'Journey'}{' '}
            {full ? trip!.seed : r.seed} · Turn {r.b.turn}
          </p>
          {guideButton}
          {audioButton}
          <button
            className="action"
            onClick={() => {
              fast(1 - speed)
              write('.quick', 1 - speed)
            }}
          >
            <Icon id="arrow" />
            Playback · {speed ? 'Quick' : 'Normal'}
          </button>
          <button className="action" onClick={home}>
            Return to title
          </button>
          <button className="action warning" onClick={() => show('restart')}>
            {full
              ? 'Restart run'
              : skirmish
                ? 'Restart skirmish'
                : 'Restart journey'}
          </button>
          <button className="go" onClick={() => show('game')}>
            Resume
          </button>
        </section>
      )}
      {page === 'guide' && (
        <Guide
          leave={() => show(back)}
          first={(skirmish || full) && back === 'menu' ? guides.length - 2 : 0}
        />
      )}
      {page === 'restart' && (
        <section className="paper menu">
          <hgroup>{full ? 'New run' : skirmish ? 'New skirmish' : 'New journey'}</hgroup>
          <h2>{skirmish ? 'Start this fight over?' : 'Leave this trail?'}</h2>
          <p>
            {full
              ? 'This starts again from the first fight, with an empty bag.'
              : skirmish
              ? 'This replaces your current skirmish. Your journey is not affected.'
              : 'This replaces your current run, including upgrades and your saved turn.'}
          </p>
          <button className="action warning" onClick={() => begin()}>
            Start over
          </button>
          <button className="go" onClick={() => show('game')}>
            Keep playing
          </button>
        </section>
      )}
      {noSave && (
        <button className="warning toast" onClick={() => warn(false)}>
          Storage unavailable. This visit only. ×
        </button>
      )}
    </main>
  )
}
