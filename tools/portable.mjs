import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const files = fs.readdirSync('dist/assets')
const read = (name) => fs.readFileSync('dist/assets/' + name)
const payload = new Map()
for (const file of files) {
  if (/\.png$/.test(file)) {
    const data = execFileSync(
      'convert',
      ['dist/assets/' + file, '-quality', '89', 'webp:-'],
      { timeout: 10000, maxBuffer: 8e6 },
    )
    payload.set(
      '/assets/' + file,
      'data:image/webp;base64,' + data.toString('base64'),
    )
  } else if (/\.woff2?$/.test(file)) {
    payload.set(
      '/assets/' + file,
      'data:font/' +
        file.split('.').at(-1) +
        ';base64,' +
        read(file).toString('base64'),
    )
  }
}
function bundle(extension) {
  let text = read(files.find((name) => name.endsWith(extension))).toString()
  for (const [path, uri] of payload) text = text.replaceAll(path, () => uri)
  assert(!text.includes('/assets/'))
  return text
}
const legal = [
  'react',
  'react-dom',
  'scheduler',
  '@fontsource/alegreya',
  '@fontsource/barlow-condensed',
]
  .map(
    (lib) =>
      lib + '\n' + fs.readFileSync('node_modules/' + lib + '/LICENSE', 'utf8'),
  )
  .join('\n')
const file =
  fs
    .readFileSync('dist/index.html', 'utf8')
    .replace(/<script .*?<\/script>/, '')
    .replace(
      /<link rel="stylesheet".*?>/,
      () => '<style>' + bundle('.css') + '</style>',
    )
    .replace(
      '</body>',
      () =>
        '<script type="module">' +
        bundle('.js').replaceAll('</script', '<\\/script') +
        '</script></body>',
    ) +
  '\n<!--\n' +
  legal +
  '\n-->\n'
fs.writeFileSync('dist/Walking-Hills.html', file)
console.log(
  'Built a standalone game, ' +
    (Buffer.byteLength(file) / 1e6).toFixed(1) +
    ' MB',
)
