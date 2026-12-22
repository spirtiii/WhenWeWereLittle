import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, readdirSync as ls } from 'node:fs'
const data = (name, type) => 'data:' + type + ';base64,' + read(name).toString('base64')
const assets = Object.fromEntries(
  ls('assets').map((f) => [f.split('.')[0], data('assets/' + f, 'image/webp')]),
)
const smoke = process.argv.includes('--smoke')
const licenses = ['three', 'lucide', '@fontsource-variable/caveat', '@fontsource-variable/golos-text']
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .join('\n')
const input = read('main.js', 'utf8') + (smoke ? '\n' + read('smoke.js', 'utf8') : '')
const js = (
  await build({
    stdin: { contents: input, resolveDir: process.cwd() },
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
  })
).outputFiles[0].text
const fonts = ['caveat', 'golos-text']
  .map((f) =>
    ['latin', 'cyrillic']
      .map(
        (l) =>
          '@font-face{font-family:' +
          f +
          ';font-weight:100 900;src:url(' +
          data(
            'node_modules/@fontsource-variable/' + f + '/files/' + f + '-' + l + '-wght-normal.woff2',
            'font/woff2',
          ) +
          ');unicode-range:' +
          (l === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0400-052F,U+2116') +
          '}',
      )
      .join(''),
  )
  .join('')
write(
  smoke ? 'smoke.html' : '../index.html',
  read('template.html', 'utf8')
    .replace(
      '</body>',
      () => '<template id="credits">' + licenses.replaceAll('<', '&lt;') + '</template></body>',
    )
    .replace('/*css*/', () => fonts + read('style.css'))
    .replace(
      '/*js*/',
      () => 'const ART=' + JSON.stringify(assets) + ';' + js.replaceAll('</script', '<\\/script'),
    ),
)
