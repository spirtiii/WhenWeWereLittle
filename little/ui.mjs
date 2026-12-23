// Проверка интерфейса настоящими кликами, клавишами, касаниями и геймпадом.
// node ui.mjs desktop | save | touch | pad [--shots папка]
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const require = createRequire(import.meta.url)
const load = () => {
  for (const p of ['playwright', process.env.PLAYWRIGHT, '/opt/node22/lib/node_modules/playwright'])
    try {
      if (p) return require(p)
    } catch {}
  throw new Error('Нужен playwright: npm i -D playwright, затем npx playwright install chromium')
}
const { chromium, devices } = load(),
  what = process.argv[2] || 'desktop',
  shots = process.argv.includes('--shots') && process.argv[process.argv.indexOf('--shots') + 1]
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] })
const ctx = await b.newContext(what === 'touch' ? { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 } : { viewport: { width: 640, height: 360 } })
const page = await ctx.newPage()
const errors = []
let ok = 0
page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const url = pathToFileURL(resolve('../index.html')).href
const T0 = Date.now()
const check = (name, v) => {
  console.log((v ? '✓ ' : '✗ ') + name + ' · ' + ((Date.now() - T0) / 1000).toFixed(1))
  if (v) ok++
  else errors.push(name)
}
const mode = () => page.evaluate(() => LITTLE_APP.mode()),
  until = (f, a, ms = 40000) => page.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false),
  is = (m, ms) => until((m) => LITTLE_APP.mode() === m, m, ms),
  pos = () => page.evaluate(() => LITTLE_APP.G.player.p.toArray()),
  click = (t) => page.locator('button:visible', { hasText: t }).first().click(),
  shot = (n) => shots && page.screenshot({ path: resolve(shots, what + '-' + n + '.jpg'), type: 'jpeg', quality: 88 }),
  moved = async (p, d) => until(([p, d]) => Math.hypot(LITTLE_APP.G.player.p.x - p[0], LITTLE_APP.G.player.p.z - p[2]) > d, [p, d], 12000),
  dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  boot = async () => {
    await page.goto(url)
    await page.evaluate(() => LITTLE_APP.ready)
    await is('menu')
  },
  jump = (o, at) => page.evaluate(([o, at]) => LITTLE_APP.start({ s: { ...LITTLE_APP.fresh(), ...o }, pos: at }), [o, at])
await page.addInitScript(() => localStorage.getItem('little.2014.v2.settings') || localStorage.setItem('little.2014.v2.settings', '{"q":0,"far":90}'))
if (what === 'pad')
  await page.addInitScript(() => {
    window.PAD = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
    navigator.getGamepads = () => [window.PAD]
  })
