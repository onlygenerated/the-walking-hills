import {
  heroes,
  hpMax,
  places,
  isAttack,
  kitFor,
  type Face,
  type Weapon,
} from './faces.ts'
import {
  aimedLane,
  hitOn,
  holds,
  kinds,
  type Foe,
  type StanceId,
} from './foes.ts'

export type Part = {
  weak?: Weapon | 'All'
  // Half damage from every other weapon.
  tough?: Weapon
  resist?: Weapon
  hidden?: boolean
  // A cleared lane in a skirmish. Nothing to strike and nothing strikes back.
  empty?: boolean
  hit: number
  stun?: boolean
  from?: number
}
export type Posture = 'Charge' | 'Sweep' | 'Curl' | 'Stumble'
export type Roll = { posture: Posture; parts: Part[] }
export type Choice = { slot: number; target?: number; side?: number }
export type Plan = { order: number[]; choices: (Choice | null)[] }
// A skirmish lists its creatures by id. front[lane] holds the id facing that
// lane, or null once cleared. A creature in several lanes repeats its id.
export type Field = { foes: Foe[]; front: (number | null)[]; queue: number[] }
// Heroes are indexed by id everywhere. plan.order holds the hero in each lane,
// so a fight has as many lanes as its order has entries. Heroes outside the
// party stay at 0 HP and never enter the order. giant and max keep their saved
// names and hold the enemies' total health.
export type Battle = Roll &
  Partial<Field> & {
    // Creatures that stepped into the front row at the start of this turn.
    entered?: number[]
    turn: number
    hp: number[]
    locked: boolean[]
    wait: number[][]
    giant: number
    max: number
    taken: number[]
    plan: Plan
    start: Plan
    history: Plan[]
  }
