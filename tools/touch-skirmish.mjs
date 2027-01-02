// Plays every skirmish by touch at 360 x 640. The checks are in tools/touch.
import assert from 'node:assert/strict'
import { run } from './browser.mjs'
import { start, key } from '../src/run.ts'
import { skirmishKit, clean } from './touch/skirmish.mjs'
import { hollowOpening, hollowLosses } from './touch/hollow.mjs'
import { edge } from './touch/edge.mjs'
import { boar } from './touch/boar.mjs'
import { boughs } from './touch/boughs.mjs'
import { floor } from './touch/floor.mjs'
import { trip } from './touch/trip.mjs'

await run(async (p, tap, snap) => {
  const kit = await skirmishKit(p, tap, snap)
  const { read, photo } = kit

  // A journey in progress survives a skirmish next to it.
  const journey = start(101)
  await p.evaluate(
    ([k, s]) => {
      localStorage.setItem(k, JSON.stringify(s))
      localStorage.setItem(k + '.quick', '1')
    },
    [key, journey],
  )
  await p.reload()
  await photo('title')
  assert.equal(await p.locator('.cover button').count(), 9)
  // The fights run in this order because each starts where the last one ended.
  await hollowOpening(kit)
  assert.deepEqual(await read(key), clean(journey))
  await edge(kit)
  await boar(kit)
  await boughs(kit)
  await floor(kit)
  await hollowLosses(kit)
  await tap('Menu')
  await tap('Return to title')
  assert.deepEqual(await read(key), clean(journey))
  await tap('Continue journey')
  assert.equal(await p.locator('.moves button').count(), 5)
  await p.reload()
  await trip(kit)
  console.log('Skirmish passed by touch at 360 x 640.')
})
