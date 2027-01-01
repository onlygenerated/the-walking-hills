// What the giant's touch checks share.
import assert from 'node:assert/strict'
import { fits } from '../browser.mjs'
import { touchDrag } from '../drag.mjs'
import { key } from '../../src/run.ts'

export async function giantKit(p, tap, snap) {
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
    await fits(p, label)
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
  const drag = await touchDrag(p)
  const forecast = () => p.locator('.giantHp b').innerText()
  const formation = () =>
    p
      .locator('.hero')
      .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  const aligned = () =>
    p.evaluate(() => {
      const left = (selector) =>
        document.querySelector(selector).getBoundingClientRect().left +
        document.querySelector(selector).getBoundingClientRect().width / 2
      return ['.parts .facing', '.compare .facing', '.moves .focus'].every(
        (selector) => left(selector) === left('.hero.focus'),
      )
    })
  return {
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
  }
}
