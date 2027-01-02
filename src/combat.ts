import {
  acting,
  arrange,
  canMove,
  fallen,
  saved,
  unused,
  fits,
  heroGear,
  itemOf,
  kitOf,
  maxOf,
  movedLane,
  nameOf,
  nerveOf,
  options,
  partyGear,
  pieceErrors,
  softened,
  spentOn,
  stack,
  throwError,
  unspent,
  up,
  usesWith,
  type Gear,
  type Hero,
  type Spend,
  type Use,
} from './gear.ts'
import type { ItemId, Tuned } from './items.ts'
import {
  heroes,
  hpMax,
  places,
  isAttack,
  type Face,
  type Weapon,
} from './faces.ts'
import {
  basics,
  hitOn,
  holds,
  stanceOf,
  type Foe,
  type StanceId,
} from './foes.ts'
import {
  comeBack,
  endRound,
  insideOf,
  shove,
  special,
  traitOf,
  type Mark,
} from './traits.ts'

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
  // Set by creature traits only. Out of reach of a strike on one lane, the
  // share of damage that gets past a neighbor, and a weapon it has hardened to.
  under?: boolean
  less?: { times: number; by: number }
  hard?: { as: Weapon; times: number }
}
export type Posture = 'Charge' | 'Sweep' | 'Curl' | 'Stumble'
export type Roll = { posture: Posture; parts: Part[] }
export type Choice = { slot: number; target?: number; side?: number }
export type Plan = {
  order: number[]
  choices: (Choice | null)[]
  // Resources spent on a hero's action, and boss pieces used this round.
  spends?: Spend[]
  uses?: Use[]
  // Resources thrown to greedy creatures, by creature.
  throws?: { id: ItemId; foe: number }[]
}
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
    // Only a full run sets these. Without them every rule is as it was.
    gear?: Gear
    roster?: Hero[]
    maxHp?: number[]
    // Health each hero loses a round until healed. Set by a creature's sting.
    stung?: number[]
    // Multiplies the giant's hits. Only the lab sets it.
    hitTimes?: number
    // The battle arrange() in gear.ts started from. Never saved.
    arranged?: Battle
  }
