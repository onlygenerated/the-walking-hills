// Plays both skirmishes by touch at 360 x 640 and compares each turn to the rules.
import assert from 'node:assert/strict'
import { run, fits } from './browser.mjs'
import { touchDrag } from './drag.mjs'
import { habits } from './skirmish.mjs'
import { startSkirmish, fightKey, fights } from '../src/skirmish.ts'
import { commit, start, key } from '../src/run.ts'
import { preview, lanes } from '../src/combat.ts'
import { kinds, pose } from '../src/foes.ts'
import { heroes, kits } from '../src/faces.ts'

await run(async (p, tap, snap) => {
  const read = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k)
  let fight = 'hollow'
  const get = () => read(fightKey(fight))
  const photo = async (name) => {
    await p.waitForTimeout(520)
    await snap('skirmish-' + name)
    await fits(p, name)
  }
  const hint = () => p.locator('.hint').innerText()
  const load = async (state) => {
    await p.evaluate(
      ([k, s]) => localStorage.setItem(k, JSON.stringify(s)),
      [fightKey(fight), state],
    )
    await p.reload()
    await tap('Continue ' + fights[fight].name)
  }
  const clean = (x) => JSON.parse(JSON.stringify(x))
  const lanesLineUp = () =>
    p.evaluate(() => {
      const middle = (el) => {
        const r = el.getBoundingClientRect()
        return Math.round(r.left + r.width / 2)
      }
      const row = (s) => [...document.querySelectorAll(s)].map(middle)
      const team = row('.hero')
      const creatures = row('.foe')
      return (
        [row('.parts button'), row('.moves button')].every(
          (r) => r.join() === team.join(),
        ) &&
        // A creature across two lanes stands between them.
        creatures.every((x) =>
          team.some(
            (t, i) =>
              t === x || (i && Math.abs((t + team[i - 1]) / 2 - x) <= 1),
          ),
        )
      )
    })
  const drag = await touchDrag(p)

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
  assert.equal(await p.locator('.cover button').count(), 6)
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
      String(foe.hit),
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
  assert.deepEqual(await read(key), clean(journey))

  let scared = 0
  async function playOut(first, habit, name) {
    await load(first)
    while (true) {
      const state = await get(),
        b = state.b
      if (state.mode !== 'fight') break
      await photo(name + b.turn)
      assert(await lanesLineUp())
      const want = habits[habit](b)
      // Sort the row with real drags.
      const row = [...b.plan.order]
      for (const [lane, h] of want.order.entries()) {
        const from = row.indexOf(h)
        if (from === lane) continue
        await drag(from, lane)
        ;[row[from], row[lane]] = [row[lane], row[from]]
      }
      for (const h of want.order) {
        const c = want.choices[h]
        await tap(heroes[h] + ' action')
        assert.equal(await p.locator('.choices button').count(), 6)
        await fits(p, 'choices')
        await tap(kits[h][c.slot].name)
        if (c.target != null) await tap(heroes[c.target])
        if (c.side)
          await p
            .locator('.hero')
            .nth(want.order.indexOf(h) + c.side)
            .tap()
      }
      const ready = await get()
      assert.deepEqual(ready.b.plan, clean(want))
      const f = preview(ready.b)
      // Everything on screen agrees with the forecast before committing.
      assert.equal(+(await p.locator('.giantHp b').innerText()), f.left)
      const threats = await p.locator('.parts b').allInnerTexts()
      threats.forEach((t, lane) =>
        // A blocked charge says so in place of its number.
        t === 'Blocked · dazed' ? assert(f.shield[want.order[lane]] >= 7) : assert.equal(
          +(t.match(/^(?:Hits|Bursts) (\d+)/)?.[1] ?? 0),
          f.hits[lane],
          t,
        ),
      )
      for (const h of want.order)
        assert.equal(
          parseInt(
            await p.locator(`.hero[data-hero="${h}"] .life b`).innerText(),
          ),
          f.hp[h],
        )
      // Anyone who will run says so before the player commits.
      const runs = f.foes.filter((x, id) => x.fled && !b.foes[id].fled).length
      assert.equal(await p.locator('.flees .nerve').count(), runs, 'runners')
      const expected = new Map()
      for (const { id, spare, nerve } of f.scares) {
        if (!expected.has(id) || spare > expected.get(id).spare)
          expected.set(id, { spare, nerve })
      }
      assert.deepEqual(
        (await p.locator('.nerve').allTextContents()).sort(),
        [...expected.values()]
          .map(({ spare, nerve }) => spare + '/' + nerve)
          .sort(),
      )
      assert.equal(
        await p.locator('.waiting.enters .enterMark').count(),
        b.queue.filter((id) => f.left && f.next?.field.front.includes(id))
          .length,
      )
      // So does a boar, about whether this plan dazes it.
      assert.equal(
        threats.includes('Blocked · dazed'),
        Object.values(f.settled).includes('dazed'),
      )
      scared += runs
      await photo(name + b.turn + '-ready')
      await tap('Commit')
      await p.locator('.skip').waitFor({ state: 'detached' })
      assert.deepEqual(await get(), clean(commit(ready)))
    }
    await p.locator('.end').waitFor()
    await photo(name + '-end')
    return (await get()).mode
  }
  assert.equal(await playOut(startSkirmish(101), 'careful', 'careful'), 'won')
  // The first fight leads on to the second and keeps its own save.
  fight = 'edge'
  assert.equal(
    await playOut(startSkirmish(104, 'edge'), 'careless', 'edge'),
    'won',
  )
  assert(scared > 0)
  await tap('On to ' + fights.hollow.name)
  fight = 'hollow'
  assert.equal((await get()).b.turn, 1)
  // The boar fills two lanes. Tapping it or its lane opens its card, which has
  // no nerve to show.
  fight = 'wallow'
  for (const stance of ['swing', 'charge', 'dazed']) {
    const s = startSkirmish(101, 'wallow')
    const id = s.b.foes.findIndex((f) => f.kind === 'boar')
    s.b.foes[id] = pose({ ...s.b.foes[id], aim: 0 }, stance)
    s.b.parts = lanes(s.b)
    await load(s)
    const boar = s.b.foes[id]
    for (const button of [
      p.locator('.foe.wide'),
      p.locator('.parts button').nth(s.b.front.indexOf(id) + 1),
    ]) {
      await button.tap()
      const card = p.locator('.creatureCard')
      assert.deepEqual(await card.locator('b').allTextContents(), [
        boar.weak + ' 2x',
        String(boar.hit),
      ])
      assert.ok((await card.innerText()).includes('Moss boar'))
      await photo('boar-card-' + stance)
    }
  }
  for (const seed of [101, 103])
    assert.equal(
      await playOut(startSkirmish(seed, 'wallow'), 'careful', 'boar' + seed),
      'won',
    )
  fight = 'hollow'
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
  await tap('Menu')
  await tap('Return to title')
  assert.deepEqual(await read(key), clean(journey))
  await tap('Continue journey')
  assert.equal(await p.locator('.moves button').count(), 5)
  console.log('Skirmish passed by touch at 360 x 640.')
})
