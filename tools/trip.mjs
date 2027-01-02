// A quick check of full runs: who wins, where runs end and how long fights take.
//   node --experimental-strip-types tools/trip.mjs 40 [bare]
// The player sees one round at a time. It starts from strong strikes, improves
// one hero at a time, then adds boss pieces and resources that help enough.
// "bare" takes and uses no gear, for comparison. The real balance pass needs a
// better player than this: it picks artifacts at random and never saves a
// resource for a later fight on purpose.
import { preview } from '../src/combat.ts'
import { arrange, canMove, fits, kitOf, options, spend, unspent, usePiece, useOptions } from '../src/gear.ts'
import { isAttack } from '../src/faces.ts'
import { random } from '../src/random.ts'
import * as trips from '../src/trip.ts'

function* orders(b) {
  const row = b.plan.order
  yield row
  for (let i = 0; i < row.length; i++)
    for (let j = i + 1; j < row.length; j++) {
      if (!canMove(b, row[i]) || !canMove(b, row[j])) continue
      if (!b.hp[row[i]] && !b.hp[row[j]]) continue
      const next = [...row]
      ;[next[i], next[j]] = [next[j], next[i]]
      yield next
    }
}
// What a resource or a boss piece has to add before it is worth using.
const price = { resource: 4, piece: 1 }
function score(b) {
  const p = preview(b)
  if (!p.valid) return -1e9
  let v = b.giant - p.left + (p.left ? 0 : 100)
  for (const a of p.acts) v -= 0.02 * a.face.rest
  p.foes.forEach((f, id) => (v += !f.hp && b.foes?.[id].hp ? 2 : 0))
  // A harmless creature next round is worth about one hit.
  for (const s of [...Object.values(p.settled), ...Object.values(p.places)])
    v += s === 'asleep' || s === 'dazed' ? 6 : 0
  p.hp.forEach((hp, h) => {
    if (b.hp[h]) v += 0.8 * (hp - b.hp[h]) - (hp ? (hp < 3 ? 2 : 0) : 12)
  })
  return v
}
const set = (b, plan) => ({ ...b, plan: { ...b.plan, ...plan } })
function improve(s, best) {
  const kit = kitOf(s)
  for (const h of s.plan.order) {
    if (!s.hp[h]) continue
    for (const c of options(arrange(s), h, kit)) {
      if (s.plan.spends?.some((x) => x.hero === h && !fits(x.id, kit[h][c.slot]))) continue
      const t = set(s, { choices: s.plan.choices.map((x, i) => (i === h ? c : x)) })
      const v = score(t)
      if (v > best) [s, best] = [t, v]
    }
  }
  return [s, best]
}
export function think(b, bare = false) {
  let top = -Infinity,
    win
  for (const order of orders(b)) {
    let s = set(b, { order })
    const kit = kitOf(s)
    const choices = s.hp.map((_, h) => {
      const row = options(s, h, kit)
      const strikes = row.filter((c) => isAttack(kit[h][c.slot]))
      const of = (c) => kit[h][c.slot].power * (kit[h][c.slot].aim === 'side' ? 2 : 1)
      return strikes.sort((x, y) => of(y) - of(x))[0] ?? row.find((c) => ['self', 'all'].includes(kit[h][c.slot].aim)) ?? row[0] ?? null
    })
    let v
    ;[s, v] = improve(set(s, { choices }), score(set(s, { choices })))
    if (v > top) [win, top] = [s, v]
  }
  if (bare) return win
  const use = () => {
    for (const { id } of b.gear.pieces) {
      let best = win, high = top + price.piece
      for (const u of useOptions(win, id)) {
        const t = usePiece(win, u), v = score(t)
        if (v > high) [best, high] = [t, v]
      }
      if (best !== win) [win, top] = [best, high]
    }
  }
  use()
  for (let more = true; more; ) {
    more = false
    let best = win, high = top + price.resource
    for (const id of new Set(unspent(win)))
      for (const h of win.plan.order) {
        const t = spend(win, id, h)
        if (t === win) continue
        const v = score(t)
        if (v > high) [best, high] = [t, v]
      }
    if (best !== win) [win, top, more] = [best, high, true]
  }
  use()
  ;[win, top] = improve(win, top)
  return win
}
export function playTrip(seed, bare = false, settings = {}) {
  const r = random(seed + 4242)
  let t = trips.startTrip(seed, settings)
  const log = [], used = {}, strikes = []
  while (!['won', 'lost'].includes(t.mode)) {
    if (t.mode === 'ahead') t = trips.enter(t)
    else if (t.mode === 'bag') t = trips.packBag(t, t.bag.map((_, i) => i).slice(-trips.bagRoom(t)))
    else if (t.mode === 'piece') t = trips.takePiece(t, bare ? undefined : t.offers[Math.floor(r() * t.offers.length)])
    else if (t.mode === 'artifact') {
      const id = t.offers[Math.floor(r() * t.offers.length)], at = trips.artifactHomes(t, id)
      t = trips.takeArtifact(t, bare ? undefined : { id, ...at[Math.floor(r() * at.length)] })
    } else {
      const s = think(t.run.b, bare)
      for (const x of [...(s.plan.spends ?? []), ...(s.plan.uses ?? [])]) used[x.id] = (used[x.id] ?? 0) + 1
      strikes.push(Math.max(...preview(s).damage))
      const was = t
      t = trips.playRound({ ...t, run: { ...t.run, b: { ...s, history: [] } } })
      if (t.lengths.length > was.lengths.length)
        log.push({ stop: trips.stops[was.at], rounds: t.lengths.at(-1) })
      if (s.turn > 60) return { t, log, used, strikes, stalled: true }
    }
  }
  return { t, log, used, strikes }
}
if (process.argv[1]?.endsWith('trip.mjs')) {
  const n = Number(process.argv[2]) || 20, bare = process.argv.includes('bare')
  const games = Array.from({ length: n }, (_, i) => playTrip(1 + i, bare))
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
