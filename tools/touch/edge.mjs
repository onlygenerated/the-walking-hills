// Hollow's Edge, with creatures that run, and the way on to Glowcap Hollow.
import assert from 'node:assert/strict'
import { startSkirmish, fights } from '../../src/skirmish.ts'

export async function edge({
  tap,
  get,
  playOut,
  enter,
  scares,
}) {
  // The first fight leads on to the second and keeps its own save.
  enter('edge')
  assert.equal(
    await playOut(startSkirmish(104, 'edge'), 'careless', 'edge'),
    'won',
  )
  assert(scares() > 0)
  await tap('On to ' + fights.hollow.name)
  enter('hollow')
  assert.equal((await get()).b.turn, 1)
}