export function fresh(order = [0, 1, 2, 3, 4], size = heroes.length): Plan {
  return { order, choices: Array.from({ length: size }, () => null) }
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
function scare(
  b: Battle,
  before: Field,
  after: Field,
  struck: number[],
  spareTimes: number[],
  marks: Mark[],
) {
  const foes = [...after.foes],
    scares: Scare[] = []
  for (const id of standing(before)) {
    if (after.foes[id].hp) continue
    const now = { ...after, foes }
    const shy = (n: number) => !!basics(foes[n]).nerve
    const next =
      after.queue.find((n) => foes[n].hp && shy(n)) ??
      [...standing(now)].filter(shy).sort((a, c) => foes[a].hp - foes[c].hp)[0]
    if (next === undefined) break
    const spare = up((struck[id] - before.foes[id].hp) * spareTimes[id]),
      nerve = nerveOf(b, foes[next])!,
      runs = spare >= nerve
    scares.push({ id: next, spare, nerve, runs })
    if (!runs) continue
    foes[next] = { ...foes[next], hp: 0, fled: true }
    if (!traitOf(foes[next], 'herd')) continue
    const { name } = basics(foes[next])
    let n = 0
    foes.forEach((f, id) => {
      if (!f.hp || basics(f).name !== name) return
      foes[id] = { ...f, hp: 0, fled: true }
      n++
    })
    if (n) marks.push({ trait: 'herd', foe: next, n })
  }
  return { foes, scares }
}
export type Fed = { from: number; to: number; amount: number }
// After all damage. A fallen heart takes the rest with it. A standing one is
// fed by every creature in front that is still standing, up to its maximum. In
// a fight with no heart, a made-up creature feeds whichever other lacks the most.
function feed(before: Field, after: Field, rose: number[]) {
  let foes = after.foes
  const fed: Fed[] = []
  const hearts = foes.flatMap((f, id) => (basics(f).heart ? [id] : []))
  const heart = hearts.find((id) => foes[id].hp)
  if (hearts.length && heart === undefined) return { foes: wither(foes), fed }
  for (const from of standing(before)) {
    const { hp, feeds = 0 } = foes[from]
    if (!hp || !feeds || rose.includes(from)) continue
    const lacks = (id: number) => foes[id].max - foes[id].hp
    const to =
      heart ??
      // Slipped Bank's root has nobody to feed.
      (foes[from].made ? foes : [])
        .flatMap((f, id) => (f.hp && id !== from ? [id] : []))
        .sort((x, y) => lacks(y) - lacks(x) || x - y)[0]
    if (to === undefined) continue
    const amount = Math.min(feeds, lacks(to))
    if (!amount) continue
    foes = foes.map((f, id) => (id === to ? { ...f, hp: f.hp + amount } : f))
    fed.push({ from, to, amount })
  }
  return { foes, fed }
}
const wither = (foes: Foe[]) =>
  foes.map((f) => (f.hp ? { ...f, hp: 0, withered: true } : f))
export function lanes(f: Field): Part[] {
  const made = f.foes.some((x) => x.made)
  return f.front.map((id, lane) => {
    if (id === null) return { hit: 0, empty: true }
    const { weak, tough } = f.foes[id]
    const hit = hitOn(f.foes[id], f.front, id, lane)
    const stun = hit > 0 && holds(f.foes[id])
    const part = { weak, tough, hit, ...(stun && { stun }) }
    return made ? { ...part, ...guarded(f, id) } : part
  })
}
// What traits put between a strike and this creature.
function guarded(f: Field, id: number): Partial<Part> {
  const foe = f.foes[id],
    harden = foe.hard && traitOf(foe, 'harden')
  const shares = f.front.flatMap((x, lane) => {
    if (x === null || x === id) return []
    const beside = f.front[lane - 1] === id || f.front[lane + 1] === id
    const t = beside && traitOf(f.foes[x], 'shelter')
    return t ? [{ times: t.times, by: x }] : []
  })
  shares.sort((a, c) => a.times - c.times)
  return {
    ...(stanceOf(foe)?.under && { under: true }),
    ...(shares.length && { less: shares[0] }),
    ...(harden && { hard: { as: foe.hard!, times: harden.times } }),
  }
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
      ...[...sentBack].filter((id) => basics(f.foes[id]).heart),
      ...f.queue.filter((id) => f.foes[id].hp),
      ...[...sentBack].filter((id) => !basics(f.foes[id]).heart),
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
  if (a === c || !canMove(b, a) || !canMove(b, c) || !b.hp[a]) return b
  if (!b.plan.order.includes(c)) return b
  const order = b.plan.order.map((i) => (i === a ? c : i === c ? a : i))
  return edit(b, { ...b.plan, order })
}
export function choose(b: Battle, i: number, choice: Choice | null) {
  if (!b.hp[i] || (choice && b.wait[i][choice.slot] !== 0)) return b
  if (choice && b.gear?.bound[i]) return b
  const plan: Plan = {
    ...b.plan,
    choices: b.plan.choices.map((x, h) => (h === i ? choice : x)),
  }
  if (b.gear && plan.spends) {
    // Resources that do not suit the new action go back in the bag.
    const face = choice ? kitOf(b)[i][choice.slot] : undefined
    plan.spends = plan.spends.filter((s) => s.hero !== i || fits(s.id, face))
  }
  return edit(b, plan)
}
export function multiplier(p: Part, e: string, claw = 2) {
  if (p.hidden || p.empty || p.resist === e) return 0
  if (p.weak === e || p.weak === 'All') return claw
  return p.tough && p.tough !== e ? 0.5 : 1
}
// The same, with any trait that makes this weapon or this creature weaker.
export const through = (p: Part, e: string, claw = 2) =>
  multiplier(p, e, claw) * (p.hard?.as === e ? p.hard.times : 1)
export function targets(f: Face, who: number, b: Battle, position: number) {
  return b.hp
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
  if (face.aim !== 'side') return !here.empty && !here.under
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
// One action happening this round. A hero has one, and Tendril adds another.
export type Act = {
  hero: number
  choice: Choice
  face: Face
  spent: Tuned[]
  error: string
  // The creature this hero is inside, or -1.
  inside: number
  // Lanes the strike reaches, and its damage to each of them.
  lanes: number[]
  hits: number[]
  // Whether it hit a weak spot.
  weak: boolean
}
const sum = (items: Tuned[], amount: keyof Tuned['n']) =>
  items.reduce((n, x) => n + (x.n[amount] ?? 0), 0)
const product = (items: Tuned[], amount: keyof Tuned['n']) =>
  items.reduce((n, x) => n * (x.n[amount] ?? 1), 1)
const does = (items: Tuned[], trait: NonNullable<Tuned['does']>[number]) =>
  items.some((x) => x.does?.includes(trait))

export function preview(raw: Battle) {
  const b = arrange(raw),
    g = b.gear,
    wide = partyGear(b),
    // Whether any creature trait is in play.
    odd = special(b)
  const marks: Mark[] = []
  if (odd)
    for (const id of new Set(b.front))
      if (id !== null && traitOf(b.foes![id], 'burrow') && stanceOf(b.foes![id])?.under)
        marks.push({ trait: 'burrow', foe: id, n: 1 })
  const kit = kitOf(b),
    { choices, order } = b.plan
  const each = b.hp.map((_, i) => i)
  const pos = each.map((i) => order.indexOf(i))
  const faces = choices.map((c, i) => (c ? kit[i][c.slot] : undefined))
  const zero = () => each.map(() => 0)
  const heals = zero(),
    shield = zero(),
    boost = zero(),
    damage = zero(),
    loss = zero(),
    cost = zero(),
    // Shield a hero holds from an action that lets the rest carry over.
    carries = zero()
  // Boss pieces, by what they play out as.
  const uses = g ? (b.plan.uses ?? []) : [],
    played = uses.map((use) => ({ use, item: acting(g!, use)! }))
  const useErrors = g ? pieceErrors(b) : []
  const throws = (g && b.plan.throws) || []
  const gearError = useErrors.find(Boolean) || (throws.length ? throwError(b) : '')
  const act = (hero: number, choice: Choice, main: boolean): Act => ({
    hero,
    choice,
    face: kit[hero][choice.slot],
    spent: g && main ? spentOn(b, hero).map((s) => itemOf(g, s.id)) : [],
    error: '',
    inside: odd ? insideOf(b, hero) : -1,
    lanes: [],
    hits: [],
    weak: false,
  })
  const acts = choices.flatMap((c, i) => (c && b.hp[i] ? [act(i, c, true)] : []))
  for (const { use, item } of played)
    if (item?.target === 'action' && use.choice && b.hp[use.at!])
      acts.push(act(use.at!, use.choice, false))

  function plan(a: Act) {
    const { hero: i, choice: c, face: f, spent } = a
    if (b.wait[i][c.slot]) return 'Still resting'
    const shieldOf = (id: number, n: number) => (shield[id] += n)
    const times = f.repeat ?? 1
    if (a.inside >= 0) {
      if (!isAttack(f)) return 'Can only strike from inside'
      shieldOf(i, (f.guard ?? 0) * times)
      return ''
    }
    if (isAttack(f)) {
      if (b.parts[pos[i]].hidden) return places[pos[i]] + ' is hidden'
      if (f.aim === 'side') {
        if (Math.abs(c.side ?? 0) !== 1 || !b.parts[pos[i] + c.side!])
          return 'Choose a new side'
        if (b.parts[pos[i] + c.side!].hidden) return 'Second place hidden'
      }
      if (!reaches(b.parts, pos[i], f, c.side)) return 'Nothing to hit here'
      shieldOf(i, (f.guard ?? 0) * times)
      return ''
    }
    const target = c.target
    const ids = f.aim === 'all' ? order.filter((h) => b.hp[h]) : [i]
    if (!['self', 'all'].includes(f.aim)) {
      if (target == null || !targets(f, i, b, pos[i]).includes(target))
        return 'Choose a valid ally'
      if (f.effect === 'Boost') {
        const theirs = acts.filter((x) => x.hero === target)
        if (theirs.length && !theirs.some((x) => isAttack(x.face)))
          return nameOf(b, target) + ' needs a strike'
      }
      if (f.aim === 'pair') ids.push(target)
      else ids[0] = target
    }
    if (f.effect === 'Heal') ids.forEach((h) => (heals[h] += f.power * times))
    else if (f.effect === 'Boost')
      ids.forEach((h) => (boost[h] += (f.power + sum(spent, 'boost')) * times))
    else {
      ids.forEach((h) => {
        shieldOf(h, (f.power + sum(spent, 'shield')) * times)
        carries[h] = Math.max(carries[h], sum(spent, 'carry'))
      })
      const beside = g ? heroGear(b, i, 'neighbors') * times : 0
      if (beside)
        for (const h of [order[pos[i] - 1], order[pos[i] + 1]])
          if (h !== undefined && b.hp[h]) shieldOf(h, beside)
    }
    return ''
  }
  acts.forEach((a) => (a.error = plan(a)))
  const errors = each.map((i) => {
    if (!b.hp[i]) return ''
    const mine = acts.filter((a) => a.hero === i)
    if (!choices[i]) {
      // Tight coil, or a made-up hero with nothing to do here, sits it out.
      const idle = (g || b.roster) && !options(b, i, kit).length
      return idle ? '' : 'Choose an action'
    }
    if (!g) return mine[0].error
    if (g.bound[i]) return nameOf(b, i) + ' cannot act'
    if (b.locked[i] && movedLane(b, i) && !canMove(b, i))
      return nameOf(b, i) + ' is held in place'
    const wrong = spentOn(b, i).find((s) => !fits(s.id, faces[i]))
    if (wrong) return itemOf(g, wrong.id).name + ' does not fit this action'
    return mine.find((a) => a.error)?.error ?? ''
  })

  // What the whole party gets before anyone strikes.
  let partyPower = wide.power,
    // Artifacts that multiply, and how often each hero used one with a limit.
    timing = [
      ...wide.times.map((item) => ({ item, times: item.n.times! })),
      ...(fallen(b) ? wide.fallen : []).map((item) => ({ item, times: item.n.fallen! })),
    ],
    timed: Record<string, number> = {},
    shieldTimes = 1,
    foesHeal = 0
  const heroTimes = each.map((): number[] => []),
    drains = zero(),
    takes = each.map(() => 1)
  if (g) {
    each.forEach((i) => {
      if (!b.hp[i]) return
      shield[i] += g.carry[i]
      cost[i] += wide.cost
    })
    for (const { use, item } of played) {
      const { n } = item ?? { n: {} }
      partyPower += n.power ?? 0
      shieldTimes *= n.shields ?? 1
      foesHeal += n.foesHeal ?? 0
      if (item?.target === 'none' && n.shield)
        each.forEach((i) => b.hp[i] && (shield[i] += n.shield!))
      if (item?.target === 'hero') {
        drains[use.at!] += n.drain ?? 0
        takes[use.at!] *= n.takes ?? 1
      }
      if (item?.target === 'heroes') {
        cost[use.at!] += n.cost ?? 0
        if (n.times !== undefined) heroTimes[use.to!].push(n.times)
      }
    }
    for (const a of acts) cost[a.hero] += sum(a.spent, 'cost')
    each.forEach((i) => {
      cost[i] = up(cost[i])
      shield[i] = up(shield[i] * shieldTimes)
    })
  }

  const before = field(b),
    struck = before.foes.map(() => 0),
    struckBy = (a: Act, id: number) =>
      a.hits.some((n, lane) => n > 0 && before.front[lane] === id)
  let pieceDamage = 0
  for (const [i, { use, item }] of played.entries()) {
    if (!item?.n.lane || useErrors[i]) continue
    const part = b.parts[use.at!]
    const n = part.under
      ? 0
      : up(through(part, item.as ?? '') * item.n.lane * (part.less?.times ?? 1))
    const id = before.front[use.at!]
    if (id === null) continue
    struck[id] += n
    pieceDamage += n
  }
  // Strikes land left lane to right. That only matters to Bone, which helps
  // every strike after it, and to a hero's first strike.
  let after = 0
  // Creatures a strike has already reached, for bark plates, and new cracks.
  const plated = new Set<number>(),
    cracks = before.foes.map((f) => f.cracks ?? 0)
  const used = each.map(() => false)
  for (const h of order)
    for (const a of acts) {
      const { face: f, spent } = a
      if (a.hero !== h || !isAttack(f) || errors[h]) continue
      const at = pos[h],
        side = f.aim === 'side' ? a.choice.side : undefined
      const kinds = [f.effect, ...spent.flatMap((x) => x.as ?? [])]
      const inside = a.inside >= 0
      const on = (lane: number) =>
        inside
          ? traitOf(before.foes[a.inside], 'swallow')!.times
          : Math.max(...kinds.map((e) => through(b.parts[lane], e, f.claw)))
      const soft = (lane: number) =>
        !inside && kinds.some((e) => multiplier(b.parts[lane], e, f.claw) > 1)
      a.hits = b.parts.map(() => 0)
      // From inside, a strike always lands on that creature, once.
      const own = inside
        ? before.front[at] === a.inside ? at : before.front.indexOf(a.inside)
        : at
      const direct = side && !inside ? [at, at + side] : [own]
      a.lanes = direct
      const power =
        f.power +
        boost[h] * (f.pearl ?? 1) +
        partyPower +
        sum(spent, 'power') +
        (g && !movedLane(b, h) ? heroGear(b, h, 'stayed') : 0)
      const times = [
        ...heroTimes[h],
        ...spent.flatMap((x) => x.n.times ?? []),
      ]
      for (let k = 0; k < (f.repeat ?? 1); k++) {
        const first = !used[h]
        const full = Math.max(0, power + after + (first && g ? g.store[h] : 0))
        const opening =
          first && g && !g.struck[h] ? heroGear(b, h, 'first') || 1 : 1
        const due = timing.filter(({ item }) => {
          const key = item.id + ':' + h
          if (!unused(g!, item, key, timed[key])) return false
          if (item.n.limit) timed[key] = (timed[key] ?? 0) + 1
          return true
        })
        const boosted = stack([...times, ...due.map((x) => x.times), opening])
        const plain = (lane: number, share: number) =>
          on(lane) * full * boosted * share
        // Creatures this strike reaches, for traits that count strikes.
        const met = new Set<number>()
        const deal = (lane: number, share = 1) => {
          const id = before.front[lane]
          if (!odd || id === null) return up(plain(lane, share))
          const foe = before.foes[id]
          const bark = plated.has(id) ? undefined : traitOf(foe, 'bark')
          const { less, hard } = b.parts[lane]
          const all = plain(lane, share),
            part = all * (less?.times ?? 1),
            n = up(part * (bark?.times ?? 1))
          const spared = (trait: Mark['trait'], by: number, n: number) => {
            if (n > 0) marks.push({ trait, foe: by, hero: h, n })
          }
          if (less) spared('shelter', less.by, up(all) - up(part))
          if (hard && !inside) {
            const raw = Math.max(...kinds.map((e) => multiplier(b.parts[lane], e, f.claw)))
            spared('harden', id, up((all / (on(lane) || 1)) * raw) - up(all))
          }
          if (!n) return 0
          if (bark) spared('bark', id, up(part) - n)
          met.add(id)
          return n + up((traitOf(foe, 'cracks')?.n ?? 0) * cracks[id])
        }
        for (const lane of direct) a.hits[lane] += deal(lane)
        // Each Sinew takes one more lane, where it hurts most.
        const reached = [...direct]
        for (const x of spent) {
          if (!x.n.beside || inside) continue
          const open = reached
            .flatMap((l) => [l - 1, l + 1])
            .filter((l) => !reached.includes(l) && b.parts[l] && on(l))
            .sort((l, r) => on(r) - on(l) || l - r)
          if (!open.length) continue
          a.hits[open[0]] += deal(open[0], x.n.beside)
          reached.push(open[0])
        }
        a.lanes = reached
        used[h] = true
        for (const id of met) {
          const foe = before.foes[id],
            thorns = traitOf(foe, 'thorny')
          plated.add(id)
          if (thorns?.n) {
            cost[h] += up(thorns.n)
            marks.push({ trait: 'thorny', foe: id, hero: h, n: up(thorns.n) })
          }
          if (
            traitOf(foe, 'cracks') &&
            reached.some((l) => before.front[l] === id && soft(l))
          ) {
            cracks[id]++
            marks.push({ trait: 'cracks', foe: id, hero: h, n: 1 })
          }
        }
        after += sum(spent, 'after')
      }
      a.weak = a.lanes.some((lane) => a.hits[lane] > 0 && soft(lane))
      a.hits.forEach((n, lane) => {
        const id = before.front[lane]
        if (id === null) return
        damage[h] += n
        struck[id] += n
      })
    }
  const besides = (id: number) =>
    new Set(
      before.front.flatMap((x, lane) =>
        x === id ? [before.front[lane - 1], before.front[lane + 1]] : [],
      ),
    )
  const onto = (a: Act, id: number) =>
    a.hits.reduce((n, x, lane) => n + (before.front[lane] === id ? x : 0), 0)
  if (odd)
    for (const a of acts) {
      if (a.face.effect !== 'Burn' && !a.spent.some((x) => x.as === 'Burn'))
        continue
      for (const id of standing(before)) {
        const t = traitOf(before.foes[id], 'tinder')
        if (!t || !onto(a, id)) continue
        for (const next of besides(id)) {
          if (next === null || next === undefined || next === id) continue
          const n = up(onto(a, id) * t.share)
          struck[next] += n
          damage[a.hero] += n
          marks.push({ trait: 'tinder', foe: id, hero: a.hero, n })
        }
      }
    }
  if (g) {
    // Spare damage from every strike with a Spore sac, all at once.
    const direct = [...struck]
    for (const a of acts) {
      const share = sum(a.spent, 'splash')
      if (!share || !a.hits.length) continue
      for (const id of standing(before)) {
        const spare = direct[id] - before.foes[id].hp
        if (spare <= 0 || !struckBy(a, id)) continue
        const own = onto(a, id)
        for (const next of besides(id)) {
          if (next === null || next === undefined || next === id) continue
          const n = up(Math.min(spare, own) * share)
          struck[next] += n
          damage[a.hero] += n
        }
      }
    }
  }
  const hurt: Field = {
    ...before,
    foes: before.foes.map((f, id) => ({
      ...f,
      hp: Math.max(0, f.hp - struck[id]),
    })),
  }
  const spareTimes = before.foes.map((_, id) =>
    acts.reduce(
      (n, a) => (a.spent.length && struckBy(a, id) ? n * product(a.spent, 'scare') : n),
      1,
    ),
  )
  const { foes: back, rose } = odd
    ? comeBack(hurt.foes, before.foes)
    : { foes: hurt.foes, rose: [] }
  for (const id of rose) marks.push({ trait: 'shed', foe: id, n: back[id].hp })
  const scared = scare(b, before, { ...hurt, foes: back }, struck, spareTimes, marks),
    { scares } = scared
  const fedFoes = feed(before, { ...hurt, foes: scared.foes }, rose),
    { fed } = fedFoes
  const foes = foesHeal
    ? fedFoes.foes.map((f) =>
        f.hp ? { ...f, hp: Math.min(f.max, f.hp + up(foesHeal)) } : f,
      )
    : fedFoes.foes
  const total = damage.reduce((x, y) => x + y, 0) + pieceDamage,
    // A party that clears the field cancels every hit.
    canceled = !foes.some((f) => f.hp)
  // Survivors hit back. A burst replaces the hit of a creature that falls.
  // One that runs away does neither.
  const hits = b.parts.map((part, lane) => {
    const id = before.front[lane]
    if (canceled || id === null) return 0
    if (!b.foes) return part.hit
    // It fell this round, even though it is back.
    if (rose.includes(id)) return 0
    const { hp, fled, burst = 0 } = foes[id]
    const hit = hp ? hitOn(foes[id], before.front, id, lane) : fled ? 0 : burst
    const left = hit && g ? softened(b, lane, hit) : hit
    if (!hp || !throws.some((x) => x.foe === id)) return left
    if (left) marks.push({ trait: 'greedy', foe: id, hero: order[lane], n: left })
    return 0
  })
  if (g) {
    for (const a of acts) {
      if (!a.hits.length) continue
      heals[a.hero] += up(damage[a.hero] * sum(a.spent, 'drain'))
      if ([...standing(before)].some((id) => struckBy(a, id) && !hurt.foes[id].hp))
        heals[a.hero] += sum(a.spent, 'mend')
    }
    each.forEach((i) => {
      heals[i] = up((heals[i] + damage[i] * drains[i]) * wide.heals)
      if (pos[i] >= 0) hits[pos[i]] = up(hits[pos[i]] * takes[i])
    })
  }
  // A sting wears off with any healing, and like an item it never takes a
  // hero's last health.
  const stung = b.stung ? b.stung.map((n, i) => (b.hp[i] && !heals[i] ? n : 0)) : zero()
  stung.forEach((n, i) => {
    cost[i] += n
    if (n) marks.push({ trait: 'sting', foe: -1, hero: i, n })
  })
  // An item never takes a hero's last health.
  const mended = b.hp.map((v, i) =>
    v
      ? Math.min(
          maxOf(b, i),
          (cost[i] ? Math.max(1, v - cost[i]) : v) + heals[i],
        )
      : 0,
  )
  const hp = mended.map((v, i) => {
    const hit = hits[pos[i]]
    loss[i] = v ? Math.max(0, hit - shield[i]) : 0
    const id = odd && hit ? before.front[pos[i]] : null
    const needle = id !== null && foes[id].hp && traitOf(foes[id], 'needle')
    if (v && needle && loss[i] < Math.min(hit, up(needle.n))) {
      const least = Math.min(hit, up(needle.n))
      marks.push({ trait: 'needle', foe: id, hero: i, n: least - loss[i] })
      loss[i] = least
    }
    return Math.max(0, v - loss[i])
  })
  // Pieces that hurt a creature at the end of the round.
  const late = before.foes.map(() => 0)
  let final = foes
  if (g && !canceled) {
    for (const { use, item } of played) {
      const id = before.front[item?.target === 'hero' ? pos[use.at!] : use.at!]
      if (id === null || id === undefined) continue
      if (item?.n.reflect) late[id] += up(loss[use.at!] * item.n.reflect)
      if (item?.n.bleed) late[id] += item.n.bleed
    }
    for (const { id, n } of g.bleeds) late[id] += n
    if (late.some(Boolean)) {
      final = foes.map((f, id) =>
        f.hp && late[id] ? { ...f, hp: Math.max(0, f.hp - up(late[id])) } : f,
      )
      if (odd) {
        const again = comeBack(final, foes)
        final = again.foes
        for (const id of again.rose)
          marks.push({ trait: 'shed', foe: id, n: final[id].hp })
      }
      if (
        final.some((f, id) => !f.hp && foes[id].hp && basics(f).heart) &&
        !final.some((f) => f.hp && basics(f).heart)
      )
        final = wither(final)
    }
  }
  final = odd
    ? final.map((f, id) => (cracks[id] ? { ...f, cracks: cracks[id] } : f))
    : final
  const kept = g ? (usesWith(b, 'saved').length ? saved(b) : unspent(b)) : []
  const ending = odd
    ? endRound(final, { before, order, acts, struck, loss, hp, bag: kept, stung })
    : undefined
  if (ending) {
    final = ending.foes
    marks.push(...ending.marks)
    ending.marks.length = 0
  }
  const left = final.reduce((n, f) => n + f.hp, 0)
  // A creature that falls, runs or splits holds no one.
  const gripped = hp.map((v, i) => {
    const id = before.front[pos[i]]
    return (
      !!(v && loss[i] && b.parts[pos[i]].stun) &&
      (!b.foes || (!!final[id!].hp && !ending?.parted.includes(id!)))
    )
  })
  const locked = gripped.map(
    (x, i) => x || (!!ending && final.some((f) => f.hp && f.ate?.hero === i)),
  )
  const next = b.foes
    ? settle(
        {
          foes: final,
          front: ending?.front ?? before.front,
          queue: ending?.queue ?? before.queue,
        },
        order,
        hp,
      )
    : null
  if (next && ending) {
    next.order = shove(next.order, ending, locked)
    marks.push(...ending.marks)
  }
  // Stances that follow for certain, such as a daze after a blocked charge or
  // a squeeze after a hold, and creatures whose next hit is on a hero they hold.
  const settled: Partial<Record<number, StanceId>> = {}
  const gripping: number[] = []
  // Creatures that keep their stance, and what the giant's places do next
  // round whatever it rolls.
  const keeps: number[] = []
  const places_: Partial<Record<number, 'asleep' | 'dazed' | 'keep'>> = {}
  const stopped = (lane: number) =>
    hits[lane] > 0 && shield[order[lane]] >= hits[lane]
  const skull = !!g && does(played.flatMap((x) => x.item ?? []), 'daze')
  standing(before).forEach((id) => {
    const foe = before.foes[id]
    if (!final[id].hp || !b.foes) return
    const then = stanceOf(foe)?.then,
      to = then?.to as StanceId
    if (then?.when === 'always') settled[id] = to
    const held = order.find((h, lane) => before.front[lane] === id && gripped[h])
    if (next && then?.when === 'held' && held !== undefined) {
      settled[id] = to
      gripping.push(id)
      // The next hit stays on that hero, whichever lane they end up in.
      const aim = next.order.indexOf(held) - next.field.front.indexOf(id)
      next.field.foes = next.field.foes.map((f, n) =>
        n === id ? { ...f, aim } : f,
      )
    }
    const hitting = before.front.flatMap((x, lane) =>
      x === id && hits[lane] ? [lane] : [],
    )
    const blocked = hitting.length > 0 && hitting.every(stopped)
    if (skull && blocked) settled[id] = 'dazed'
    if (then?.when === 'blocked' && blocked) settled[id] = to
  })
  Object.assign(settled, ending?.settled)
  if (g) {
    if (skull && !b.foes)
      b.parts.forEach((_, lane) => {
        if (stopped(lane)) places_[lane] = 'dazed'
      })
    const set = (lane: number, to: 'asleep' | 'keep') => {
      const id = before.front[lane]
      if (id === null || !final[id].hp) return
      if (!b.foes) {
        if (to === 'asleep' || !places_[lane]) places_[lane] = to
      } else if (to === 'asleep') settled[id] = 'asleep'
      else if (settled[id] !== 'dazed' && settled[id] !== 'asleep') {
        delete settled[id]
        if (!keeps.includes(id)) keeps.push(id)
      }
    }
    for (const a of acts)
      for (const lane of a.lanes) {
        if (does(a.spent, 'keep')) set(lane, 'keep')
        if (does(a.spent, 'sleep')) set(lane, 'asleep')
      }
    for (const { use, item } of played)
      if (item?.target === 'creature') {
        if (does([item], 'keep')) set(use.at!, 'keep')
        if (does([item], 'sleep')) set(use.at!, 'asleep')
      }
  }
  // Heroes who will have no action next round.
  const bound = each.map(
    (i) =>
      hp[i] > 0 &&
      played.some(({ use, item }) => item?.n.bind && order[use.at!] === i),
  )
  return {
    bound,
    faces,
    pos,
    errors,
    useErrors,
    gearError,
    valid: errors.every((x) => !x) && !gearError,
    // Heroes still without an action.
    todo: errors.filter((x, i) => x && !choices[i]).length,
    acts,
    timed,
    hp,
    mended,
    heals,
    shield,
    carries,
    boost,
    damage,
    // Health an item takes from each hero as the round starts.
    cost,
    loss,
    total,
    left,
    // The party cleared the field before anything could hit back.
    canceled,
    // Health actually removed by attacks, without the spare damage or the
    // health of creatures that ran.
    dealt: hurt.foes.reduce((n, f, id) => n + before.foes[id].hp - f.hp, 0),
    scares,
    // Who feeds the heart this round and how much. foes already counts it.
    fed,
    settled,
    gripping,
    keeps,
    places: places_,
    // Everything a creature trait did this round.
    marks,
    // Who will be stung, extra rest, and the bag after any resource is taken.
    stung: ending?.stung ?? stung,
    sapped: ending?.sapped ?? zero(),
    bag: ending?.bag ?? kept,
    // Creatures a split has just made.
    born: ending?.born ?? [],
    odd,
    struck,
    // Health lost at the very end of the round, after the creatures hit.
    late,
    foes: final,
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
export function resolve(b: Battle): Battle {
  const p = preview(b)
  if (!p.valid) throw new Error('Incomplete plan')
  const rest = new Map<string, number>()
  for (const { hero, choice, face, spent, weak } of p.acts) {
    const eased = spent.filter((x) => x.n.restOnWeak !== undefined)
    let n = face.rest + up(sum(spent, 'rest'))
    if (weak && eased.length)
      n = Math.min(n, ...eased.map((x) => up(x.n.restOnWeak!)))
    rest.set(hero + ':' + choice.slot, face.tireless ? 0 : n + p.sapped[hero])
  }
  const wait = b.wait.map((row, i) =>
    row.map((n, slot) => rest.get(i + ':' + slot) ?? Math.max(0, n - 1)),
  )
  const plan = fresh(p.next?.order ?? b.plan.order, b.hp.length)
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
    ...(p.odd && { stung: p.stung }),
    ...(b.gear && { gear: spentGear(b, p) }),
  }
}
// The party's gear after a round.
function spentGear(b: Battle, p: Forecast): Gear {
  const g = b.gear!,
    { uses = [], order } = b.plan
  const s = arrange(b)
  const wide = partyGear(b)
  const readied = usesWith(b, 'ready').length > 0
  const struckNow = b.hp.map((_, h) =>
    p.acts.some((a) => a.hero === h && a.hits.length),
  )
  const spare = b.hp.map((_, h) =>
    p.hp[h] ? Math.max(0, p.shield[h] - p.hits[p.pos[h]]) : 0,
  )
  const grown = { ...g.grown }
  for (const { hero, choice } of p.acts) {
    const at = hero + ':' + choice.slot
    grown[at] = (grown[at] ?? 0) + 1
  }
  const played = uses.map((use) => ({ use, item: acting(g, use)! }))
  const bleeds = [...g.bleeds],
    bound = g.bound.map((n) => Math.max(0, n - 1)),
    glow = new Set<number>()
  for (const { use, item } of played) {
    if (item.n.bleed)
      bleeds.push({ id: s.front?.[use.at!] ?? 0, n: item.n.bleed })
    if (item.n.bind) bound[order[use.at!]] = up(item.n.bind)
  }
  for (const a of p.acts)
    if (does(a.spent, 'glimpse'))
      for (const lane of a.lanes) {
        const at = s.front ? s.front[lane] : lane
        if (at !== null) glow.add(at)
      }
  // Empty shell cannot repeat a piece with a limit.
  const used = uses
    .filter((u) => !does([itemOf(g, u.id)], 'echo') && !itemOf(g, u.id).n.limit)
    .at(-1)
  const times = { ...g.times }
  for (const { id } of uses) if (itemOf(g, id).n.limit) times[id] = (times[id] ?? 0) + 1
  for (const a of g.artifacts)
    if (
      itemOf(g, a.id).n.repeat &&
      itemOf(g, a.id).n.limit &&
      p.acts.some((x) => x.hero === a.hero && x.choice.slot === a.slot)
    )
      times[a.id + ':' + a.hero] = (times[a.id + ':' + a.hero] ?? 0) + 1
  for (const [key, n] of Object.entries(p.timed)) times[key] = (times[key] ?? 0) + n
  return {
    ...g,
    bag: p.bag,
    pieces: g.pieces.map(({ id, wait }) => ({
      id,
      wait: uses.some((u) => u.id === id)
        ? up(itemOf(g, id).recharge!)
        : readied
          ? 0
          : Math.max(0, wait - 1),
    })),
    last: used ? used.id : g.last,
    carry: spare.map((n, h) => up(n * Math.max(p.carries[h], wide.carry))),
    store: spare.map(
      (n, h) =>
        (struckNow[h] ? 0 : g.store[h]) +
        up(
          n *
            sum(
              p.acts.flatMap((a) => (a.hero === h ? a.spent : [])),
              'store',
            ),
        ),
    ),
    struck: g.struck.map((x, h) => x || struckNow[h]),
    times,
    bound,
    grown,
    bleeds: bleeds.filter(({ id }) => p.foes[id].hp),
    glow: [...glow].filter((id) => !b.foes || p.foes[id].hp),
  }
}
