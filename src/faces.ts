export const heroes = ['Pike', 'Warden', 'Cinder', 'Stitch', 'Caller']
export const hpMax = [9, 12, 8, 8, 8]
export const places = ['Horn', 'Jaw', 'Saddle', 'Ridge', 'Tail']
export const weapons = ['Pierce', 'Crush', 'Burn'] as const
export type Weapon = (typeof weapons)[number]
export type Effect = Weapon | 'Heal' | 'Shield' | 'Boost'
export type Aim = 'here' | 'self' | 'ally' | 'any' | 'near' | 'pair' | 'all' | 'side'
export type Face = {
  name: string
  effect: Effect
  power: number
  rest: number
  aim: Aim
  guard?: number
  // Set by artifacts only, never in a kit. Times it happens, what boosts on it
  // are worth, what it deals to a weak spot, and whether it ever rests.
  repeat?: number
  pearl?: number
  claw?: number
  tireless?: boolean
}
const f = (
  name: string,
  effect: Effect,
  power: number,
  rest = 0,
  aim: Aim = 'here',
  guard?: number,
): Face => ({ name, effect, power, rest, aim, guard })
export const kits: Face[][] = [
  [
    f('Jab', 'Pierce', 2),
    f('Thrust', 'Pierce', 4, 1),
    f('Brace', 'Shield', 3, 0, 'self'),
    f('Mend', 'Heal', 2, 1, 'self'),
    f('Cover', 'Shield', 2, 0, 'ally'),
    f('Lunge', 'Pierce', 6, 2),
  ],
  [
    f('Knock', 'Crush', 2),
    f('Break', 'Crush', 3, 1),
    f('Bulwark', 'Shield', 4, 0, 'near'),
    f('Hold fast', 'Shield', 3, 1, 'pair'),
    f('Root', 'Shield', 5, 0, 'self'),
    f('Quake', 'Crush', 3, 2, 'side'),
  ],
  [
    f('Spark', 'Burn', 2),
    f('Flare', 'Burn', 3, 1),
    f('Cinders', 'Burn', 2, 1, 'side'),
    f('Smother', 'Shield', 3, 0, 'self'),
    f('Wildfire', 'Burn', 3, 2, 'side'),
    f('Stoke', 'Boost', 2, 1, 'ally'),
  ],
  [
    f('Needle', 'Pierce', 1),
    f('Patch', 'Heal', 3, 0, 'any'),
    f('Poultice', 'Heal', 5, 2, 'any'),
    f('Bind', 'Shield', 3, 1, 'any'),
    f('Dew', 'Heal', 1, 1, 'all'),
    f('Lancet', 'Pierce', 3, 1),
  ],
  [
    f('Staff', 'Crush', 1),
    f('Call', 'Boost', 2, 0, 'ally'),
    f('Still', 'Shield', 3, 0, 'self'),
    f('Rally', 'Shield', 3, 2, 'all'),
    f('Chorus', 'Boost', 3, 2, 'ally'),
    f('Peal', 'Crush', 3, 1),
  ],
]
export type Upgrade = { hero: number; slot: number; face: Face }
export const upgrades: Upgrade[] = [
  [0, 0, f('Long reach', 'Pierce', 3)],
  [0, 1, f('Fang', 'Pierce', 5, 1, 'here', 2)],
  [0, 5, f('Impale', 'Pierce', 8, 2)],
  [1, 1, f('Split rock', 'Crush', 5, 1)],
  [1, 2, f('Rampart', 'Shield', 4, 0, 'pair')],
  [1, 0, f('Stamp', 'Crush', 2, 0, 'here', 2)],
  [2, 0, f('Embers', 'Burn', 3)],
  [2, 1, f('Sunburst', 'Burn', 5, 1)],
  [2, 3, f('Smoke', 'Shield', 4, 0, 'any')],
  [3, 0, f('Firethorn', 'Burn', 3)],
  [3, 1, f('Suture', 'Heal', 4, 0, 'any')],
  [3, 5, f('Quill', 'Pierce', 4, 1, 'here', 2)],
  [4, 0, f('Reed', 'Pierce', 3)],
  [4, 1, f('Resound', 'Boost', 3, 0, 'ally')],
  [4, 5, f('Thunder', 'Crush', 3, 1, 'side')],
].map(([hero, slot, face]) => ({ hero, slot, face }) as Upgrade)
export function kitFor(taken: number[]) {
  const kit = kits.map((row) => [...row])
  for (const id of taken) {
    const { hero, slot, face } = upgrades[id]
    kit[hero][slot] = face
  }
  return kit
}
export const isAttack = (face?: Face) =>
  face?.aim === 'here' || face?.aim === 'side'
export function description(f: Face) {
  const target = {
    here: '',
    self: 'self',
    any: 'anyone',
    ally: 'ally',
    near: 'neighbor',
    pair: 'both',
    all: 'all',
    side: 'two',
  }[f.aim]
  return [f.effect, f.power, target, f.guard ? '＋' + f.guard + ' shield' : '']
    .filter(Boolean)
    .join(' ')
}
