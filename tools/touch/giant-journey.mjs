// A defeat, then a whole journey against the giant compared with the rules.
import assert from 'node:assert/strict'
import { plan } from '../planner.mjs'
import { commit, start } from '../../src/run.ts'
import { heroes, kitFor } from '../../src/faces.ts'
import { preview } from '../../src/combat.ts'

export async function giantJourney({
  p,
  tap,
  drag,
  get,
  seed,
  check,
  photo,
  open,
  checkActionColor,
  aligned,
}) {
  // Exercise a lethal partial plan, a full sweep and the defeat UI.
  const defeat = start(703)
  defeat.stage = 2
  defeat.lengths = [7, 8]
  defeat.b.posture = 'Sweep'
  defeat.b.parts = heroes.map((_, i) => ({
    hit: 5,
    stun: i === 0 || i === 4,
    weak: 'Pierce',
    from: i > 2 ? 4 : undefined,
  }))
  defeat.b.hp = heroes.map(() => 1)
  defeat.b.plan.choices = heroes.map(() => ({ slot: 0 }))
  await seed(defeat)
  await photo('crowded')
  await tap('Commit')
  await p.waitForSelector('.end')
  await photo('lost')
  await tap('New journey')
  assert.equal((await get()).stage, 0)
  const run = start(101)
  await seed(run)
  const seen = new Set()
  let turnCount = 0
  while (turnCount++ < 45) {
    const state = await get(),
      b = state.b
    if (state.mode === 'won') {
      await photo('victory')
      console.log('Touch win', state.seed, state.lengths)
      break
    }
    if (state.mode === 'reward') {
      await photo('camp' + state.stage)
      await p.locator('.offers button').first().tap()
      await p.locator('.rewards .go').tap()
      continue
    }
    assert.equal(state.mode, 'fight')
    const pose = state.stage + '-' + b.posture
    if (!seen.has(pose)) {
      seen.add(pose)
      await photo(pose)
    }
    const kit = kitFor(b.taken),
      suggest = plan(b)
    const movers = b.plan.order.filter((h, i) => h !== suggest.order[i])
    if (movers.length) {
      const h = movers.find((h) => b.hp[h])
      await drag(b.plan.order.indexOf(h), suggest.order.indexOf(h))
    }
    for (const [i, c] of suggest.choices.entries())
      if (c) {
        await open(heroes[i])
        await check('choosing ' + heroes[i])
        await tap(kit[i][c.slot].name)
        if (c.target != null) await tap(heroes[c.target])
        if (c.side)
          await p
            .locator('.hero')
            .nth(suggest.order.indexOf(i) + c.side)
            .tap()
      }
    const ready = await get()
    assert.deepEqual(ready.b.plan, suggest)
    const expected = commit(ready)
    assert.equal(
      Number(await p.locator('.giantHp b').innerText()),
      preview(ready.b).left,
    )
    await check('ready')
    const selected = await p.locator('.compare').getAttribute('data-effect')
    await checkActionColor(selected)
    assert(await aligned())
    await tap('Commit')
    await p.locator('.skip').waitFor({ state: 'detached' })
    assert.deepEqual(await get(), JSON.parse(JSON.stringify(expected)))
  }
  assert.equal((await get()).mode, 'won')
  await tap('Replay seed')
  assert.equal((await get()).seed, 101)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await photo('view-' + width)
    const rect = await p.locator('main').boundingBox()
    assert(rect.width <= width + 0.1 && rect.height <= height + 0.1)
  }
  console.log('Passed. Committed via touch at 360 × 640.', [...seen].join(', '))
}
