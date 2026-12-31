import type { Weapon } from './faces.ts'

export type Kind = 'longbarrow' | 'beetle' | 'puffcap'
type Traits = {
  name: string
  rule: string
  // Extra damage for each other creature of this kind still in the front row.
  swarm?: number
  // Damage to the hero in front when this creature falls, instead of its hit.
  burst?: number
}
export const kinds: Record<Kind, Traits> = {
  longbarrow: { name: 'Longbarrow', rule: '' },
  beetle: {
    name: 'Glow beetle',
    swarm: 3,
    rule: '+3 for each other glow beetle in front',
  },
  puffcap: {
    name: 'Puffcap',
    burst: 4,
    rule: 'when it falls, spores hit the hero in front for 4',
  },
}
export type Foe = {
  kind: Kind
  hp: number
  max: number
  hit: number
  weak?: Weapon
  // Lanes this enemy needs side by side. One if left out.
  wide?: number
}
