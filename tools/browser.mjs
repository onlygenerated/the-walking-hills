import { chromium } from 'playwright'
import { preview } from 'vite'
import fs from 'node:fs'
export async function run(check) {
  fs.mkdirSync('reports', { recursive: true })
  const server = await preview({
    preview: { host: '127.0.0.1', port: 4278, strictPort: true },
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
    await p.goto('http://127.0.0.1:4278')
    await p.evaluate(() => document.fonts.ready)
    const snap = (name) => p.screenshot({ path: 'reports/' + name + '.png' })
    const tap = (name) => p.getByRole('button', { name, exact: true }).tap()
    await check(p, tap, snap)
  } finally {
    await browser?.close()
    server.httpServer.close()
  }
}
