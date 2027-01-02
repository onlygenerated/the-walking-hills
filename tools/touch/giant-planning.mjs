// Planning against the giant: choosing, dragging, details, colors and locks.
import assert from 'node:assert/strict'
import { start } from '../../src/run.ts'
import { heroes, upgrades } from '../../src/faces.ts'

export async function giantPlanning({
  p,
  tap,
  snap,
  drag,
  get,
  seed,
  check,
  photo,
  open,
  hold,
  checkActionColor,
  colors,
  forecast,
  formation,
  aligned,
}) {
  await photo('title')
  await tap('Sound off')
  await tap('Sound on')
  await tap('Field notes')
  for (let i = 0; i < 7; i++) {
    await check('guide' + i)
    await tap(i === 6 ? 'Done' : 'Next')
  }
  assert.equal(await p.locator('.cover button').count(), 8)
  await tap('Begin journey')
  const first = await get()
  assert.deepEqual(first, JSON.parse(JSON.stringify(start(first.seed))))
  assert.equal(await p.locator('.moves .add').count(), 5)
  assert.equal(await p.locator('.compare').count(), 0)
  await photo('unplanned')
  const stripSize = () => p.locator('.action-strip').boundingBox()
  const closedSize = await stripSize()
  await open('Pike')
  await photo('expanded')
  assert.deepEqual(await stripSize(), closedSize)
  assert.equal(await p.locator('.moves').count(), 0)
  assert.equal(await p.locator('.choices button').count(), 6)
  await hold('.choices [data-slot="1"]', /Thrust/, 'details')
  await tap('Lunge')
  assert.equal(await p.locator('.choices').count(), 0)
  assert.equal(await p.locator('.moves button').count(), 5)
  await hold('.moves [data-hero="0"]', /12 damage/, 'held-plan')
  const layout = () =>
    p
      .locator('.vista,.figure,.action-strip,footer')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
  const baseline = await layout()
  const lanes = await p.evaluate(() =>
    ['.parts', '.compare', '.action-strip', '.team'].map((selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect()
      return [rect.top, rect.bottom]
    }),
  )
  for (let i = 1; i < lanes.length; i++)
    assert.equal(lanes[i - 1][1], lanes[i][0])
  assert(await aligned())
  assert.equal(baseline.at(-1).bottom, 640)
  assert.equal(await p.locator('.moves button').count(), 5)
  await tap('Pike')
  await tap('Warden')
  await photo('selected')
  assert.equal(
    await p.locator('.hero.focus').getAttribute('aria-label'),
    'Warden',
  )
  assert.deepEqual(await formation(), heroes)
  assert.equal(await forecast(), '137')
  assert.deepEqual(await layout(), baseline)
  await drag(0, 1, { cancel: true })
  await drag(0, 1, { outside: true })
  assert.deepEqual(await formation(), heroes)
  assert.equal((await get()).b.history.length, 1)
  await drag(0, 1, {
    inspect: async () => {
      await p.locator('.hero.dropping').waitFor()
      await snap('drag')
    },
  })
  await snap('swap')
  assert(await aligned())
  assert.equal(await forecast(), '143')
  assert.deepEqual(await formation(), [
    'Warden',
    'Pike',
    'Cinder',
    'Stitch',
    'Caller',
  ])
  await tap('Undo')
  assert.equal(await forecast(), '137')
  await open('Pike')
  await tap('Jab')
  assert.deepEqual(await layout(), baseline)
  await open('Pike')
  await tap('Cover')
  await tap('Cancel')
  await drag(0, 3)
  await snap('dragged3')
  assert.deepEqual(await formation(), [
    'Stitch',
    'Warden',
    'Cinder',
    'Pike',
    'Caller',
  ])
  await tap('Reset')
  await snap('reset3')
  assert.deepEqual(await layout(), baseline)
  assert.equal(await forecast(), '149')
  assert.deepEqual((await get()).b.plan, first.b.plan)
  await tap('Menu')
  await tap('Return to title')
  await tap('Continue journey')
  assert.deepEqual((await get()).b.plan, first.b.plan)
  const unplanned = async (hero) => {
    assert.equal(await p.locator('.compare').count(), 0)
    assert.match(await p.locator('.action-label').innerText(), /to plan/)
    assert.deepEqual(await layout(), baseline)
  }
  await unplanned('Pike')
  await photo('unplanned')
  await open('Pike')
  await tap('Lunge')
  const damage = p.locator('.compare.damage span')
  assert.equal(await damage.count(), 5)
  assert.equal(await damage.first().innerText(), '12')
  await checkActionColor('Pierce')
  await photo('planned')
  await tap('Warden')
  await unplanned('Warden')
  await tap('Pike')
  assert.equal(await damage.count(), 5)
  await p.reload()
  await tap('Continue journey')
  await photo('first')
  assert.match(
    await p.locator('.moves [data-hero="0"]').getAttribute('aria-description'),
    /Pierce 6/,
  )
  await tap('Menu')
  await check('menu')
  await tap('Restart journey')
  await tap('Keep playing')
  await tap('Undo')
  await tap('Pike')
  await unplanned('Pike')
  await open('Pike')
  await tap('Brace')
  await checkActionColor('Shield')
  await photo('shield')
  assert.equal(await damage.count(), 0)
  assert.equal(await p.locator('.compare.support').count(), 1)
  await tap('Reset')
  await unplanned('Pike')
  await open('Pike')
  await tap('Lunge')
  await open('Warden')
  await tap('Quake')
  assert.equal(await p.locator('.board.choosing').count(), 0)
  await checkActionColor('Crush', true)
  assert.equal(await damage.count(), 0)
  await tap('Cinder')
  assert.equal(await damage.count(), 5)
  await open('Caller')
  await tap('Call')
  assert.equal(await p.locator('.board.choosing').count(), 0)
  await checkActionColor('Boost', true)
  await tap('Warden')
  await checkActionColor('Boost')
  await photo('boost')
  await open('Cinder')
  await tap('Flare')
  await checkActionColor('Burn')
  await open('Stitch')
  await tap('Dew')
  await checkActionColor('Heal')
  assert.equal(new Set(colors.values()).size, 4)
  await photo('heal')
  await check('manual choices')
  await tap('Commit')
  await p.waitForSelector('.skip')
  await tap('Skip resolution')
  await open('Pike')
  await photo('cooldowns')
  await hold('.choices [data-slot="5"]', /Resting until turn 4/, 'resting')
  await tap('Cancel')
  // Show every upgrade at once to check the longest labels in each kit.
  const upgraded = start(101)
  upgraded.b.taken = upgrades.map((_, i) => i)
  await seed(upgraded)
  for (const hero of heroes) {
    await open(hero)
    await p.waitForTimeout(160)
    await check('upgrades for ' + hero)
    const heights = await p
      .locator('.choices button')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().height),
      )
    assert.deepEqual(heights, Array(6).fill(52))
    await tap('Cancel')
  }
  const stack = start(101)
  stack.stage = 1
  stack.b.turn = 4
  stack.b.giant = 42
  stack.b.max = 157
  stack.b.posture = 'Charge'
  stack.b.parts = ['Pierce', 'Crush', 'Burn', 'Pierce', 'Crush'].map(
    (weak, i) => ({ weak, hit: [4, 0, 3, 2, 0][i], stun: i === 0 }),
  )
  stack.b.hp = [4, 10, 7, 6, 6]
  stack.b.locked[2] = true
  stack.b.plan.choices = [
    { slot: 1 },
    { slot: 3, target: 0 },
    { slot: 1 },
    { slot: 1, target: 0 },
    { slot: 1, target: 0 },
  ]
  await seed(stack)
  assert.equal(await p.locator('.hero.focus .effects span').count(), 3)
  assert.equal(await forecast(), '24')
  await photo('formation')
  const beforeCancel = await get()
  await open('Cinder')
  await photo('center-lane')
  assert.equal(
    await p.locator('.choosing .parts .facing strong').innerText(),
    'Saddle',
  )
  await tap('Cancel')
  await open('Pike')
  await photo('formation-expanded')
  await hold(
    '.choices [data-slot="1"]',
    /12 damage including boost/,
    'formation-detail',
  )
  await tap('Cancel')
  assert.equal(await p.locator('.skip, .choices').count(), 0)
  assert.deepEqual(await get(), beforeCancel)
  await drag(0, 1)
  await photo('formation-swapped')
  assert.equal((await formation())[0], 'Warden')
  assert.equal(await forecast(), '30')
  await open('Pike')
  assert.equal(
    await p.locator('.choosing .parts .facing strong').innerText(),
    'Jaw',
  )
  assert.equal(
    await p.locator('.hero.focus').getAttribute('aria-label'),
    'Pike',
  )
  await tap('Cancel')
  assert(await aligned())
  const gap = start(104)
  gap.b.hp[1] = 0
  gap.b.locked[2] = true
  await seed(gap)
  await tap('Cinder')
  assert.match(await p.locator('.hint').innerText(), /locked/)
  await drag(2, 0)
  await drag(0, 2)
  assert.match(await p.locator('.hint').innerText(), /locked/)
  assert.deepEqual((await get()).b.plan.order, gap.b.plan.order)
  await drag(0, 1)
  assert.deepEqual((await get()).b.plan.order, [1, 0, 2, 3, 4])
}
