// Glowcap Hollow: its cards and menu, a win, a loss and cleared lanes.
import assert from 'node:assert/strict'
import { startSkirmish, fights } from '../../src/skirmish.ts'
import { kinds } from '../../src/foes.ts'

export async function hollowOpening({
  p,
  tap,
  get,
  photo,
  hint,
  lanesLineUp,
  playOut,
}) {
  await tap(fights.hollow.name)
  assert.equal((await get()).kind, 'hollow')
  assert.equal(await p.locator('.moves .add').count(), 3)
  assert.equal(await p.locator('.foe').count(), 3)
  assert.equal(await p.locator('.waiting').count(), 1)
  assert(await lanesLineUp())
  assert.match(await hint(), /lane in front/)
  assert.equal(
    await p.locator('.heading strong').evaluate((el) => el.clientHeight),
    22,
  )
  const initial = (await get()).b
  assert.equal(await p.locator('.nerve').count(), 0)
  async function inspectCreature(button, id, waiting) {
    const foe = initial.foes[id]
    const { name, nerve } = kinds[foe.kind]
    assert.match(
      await button.getAttribute('aria-description'),
      new RegExp('runs at ' + nerve),
    )
    await button.tap()
    const card = p.locator('.creatureCard')
    const values = await card.locator('b').allTextContents()
    assert.deepEqual(values, [
      foe.tough ? foe.tough + ' 1x' : foe.weak + ' 2x',
      ...(foe.hit ? [String(foe.hit)] : []),
      ...(foe.burst ? [String(foe.burst)] : []),
      String(nerve),
    ])
    assert.ok((await card.innerText()).includes(name))
    assert.equal((await hint()).startsWith('Waiting'), waiting)
    await photo(waiting ? 'waiting-card' : 'front-card')
  }
  await inspectCreature(p.locator('.foe').first(), initial.front[0], false)
  await inspectCreature(p.locator('.waiting'), initial.queue[0], true)
  await tap('Menu')
  await photo('menu')
  await tap('Field notes')
  await photo('guide')
  await tap('Next')
  await photo('guide-stances')
  await tap('Done')
  await tap('Restart skirmish')
  await photo('restart')
  await tap('Start over')

  assert.equal(await playOut(startSkirmish(101), 'careful', 'careful'), 'won')
}
export async function hollowLosses({
  p,
  tap,
  get,
  photo,
  hint,
  load,
  drag,
  playOut,
  enter,
}) {
  enter('hollow')
  // A losing fight passes through three, two and one open lanes.
  const hard = startSkirmish(103)
  hard.b.hp = [2, 5, 7, 0, 0]
  assert.equal(await playOut(hard, 'basic', 'hard'), 'lost')
  await tap('Same setup')
  assert.equal((await get()).seed, 103)

  // One creature left, so two lanes are clear.
  const gap = startSkirmish(101)
  gap.b.foes.forEach((f, id) => (f.hp = id === 1 ? 12 : 0))
  gap.b.front = [null, 1, null]
  gap.b.queue = []
  gap.b.giant = 12
  gap.b.turn = 4
  const one = gap.b.foes[1]
  Object.assign(one, { weak: 'Crush', tough: undefined })
  gap.b.parts = [
    { hit: 0, empty: true },
    { weak: one.weak, hit: one.hit },
    { hit: 0, empty: true },
  ]
  await load(gap)
  await photo('gap')
  await tap('Pike action')
  await photo('gap-pike')
  assert.equal(await p.locator('[aria-disabled="true"]').count(), 3)
  // Playwright waits on aria-disabled, but a player can still tap it.
  await p.locator('.choices [aria-label="Jab"]').tap({ force: true })
  assert.match(await hint(), /Nothing in front/)
  await tap('Brace')
  await tap('Cinder action')
  await tap('Wildfire')
  await photo('gap-target')
  await tap('Warden')
  await photo('gap-wide')
  assert.deepEqual((await get()).b.plan.choices[2], { slot: 4, side: -1 })
  await drag(0, 1)
  assert.deepEqual((await get()).b.plan.order, [1, 0, 2])
  await tap('Undo')
  assert.deepEqual((await get()).b.plan.order, [0, 1, 2])
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await photo('view-' + width)
  }
}
