// The monster lab by touch at 360 x 640: make a creature with traits, put it in
// a fight, try that alone, put it in a run, and read the report.
import assert from 'node:assert/strict'
import { run } from './browser.mjs'
import { labKey } from '../src/lab/store.ts'
import { toughness } from '../src/trip.ts'

await run(async (p, tap, snap) => {
  const shot = async (name) => {
    const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, innerWidth) - 360)
    assert.ok(over <= 0, name + ' is ' + over + ' too wide')
    await snap('monsters-' + name)
  }
  const stored = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), labKey)
  const fill = async (label, x) => {
    await p.getByLabel(label, { exact: true }).fill(String(x))
    await p.getByLabel(label, { exact: true }).blur()
  }
  await p.goto(p.url().split('?')[0] + '?lab')
  await tap('Creatures')
  await p.getByLabel('Start from').selectOption('copy:beetle')
  await fill('Name', 'Mire grub')
  await fill('Health', 26)
  await fill('Lanes it fills', 2)
  await p.getByLabel('Stance 1 lanes').selectOption('one')
  await fill('Stance 1 hit', 5)
  await p.getByLabel('Stance 1 followed by').selectOption('dazed')
  await p.getByLabel('Stance 1 followed when').selectOption('blocked')
  await tap('Add a stance')
  await p.getByLabel('Stance 4 healing').waitFor()
  await shot('stances')
  await p.locator('summary', { hasText: 'Attacks' }).tap()
  await p.locator('[data-trait=simmer] input[type=checkbox]').tap()
  await fill('Simmer added to its hits', 3)
  await p.locator('summary', { hasText: 'Weaknesses' }).tap()
  await p.locator('[data-trait=greedy] input[type=checkbox]').tap()
  await p.locator('[data-trait=simmer]').scrollIntoViewIfNeeded()
  await shot('traits')
  await tap('Save creature')
  await p.getByText('Mire grub is saved.', { exact: false }).waitFor()
  await shot('strength')
  const [made] = (await stored()).creatures
  assert.equal(made.wide, 2)
  assert.deepEqual(made.traits, { simmer: { n: 3 }, greedy: {} })
  assert.deepEqual(made.stances.watchful.then, { when: 'blocked', to: 'dazed' })

  await tap('Fights')
  await fill('Fight name', 'Mire')
  await p.getByLabel('Creature 1', { exact: true }).selectOption('my:Mire grub')
  assert.equal(await p.getByLabel('Creature 1 health').inputValue(), '26')
  await tap('Add a creature')
  await tap('Add a creature')
  await p.getByText('3. Waiting').waitFor()
  await shot('fight')
  await tap('Save fight')
  await p.getByText('Mire is saved.', { exact: false }).waitFor()

  // Alone first.
  await p.getByLabel('One fight alone', { exact: false }).tap()
  await p.getByLabel('Fight to try alone').selectOption('my:Mire')
  await fill('Random items to start with', 4)
  await p.getByLabel('Leave each trait off', { exact: false }).tap()
  await shot('alone')
  await tap('Run')
  await p.getByText('Plays Mire alone.', { exact: false }).waitFor()
  await fill('Number of runs', 60)
  await tap('Simulate')
  await p.getByRole('heading', { name: /of 60 runs/ }).waitFor({ timeout: 60000 })
  await p.getByText('Mire grub: Simmer').waitFor()
  await p.locator('summary', { hasText: 'Mire' }).scrollIntoViewIfNeeded()
  await shot('report')

  // Then in a run, in place of the first fight and one place later.
  await tap('Fights')
  await p.getByLabel('One fight alone', { exact: false }).tap()
  await p.getByLabel('Run fight 1', { exact: true }).selectOption('my:Mire')
  await p.getByRole('button', { name: 'Earlier', exact: true }).nth(2).tap()
  assert.deepEqual((await stored()).draft.layout.slice(0, 2), [
    { fight: 'wallow', times: toughness.edge },
    { fight: 'my:Mire', times: toughness.wallow },
  ])
  await p.getByLabel('Run fight 1', { exact: true }).scrollIntoViewIfNeeded()
  await shot('run')
  await tap('Run')
  await fill('Number of runs', 12)
  await tap('Simulate')
  await p.getByRole('heading', { name: /of 12 runs/ }).waitFor({ timeout: 60000 })
  await p.getByText(`Fight order: Mossback Wallow ${toughness.edge}x, Mire ${toughness.wallow}x`, { exact: false }).waitFor()

  // A creature in use cannot go, and the setup carries it to another device.
  await tap('Creatures')
  await p.getByLabel('Start from').selectOption('saved:Mire grub')
  await tap('Delete Mire grub')
  await p.getByText('First take it out of Mire.').waitFor()
  await tap('Saves')
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await tap('Copy setup')
  const text = await p.evaluate(() => navigator.clipboard.readText())
  await p.evaluate((k) => localStorage.removeItem(k), labKey)
  await p.reload()
  await tap('Saves')
  await p.getByLabel('Paste a setup here').fill(text)
  await tap('Load pasted setup')
  const after = await stored()
  assert.deepEqual(after.creatures, [made])
  assert.equal(after.fights[0].name, 'Mire')
  assert.equal(after.draft.layout[1].fight, 'my:Mire')
  console.log('Monster lab passed by touch at 360 x 640.')
})
