// Сборка: один index.html (код, шрифты, стили) + папка data с ресурсами
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, existsSync } from 'node:fs'
const out = process.argv[2] || '../index.html'
const licenses = ['three', 'lucide', '@fontsource-variable/caveat', '@fontsource-variable/golos-text'].map((p) => p + '\n' + read('node_modules/' + p + '/LICENSE', 'utf8')).join('\n')
const js = (await build({ entryPoints: ['main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2021', loader: { '.webp': 'dataurl' } })).outputFiles[0].text
const b64 = (f) => 'data:font/woff2;base64,' + read(f).toString('base64')
const fonts = ['caveat', 'golos-text']
  .map((f) => ['latin', 'cyrillic'].map((l) => `@font-face{font-family:${f};font-weight:100 900;src:url(${b64(`node_modules/@fontsource-variable/${f}/files/${f}-${l}-wght-normal.woff2`)});unicode-range:${l === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0400-052F,U+2116'}}`).join(''))
  .join('')
for (const n of ['core', 'town', 'home', 'far', 'summer', 'winter', 'sfx', 'amb', 'voice', 'music']) if (!existsSync('../data/' + n + '.js')) console.warn('нет data/' + n + '.js')
const html = read('template.html', 'utf8')
  .replace('/*css*/', () => fonts + read('style.css', 'utf8'))
  .replace('<!--credits-->', () => (existsSync('credits.html') ? read('credits.html', 'utf8') : '') + '<pre>' + licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre>')
  .replace('/*js*/', () => js.replaceAll('</script', '<\\/script'))
write(out, html)
console.log(out, (html.length / 1048576).toFixed(2) + ' МБ')
