import { chromium } from 'playwright'
import { preview } from 'vite'
import fs from 'node:fs'
const port = Number(process.env.PORT) || 4278
// Nothing may scroll or spill out of its box.
export async function fits(p, label) {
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
export async function run(check) {
  fs.mkdirSync('reports', { recursive: true })
  const server = await preview({
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  let browser
  try {
    browser = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH ||
        (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    })
    const p = await browser.newPage({
      viewport: { width: 360, height: 640 },
      isMobile: true,
      hasTouch: true,
    })
    p.setDefaultTimeout(3000)
    p.on('pageerror', (e) => {
      console.error(e)
      process.exitCode = 1
    })
    await p.goto('http://127.0.0.1:' + port)
    await p.evaluate(() => document.fonts.ready)
    const snap = (name) => p.screenshot({ path: 'reports/' + name + '.png' })
    const tap = (name) => p.getByRole('button', { name, exact: true }).tap()
    await check(p, tap, snap)
  } finally {
    await browser?.close()
    server.httpServer.close()
  }
}
