// Which body part a wide creature has in each lane.
import { describe, it, expect } from 'vitest'
import { kinds, stancesOf } from '../src/creatures'
import { partName, type Foe } from '../src/foes'
import { readCreature, copyOf } from '../src/lab/creatures'

const foe = (kind: Foe['kind'], stance: string) => ({ kind, stance }) as Foe
const across = (f: Foe, lanes: number) =>
  Array.from({ length: lanes }, (_, lane) => partName(f, Array(lanes).fill(0), 0, lane))

describe('body parts', () => {
  it('names one for each lane in every stance of a wide creature', () => {
    for (const kind of ['boar', 'vine'] as const)
      for (const id of [...Object.keys(stancesOf(kind)), 'asleep']) {
        const named = across(foe(kind, id), kinds[kind].wide!)
        expect(new Set(named).size).toBe(kinds[kind].wide)
        // Short enough for a third of a narrow phone.
        for (const part of named) expect(part!.length).toBeLessThanOrEqual(12)
      }
  })
  it('shows the ends, then the middle, as lanes close', () => {
    expect(across(foe('vine', 'lash'), 2)).toEqual(['Left whip', 'Right whip'])
    expect(across(foe('vine', 'lash'), 1)).toEqual(['Head'])
    expect(across(foe('boar', 'swing'), 1)).toEqual(['Tusks'])
  })
  it('names nothing on a one-lane creature', () => {
    expect(across(foe('beetle', 'lunge'), 1)).toEqual([undefined])
  })
  it('keeps the names of a made-up creature, with plain ones if it has none', () => {
    const made = readCreature({ ...copyOf('vine'), name: 'Rope' })!
    expect(made.poses?.coil).toEqual(kinds.vine.poses!.coil)
    const bare = readCreature({ ...made, parts: undefined, poses: undefined })!
    expect(across({ ...foe('made', 'lash'), made: bare }, 3)).toEqual(['Head', 'Body', 'Tail'])
  })
})
