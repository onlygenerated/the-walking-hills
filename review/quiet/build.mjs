import fs from 'node:fs'
import { buildSync } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
fs.mkdirSync('../../../scratch', { recursive: true })
const read = (f) => fs.readFileSync(f, 'utf8')
const base = (f) => fs.readFileSync(f).toString('base64')
const font = (family, weight) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${base('../../node_modules/@fontsource/' + family + '/files/' + family + '-latin-' + weight + '-normal.woff2')})}`
const illustration = (f) => {
  const cache = '../../../scratch/quiet-' + f.split('/').at(-1) + '.webp'
  if (!fs.existsSync(cache))
    execFileSync('convert', [f, '-quality', '90', cache])
  return 'url(data:image/webp;base64,' + base(cache) + ')'
}
const assets =
  font('alegreya', 700) +
  font('alegreya', 500) +
  font('barlow-condensed', 600) +
  `:root{--giant:${illustration('../../src/art/turning.png')};--party:${illustration('../directions/art/expedition.png')}}`
const icons = read('../../src/Icon.tsx').split('export function')[0]
const script = buildSync({
  absWorkingDir: process.cwd(),
  entryPoints: ['study.js'],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
}).outputFiles[0].text
const out = read('index.html')
  .replace('/*style*/', () => assets + read('study.css'))
  .replace('/*script*/', () => icons + script)
const licenses = ['alegreya', 'barlow-condensed']
  .map((f) => read('../../node_modules/@fontsource/' + f + '/LICENSE'))
  .join('\n')
fs.writeFileSync(
  '../../../Walking-Hills-five-layouts.html',
  out + '\n<!--\n' + licenses + '\n-->',
)
