// Прогон настоящей игры в браузере: герой сам доходит до каждой цели ногами, говорит, выбирает и добирается до финала.
// npm run smoke [-- --from 9] [--to 9] [--answers 0,1] [--shots папка]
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
const { chromium } = load()
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d)
const from = +arg('from', 0),
  to = +arg('to', 19),
  answers = arg('answers', '0').split(',').map(Number),
  extra = JSON.parse(arg('state', '{}')),
  side = arg('side', '').split(',').filter(Boolean)
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] })
const page = await b.newPage({ viewport: { width: 480, height: 270 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
page.on('console', (m) => (m.type() === 'error' ? errors.push(m.text()) : m.text().startsWith('· ') && console.log(m.text())))
await page.addInitScript(() => localStorage.setItem('little.2014.v2.settings', '{"q":0}'))
await page.goto(pathToFileURL(resolve('../index.html')).href)
const log = await page.evaluate(
  async ({ from, to, answers, extra, side }) => {
    const A = window.LITTLE_APP,
      log = { a: [], push: (t) => console.log('· ' + log.a[log.a.push(t) - 1]) },
      zz = (ms) => new Promise((r) => setTimeout(r, ms))
    A.manual = true
    await A.ready
    const { G, film } = A
    A.clock.k = 30
    const s0 = { ...A.fresh(), ...extra }
    if (from >= 9) Object.assign(s0, { winter: true })
    s0.stage = from
    s0.time = A.goal(s0).time
    let ans = 0
    const step = (n = 6, inp = {}) => {
      for (let i = 0; i < n; i++) A.ui.tick(0.04, inp)
      if (A.choice()) A.choice().pick(Math.min(answers[ans++ % answers.length], document.querySelectorAll('#choice button').length - 1))
      if (!document.getElementById('power').hidden) document.getElementById('use').click()
      A.skip()
    }
    // промотать сцену, пока игра занята
    const settle = async (max = 900) => {
      for (let i = 0; i < max; i++) {
        step()
        await zz(4)
        if (A.mode() === 'panel' || (!film.busy && !film.scene && !film.up && A.mode() === 'play' && document.getElementById('fade').className !== 'on')) return
      }
      throw new Error('сцена не закончилась: стадия ' + film.s?.stage + ' busy ' + film.busy + ' scene ' + film.scene + ' mode ' + A.mode())
    }
    const start = A.start({ s: s0, pos: from === 0 || from === 9 ? null : from >= 13 ? { x: -8, y: 0, z: 13, yaw: 0 } : undefined })
    for (let i = 0; i < 4000 && A.mode() !== 'play'; i++) await zz(20)
    await settle()
    await start
    const N = 0.28
    function path(target, reach) {
      const W = G.world,
        p0 = G.player.p,
        doors = W.doors.filter((d) => !d.locked),
        on = doors.map((d) => d.solid.on)
      doors.forEach((d) => (d.solid.on = false))
      // поиск A*: куча по длине пути и расстоянию до цели
      const h = (c) => (Math.hypot(c.x - target.x, c.z - target.z) + Math.abs(c.y + 1.1 - target.y) * 2) / N,
        heap = [],
        push = (c) => {
          let i = heap.push(c) - 1
          for (let p; i && heap[(p = (i - 1) >> 1)].f > c.f; i = p) heap[i] = heap[p]
          heap[i] = c
        },
        pop = () => {
          const top = heap[0],
            c = heap.pop()
          if (heap.length) {
            let i = 0
            for (let k; (k = 2 * i + 1) < heap.length; i = k) {
              if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++
              if (heap[k].f >= c.f) break
              heap[i] = heap[k]
            }
            heap[i] = c
          }
          return top
        },
        seen = new Set([`0,0,${Math.round(p0.y)}`]),
        V = p0.clone(),
        first = { x: p0.x, y: p0.y, z: p0.z, i: 0, j: 0, g: 0 }
      first.f = h(first)
      push(first)
      let end = null,
        best = first
      while (heap.length && seen.size < 150000) {
        const c = pop(),
          d = Math.hypot(c.x - target.x, c.z - target.z),
          dy = Math.abs(c.y + 1.1 - target.y)
        if (c.f - c.g < best.f - best.g) best = c
        if (d < reach && dy < 1.3) {
          V.set(c.x, c.y + 1.37, c.z)
          if (!G.blocked(V, target, { door: null })) {
            end = c
            break
          }
        }
        for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const x = c.x + a * N,
            z = c.z + b * N,
            y = W.ground(x, z, c.y),
            key = c.i + a + ',' + (c.j + b) + ',' + Math.round(y)
          if (seen.has(key) || y - c.y > 0.42 || c.y - y > 0.6) continue
          V.set(x, y, z)
          if (W.collide(V, 0.27, 1.45)) continue
          seen.add(key)
          const n = { x, y, z, i: c.i + a, j: c.j + b, p: c, g: c.g + 1 }
          n.f = n.g + h(n)
          push(n)
        }
      }
      doors.forEach((d, i) => (d.solid.on = on[i]))
      if (!end) throw new Error(`нет дороги: цель ${target.x.toFixed(1)},${target.y.toFixed(1)},${target.z.toFixed(1)} из ${p0.x.toFixed(1)},${p0.y.toFixed(1)},${p0.z.toFixed(1)}; ближе всего ${best.x.toFixed(1)},${best.y.toFixed(1)},${best.z.toFixed(1)}`)
      const r = []
      for (let c = end; c; c = c.p) r.unshift(c)
      return r
    }
    async function walk(o) {
      const it = () => G.world.items.find((i) => i.id === o && (!i.npc || !i.npc.hidden) && (i.npc || i.on))
      let target = it()
      if (!target) throw new Error('нет цели ' + o + ' на стадии ' + film.s.stage)
      const p = G.player,
        way = path(target.p, target.npc ? 1.7 : Math.min(1.75, 1.2 + target.r * 0.6)),
        t0 = G.time
      for (const c of way) {
        for (let k = 0; k < 46 && Math.hypot(c.x - p.p.x, c.z - p.p.z) > 0.2; k++) {
          for (const d of G.world.doors) if (!d.t && Math.hypot(d.mid.x - p.p.x, d.mid.z - p.p.z) < 1.4 && Math.abs(d.mid.y - 1 - p.p.y) < 1) film.door(d.item)
          p.yaw = Math.atan2(p.p.x - c.x, p.p.z - c.z)
          A.ui.tick(0.04, { z: -1, run: way.length > 60 })
        }
      }
      target = it() || target
      // подойти к собеседнику, если он отошёл, и посмотреть на цель
      for (let k = 0; k < 160; k++) {
        const c = G.R.camera.position,
          t = target.p,
          d = Math.hypot(t.x - c.x, t.z - c.z)
        p.yaw = Math.atan2(c.x - t.x, c.z - t.z)
        p.pitch = Math.atan2(t.y - c.y, d)
        A.ui.tick(0.04, { z: d > 1.5 ? -1 : 0 })
        if (G.active === target) return ((G.time - t0) | 0) + ' с, ' + Math.round(way.length * N) + ' м'
      }
      throw new Error('не навести прицел на ' + o + ': под прицелом ' + G.active?.id + ' на ' + p.p.x.toFixed(2) + ',' + p.p.z.toFixed(2) + ' цель ' + target.p.x.toFixed(2) + ',' + target.p.y.toFixed(2) + ',' + target.p.z.toFixed(2))
    }
    try {
      for (const o of side) {
        const r = await walk(o)
        film.use(G.active)
        await settle(3000)
        log.push('побочное ' + o + ' · ' + r)
      }
      for (let i = 0; i < 40 && film.s && film.s.stage < to && A.mode() !== 'panel'; i++) {
        const st = film.s.stage,
          n = film.s.cart.length
        if (st === 0 || st === 9) {
          film.use()
          await settle()
          log.push(st + ' встал')
          continue
        }
        const g = A.goal(film.s),
          r = await walk(g.id)
        const u = film.use(G.active)
        await Promise.race([u, settle(4000)])
        await settle(4000)
        log.push(st + ' ' + g.id + ' · ' + r)
        if (A.mode() === 'panel') break
        if (film.s && film.s.stage === st && film.s.cart.length === n) throw new Error('стадия ' + st + ' не сдвинулась')
      }
      log.push('конец: ' + (A.mode() === 'panel' ? document.querySelector('#modal h2').textContent : 'стадия ' + film.s.stage) + ' · ' + JSON.stringify(film.s))
    } catch (e) {
      log.push('ОШИБКА ' + e.message + ' ' + (e.stack || '').split('\n')[1])
    }
    return log.a
  },
  { from, to, answers, extra, side },
)
if (arg('shots')) await page.screenshot({ path: arg('shots') })
await b.close()
if (errors.length) console.log('Ошибки страницы:\n' + [...new Set(errors)].slice(0, 5).join('\n'))
process.exit(errors.length || log.at(-1).startsWith('ОШИБКА') ? 1 : 0)
