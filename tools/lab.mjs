// Play many runs the way the test lab does, without a browser, and print its
// report.  node tools/lab.mjs 1000 [habit] [setup.json]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { readFileSync } from 'node:fs'
import { recordRun } from '../src/lab/record.ts'
import { reportText, summarize } from '../src/lab/report.ts'
import { freshSetup, toSettings } from '../src/lab/setup.ts'

if (isMainThread) {
  const [n = 200, habit = 'usual', file] = process.argv.slice(2)
  const setup = { ...freshSetup(), ...(file && JSON.parse(readFileSync(file, 'utf8'))), habit, runs: Number(n) }
  const from = Number(process.env.FROM ?? 1)
  const records = [],
    threads = availableParallelism()
  const done = Array.from({ length: threads }, (_, at) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { setup, at, threads, from } })
    w.on('message', (r) => records.push(r))
    return new Promise((ok, no) => w.on('exit', (code) => (code ? no(Error('Worker failed')) : ok())).on('error', no))
  })
  await Promise.all(done)
  console.log(reportText(summarize(records, setup)))
} else {
  const { setup, at, threads, from } = workerData,
    settings = toSettings(setup)
  for (let i = at; i < setup.runs; i += threads)
    parentPort.postMessage(recordRun(from + i, setup.habit, settings, setup.mix))
}
