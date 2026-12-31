import { chromium } from 'playwright'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const html = fs.readFileSync('../../../Walking-Hills-five-layouts.html', 'utf8')
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  const p = await browser.newPage({
    viewport: { width: 1944, height: 940 },
    deviceScaleFactor: 2,
  })
  await p.setContent(html)
  await p.evaluate(() => document.fonts.ready)
  await p.evaluate(() => document.getElementById('overview').click())
  await p.addStyleTag({
    content: `
body:has(#review[hidden]) main{padding:0 36px 32px;margin:0;max-width:1944px}
main>.mast,nav,.gallery-controls{display:none!important}
.spread{gap:18px}
#plate{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #899587;margin-bottom:18px;padding:24px 0 17px;}
#plate h1{font-size:36px}
#plate div{font:600 18px var(--sans);letter-spacing:1px}
#plate b{font-weight:600;color:#89472b}
.spread section>h2{font-size:24px;}
.spread section>p{font-size:18px;}
`,
  })
  await p.evaluate(() =>
    document
      .querySelector('main')
      .insertAdjacentHTML(
        'afterbegin',
        '<div id="plate"><h1>The Walking Hills &nbsp; · &nbsp; Five ways to read a turn</h1><div></div></div>',
      ),
  )
  const labels = [
    'Pike receives 3 healing, 3 shield and 2 boost.',
    'No actions chosen.',
    'Warden faces the Horn. Pike faces the Jaw.',
    'The original plan from the brief.',
  ]
  const variants = ['stacked', 'empty', 'swapped', 'original']
  for (let i = 0; i < 4; i++) {
    await p.evaluate(
      ([i, label]) => {
        document
          .querySelector('.gallery-controls [data-preset="' + i + '"]')
          .click()
        document.querySelector('#plate div').innerHTML =
          label + ' &nbsp; &nbsp; <b>360 × 640</b>'
      },
      [i, labels[i]],
    )
    await p.waitForTimeout(120)
    await p
      .locator('main')
      .screenshot({ path: variants[i] + '.png', scale: 'css' })
    if (!i)
      for (let k = 0; k < 5; k++)
        await p
          .locator('.frame')
          .nth(k)
          .screenshot({ path: String.fromCharCode(65 + k) + '.png' })
  }
} finally {
  await browser.close()
}
