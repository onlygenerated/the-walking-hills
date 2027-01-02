// Beating Floor, the orchid and its roots.
import assert from 'node:assert/strict'
import { startSkirmish } from '../../src/skirmish.ts'
import { lanes } from '../../src/combat.ts'
import { pose } from '../../src/foes.ts'

export async function floor({ p, photo, load, playOut, enter, hint }) {
  enter('floor')
  const first = startSkirmish(101, 'floor')
  await load(first)
  assert.match(await hint(), /That is a pulse/)
  await photo('floor-open')
  const set = (stances, heartHp) => {
    const s = startSkirmish(101, 'floor')
    s.b.foes = s.b.foes.map((f, id) => pose(f, stances[id]))
    s.b.foes[1].hp = heartHp
    s.b.parts = lanes(s.b)
    return s
  }
  const threats = async () =>
    (await p.locator('.parts b').allInnerTexts()).map((t) => t.trim())
  // A root says it heals only when it will.
  await load(set(['feeding', 'vineLash', 'feeding', 'feeding'], 20))
  assert.deepEqual(await threats(), ['Heals orchid 4', 'Hits 6', 'Heals orchid 4'])
  await p.locator('.parts button').nth(0).tap()
  assert.match(await p.locator('.creatureCard').innerText(), /\+4/)
  await photo('floor-feeding')
  await load(set(['feeding', 'bloom', 'feeding', 'thorned'], 28))
  assert.deepEqual(await threats(), ['', 'Hits 3', ''])
  await load(set(['thorned', 'bloom', 'feeding', 'feeding'], 26))
  assert.deepEqual(await threats(), ['Hits 3', 'Hits 3', 'Heals orchid 2'])
  // The orchid waiting, with its health after the round.
  const back = set(['feeding', 'vineLash', 'feeding', 'thorned'], 10)
  back.b.hp[back.b.plan.order[1]] = 0
  back.b.plan = {
    ...back.b.plan,
    order: back.b.plan.order.filter((_, i) => i !== 1),
  }
  back.b.start = back.b.plan
  back.b.front = [0, 2]
  back.b.queue = [1, 3]
  back.b.parts = lanes(back.b)
  await load(back)
  assert.match(
    await p.locator('.waiting').first().innerText(),
    /10→18/,
  )
  await photo('floor-waiting')
  for (const seed of [101, 104])
    assert.equal(
      await playOut(startSkirmish(seed, 'floor'), 'careful', 'floor' + seed),
      'won',
    )
}
