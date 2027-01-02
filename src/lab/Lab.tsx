// The test lab: a testing page, apart from the game. Runs play themselves and
// it reports what happened. Codex may restyle it; it is kept plain on purpose.
import { useEffect, useMemo, useRef, useState } from 'react'
import SimWorker from './worker.ts?worker&inline'
import { builtin, whole } from './heroes.ts'
import { CreaturesTab } from './CreaturesTab.tsx'
import { FightsTab } from './FightsTab.tsx'
import { HeroesTab } from './HeroesTab.tsx'
import { ItemsTab } from './ItemsTab.tsx'
import { habits, type Habit } from './player.ts'
import type { RunRecord } from './record.ts'
import { reportText, summarize, usualLimits, type Limits } from './report.ts'
import { ReportView } from './ReportView.tsx'
import {
  freshSetup,
  maxRuns,
  fightName,
  layoutError,
  partyError,
  readSetup,
  toText,
  type Setup,
} from './setup.ts'
import { adopt, full, keep, load, type Library } from './store.ts'
import './lab.css'

const tabs = ['Items', 'Party', 'Heroes', 'Creatures', 'Fights', 'Run', 'Saves'] as const
type Batch = { setup: Setup; records: RunRecord[]; done: boolean }

export function Lab() {
  const [lib, setLib] = useState(load)
  const [tab, show] = useState<(typeof tabs)[number]>('Items')
  const [failed, fail] = useState('')
  const [batch, setBatch] = useState<Batch | null>(null)
  const [running, setRunning] = useState(false)
  const [count, setCount] = useState(0)
  const [limits, setLimits] = useState<Limits>(usualLimits)
  const [name, setName] = useState('')
  const [paste, setPaste] = useState('')
  const [copied, setCopied] = useState({ what: '', text: '' })
  const [said, say] = useState('')
  const [below, compare] = useState('')
  const workers = useRef<Worker[]>([])
  const records = useRef<RunRecord[]>([])
  const timer = useRef(0)
  // The setup the runs in hand were started with.
  const playing = useRef<Setup>(freshSetup())
  const [reportName, setReportName] = useState('')

  useEffect(() => {
    document.body.classList.add('lab')
    return () => {
      document.body.classList.remove('lab')
      halt()
    }
  }, [])
  function change(next: Library) {
    setLib(next)
    if (!keep(next)) fail('This browser would not save. Copy anything you want to keep.')
  }
  const draft = (s: Partial<Setup>) => change({ ...lib, draft: { ...lib.draft, ...s } })
  const setup = full(lib),
    wrongParty = partyError(setup),
    wrongFights = layoutError(setup),
    wrong = wrongParty || wrongFights

  function halt() {
    workers.current.forEach((w) => w.terminate())
    workers.current = []
    clearInterval(timer.current)
  }
  function finish(setup: Setup) {
    halt()
    setRunning(false)
    setCount(records.current.length)
    setBatch({ setup, records: records.current, done: true })
  }
  function run() {
    halt()
    records.current = []
    playing.current = setup
    setCount(0)
    setBatch(null)
    setRunning(true)
    fail('')
    const many = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
    // The same seeds every time, so that two setups meet the same luck.
    const seeds = Array.from({ length: setup.runs }, (_, i) => i + 1)
    for (let w = 0; w < many; w++) {
      const worker = new SimWorker()
      worker.onmessage = ({ data }) => {
        if (data.error) {
          fail(data.error)
          return finish(setup)
        }
        records.current.push(data.record)
        if (records.current.length === setup.runs) finish(setup)
      }
      worker.onerror = (e) => {
        fail('The runs stopped: ' + e.message)
        finish(setup)
      }
      worker.postMessage({ setup, seeds: seeds.filter((_, i) => i % many === w) })
      workers.current.push(worker)
    }
    timer.current = window.setInterval(() => setCount(records.current.length), 250)
  }

  const summary = useMemo(
    () =>
      batch?.records.length ? summarize(batch.records, batch.setup, limits) : null,
    [batch, limits],
  )
  const other = lib.results.find((r) => r.name === below)
  async function copy(what: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied({ what, text: '' })
      say(what + ' copied.')
    } catch {
      setCopied({ what, text })
      say('Select the text below and copy it.')
    }
  }
  const copyBox = (what: string) =>
    copied.what === what &&
    copied.text && (
      <textarea readOnly value={copied.text} rows={5} onFocus={(e) => e.target.select()} />
    )
  const limit = (label: string, k: keyof Limits) => (
    <label className="num">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={99}
        defaultValue={limits[k]}
        onChange={(e) => {
          const n = e.target.valueAsNumber
          if (n >= 1) setLimits({ ...limits, [k]: n })
        }}
      />
    </label>
  )
  const names = [...builtin.map((h) => h.name), ...lib.heroes.map((h) => h.name)]
  const slots = (title: string, k: 'party' | 'giant') => (
    <fieldset>
      <legend>{title}</legend>
      {lib.draft[k].map((who, i) => (
        <label key={i}>
          Lane {i + 1}
          <select
            aria-label={title + ' lane ' + (i + 1)}
            value={who}
            onChange={(e) =>
              draft({
                [k]: lib.draft[k].map((x, n) => (n === i ? e.target.value : x)),
              })
            }
          >
            {!names.includes(who) && <option value={who}>Choose</option>}
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  )

  return (
    <div className="labPage">
      <div className="top">
        <h1>Test lab</h1>
        <p>
          A testing tool for the full run, not part of the game. Everything saved here stays on this
          device. <a href={location.pathname}>Back to the game</a>
        </p>
        <nav>
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => show(t)}>
              {t}
            </button>
          ))}
        </nav>
      </div>
      {failed && (
        <p className="error" role="alert">
          {failed}
        </p>
      )}
      {tab === 'Items' && <ItemsTab setup={lib.draft} change={draft} />}
      {tab === 'Party' && (
        <>
          {slots('Skirmish party', 'party')}
          {slots('Giant party', 'giant')}
          <p className="error">{wrongParty}</p>
        </>
      )}
      {tab === 'Heroes' && <HeroesTab lib={lib} change={change} />}
      {tab === 'Creatures' && <CreaturesTab lib={lib} change={change} />}
      {tab === 'Fights' && <FightsTab lib={lib} change={change} wrong={wrongFights} />}
      {/* The run tab stays, so a report is still there after a look elsewhere. */}
      <div hidden={tab !== 'Run'}>
        <label>
          Play habit
          <select
            value={lib.draft.habit}
            onChange={(e) => draft({ habit: e.target.value as Habit })}
          >
            {Object.entries(habits).map(([id, h]) => (
              <option key={id} value={id}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
        <p>{habits[lib.draft.habit].text}</p>
        {(setup.alone.on || setup.mix) && (
          <p>
            {setup.alone.on && 'Plays ' + fightName(setup.alone.fight) + ' alone. '}
            {setup.mix && 'Each trait is off in half the runs. '}
            Change this on the Fights tab.
          </p>
        )}
        <label className="num">
          <span>Number of runs</span>
          <input
            key={lib.draft.runs}
            type="number"
            inputMode="numeric"
            min={1}
            max={maxRuns}
            defaultValue={lib.draft.runs}
            onBlur={(e) =>
              draft({
                runs: whole(e.target.valueAsNumber, 1, maxRuns, lib.draft.runs),
              })
            }
          />
        </label>
        <div className="buttons">
          {running ? (
            <button className="main" onClick={() => finish(playing.current)}>
              Stop
            </button>
          ) : (
            <button className="main" disabled={!!wrong} onClick={run}>
              Simulate
            </button>
          )}
        </div>
        <p className="error">{wrong}</p>
        {running && (
          <p role="status">
            <progress value={count} max={playing.current.runs} /> {count} of{' '}
            {playing.current.runs} runs
          </p>
        )}
        {batch?.done && !summary && <p>Stopped before any run finished.</p>}
        {summary && (
          <>
            <div className="buttons">
              <button onClick={() => copy('Report', reportText(summary))}>
                Copy report
              </button>
              <button
                onClick={() => {
                  const title =
                    reportName.trim() || 'Report ' + (lib.results.length + 1)
                  change({
                    ...lib,
                    results: [
                      { name: title, summary },
                      ...lib.results.filter((r) => r.name !== title),
                    ],
                  })
                  say(title + ' saved.')
                }}
              >
                Save report
              </button>
            </div>
            <label>
              Name for saving
              <input
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
              />
            </label>
            <p role="status">{said}</p>
            {copyBox('Report')}
            <details>
              <summary>What counts as a large combo</summary>
              {limit('Items on one strike', 'items')}
              {limit('Or times its usual damage', 'times')}
              {limit('Runaway at this many times', 'runaway')}
            </details>
            <ReportView s={summary} />
          </>
        )}
        {!!lib.results.length && (
          <>
            <h2>Compare with a saved report</h2>
            <select
              aria-label="Saved report to show below"
              value={below}
              onChange={(e) => compare(e.target.value)}
            >
              <option value="">None</option>
              {lib.results.map((r) => (
                <option key={r.name}>{r.name}</option>
              ))}
            </select>
            {other && (
              <>
                <h2>{other.name}</h2>
                <ReportView s={other.summary} />
                <div className="buttons">
                  <button
                    onClick={() => {
                      change({
                        ...lib,
                        results: lib.results.filter((r) => r !== other),
                      })
                      compare('')
                    }}
                  >
                    Delete {other.name}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
      {tab === 'Saves' && (
        <>
          <h2>Setups</h2>
          <p>A setup holds the items, numbers, parties, heroes and play habit.</p>
          <label>
            Setup name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="buttons">
            <button
              onClick={() => {
                const title = name.trim() || 'Setup ' + (lib.setups.length + 1)
                change({
                  ...lib,
                  setups: [
                    { name: title, text: toText(setup) },
                    ...lib.setups.filter((x) => x.name !== title),
                  ],
                })
                say(title + ' saved.')
              }}
            >
              Save setup
            </button>
            <button onClick={() => copy('Setup', toText(setup))}>Copy setup</button>
            <button
              onClick={() => {
                change({ ...lib, draft: freshSetup() })
                say('Back to the normal game.')
              }}
            >
              Reset setup
            </button>
          </div>
          <p role="status">{said}</p>
          {copyBox('Setup')}
          {lib.setups.map((x) => (
            <div key={x.name} className="entry">
              <b>{x.name}</b>
              <div className="buttons">
                <button
                  onClick={() => {
                    try {
                      change(adopt(lib, readSetup(x.text)))
                      say(x.name + ' loaded.')
                    } catch (e) {
                      say((e as Error).message)
                    }
                  }}
                >
                  Load {x.name}
                </button>
                <button
                  onClick={() =>
                    change({ ...lib, setups: lib.setups.filter((y) => y !== x) })
                  }
                >
                  Delete {x.name}
                </button>
              </div>
            </div>
          ))}
          <label>
            Paste a setup here
            <textarea value={paste} rows={5} onChange={(e) => setPaste(e.target.value)} />
          </label>
          <div className="buttons">
            <button
              disabled={!paste.trim()}
              onClick={() => {
                try {
                  change(adopt(lib, readSetup(paste)))
                  setPaste('')
                  say('Setup loaded.')
                } catch (e) {
                  say((e as Error).message)
                }
              }}
            >
              Load pasted setup
            </button>
          </div>
        </>
      )}
    </div>
  )
}
