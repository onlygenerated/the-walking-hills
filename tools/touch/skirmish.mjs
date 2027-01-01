// What the skirmish touch checks share: saves, photos and playing a fight out.
import assert from 'node:assert/strict'
import { fits } from '../browser.mjs'
import { touchDrag } from '../drag.mjs'
import { habits } from '../skirmish.mjs'
import { fightKey, fights } from '../../src/skirmish.ts'
import { commit } from '../../src/run.ts'
import { preview } from '../../src/combat.ts'
import { heroes, kits } from '../../src/faces.ts'

export const clean = (x) => JSON.parse(JSON.stringify(x))
export async function skirmishKit(p, tap, snap) {
  const read = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k)
  let fight = 'hollow'
  // Creatures seen running away in the fights so far.
  let scared = 0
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
  return {
    p,
    tap,
    read,
    get,
    photo,
    hint,
    load,
    lanesLineUp,
    drag,
    playOut,
    // Which fight's save the helpers read and load.
    enter: (id) => (fight = id),
    scares: () => scared,
  }
}
