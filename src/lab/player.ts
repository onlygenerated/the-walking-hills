// The simulated player. It is the only place that decides how a run is played,
// so a better player can replace it without touching the lab or the report.
//
// It sees one round at a time, plus a rough price for what a creature's trait
// leaves behind, such as a sting or a growing hit. It starts from strong strikes, improves one hero
// at a time, then adds boss pieces and resources that help enough. It takes
// boss pieces and artifacts at random, keeps the newest things in the bag, and
// never saves anything for a later fight on purpose.
import { preview, type Battle, type Choice, type Forecast } from '../combat.ts'
import { isAttack } from '../faces.ts'
import {
  arrange,
  canMove,
  canThrow,
  fits,
  kitOf,
  options,
  spend,
  throwTo,
  unspent,
  usePiece,
  useOptions,
} from '../gear.ts'
import { items } from '../items.ts'
import { random } from '../random.ts'
import { commit } from '../run.ts'
import type { TraitId } from '../traits.ts'
import {
  afterRound,
  artifactHomes,
  bagRoom,
  enter,
  lootAhead,
  packBag,
  startTrip,
  takeArtifact,
  takePiece,
  type Settings,
  type Trip,
} from '../trip.ts'

export const habits = {
  usual: {
    name: 'Takes what it is offered',
    text: 'Always takes a boss piece and an artifact, picked at random. Spends a resource when it clearly helps this round.',
    resource: 4,
    piece: 1,
    gear: true,
    risk: true,
  },
  careful: {
    name: 'Avoids risk',
    text: 'The same, but leaves mixed and cursed artifacts.',
    resource: 4,
    piece: 1,
    gear: true,
    risk: false,
  },
  eager: {
    name: 'Spends freely',
    text: 'Spends a resource as soon as it helps at all.',
    resource: 0.5,
    piece: 0.5,
    gear: true,
    risk: true,
  },
  bare: {
    name: 'Ignores gear',
    text: 'Takes and uses nothing, to show what the party does without gear.',
    resource: 0,
    piece: 0,
    gear: false,
    risk: false,
  },
}
export type Habit = keyof typeof habits
// A run this long in one fight is counted as unfinished.
export const roundCap = 60

