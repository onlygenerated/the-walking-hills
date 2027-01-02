// Low Boughs and the vine snakes.
import assert from 'node:assert/strict'
import { startSkirmish } from '../../src/skirmish.ts'
import { lanes } from '../../src/combat.ts'
import { pose } from '../../src/foes.ts'

export async function boughs({ p, photo, load, playOut, enter, hint }) {
  enter('boughs')
  const first = startSkirmish(101, 'boughs')
  await load(first)
  assert.match(await hint(), /it has eyes/)
  await photo('boughs-open')
  // Each stance, with the snake in the middle lane.
  for (const stance of ['lash', 'coil', 'squeeze']) {
    const s = startSkirmish(101, 'boughs')
    const id = s.b.foes.findIndex((f) => f.kind === 'vine')
    const other = s.b.front[1]
    s.b.front[s.b.front.indexOf(id)] = other
    s.b.front[1] = id
    s.b.foes[id] = pose(s.b.foes[id], stance)
    s.b.parts = lanes(s.b)
    await load(s)
    await p.locator('.parts button').nth(1).tap()
    const card = await p.locator('.creatureCard').innerText()
    assert.ok(card.includes('Vine snake'))
    assert.match(card, { lash: /Beside it/i, coil: /hold/i, squeeze: /Held hero/i }[stance])
    await photo('boughs-card-' + stance)
  }
  for (const seed of [101, 104])
    assert.equal(
      await playOut(startSkirmish(seed, 'boughs'), 'grab', 'boughs' + seed),
      'won',
    )
}
