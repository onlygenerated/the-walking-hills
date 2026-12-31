import { report } from './skirmish.mjs'
import { plan } from './planner.mjs'
import { start, commit, upgrade } from '../src/run.ts'
import { kitFor } from '../src/faces.ts'
export function simulate(seed, strategy) {
  let r = start(seed)
  const usage = {},
    record = []
  let firstDeath = 0
  for (let i = 1; i <= 65; i++) {
    const b = r.b
    const selected = plan(b, strategy)
    const kit = kitFor(b.taken)
    selected.choices.forEach((c, h) => {
      if (c) {
        const name = kit[h][c.slot].name
        usage[name] = (usage[name] || 0) + 1
      }
    })
    r = commit({ ...r, b: { ...b, plan: selected } })
    record.push([
      r.stage + 1,
      b.turn,
      b.posture,
      b.giant,
      r.b.giant,
      r.b.hp.join('/'),
    ])
    if (!firstDeath && !r.b.hp[4]) firstDeath = i
    if (r.mode === 'reward') r = upgrade(r, r.offers[0])
    if (['won', 'lost'].includes(r.mode))
      return {
        seed,
        win: r.mode === 'won',
        clears: r.mode === 'won' ? 3 : r.stage,
        lengths: r.lengths,
        record,
        usage,
        firstDeath,
      }
  }
  throw Error('Over 65 turns')
}
const n = Number(process.argv[2]) || 16
// Name strategies to narrow it down. "skirmish" alone skips the journey.
const names = process.argv.slice(3)
if (!names.length || names.includes('skirmish')) report(n)
for (const strategy of names.length
  ? names.filter((name) => name !== 'skirmish')
  : ['basic', 'match', 'fixed', 'rush', 'balanced', 'gap']) {
  const runs = Array.from({ length: n }, (_, i) => simulate(101 + i, strategy))
  const summary = [0, 1, 2].map((s) => {
    const lengths = runs.filter((r) => r.clears > s).map((r) => r.lengths[s])
    return lengths.length
      ? [
          lengths.length,
          Math.min(...lengths),
          +(lengths.reduce((a, b) => a + b, 0) / lengths.length).toFixed(1),
          Math.max(...lengths),
        ]
      : [0]
  })
  const moves = {}
  runs.forEach((r) =>
    Object.entries(r.usage).forEach(
      ([k, x]) => (moves[k] = (moves[k] || 0) + x),
    ),
  )
  console.log(
    strategy,
    '[clears,min,avg,max]',
    summary,
    'Caller lost',
    runs.filter((r) => r.firstDeath).length,
  )
  console.log(
    'examples',
    runs
      .slice(0, 5)
      .map((r) => r.seed + ' ' + r.lengths.join('/') + (r.win ? ' W' : ' L'))
      .join(', '),
  )
  console.log(
    Object.entries(moves)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k, v]) => k + ' ' + v)
      .join(', '),
  )
}
