import { touchDrag } from './drag.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  })
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => console.error(e))
  const tap = (name) => p.getByRole('button', { name, exact: true }).tap()
  const snap = (name) => p.screenshot({ path: 'reports/' + name + '.png' })
  await p.route('http://localhost/Walking-Hills.html', (route) =>
    route.fulfill({ path: 'dist/Walking-Hills.html' }),
  )
  await p.context().setOffline(true)
  await p.goto('http://localhost/Walking-Hills.html')
  await p.evaluate(() => document.fonts.ready)
  await tap('Begin journey')
  assert.equal(await p.locator('.moves .add').count(), 5)
  assert.equal(await p.locator('.compare').count(), 0)
  await tap('Pike action')
  await tap('Lunge')
  await tap('Warden')
  const drag = await touchDrag(p)
  assert.equal(await p.locator('.giantHp b').innerText(), '137')
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(600)
    await tap('Pike action')
    assert.equal(await p.locator('.choices button').count(), 6)
    await tap('Cancel')
    await drag(0, 1)
    assert.equal(await p.locator('.giantHp b').innerText(), '143')
    await snap('offline-' + width)
    await tap('Undo')
    assert.equal(await p.locator('.giantHp b').innerText(), '137')
    const rect = await p.locator('main').boundingBox()
    console.log(width, rect)
    assert(rect.width <= width + 0.1 && rect.height <= height + 0.1)
  }
} finally {
  await b.close()
}