function* orders(b: Battle) {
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
function score(b: Battle) {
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
  return p.odd ? v + foresight(b, p) : v
}
// What creature traits leave for later rounds, which this round's health does
// not show. A creature that comes back was still worth felling.
const worth: Partial<Record<TraitId, number>> = {
  swallow: -6,
  pluck: -3,
  sap: -1,
  shove: -0.5,
  simmer: -1.5,
  shed: 1,
  cracks: 1,
}
function foresight(b: Battle, p: Forecast) {
  let v = 0
  for (const { trait, n } of p.marks) v += (worth[trait] ?? 0) * n
  for (const n of p.stung) v -= 2.5 * n
  b.foes?.forEach((f, id) => {
    if (!f.ate) return
    const left = p.foes[id].hp ? (p.foes[id].ate?.left ?? 0) : 0
    v += 0.4 * (f.ate.left - left) + (left ? 0 : 4)
  })
  return v
}
const set = (b: Battle, plan: Partial<Battle['plan']>): Battle => ({
  ...b,
  plan: { ...b.plan, ...plan },
})
function improve(s: Battle, best: number): [Battle, number] {
  const kit = kitOf(s)
  for (const h of s.plan.order) {
    if (!s.hp[h]) continue
    for (const c of options(arrange(s), h, kit)) {
      if (s.plan.spends?.some((x) => x.hero === h && !fits(x.id, kit[h][c.slot])))
        continue
      const t = set(s, {
        choices: s.plan.choices.map((x, i) => (i === h ? c : x)),
      })
      const v = score(t)
      if (v > best) [s, best] = [t, v]
    }
  }
  return [s, best]
}
// The plan for this round.
export function think(b: Battle, habit: Habit = 'usual'): Battle {
  const price = habits[habit]
  let top = -Infinity,
    win = b
  for (const order of orders(b)) {
    let s = set(b, { order })
    const kit = kitOf(s)
    const choices = s.hp.map((_, h): Choice | null => {
      const row = options(s, h, kit)
      const of = (c: Choice) =>
        kit[h][c.slot].power * (kit[h][c.slot].aim === 'side' ? 2 : 1)
      return (
        row
          .filter((c) => isAttack(kit[h][c.slot]))
          .sort((x, y) => of(y) - of(x))[0] ??
        row.find((c) => ['self', 'all'].includes(kit[h][c.slot].aim)) ??
        row[0] ??
        null
      )
    })
    let v
    ;[s, v] = improve(set(s, { choices }), score(set(s, { choices })))
    if (v > top) [win, top] = [s, v]
  }
  if (!price.gear) return win
  const use = () => {
    for (const { id } of b.gear!.pieces) {
      let best = win,
        high = top + price.piece
      for (const u of useOptions(win, id)) {
        const t = usePiece(win, u),
          v = score(t)
        if (v > high) [best, high] = [t, v]
      }
      if (best !== win) [win, top] = [best, high]
    }
  }
  use()
  for (let more = true; more; ) {
    more = false
    let best = win,
      high = top + price.resource
    for (const id of new Set(unspent(win))) {
      const ways = [
        ...win.plan.order.map((h) => spend(win, id, h)),
        ...(win.foes ? canThrow(win).map((foe) => throwTo(win, id, foe)) : []),
      ]
      for (const t of ways) {
        if (t === win) continue
        const v = score(t)
        if (v > high) [best, high] = [t, v]
      }
    }
    if (best !== win) [win, top, more] = [best, high, true]
  }
  use()
  ;[win] = improve(win, top)
  return win
}

// What someone watching a run can note down.
export type Watch = {
  // Resources carried by the next fight's creatures.
  ahead?: (t: Trip, loot: string[]) => void
  offered?: (t: Trip) => void
  taken?: (t: Trip, id: string) => void
  // A planned round, before it is played.
  round?: (t: Trip, planned: Battle) => void
  // A fight has ended, won or lost: the board as it finished and the run after.
  fought?: (before: Trip, after: Trip, end: Battle) => void
}
export type Played = { t: Trip; stuck: boolean }

// Play a whole run. The seed and the settings decide everything.
export function playTrip(
  seed: number,
  habit: Habit = 'usual',
  settings: Settings = {},
  watch: Watch = {},
): Played {
  const r = random(seed + 4242)
  const how = habits[habit]
  const any = <T>(row: T[]) => row[Math.floor(r() * row.length)]
  let t = startTrip(seed, settings)
  while (t.mode !== 'won' && t.mode !== 'lost') {
    if (t.mode === 'ahead') {
      watch.ahead?.(t, lootAhead(t).flatMap((f) => f.loot))
      t = enter(t)
    } else if (t.mode === 'bag')
      t = packBag(t, t.bag.map((_, i) => i).slice(-bagRoom(t)))
    else if (t.mode === 'piece') {
      watch.offered?.(t)
      const id = how.gear ? any(t.offers) : undefined
      if (id) watch.taken?.(t, id)
      t = takePiece(t, id)
    } else if (t.mode === 'artifact') {
      watch.offered?.(t)
      const open = how.gear
        ? t.offers.filter((x) => how.risk || items[x].temper === 'good')
        : []
      if (!open.length) t = takeArtifact(t)
      else {
        const id = any(open)
        const at = any(artifactHomes(t, id))
        watch.taken?.(t, id)
        t = takeArtifact(t, { id, ...at })
      }
    } else {
      const s = think(t.run.b, habit)
      if (!preview(s).valid || s.turn > roundCap) return { t, stuck: true }
      watch.round?.(t, s)
      const was = t
      const run = commit({ ...t.run, b: { ...s, history: [] } })
      t = afterRound(t, run)
      if (run.mode !== 'fight') watch.fought?.(was, t, run.b)
    }
  }
  return { t, stuck: false }
}
