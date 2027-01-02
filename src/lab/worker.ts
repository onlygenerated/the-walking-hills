// Plays runs away from the screen, one message for each finished run.
import { recordRun } from './record.ts'
import { toSettings, type Setup } from './setup.ts'

const port = self as unknown as {
  onmessage: (e: { data: { setup: Setup; seeds: number[] } }) => void
  postMessage: (x: unknown) => void
}
port.onmessage = ({ data: { setup, seeds } }) => {
  const settings = toSettings(setup)
  for (const seed of seeds) {
    try {
      port.postMessage({ record: recordRun(seed, setup.habit, settings, setup.mix) })
    } catch (e) {
      port.postMessage({ error: 'Run ' + seed + ' failed: ' + (e as Error).message })
      return
    }
  }
}
