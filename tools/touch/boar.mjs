// Mossback Wallow and the moss boar.
import assert from 'node:assert/strict'
import { startSkirmish } from '../../src/skirmish.ts'
import { lanes } from '../../src/combat.ts'
import { pose } from '../../src/foes.ts'

export async function boar({
  p,
  photo,
  load,
  playOut,
  enter,
}) {
  // The boar fills two lanes. Tapping it or its lane opens its card, which has
  // no nerve to show.
  enter('wallow')
  for (const stance of ['swing', 'charge', 'dazed']) {
    const s = startSkirmish(101, 'wallow')
    const id = s.b.foes.findIndex((f) => f.kind === 'boar')
    s.b.foes[id] = pose({ ...s.b.foes[id], aim: 0 }, stance)
    s.b.parts = lanes(s.b)
    await load(s)
    const boar = s.b.foes[id]
    assert.equal(await p.locator('.foe.wide .foeBar').count(), 1)
    const target = p.locator('.parts .chargeTarget')
    assert.equal(await target.count(), stance === 'charge' ? 1 : 0)
    if (stance === 'charge') {
      assert.equal(await target.evaluate(el => Array.from(el.parentElement.children).indexOf(el)),
        s.b.front.indexOf(id))
      assert.match(await target.innerText(), /Hits 7$/)
    }
    for (const button of [
      p.locator('.foe.wide'),
      p.locator('.parts button').nth(s.b.front.indexOf(id) + 1),
    ]) {
      await button.tap()
      const card = p.locator('.creatureCard')
      assert.deepEqual(await card.locator('b').allTextContents(), [
        boar.weak + ' 2x',
        // A stance that does not hit says nothing about hitting.
        ...(boar.hit ? [String(boar.hit)] : []),
      ])
      assert.ok((await card.innerText()).includes('Moss boar'))
      assert.match(await card.innerText(), /Block all 7/)
      assert.match(await card.innerText(), /Daze boar/)
      assert.doesNotMatch(await card.innerText(), /Nerve/)
      await photo('boar-card-' + stance)
    }
  }
  for (const seed of [101, 103])
    assert.equal(
      await playOut(startSkirmish(seed, 'wallow'), 'careful', 'boar' + seed),
      'won',
    )
}
