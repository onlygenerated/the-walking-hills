// Plays the giant's journey by touch at 360 x 640. The checks are in tools/touch.
import { run } from './browser.mjs'
import { giantKit } from './touch/giant.mjs'
import { giantPlanning } from './touch/giant-planning.mjs'
import { giantJourney } from './touch/giant-journey.mjs'

await run(async (p, tap, snap) => {
  const kit = await giantKit(p, tap, snap)
  await giantPlanning(kit)
  await giantJourney(kit)
})
