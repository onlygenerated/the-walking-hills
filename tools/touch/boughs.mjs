// Low Boughs and the vine snake.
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
  // Each stance of the one snake, which has one bar across all three lanes.
  for (const stance of ['lash', 'coil', 'squeeze']) {
    const s = startSkirmish(101, 'boughs')
    s.b.foes[0] = pose({ ...s.b.foes[0], aim: 0 }, stance)
    s.b.parts = lanes(s.b)
    if (stance === 'squeeze') s.b.locked[s.b.plan.order[0]] = true
    await load(s)
    assert.equal(await p.locator('.foe.vine .foeBar').count(), 1)
    // Only lanes that take a hit say so, and nothing says what will not happen.
    const threats = (await p.locator('.parts b').allInnerTexts()).map((t) =>
      t.trim(),
    )
    assert.deepEqual(
      threats,
      {
        lash: ['Hits 6', '', 'Hits 6'],
        coil: ['', 'Hits 6 · holds', ''],
        squeeze: ['Hits 8', '', ''],
      }[stance],
    )
    assert.equal(
      await p.locator('.bind.held').count(),
      stance === 'lash' ? 0 : 1,
    )
    assert.equal(
      await p.locator('.bind.held.soft').count(),
      stance === 'coil' ? 1 : 0,
    )
    await p.locator('.parts button').nth(1).tap()
    const card = await p.locator('.creatureCard').innerText()
    assert.ok(card.includes('Vine snake'))
    assert.match(
      card,
      { lash: /Lanes 1 \+ 3/i, coil: /Grabs lane 2/i, squeeze: /Held hero/i }[
        stance
      ],
    )
    await photo('boughs-card-' + stance)
  }
  for (const seed of [101, 104])
    assert.equal(
      await playOut(startSkirmish(seed, 'boughs'), 'grab', 'boughs' + seed),
      'won',
    )
}
