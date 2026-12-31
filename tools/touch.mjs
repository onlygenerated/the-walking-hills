import { touchDrag } from './drag.mjs'
import { run } from './browser.mjs'
import { plan } from './planner.mjs'
import { commit, start, key } from '../src/run.ts'
import { heroes, kitFor, upgrades } from '../src/faces.ts'
import { preview } from '../src/combat.ts'
import assert from 'node:assert/strict'

await run(async (p, tap, snap) => {
  const get = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const seed = async (r) => {
    await p.evaluate(
      ([k, state]) => {
        localStorage.setItem(k, JSON.stringify(state))
        localStorage.setItem(k + '.quick', '1')
      },
      [key, r],
    )
    await p.reload()
    await tap('Continue journey')
  }
  const check = async (label) => {
    const overflow = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'main, section,button, .board, .hint, .grid, .label, .results',
        ),
      )
        .filter(
          (el) =>
            el.clientWidth &&
            (el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 1),
        )
        .map((el) => [
          el.className,
          el.textContent.slice(0, 30),
          el.scrollWidth - el.clientWidth,
          el.scrollHeight - el.clientHeight,
        ]),
    )
    if (overflow.length) throw Error(label + ': ' + JSON.stringify(overflow))
  }
  const photo = async (name) => {
    await p.waitForTimeout(520)
    await snap(name)
    await check(name)
  }
  const open = (hero) => tap(hero + ' action')
  const input = await p.context().newCDPSession(p)
  async function hold(selector, expected, name) {
    const before = await get()
    const rect = await p.locator(selector).boundingBox()
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
      ],
    })
    await p.waitForTimeout(630)
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await p.waitForTimeout(140)
    assert.match(await p.locator('.face-info').innerText(), expected)
    await snap(name)
    await tap('Close details')
    assert.deepEqual(await get(), before)
  }
  const colors = new Map()
  async function checkActionColor(effect, targeting = false) {
    const nodes = ['.compare', targeting ? '.hero.target' : '.moves .focus']
    const paint = await p.evaluate(
      (selectors) =>
        selectors.map((s) => {
          const el = document.querySelector(s)
          return [
            el.dataset.effect,
            getComputedStyle(el).getPropertyValue('--action-ink'),
          ]
        }),
      nodes,
    )
    const fill = paint[0][1]
    assert.ok(fill.trim())
    for (const pair of paint) assert.deepEqual(pair, [effect, fill])
    const category = ['Pierce', 'Burn', 'Crush'].includes(effect)
      ? 'attack'
      : effect
    if (colors.has(category)) assert.equal(colors.get(category), fill)
    colors.set(category, fill)
  }
  await photo('title')
  await tap('Sound off')
  await tap('Sound on')
  await tap('Field notes')
  for (let i = 0; i < 5; i++) {
    await check('guide' + i)
    await tap(i === 4 ? 'Done' : 'Next')
  }
  assert.equal(await p.locator('.cover button').count(), 3)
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
  const drag = await touchDrag(p)
  const forecast = () => p.locator('.giantHp b').innerText()
  const formation = () =>
    p
      .locator('.hero')
      .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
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
  const aligned = () =>
    p.evaluate(() => {
      const left = (selector) =>
        document.querySelector(selector).getBoundingClientRect().left +
        document.querySelector(selector).getBoundingClientRect().width / 2
      return ['.parts .facing', '.compare .facing', '.moves .focus'].every(
        (selector) => left(selector) === left('.hero.focus'),
      )
    })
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
})
