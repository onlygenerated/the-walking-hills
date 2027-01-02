// Plays each skirmish with several habits and reports length, wins, scares and
// idle lanes.
// Players see only the current turn. The careful one weighs every legal plan.
import { startSkirmish, fights, fightIds } from '../src/skirmish.ts'
import { sleepOdds } from '../src/foes.ts'
import { commit } from '../src/run.ts'
import { preview } from '../src/combat.ts'
import { heroes, kits, isAttack } from '../src/faces.ts'
import { random } from '../src/random.ts'
import { options } from './planner.mjs'

function permutations(row) {
  if (row.length < 2) return [row]
  return row.flatMap((h, i) =>
    permutations(row.filter((_, j) => j !== i)).map((rest) => [h, ...rest]),
  )
}
// A held or locked hero stays in their lane.
const movable = (b, orders) =>
  orders.filter((o) =>
    o.every((h, i) => {
      const was = b.plan.order[i]
      return h === was || (!b.locked[h] && !b.locked[was])
    }),
  )
function* plans(b, orders) {
  for (const order of movable(b, orders)) {
    const s = { ...b, plan: { order, choices: [] } }
    const opts = b.hp.map((_, h) => options(s, kits, h))
    const at = b.hp.map(() => 0)
    while (true) {
      s.plan = { order, choices: opts.map((o, h) => o[at[h]]) }
      yield s
      let h = 0
      while (h < at.length && ++at[h] === opts[h].length) at[h++] = 0
      if (h === at.length) break
    }
  }
}
export let dazeWorth = Number(process.env.DAZE ?? 8)
// What a hold is worth to the two habits that compare going for one with
// keeping clear. A held hero strikes the squeezing snake for 2x.
const holdWorth = 5
// How far the two Beating Floor leanings go: extra worth for each HP taken off
// the orchid, or for each root cut.
const raceWorth = 3
const cutWorth = 5
function score(b, p, careful, { hold = 0, race = 0, cut = 0 }) {
  // Health that runs away counts the same as health struck off.
  let v = b.giant - p.left + (p.left ? 0 : 100)
  p.faces.forEach((f) => (v -= f ? 0.02 * f.rest : 0))
  if (!careful) return v
  // It only sees this round, so tell it what a dazed boar is worth: no hit next
  // round, and every weapon does 2x.
  for (const id in p.settled) {
    if (p.settled[id] === 'dazed') v += dazeWorth
    if (p.settled[id] === 'squeeze') v += hold
  }
  p.foes.forEach((f, id) => {
    const was = b.foes[id]
    v += !f.hp && was.hp ? 2 : 0
    if (was.kind === 'orchid') v += race * (was.hp - f.hp)
    if (was.kind === 'root' && was.hp && p.struck[id] >= was.hp) v += cut
  })
  p.hp.forEach((hp, h) => {
    if (b.hp[h]) v += 0.8 * (hp - b.hp[h]) - (hp ? (hp < 3 ? 2 : 0) : 12)
  })
  return v
}
const best = (b, careful, lean = {}) => {
  let top = -Infinity,
    winner
  for (const s of plans(b, permutations(b.plan.order))) {
    const p = preview(s)
    if (!p.valid) continue
    const v = score(b, p, careful, lean)
    if (v > top) {
      top = v
      winner = s.plan
    }
  }
  return winner
}
export const habits = {
  careful: (b) => best(b, true),
  rush: (b) => best(b, false),
  // Careful play that leans toward being grabbed, or away from it.
  grab: (b) => best(b, true, { hold: holdWorth }),
  avoid: (b) => best(b, true, { hold: -holdWorth }),
  // Careful play that leans toward racing the orchid, or cutting its roots.
  race: (b) => best(b, true, { race: raceWorth }),
  cut: (b) => best(b, true, { cut: cutWorth }),
  // Never moves, never plans ahead. Hits as hard as this hero can right now.
  careless: (b) => pick(b, [b.plan.order], (o) => o[0], true),
  // Always the first ready action and never moves.
  basic: (b) => pick(b, [b.plan.order], (o) => o[0]),
  // Any legal place and action.
  random: (b, r) =>
    pick(
      b,
      movable(b, permutations(b.plan.order)),
      (o) => o[Math.floor(r() * o.length)],
    ),
}
function pick(b, orders, choose, strong) {
  const r = random(b.turn * 919 + b.giant * 31 + (b.foes[0].hp << 8))
  for (let tries = 0; tries < 500; tries++) {
    const order = orders[Math.floor(r() * orders.length)]
    const s = { ...b, plan: { order, choices: [] } }
    s.plan.choices = b.hp.map((_, h) => {
      let o = options(s, kits, h)
      if (!b.hp[h]) return null
      if (strong)
        o = o.toSorted(
          (x, y) => power(kits[h][y.slot]) - power(kits[h][x.slot]),
        )
      return choose(tries > 50 ? o.toSorted(() => r() - 0.5) : o)
    })
    if (preview(s).valid) return s.plan
  }
  throw Error('No legal plan')
}
const power = (f) => (isAttack(f) ? f.power : 0)
// What an action changes for the party, compared with leaving this hero idle.
function helps(b, plan, h) {
  const p = preview({ ...b, plan })
  if (!p.valid) return false
  const idle = {
    ...plan,
    choices: plan.choices.map((c, i) => (i === h ? null : c)),
  }
  const q = preview({ ...b, plan: idle })
  const sum = (x) => x.hp.reduce((m, n) => m + n, 0)
  return p.dealt > q.dealt || sum(p) > sum(q)
}
// Every empty-lane hero. Did the chosen action help, and could any have helped?
export function emptyLanes(b, plan) {
  const s = { ...b, plan }
  // The fight ends this turn, so nothing more is asked of anyone.
  const last = !preview(s).left
  return plan.order.flatMap((h, lane) => {
    if (!b.parts[lane].empty) return []
    const could = options(s, kits, h).filter((c) =>
      helps(b, { ...plan, choices: plan.choices.with(h, c) }, h),
    )
    const attack = could.some((c) => isAttack(kits[h][c.slot]))
    return [
      { hero: h, did: helps(b, plan, h), could: !!could.length, attack, last },
    ]
  })
}
// AWAKE=1 plays every fight with nobody asleep, for comparison.
const sleep = process.env.AWAKE ? 0 : sleepOdds
export function play(seed, habit, fight) {
  let run = startSkirmish(seed, fight, sleep)
  const r = random(seed)
  const empty = [],
    uses = {},
    // Rounds the boar charged, and how many of those were fully blocked.
    boar = { charges: 0, braced: 0 },
    // Coils that were still standing when they struck, and what came of them.
    vines = { coils: 0, holds: 0, squeezes: 0 },
    // Roots cut down by a hit, and the health the orchid got back.
    orchid = { cut: 0, healed: 0 }
  while (run.mode === 'fight') {
    if (run.b.turn > 60) return { run, empty, uses, boar, vines, orchid, stalled: true }
    const plan = habits[habit](run.b, r)
    const seen = preview({ ...run.b, plan })
    for (const id of new Set(run.b.front)) {
      const stance = id === null ? '' : run.b.foes[id].stance
      // A boar that falls first never finishes its charge.
      if (stance === 'charge' && seen.foes[id].hp) {
        boar.charges++
        if (seen.settled[id] === 'dazed') boar.braced++
      }
      if (stance === 'coil' && seen.foes[id].hp) {
        vines.coils++
        if (seen.settled[id] === 'squeeze') vines.holds++
      }
      if (stance === 'squeeze' && seen.foes[id].hp) vines.squeezes++
    }
    empty.push(...emptyLanes(run.b, plan))
    run.b.foes.forEach((f, id) => {
      if (f.kind === 'root' && f.hp && seen.struck[id] >= f.hp) orchid.cut++
    })
    seen.fed.forEach((x) => (orchid.healed += x.amount))
    plan.choices.forEach((c, h) => {
      if (c) uses[kits[h][c.slot].name] = (uses[kits[h][c.slot].name] ?? 0) + 1
    })
    run = commit({ ...run, b: { ...run.b, plan } })
  }
  return { run, empty, uses, boar, vines, orchid }
}
export function report(n, names = Object.keys(habits)) {
  for (const fight of fightIds)
    for (const habit of names) {
      // Only vine snakes grab, so only their fight compares the two.
      if (fight !== 'boughs' && (habit === 'grab' || habit === 'avoid'))
        continue
      // Only Beating Floor has a heart to race or roots to cut.
      if (fight !== 'floor' && (habit === 'race' || habit === 'cut')) continue
      const games = Array.from({ length: n }, (_, i) =>
        play(101 + i, habit, fight),
      )
      const won = games.filter((g) => g.run.mode === 'won')
      const turns = games.map((g) => g.run.b.turn - 1)
      const mean = (xs) =>
        xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '-'
      const all = games.flatMap((g) => g.empty)
      const empty = all.filter((e) => !e.last)
      const share = (f) =>
        empty.length
          ? Math.round((100 * empty.filter(f).length) / empty.length) + '%'
          : '-'
      const uses = {}
      for (const g of games)
        for (const k in g.uses) uses[k] = (uses[k] ?? 0) + g.uses[k]
      console.log(
        fights[fight].name + ',',
        habit,
        `won ${won.length}/${n}`,
        `turns ${Math.min(...turns)}-${Math.max(...turns)} avg ${mean(turns)}`,
        `heroes left ${mean(won.map((g) => g.run.b.hp.filter(Boolean).length))}`,
        `HP left ${mean(won.map((g) => g.run.b.hp.reduce((a, b) => a + b)))}/29`,
        games.some((g) => g.stalled) ? 'STALLED' : '',
      )
      // How many wins took each number of rounds, and how many creatures ran.
      const rounds = {}
      for (const g of won) {
        const t = g.run.b.turn - 1
        rounds[t] = (rounds[t] ?? 0) + 1
      }
      console.log(
        '  rounds to win',
        Object.entries(rounds)
          .map(([t, k]) => `${t}: ${Math.round((100 * k) / won.length)}%`)
          .join(', ') || '-',
        `| ran ${mean(games.map((g) => g.run.b.foes.filter((f) => f.fled).length))} a fight`,
      )
      console.log(
        `  empty-lane turns ${(all.length / n).toFixed(1)} a fight, ${(empty.length / n).toFixed(1)} before the last turn. Of those helped ${share((e) => e.did)}, could help ${share((e) => e.could)}, could attack ${share((e) => e.attack)}`,
        [0, 1, 2]
          .map((h) => {
            const mine = empty.filter((e) => e.hero === h)
            return `${heroes[h]} ${mine.filter((e) => !e.could).length}/${mine.length} stuck`
          })
          .join(', '),
      )
      const sum = (k) => games.reduce((n, g) => n + g.boar[k], 0)
      if (sum('charges')) {
        const some = (f) =>
          Math.round((100 * games.filter((g) => f(g.boar)).length) / n) + '%'
        console.log(
          `  boar charges blocked ${sum('braced')}/${sum('charges')} |`,
          `fights with a charge ${some((b) => b.charges)}, with a block ${some((b) => b.braced)}`,
        )
      }
      const vine = (k) => games.reduce((n, g) => n + g.vines[k], 0)
      if (vine('coils')) {
        const within = won.filter((g) => g.run.b.turn - 1 <= 3).length
        const grabbed = games.filter((g) => g.vines.holds).length
        console.log(
          `  coils that held ${vine('holds')}/${vine('coils')} | squeezes struck ${vine('squeezes')}`,
          `| fights with a hold ${Math.round((100 * grabbed) / n)}%`,
          `| won within 3 rounds ${Math.round((100 * within) / n)}%`,
        )
      }
      if (fight === 'floor') {
        const per = (k) => mean(games.map((g) => g.orchid[k]))
        console.log(
          `  roots cut ${per('cut')} a fight | orchid healed ${per('healed')} a fight`,
        )
      }
      console.log(
        ' ',
        Object.entries(uses)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => k + ' ' + v)
          .join(', '),
      )
    }
}
