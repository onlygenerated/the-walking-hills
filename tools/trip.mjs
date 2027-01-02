// A quick check of full runs: who wins, where runs end and how long fights take.
//   node --experimental-strip-types tools/trip.mjs 40 [bare]
// The player is the lab's, in src/lab/player.ts. "bare" takes and uses no gear.
import { preview } from '../src/combat.ts'
import { playTrip, think as plan } from '../src/lab/player.ts'
import * as trips from '../src/trip.ts'

export const think = (b) => plan(b)
function play(seed, bare) {
  const log = [], used = {}, strikes = []
  const { t, stuck } = playTrip(seed, bare ? 'bare' : 'usual', {}, {
    round: (_, s) => {
      for (const x of [...(s.plan.spends ?? []), ...(s.plan.uses ?? [])]) used[x.id] = (used[x.id] ?? 0) + 1
      strikes.push(Math.max(...preview(s).damage))
    },
    fought: (was, now) => log.push({ stop: trips.stops[was.at], rounds: now.lengths.at(-1) }),
  })
  return { t, log, used, strikes, stalled: stuck }
}
if (process.argv[1]?.endsWith('trip.mjs')) {
  const n = Number(process.argv[2]) || 20, bare = process.argv.includes('bare')
  const games = Array.from({ length: n }, (_, i) => play(1 + i, bare))
  const won = games.filter((g) => g.t.mode === 'won')
  console.log(bare ? 'No gear' : 'With gear', `won ${won.length}/${n}`, games.some((g) => g.stalled) ? 'STALLED' : '')
  for (const stop of trips.stops) {
    const all = games.flatMap((g) => g.log.filter((x) => x.stop === stop))
    const lost = games.filter((g) => g.t.mode === 'lost' && trips.stops[g.t.at] === stop).length
    console.log(' ', trips.stopName(stop).padEnd(16), `reached ${all.length}, lost ${lost}, rounds avg ${(all.reduce((s, x) => s + x.rounds, 0) / all.length).toFixed(1)}`)
  }
  const used = {}
  for (const g of games) for (const k in g.used) used[k] = (used[k] ?? 0) + g.used[k]
  console.log('  used', Object.entries(used).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '))
  const top = games.map((g) => Math.max(...g.strikes)).sort((a, b) => a - b)
  console.log('  biggest hero damage in a round, by run: median', top[n >> 1], 'most', top.at(-1))
}
