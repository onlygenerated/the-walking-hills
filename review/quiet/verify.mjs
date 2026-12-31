import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const html = fs.readFileSync('../../../Walking-Hills-five-layouts.html', 'utf8')
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' })
const issues = new Set()
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 810 },
    hasTouch: true,
    isMobile: true,
  })
  p.on('pageerror', (e) => issues.add(e.message))
  p.setDefaultTimeout(3500)
  await p.setContent(html)
  await p.evaluate(() => document.fonts.ready)
  const click = (q) => p.locator(q).click()
  const zone = () => p.locator('#demo article')
  const hero = (h) => '#demo [data-hero="' + h + '"]'
  const action = (n) => '#demo [data-act="' + n + '"]'
  const state = (i) => '#states [data-preset="' + i + '"]'
  const tab = (k) => '#tabs [data-design="' + k + '"]'
  const hp = async () =>
    Number((await p.locator('#demo .hpbar').innerText()).split(' ')[0])
  const check = async (label) => {
    const errors = await zone().evaluate((el) => {
      const errs = []
      const bottom = el.querySelector('footer').getBoundingClientRect().bottom
      if (Math.abs(bottom - el.getBoundingClientRect().bottom) > 0.5)
        errs.push(['height', bottom])
      if (document.body.scrollWidth > window.innerWidth) errs.push(['width'])
      for (const e of el.querySelectorAll(
        'button,.party,.acts,.parts,.sources,.msg,.entry,.edge,.vitals,.power,.effects',
      )) {
        if (
          e.scrollHeight > e.clientHeight + 2 ||
          e.scrollWidth > e.clientWidth + 1
        )
          errs.push([
            e.className,
            e.scrollWidth - e.clientWidth,
            e.scrollHeight - e.clientHeight,
            e.textContent.slice(0, 24),
          ])
      }
      return errs
    })
    for (const e of errors) issues.add(label + JSON.stringify(e))
  }
  const touch = await p.context().newCDPSession(p)
  async function drag(a, b) {
    const src = await p.locator(hero(a)).boundingBox(),
      dst = await p.locator(hero(b)).boundingBox()
    const point = (t) => [
      {
        x: src.x + src.width / 2 + t * (dst.x - src.x),
        y: src.y + src.height / 2 + t * (dst.y - src.y),
      },
    ]
    const send = (type, t) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: t == null ? [] : point(t),
      })
    await send('touchStart', 0)
    for (const x of [0.3, 0.6, 1]) await send('touchMove', x)
    await send('touchEnd')
  }
  for (let k = 0; k < 5; k++) {
    await click(tab(k))
    await click(state(0))
    assert.equal(await hp(), 24)
    await check(k)
    await drag(0, 1)
    assert.equal(await hp(), 30)
    await click('#demo [data-do=undo]')
    assert.equal(await hp(), 24)
    await drag(0, 2)
    assert.equal(await hp(), 24)
    await click(state(3))
    assert.equal(await hp(), 18)
    await drag(0, 1)
    assert.equal(await hp(), 25)
    await click(state(1))
    assert.equal(await hp(), 42)
    assert.equal(await p.locator('#demo .comparison .sig').count(), 0)
    await click(action(1))
    assert.equal(await hp(), 34)
    await click(hero(3))
    await click(action(1))
    await click(hero(0))
    await click(state(0))
    await click('#demo [data-do=commit]')
    assert.match(await p.locator('#demo .result').innerText(), /24 HP/)
    await click('#demo [data-do=back]')
    const more = await p.evaluate((k) => {
      const fails = []
      for (let h = 0; h < 5; h++) {
        document.querySelector('#demo [data-hero="' + h + '"]').click()
        for (const el of document.querySelectorAll(
          '#demo button,#demo .power,#demo .sources,#demo .msg',
        )) {
          if (
            el.clientHeight &&
            (el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 2)
          )
            fails.push([
              k,
              h,
              el.className,
              el.textContent.slice(0, 16),
              el.scrollWidth - el.clientWidth,
              el.scrollHeight - el.clientHeight,
            ])
        }
      }
      return fails
    }, k)
    for (const e of more) issues.add(JSON.stringify(e))
    console.log('Layout', k, 'passed model and gesture checks')
  }
  await click(state(0))
  await click(hero(0))
  await click(action(0))
  assert.equal(await hp(), 28)
  for (let i = 0; i < 5; i++) {
    await click(tab(i))
    assert.equal(await hp(), 28)
    assert.equal(
      await p.locator('#demo .choice.chosen').getAttribute('aria-label'),
      'Jab',
    )
  }
  await click('#overview')
  await p.locator('#gallery [data-design="3"]').click()
  assert.equal(await hp(), 28)
  await click(state(0))
  for (const width of [320, 360, 390, 768, 1280, 1840]) {
    await p.setViewportSize({ width, height: 880 })
    await p.waitForTimeout(80)
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    await click('#overview')
    await p.waitForTimeout(70)
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    await click('#overview')
  }
  console.log('Sizing checks', [...issues])
  assert.equal(issues.size, 0)
} finally {
  await browser.close()
}
