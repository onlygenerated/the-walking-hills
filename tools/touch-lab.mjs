// The test lab by touch at 360 x 640: switch and change items, build a hero,
// put them in a party, simulate, stop, save, copy and paste.
import assert from 'node:assert/strict'
import { run, fits } from './browser.mjs'
import { items, usuallyOff } from '../src/items.ts'
import { labKey } from '../src/lab/store.ts'

await run(async (p, tap, snap) => {
  // Nothing may be wider than the screen. The page itself scrolls.
  const wide = async (label) => {
    const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, innerWidth) - 360)
    assert.ok(over <= 0, label + ' is ' + over + ' too wide')
  }
  const shot = async (name) => {
    await wide(name)
    await snap('lab-' + name)
  }
  const stored = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), labKey)
  await fits(p, 'title')
  await snap('lab-title')
  await p.getByRole('link', { name: 'Test lab' }).tap()
  await p.getByRole('heading', { name: 'Test lab' }).waitFor()
  await shot('start')

  await p.getByText('Loot and slots', { exact: true }).first().tap()
  const stack = p.getByLabel('most of one resource')
  await stack.fill('3')
  await stack.blur()
  assert.equal((await stored()).draft.carry.stack, 3)
  await shot('loot')
  await stack.fill('5')
  await stack.blur()

  // Items: a switch, a number, and a whole category.
  await p.getByText(/^Resources: 20 of 20 on/).tap()
  const tusk = p.locator('[data-item=tuskChip]')
  await tusk.locator('input[type=number]').fill('9')
  await tusk.locator('input[type=number]').blur()
  await p.locator('[data-item=resin] input[type=checkbox]').tap()
  assert.deepEqual((await stored()).draft.off, [...usuallyOff, 'resin'])
  assert.equal((await stored()).draft.tuning.tuskChip.good.power, 9)
  await tusk.getByText('default ' + items.tuskChip.good.power).waitFor()
  await tusk.scrollIntoViewIfNeeded()
  await shot('items')
  await tap('All off')
  await p.getByText(/^Resources: 0 of 20 on/).waitFor()
  await tap('All resources on')
  await p.locator('[data-item=resin] input[type=checkbox]').tap()

  // A built hero, from a copy.
  await tap('Heroes')
  await p.getByLabel('Start from').selectOption('built:Pike')
  await p.getByLabel('Name', { exact: true }).fill('Bruiser')
  await p.getByLabel('Maximum health').fill('14')
  await p.getByLabel('Maximum health').blur()
  await p.getByLabel('Action 1 kind').selectOption('Burn')
  await p.getByLabel('Action 1 aim').selectOption('side')
  await tap('Save hero')
  await p.getByText('Bruiser is saved.', { exact: false }).waitFor()
  assert.equal((await stored()).heroes[0].hp, 14)
  await shot('heroes')

  await tap('Party')
  await p.getByLabel('Skirmish party lane 1').selectOption('Bruiser')
  await tap('Run')
  // Bruiser is not in the giant party yet, and that is allowed.
  await tap('Party')
  await p.getByLabel('Giant party lane 1').selectOption('Bruiser')
  await shot('party')

  // Stop a long batch, and the report covers what had finished.
  await tap('Run')
  await p.getByLabel('Number of runs').fill('5000')
  await p.getByLabel('Number of runs').blur()
  await tap('Simulate')
  await p.waitForFunction(() => /[1-9]\d* of 5000 runs/.test(document.body.innerText), null, { timeout: 30000 })
  await shot('running')
  await tap('Stop')
  await p.getByText('Stopped early, 5000 were asked for.', { exact: false }).waitFor()

  await p.getByLabel('Number of runs').fill('40')
  await p.getByLabel('Number of runs').blur()
  await tap('Simulate')
  await p.getByRole('heading', { name: /of 40 runs/ }).waitFor({ timeout: 90000 })
  await p.getByText('Skirmishes: Bruiser, Warden, Cinder.', { exact: false }).waitFor()
  await shot('report')
  for (const name of ['Resources', 'Boss pieces', 'Artifacts'])
    await p.locator('summary', { hasText: name }).tap()
  await p.getByRole('heading', { name: 'Items' }).scrollIntoViewIfNeeded()
  await shot('report-items')
  await p.getByLabel('Name for saving').fill('First')
  await tap('Save report')
  await p.getByLabel('Saved report to show below').selectOption('First')
  await wide('compare')

  await p.reload()
  await tap('Saves')
  await p.getByLabel('Setup name').fill('Mine')
  await tap('Save setup')
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await tap('Copy setup')
  const text = await p.evaluate(() => navigator.clipboard.readText())
  assert.equal(JSON.parse(text).heroes[0].name, 'Bruiser')
  await tap('Reset setup')
  assert.deepEqual((await stored()).draft.party, ['Pike', 'Warden', 'Cinder'])
  // Paste into an empty browser, as on a second device.
  await p.evaluate((k) => localStorage.removeItem(k), labKey)
  await p.reload()
  await tap('Saves')
  await p.getByLabel('Paste a setup here').fill('nonsense')
  await tap('Load pasted setup')
  await p.getByText('That text is not a setup.', { exact: false }).waitFor()
  await p.getByLabel('Paste a setup here').fill(text)
  await tap('Load pasted setup')
  const after = await stored()
  assert.equal(after.heroes[0].name, 'Bruiser')
  assert.equal(after.draft.party[0], 'Bruiser')
  assert.equal(after.draft.tuning.tuskChip.good.power, 9)
  await shot('saves')
  console.log('Test lab passed by touch at 360 x 640.')
})
