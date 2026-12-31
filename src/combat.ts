import {
  heroes,
  hpMax,
  places,
  isAttack,
  kitFor,
  type Face,
  type Weapon,
} from './faces.ts'

export type Part = {
  weak?: Weapon
  resist?: Weapon
  hidden?: boolean
  hit: number
  stun?: boolean
  from?: number
}
export type Posture = 'Charge' | 'Sweep' | 'Curl' | 'Stumble'
export type Roll = { posture: Posture; parts: Part[] }
export type Choice = { slot: number; target?: number; side?: number }
export type Plan = { order: number[]; choices: (Choice | null)[] }
export type Battle = Roll & {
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
export function example() {
  const parts: Part[] = [
    { weak: 'Pierce', hit: 4, stun: true },
    { weak: 'Crush', hit: 0 },
    { weak: 'Burn', hit: 3 },
    { weak: 'Pierce', hit: 2 },
    { weak: 'Crush', hit: 0 },
  ]
  const b = setup({ posture: 'Charge', parts }, 42)
  b.plan = b.start = {
    ...fresh(),
    choices: [
      { slot: 1 },
      { slot: 1 },
      { slot: 1 },
      { slot: 1, target: 0 },
      { slot: 1, target: 2 },
    ],
  }
  b.locked[2] = true
  b.hp = [4, 10, 7, 6, 6]
  b.wait[0][5] = 1
  return b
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
  return p.hidden || p.resist === e ? 0 : p.weak === e ? 2 : 1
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
export function attack(
  parts: Part[],
  at: number,
  face: Face,
  boost: number,
  side?: number,
) {
  const value = (place: number) =>
    parts[place]
      ? multiplier(parts[place], face.effect) * (face.power + boost)
      : 0
  const splash =
    face.aim === 'side' && side && parts[at + side]
      ? multiplier(parts[at + side], face.effect) * face.power
      : 0
  return value(at) + splash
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
  faces.forEach((f, i) => {
    if (f && isAttack(f) && !errors[i] && b.hp[i])
      damage[i] = attack(b.parts, pos[i], f, boost[i], choices[i]?.side)
  })
  const total = damage.reduce((x, y) => x + y, 0),
    left = Math.max(0, b.giant - total)
  const mended = b.hp.map((v, i) => (v ? Math.min(hpMax[i], v + heals[i]) : 0))
  const hp = mended.map((v, i) => {
    loss[i] = left && v ? Math.max(0, b.parts[pos[i]].hit - shield[i]) : 0
    return Math.max(0, v - loss[i])
  })
  const locked = hp.map((v, i) => !!(v && loss[i] && b.parts[pos[i]].stun))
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
    locked,
  }
}
export type Forecast = ReturnType<typeof preview>
export function resolve(b: Battle) {
  const p = preview(b)
  if (!p.valid) throw new Error('Incomplete plan')
  const wait = b.wait.map((row, i) =>
    row.map((n, slot) =>
      b.plan.choices[i]?.slot === slot ? p.faces[i]!.rest : Math.max(0, n - 1),
    ),
  )
  const plan = fresh(b.plan.order)
  return {
    ...b,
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