export function fresh(order = [0, 1, 2, 3, 4]): Plan {
  return { order, choices: heroes.map(() => null) }
}
export function setup(roll: Roll, max: number, taken: number[] = []): Battle {
  const plan = fresh()
  return {
    ...roll,
    plan,
    start: plan,
    turn: 1,
    giant: max,
    max,
    taken,
    hp: [...hpMax],
    history: [],
    locked: heroes.map(() => false),
    wait: heroes.map(() => Array(6).fill(0)),
  }
}
// One lane per party member. Anyone who does not fit in front waits in line.
export function setupSkirmish(party: number[], foes: Foe[]): Battle {
  const total = foes.reduce((n, f) => n + f.hp, 0)
  const field = stepIn({
    foes,
    front: party.map(() => null),
    queue: foes.map((_, i) => i),
  })
  const plan = fresh(party)
  return {
    ...setup({ posture: 'Stumble', parts: lanes(field) }, total),
    ...field,
    entered: [],
    max: foes.reduce((n, f) => n + f.max, 0),
    hp: hpMax.map((n, h) => (party.includes(h) ? n : 0)),
    plan,
    start: plan,
  }
}
// The giant is one enemy in every lane. Its saves predate the enemy list.
export function field(b: Battle): Field {
  if (b.foes && b.front && b.queue)
    return { foes: b.foes, front: b.front, queue: b.queue }
  return {
    foes: [{ kind: 'longbarrow', hp: b.giant, max: b.max, hit: 0 }],
    front: b.parts.map(() => 0),
    queue: [],
  }
}
export function standing(f: Field) {
  return new Set(
    f.front.filter((id): id is number => id !== null && f.foes[id].hp > 0),
  )
}
export type Scare = { id: number; spare: number; nerve: number; runs: boolean }
// Each creature that falls tests one other, left lane first: the next one
// waiting, or the weakest in front when nobody waits. Enough spare damage
// makes it run for certain. A creature with no nerve is passed over.
function scare(before: Field, after: Field, struck: number[]) {
  const foes = [...after.foes],
    scares: Scare[] = []
  for (const id of standing(before)) {
    if (after.foes[id].hp) continue
    const now = { ...after, foes }
    const shy = (n: number) => !!kinds[foes[n].kind].nerve
    const next =
      after.queue.find((n) => foes[n].hp && shy(n)) ??
      [...standing(now)].filter(shy).sort((a, c) => foes[a].hp - foes[c].hp)[0]
    if (next === undefined) break
    const spare = struck[id] - before.foes[id].hp,
      nerve = kinds[foes[next].kind].nerve!,
      runs = spare >= nerve
    scares.push({ id: next, spare, nerve, runs })
    if (runs) foes[next] = { ...foes[next], hp: 0, fled: true }
  }
  return { foes, scares }
}
export type Fed = { from: number; to: number; amount: number }
// After all damage. A fallen heart takes the rest with it. A standing one is
// fed by every creature in front that is still standing, up to its maximum.
function feed(before: Field, after: Field) {
  let foes = after.foes
  const fed: Fed[] = []
  const to = foes.findIndex((f) => kinds[f.kind].heart)
  if (to < 0) return { foes, fed }
  if (!foes[to].hp)
    return {
      foes: foes.map((f) => (f.hp ? { ...f, hp: 0, withered: true } : f)),
      fed,
    }
  for (const from of standing(before)) {
    const { hp, feeds = 0 } = foes[from]
    const amount = Math.min(feeds, foes[to].max - foes[to].hp)
    if (!hp || !amount) continue
    foes = foes.map((f, id) => (id === to ? { ...f, hp: f.hp + amount } : f))
    fed.push({ from, to, amount })
  }
  return { foes, fed }
}
export function lanes(f: Field): Part[] {
  return f.front.map((id, lane) => {
    if (id === null) return { hit: 0, empty: true }
    const { weak, tough } = f.foes[id]
    const hit = hitOn(f.foes[id], f.front, id, lane)
    const stun = hit > 0 && holds(f.foes[id])
    return { weak, tough, hit, ...(stun && { stun }) }
  })
}
// Fill open lanes from the left with the first waiting creature that fits.
function stepIn(f: Field): Field {
  const front = [...f.front],
    queue = [...f.queue]
  for (let lane = 0; lane < front.length; lane++) {
    if (front[lane] !== null) continue
    let room = 0
    while (front[lane + room] === null) room++
    const next = queue.findIndex(
      (id) => Math.min(f.foes[id].wide ?? 1, front.length) <= room,
    )
    if (next < 0) continue
    const [id] = queue.splice(next, 1)
    const wide = Math.min(f.foes[id].wide ?? 1, front.length)
    front.fill(id, lane, lane + wide)
  }
  return { ...f, front, queue }
}
// After a turn, drop creatures that fell or ran, close the lanes of fallen heroes, send
// their creatures to the back of the line, then refill what is open. A heart
// sent back goes to the front of the line instead.
function settle(f: Field, order: number[], hp: number[]) {
  const keep = order.map((h) => hp[h] > 0)
  const alive = f.front.map((id) =>
    id !== null && f.foes[id].hp > 0 ? id : null,
  )
  const front = alive.filter((_, i) => keep[i])
  const sentBack = new Set(
    alive.filter((id) => id !== null && !front.includes(id)) as number[],
  )
  const next = stepIn({
    foes: f.foes,
    front,
    queue: [
      ...[...sentBack].filter((id) => kinds[f.foes[id].kind].heart),
      ...f.queue.filter((id) => f.foes[id].hp),
      ...[...sentBack].filter((id) => !kinds[f.foes[id].kind].heart),
    ],
  })
  return {
    order: order.filter((_, i) => keep[i]),
    field: {
      ...next,
      parts: lanes(next),
      entered: next.front.filter(
        (id, i): id is number => id !== null && front[i] !== id,
      ),
    },
  }
}
export function edit(b: Battle, plan: Plan) {
  return { ...b, plan, history: [...b.history, b.plan] }
}
export function undo(b: Battle) {
  return b.history.length
    ? { ...b, plan: b.history.at(-1)!, history: b.history.slice(0, -1) }
    : b
}
export function reset(b: Battle) {
  return b.plan === b.start ? b : edit(b, b.start)
}
export function swap(b: Battle, a: number, c: number) {
  if (a === c || b.locked[a] || b.locked[c] || !b.hp[a]) return b
  if (!b.plan.order.includes(c)) return b
  const order = b.plan.order.map((i) => (i === a ? c : i === c ? a : i))
  return edit(b, { ...b.plan, order })
}
export function choose(b: Battle, i: number, choice: Choice | null) {
  if (!b.hp[i] || (choice && b.wait[i][choice.slot] !== 0)) return b
  return edit(b, {
    ...b.plan,
    choices: b.plan.choices.map((x, h) => (h === i ? choice : x)),
  })
}
export function multiplier(p: Part, e: string) {
  if (p.hidden || p.empty || p.resist === e) return 0
  if (p.weak === e || p.weak === 'All') return 2
  return p.tough && p.tough !== e ? 0.5 : 1
}
export function targets(f: Face, who: number, b: Battle, position: number) {
  return heroes
    .map((_, i) => i)
    .filter((i) => {
      if (!b.hp[i]) return false
      if (f.aim === 'any') return true
      if (f.aim === 'ally') return i !== who
      return (
        (f.aim === 'near' || f.aim === 'pair') &&
        Math.abs(b.plan.order.indexOf(i) - position) === 1
      )
    })
}
// A direct attack needs a target in its own lane. A two-lane attack can start
// from a cleared lane if the lane beside it still has a creature.
export function reaches(parts: Part[], at: number, face: Face, side?: number) {
  const here = parts[at]
  if (!here || here.hidden) return false
  if (face.aim !== 'side') return !here.empty
  const next = side ? parts[at + side] : undefined
  return !!next && !next.hidden && !(here.empty && next.empty)
}
// Half damage rounds up, so no strike is ever wasted on a tough creature.
export function strikes(
  parts: Part[],
  at: number,
  face: Face,
  boost: number,
  side?: number,
) {
  return parts.map((part, lane) =>
    lane === at || (face.aim === 'side' && side && lane === at + side)
      ? Math.ceil(multiplier(part, face.effect) * (face.power + boost))
      : 0,
  )
}
// Sides a two-lane attack can take from here.
export function sides(parts: Part[], at: number, face: Face) {
  return [-1, 1].filter((side) => reaches(parts, at, face, side))
}
export function attack(...args: Parameters<typeof strikes>) {
  return strikes(...args).reduce((x, y) => x + y, 0)
}
export function preview(b: Battle) {
  const kit = kitFor(b.taken),
    { choices, order } = b.plan
  const pos = heroes.map((_, i) => order.indexOf(i))
  const faces = choices.map((c, i) => (c ? kit[i][c.slot] : undefined))
  const zero = () => heroes.map(() => 0)
  const heals = zero(),
    shield = zero(),
    boost = zero(),
    damage = zero(),
    loss = zero()
  const errors = heroes.map((_, i) => {
    if (!b.hp[i]) return ''
    const c = choices[i],
      f = faces[i]
    if (!c || !f) return 'Choose an action'
    if (b.wait[i][c.slot]) return 'Still resting'
    if (isAttack(f)) {
      if (b.parts[pos[i]].hidden) return places[pos[i]] + ' is hidden'
      if (f.aim === 'side') {
        if (Math.abs(c.side ?? 0) !== 1 || !b.parts[pos[i] + c.side!])
          return 'Choose a new side'
        if (b.parts[pos[i] + c.side!].hidden) return 'Second place hidden'
      }
      if (!reaches(b.parts, pos[i], f, c.side)) return 'Nothing to hit here'
      shield[i] += f.guard ?? 0
      return ''
    }
    const target = c.target
    const ids = f.aim === 'all' ? order.filter((h) => b.hp[h]) : [i]
    if (!['self', 'all'].includes(f.aim)) {
      if (target == null || !targets(f, i, b, pos[i]).includes(target))
        return 'Choose a valid ally'
      if (f.effect === 'Boost' && faces[target] && !isAttack(faces[target]))
        return heroes[target] + ' needs a strike'
      if (f.aim === 'pair') ids.push(target)
      else ids[0] = target
    }
    const pool =
      f.effect === 'Heal' ? heals : f.effect === 'Boost' ? boost : shield
    ids.forEach((h) => (pool[h] += f.power))
    return ''
  })
  const before = field(b),
    struck = before.foes.map(() => 0)
  faces.forEach((f, i) => {
    if (!f || !isAttack(f) || errors[i] || !b.hp[i]) return
    strikes(b.parts, pos[i], f, boost[i], choices[i]?.side).forEach(
      (n, lane) => {
        const id = before.front[lane]
        if (id === null) return
        damage[i] += n
        struck[id] += n
      },
    )
  })
  const hurt: Field = {
    ...before,
    foes: before.foes.map((f, id) => ({
      ...f,
      hp: Math.max(0, f.hp - struck[id]),
    })),
  }
  const scared = scare(before, hurt, struck),
    { scares } = scared
  const { foes, fed } = feed(before, { ...hurt, foes: scared.foes })
  const after = { ...hurt, foes }
  const total = damage.reduce((x, y) => x + y, 0),
    left = after.foes.reduce((n, f) => n + f.hp, 0)
  // Survivors hit back. A burst replaces the hit of a creature that falls.
  // One that runs away does neither.
  const hits = b.parts.map((part, lane) => {
    const id = before.front[lane]
    if (!left || id === null) return 0
    if (!b.foes) return part.hit
    const { hp, fled, burst = 0 } = foes[id]
    return hp ? hitOn(foes[id], before.front, id, lane) : fled ? 0 : burst
  })
  const mended = b.hp.map((v, i) => (v ? Math.min(hpMax[i], v + heals[i]) : 0))
  const hp = mended.map((v, i) => {
    loss[i] = v ? Math.max(0, hits[pos[i]] - shield[i]) : 0
    return Math.max(0, v - loss[i])
  })
  // A creature that falls or runs holds no one.
  const locked = hp.map(
    (v, i) =>
      !!(v && loss[i] && b.parts[pos[i]].stun) &&
      (!b.foes || !!foes[before.front[pos[i]]!].hp),
  )
  const next = b.foes ? settle(after, order, hp) : null
  // A fully blocked charge leaves the boar dazed next round, and a coil that
  // holds someone is followed by a squeeze.
  const settled: Partial<Record<number, StanceId>> = {}
  standing(before).forEach((id) => {
    const foe = before.foes[id]
    if (!foes[id].hp) return
    const held = order.find((h, lane) => before.front[lane] === id && locked[h])
    if (next && holds(foe) && held !== undefined) {
      settled[id] = 'squeeze'
      // The squeeze stays on that hero, whichever lane they end up in.
      const aim = next.order.indexOf(held) - next.field.front.indexOf(id)
      next.field.foes = next.field.foes.map((f, n) =>
        n === id ? { ...f, aim } : f,
      )
    }
    if (foe.stance !== 'charge') return
    const hero = order[aimedLane(foe, before.front, id)]
    if (shield[hero] >= foe.hit) settled[id] = 'dazed'
  })
  return {
    faces,
    pos,
    errors,
    valid: errors.every((x) => !x),
    hp,
    mended,
    heals,
    shield,
    boost,
    damage,
    loss,
    total,
    left,
    // Health actually removed by attacks, without the spare damage or the
    // health of creatures that ran.
    dealt: hurt.foes.reduce((n, f, id) => n + before.foes[id].hp - f.hp, 0),
    scares,
    // Who feeds the heart this round and how much. foes already counts it.
    fed,
    settled,
    struck,
    foes,
    hits,
    next,
    locked,
  }
}
export type Forecast = ReturnType<typeof preview>
// A creature can face two tests. Show the larger amount of spare damage.
export function nerveTest(p: Forecast, id: number) {
  return p.scares
    .filter((s) => s.id === id)
    .sort((a, b) => b.spare - a.spare)[0]
}
export function resolve(b: Battle) {
  const p = preview(b)
  if (!p.valid) throw new Error('Incomplete plan')
  const wait = b.wait.map((row, i) =>
    row.map((n, slot) =>
      b.plan.choices[i]?.slot === slot ? p.faces[i]!.rest : Math.max(0, n - 1),
    ),
  )
  const plan = fresh(p.next?.order ?? b.plan.order)
  return {
    ...b,
    ...p.next?.field,
    hp: p.hp,
    giant: p.left,
    locked: p.locked,
    turn: b.turn + 1,
    plan,
    start: plan,
    history: [],
    wait,
  }
}
