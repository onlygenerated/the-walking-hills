import { lanes, setupSkirmish } from './combat.ts'
import {
  doze,
  kinds,
  rollStances,
  sleepOdds,
  type Foe,
  type Kind,
} from './foes.ts'
import { random } from './random.ts'
import { key, type Run } from './run.ts'

// Pike, Warden and Cinder.
export const party = [0, 1, 2]
const some = (kind: Kind) => (hp: number) => ({ kind, hp, wide: kinds[kind].wide })
const beetle = some('beetle')
const puffcap = some('puffcap')
const boar = some('boar')
const vine = some('vine')
const orchid = some('orchid')
const root = some('root')
export const fights = {
  edge: {
    name: 'Hollow’s Edge',
    roster: [beetle(16), puffcap(14), puffcap(14)],
  },
  hollow: {
    name: 'Glowcap Hollow',
    roster: [beetle(17), beetle(17), puffcap(15), puffcap(15)],
  },
  // The boar and the beetle open in front and the puffcap waits.
  wallow: {
    name: 'Mossback Wallow',
    roster: [boar(32), beetle(16), puffcap(22)],
  },
  boughs: {
    name: 'Low Boughs',
    roster: [vine(50)],
  },
  // A root on each side of the orchid, and a third root waiting.
  floor: {
    name: 'Beating Floor',
    roster: [root(11), orchid(28), root(11), root(11)],
  },
  // Only part of a full run, so it has no button of its own.
  bank: {
    name: 'Slipped Bank',
    roster: [beetle(18), root(14), puffcap(16), beetle(18)],
  },
}
export type FightId = keyof typeof fights
export const fightIds: FightId[] = (Object.keys(fights) as FightId[]).filter(
  (id) => id !== 'bank',
)
// Each fight saves on its own, next to the journey.
// Low Boughs changed shape, so its earlier saves are left behind.
export const fightKey = (id: FightId) =>
  key + '.' + (id === 'boughs' ? 'boughs.2' : id)
// The seed decides who stands where, who waits, every stance and who is found
// asleep. Only the balance tool changes the odds of sleep.
export function startSkirmish(
  seed: number,
  fight: FightId = 'hollow',
  sleep = sleepOdds,
  who = party,
): Run {
  const r = random(seed + 77291)
  const foes: Foe[] = fights[fight].roster.map((f) => ({
    ...f,
    max: f.hp,
    hit: 0,
  }))
  if (fight === 'wallow') {
    // A shuffle could leave the two-lane boar waiting, so only its side varies.
    if (r() < 0.5) [foes[0], foes[1]] = [foes[1], foes[0]]
  } else if (fight !== 'floor')
    for (let i = foes.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[foes[i], foes[j]] = [foes[j], foes[i]]
    }
  return begin(foes, seed, fight, sleep, who)
}
// A fight against these creatures in this order: the first ones that fit are in
// front and the rest wait.
export function begin(
  foes: Foe[],
  seed: number,
  // A fight built in the lab is never shown, so its kind is only a label.
  kind = 'made' as FightId,
  sleep = sleepOdds,
  who = party,
): Run {
  const awake = setupSkirmish(who, rollStances(foes, seed, 1))
  // Only creatures in front can be found asleep.
  const found = doze(awake.foes!, seed, awake.front!, sleep)
  const b = {
    ...awake,
    foes: found,
    parts: lanes({ foes: found, front: awake.front!, queue: awake.queue! }),
  }
  return {
    kind,
    seed,
    stage: 0,
    b,
    mode: 'fight',
    lengths: [],
    offers: [],
  }
}