await boot()
if (what === 'desktop') {
  check('меню открылось', (await mode()) === 'menu')
  for (const [t, h] of [['Выбор эпизода', 'Выбор эпизода'], ['Галерея', 'Галерея воспоминаний'], ['Настройки', 'Настройки']]) {
    await click(t)
    check('раздел «' + h + '»', (await page.locator('#modal h2').textContent()) === h)
    await shot(h)
    await page.keyboard.press('Escape')
    await is('menu', 5000)
  }
  await page.locator('footer button[title="Авторы"]').click()
  check('авторы: модели перечислены', (await page.locator('.credits li').count()) > 60)
  await click('Назад')
  await jump({ stage: 3, time: '09:05' }, { x: -14, y: 0, z: 9, yaw: 0.4 })
  check('игра началась', await is('play'))
  await until(() => !LITTLE_APP.film.busy)
  const p0 = await pos()
  await page.keyboard.down('KeyW')
  check('W двигает героя', await moved(p0, 0.4))
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Tab')
  check('рюкзак по Tab', (await is('panel', 4000)) && (await page.locator('#modal h2').textContent()) === 'Рюкзак')
  await page.keyboard.press('Tab')
  await is('play', 4000)
  await page.keyboard.press('Escape')
  check('пауза по Esc', await is('panel', 4000))
  await shot('пауза')
  await click('Сохранить')
  check('ручное сохранение', (await is('play', 4000)) && (await page.evaluate(() => !!localStorage['little.2014.v2.manual'])))
  await page.keyboard.press('Escape')
  await is('panel', 4000)
  await click('Настройки')
  await page.locator('#modal select').selectOption({ index: 1 })
  await click('Управление')
  await page.locator('button.bind').first().click()
  await page.keyboard.press('KeyI')
  check('клавиша переназначена', (await page.evaluate(() => LITTLE_APP.cfg.keys.up)) === 'KeyI')
  await click('Готово')
  // первый заход в настройки запомнил старое качество, поэтому сцена соберётся заново
  await page.locator('#modal select').selectOption({ index: 0 })
  await click('Готово')
  await until(() => document.querySelector('#modal h2')?.textContent === 'Пауза')
  await click('Продолжить')
  check('после настроек игра идёт', await is('play'))
  const p2 = await pos()
  await page.keyboard.down('KeyI')
  check('новая клавиша работает', await moved(p2, 0.3))
  await page.keyboard.up('KeyI')
}
if (what === 'save') {
  await jump({ stage: 3, time: '09:05' }, { x: -14, y: 0, z: 9, yaw: 0.4 })
  await is('play')
  await page.waitForTimeout(1500)
  await page.evaluate(() => dispatchEvent(new Event('pagehide')))
  const p3 = await pos()
  await boot()
  await click('Продолжить')
  await is('play')
  check('продолжение с того же места', dist(p3, await pos()) < 1.2)
}
if (what === 'touch') {
  check('кнопки сразу сенсорные', await page.evaluate(() => document.body.classList.contains('touch')))
  await shot('меню')
  await jump({ winter: true, stage: 17, time: '16:20', shared: true }, { x: -14, y: 0, z: 9, yaw: 0.4 })
  await is('play')
  await until(() => !LITTLE_APP.film.busy)
  await page.waitForTimeout(600)
  await shot('игра')
  const box = await page.locator('#stick').boundingBox(),
    v = page.viewportSize()
  const seen = await page.evaluate(() => ['stick', 'inventory', 'jump', 'run', 'crouch', 'throw', 'pause'].filter((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width < 30 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight }))
  check('всё помещается на экран' + (seen.length ? ' ' + seen : ''), !seen.length)
  const cdp = await ctx.newCDPSession(page),
    t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }),
    cx = box.x + box.width / 2,
    cy = box.y + box.height / 2
  const p0 = await pos(),
    y0 = await page.evaluate(() => LITTLE_APP.G.player.yaw)
  // левый палец ведёт, правый в это же время поворачивает
  await t('touchStart', [{ x: cx, y: cy, id: 1 }])
  await t('touchMove', [{ x: cx, y: cy - box.height * 0.4, id: 1 }])
  await t('touchStart', [{ x: cx, y: cy - box.height * 0.4, id: 1 }, { x: v.width * 0.6, y: v.height * 0.45, id: 2 }])
  for (let i = 1; i < 8; i++) {
    await t('touchMove', [{ x: cx, y: cy - box.height * 0.4, id: 1 }, { x: v.width * 0.6 + i * 9, y: v.height * 0.45, id: 2 }])
    await page.waitForTimeout(150)
  }
  await t('touchEnd', [])
  check('стик двигает', dist(p0, await pos()) > 0.4)
  check('второй палец поворачивает', Math.abs((await page.evaluate(() => LITTLE_APP.G.player.yaw)) - y0) > 0.05)
  await page.locator('#pause').tap()
  check('пауза касанием', await is('panel', 4000))
  await click('Настройки')
  check('размер кнопок настраивается', (await page.locator('#modal label', { hasText: 'Размер кнопок' }).count()) === 1)
  await shot('настройки')
  await click('Готово')
  await click('Продолжить')
  await is('play', 4000)
  await page.evaluate(() => void (window.ANS = LITTLE_APP.ui.choose(['Да', 'Нет'], 'Проверка')))
  await page.waitForTimeout(600)
  await shot('выбор')
  await page.locator('#choice button').nth(1).tap()
  check('выбор касанием', (await page.evaluate(() => Promise.race([window.ANS, new Promise((r) => setTimeout(r, 5000, -1))]))) === 1)
}
if (what === 'pad') {
  const set = (i, v) => page.evaluate(([i, v]) => (PAD.buttons[i].pressed = v), [i, v]),
    press = async (i) => (await set(i, true), await page.waitForTimeout(700), await set(i, false), await page.waitForTimeout(500))
  await jump({ stage: 3, time: '09:05' }, { x: -14, y: 0, z: 9, yaw: 0.4 })
  await is('play')
  await until(() => !LITTLE_APP.film.busy)
  const p0 = await pos(),
    y0 = await page.evaluate(() => LITTLE_APP.G.player.yaw)
  await page.evaluate(() => (PAD.axes = [0, -1, 0.6, 0]))
  check('левый стик двигает', await moved(p0, 0.4))
  await page.evaluate(() => (PAD.axes = [0, 0, 0, 0]))
  check('правый стик поворачивает', Math.abs((await page.evaluate(() => LITTLE_APP.G.player.yaw)) - y0) > 0.1)
  await press(9)
  check('Start открывает паузу', (await mode()) === 'panel')
  await press(9)
  check('Start закрывает паузу', await is('play', 4000))
  await press(2)
  check('X открывает рюкзак', (await mode()) === 'panel')
  await press(1)
  check('B закрывает', await is('play', 4000))
  await shot('игра')
}
await b.close()
console.log(errors.length ? 'FAIL ' + errors.join('\n').slice(0, 1500) : 'PASS ' + what + ' · ' + ok)
process.exit(errors.length ? 1 : 0)
