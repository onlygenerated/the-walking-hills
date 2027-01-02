// A full run by touch: resources, boss pieces, artifacts, a swap and the giant.
// Every plan and every choice is tapped, and the screen is compared with the
// rules before each commit.
import assert from 'node:assert/strict'
import { fits as fitsScreen } from '../browser.mjs'
import { think } from '../../src/lab/player.ts'
import { commit } from '../../src/run.ts'
import { preview } from '../../src/combat.ts'
import { heroes } from '../../src/faces.ts'
import { kitOf } from '../../src/gear.ts'
import { items } from '../../src/items.ts'
import { afterRound, artifactHomes, isFull, slotted, startTrip, stops, tripKey } from '../../src/trip.ts'
import { clean } from './skirmish.mjs'

export async function trip({ p, tap, read, photo, drag }) {
  const get = () => read(tripKey)
  const rows = (name) => p.getByRole('button', { name, exact: true })
  const load = async (t) => {
    await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [tripKey, t])
    await p.reload()
    await tap('Continue Full run')
  }
  // Tap a plan in, heroes first, then the bag.
  async function enterPlan(want) {
    const b = (await get()).run.b
    const row = [...b.plan.order]
    for (const [lane, h] of want.plan.order.entries()) {
      const from = row.indexOf(h)
      if (from === lane) continue
      await drag(from, lane)
      ;[row[from], row[lane]] = [row[lane], row[from]]
    }
    const kit = kitOf(want)
    // Boosts last, because they need a strike to land on.
    const turn = [...want.plan.order].filter((h) => want.plan.choices[h])
    for (const h of turn) {
      const c = want.plan.choices[h]
      await tap(heroes[h] + ' action')
      await tap(kit[h][c.slot].name)
      if (c.target != null) await tap(heroes[c.target])
      if (c.side) await p.locator('.hero').nth(want.plan.order.indexOf(h) + c.side).tap()
    }
    const { spends = [] } = want.plan
    for (const s of spends) {
      await p.locator('footer button', { hasText: 'Bag' }).tap()
      await rows(items[s.id].name).first().tap()
      await p.locator('.way', { hasText: heroes[s.hero] + ' · ' }).tap()
      await tap('Back to the fight')
    }
  }
  let photos = 0,
    sheets = 0
  async function fight() {
    while (true) {
      const t = await get()
      if (t.mode !== 'fight') return
      const at = stops[t.at]
      // Boss pieces are checked by hand below. Here the plan moves and spends.
      const pieces = t.run.b.gear.pieces
      // Fiber can free a held hero, but only once it is spent, and heroes move first here.
      const bag = t.run.b.gear.bag.filter((id) => id !== 'fiber' || !t.run.b.locked.some(Boolean))
      const want = think({ ...t.run.b, gear: { ...t.run.b.gear, pieces: [], bag } })
      await enterPlan(want)
      let ready = await get()
      assert.deepEqual(ready.run.b.plan.order, want.plan.order)
      assert.deepEqual(ready.run.b.plan.choices, clean(want.plan.choices))
      assert.deepEqual(ready.run.b.plan.spends ?? [], clean(want.plan.spends ?? []))
      if (pieces.some((x) => !x.wait)) {
        await p.locator('footer button', { hasText: 'Bag' }).tap()
        const free = p.locator('.gearSheet h3:has-text("Boss pieces") ~ div > .gearRow:enabled').first()
        if (await free.count()) {
          await free.tap()
          const way = p.locator('.way').first()
          if (await way.count()) await way.tap()
          if (sheets++ < 3) await photo('trip-sheet' + sheets)
          else await fitsScreen(p, 'sheet')
        }
        await tap('Back to the fight')
        ready = await get()
      }
      const f = preview(ready.run.b)
      assert.equal(+(await p.locator('.giantHp b').innerText()), f.left)
      for (const h of want.plan.order)
        if (ready.run.b.hp[h])
          assert.equal(parseInt(await p.locator(`.hero[data-hero="${h}"] .life b`).innerText()), f.hp[h])
      const threats = await p.locator('.parts b').allInnerTexts()
      threats.forEach((x, lane) => {
        if (x === 'Blocked · dazed') return
        const n = +(x.match(/^(?:Hits |Bursts |Sweep )?(\d+)/)?.[1] ?? 0)
        if (ready.run.b.hp[want.plan.order[lane]]) assert.equal(n, f.hits[lane], x)
      })
      if (photos++ % 5 === 0) await photo('trip-' + at + ready.run.b.turn)
      else await fitsScreen(p, 'trip ' + at)
      if (!f.valid) {
        // The piece picked at random broke the plan, so put it back.
        await tap('Undo')
        ready = await get()
      }
      await tap('Commit')
      await p.locator('.skip').waitFor({ state: 'detached' })
      assert.deepEqual(await get(), clean(afterRound(ready, commit(ready.run))))
    }
  }
  // Take what is picked. With every slot full, give up the first thing for it.
  async function swap(t) {
    if (!isFull(t)) {
      await tap('Take it')
      return
    }
    const out = slotted(t)[0]
    assert.equal(await rows('Choose what to swap').isDisabled(), true)
    await rows(items[out].name).tap()
    await photo('trip-swap' + t.at)
    await tap('Swap')
    return out
  }
  await tap('Full run')
  // A run may not fill every slot, so start from six full ones.
  const six = {
    pieces: ['tusk', 'skull', 'fang'],
    artifacts: ['waspNest', 'softStep', 'packedMoss'].map((id) => ({ id })),
  }
  await load({ ...startTrip(7, six), mode: 'piece', offers: ['bloom'], found: ['moss', 'moss'], tooMany: ['bone'] })
  await rows('Bloom').tap()
  await swap(await get())
  assert.deepEqual((await get()).pieces, ['skull', 'fang', 'bloom'])
  const seen = new Set()
  // Weaker creatures, so that this plain way of playing meets the giant.
  await load(startTrip(7, { tough: 0.6 }))
  while (true) {
    const t = await get()
    if (t.mode !== 'fight' && !seen.has(t.mode + t.at)) {
      seen.add(t.mode + t.at)
      await photo('trip-' + t.mode + t.at)
    }
    if (t.mode === 'ahead') await tap('Begin')
    else if (t.mode === 'fight') await fight()
    else if (t.mode === 'piece') {
      await rows(items[t.offers[0]].name).tap()
      const out = await swap(t)
      assert.deepEqual((await get()).pieces, [...t.pieces.filter((x) => x !== out), t.offers[0]])
    } else if (t.mode === 'artifact') {
      const id = t.offers[0]
      await rows(items[id].name).tap()
      if (artifactHomes(t, id).length > 1) await p.locator('.spot').first().tap()
      await photo('trip-artifact-picked' + t.at)
      const out = await swap(t)
      assert.ok(!slotted(await get()).includes(out))
      assert.equal((await get()).artifacts.at(-1).id, id)
    } else break
  }
  const end = await get()
  console.log('Full run ' + end.mode + ' at fight ' + (end.at + 1) + ', rounds ' + end.lengths.join('/'))
  await tap('New run')
  assert.equal((await get()).at, 0)
  await p.evaluate(() => 0)
  await p.reload()
}
