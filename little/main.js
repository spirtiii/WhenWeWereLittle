// Точка входа: меню, интерфейс, управление, сохранения
import { Play, BookOpen, Images, Settings, Volume2, VolumeX, Maximize, Minimize, Sun, Snowflake, ArrowRight, Pause, Backpack, MoveUp, ChevronsUp, MoveDown, RotateCcw, Save, House, Hand, Crosshair, Heart, Clock3 } from 'lucide'
import * as THREE from 'three'
import { Game } from './src/game.js'
import { PRESETS } from './src/render.js'
import { Film, clock, fresh, goal, goods, endings } from './src/film.js'
import { N } from './story.js'
import { S as snd, context, loadAudio, ambience, volume, vol } from './src/audio.js'
import { arcade } from './src/arcade.js'
const $ = (id) => document.getElementById(id)
const storeKey = 'little.2014.v3.'
const read = (key, d = null) => {
  try {
    return JSON.parse(localStorage.getItem(storeKey + key)) ?? d
  } catch {
    return d
  }
}
const write = (key, data) => {
  try {
    localStorage.setItem(storeKey + key, JSON.stringify(data))
    return true
  } catch {
    ui.toast('Браузер запретил запись сохранения')
    return false
  }
}
// настройки и открытые финалы переезжают из прошлой версии, сохранения начинаются заново: сюжет другой
try {
  const old = localStorage.getItem('little.2014.v2.settings')
  if (old && !localStorage.getItem(storeKey + 'settings')) localStorage.setItem(storeKey + 'settings', old)
} catch {}
const bindings = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', run: 'ShiftLeft', jump: 'Space', crouch: 'ControlLeft', use: 'KeyE', inventory: 'Tab', throw: 'KeyF' }
const actions = ['Вперёд', 'Влево', 'Назад', 'Вправо', 'Бег', 'Прыжок', 'Присесть', 'Действие', 'Рюкзак', 'Снежок']
const label = (k) => ({ ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Space: 'Пробел' })[k] || k.replace(/^Key|^Digit|Left$/g, '') || k
let touch = matchMedia('(pointer:coarse)').matches
const cfg = Object.assign({ sens: 1, q: touch ? 1 : 2, fov: 72, far: 260, vol: 0.8, music: 0.5, voice: 1, subs: 1, size: 9, inset: 6, lift: 7, keys: bindings }, read('settings', {}))
cfg.keys = { ...bindings, ...cfg.keys }
const gallery = read('memory', {}),
  keys = new Set()
const G = new Game()
G.sound = snd
let mode = 'load',
  exit,
  rebinding,
  drag,
  joy = { x: 0, z: 0 },
  last = 0,
  toastT,
  padMode = false,
  locked = false,
  ready,
  built = null,
  stable = null,
  onSkip = null,
  onCharge = null,
  taskT = 0
const icon = (obj) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + obj.map(([tag, attr]) => '<' + tag + ' ' + Object.entries(attr).map(([k, v]) => k + '="' + v + '"').join(' ') + '/>').join('') + '</svg>'
const click = () => (context(), snd.tone(620, 0.05, 0.025, 'triangle'))
const btn = (where, html, fn, cls = '') => {
  const b = document.createElement('button')
  b.innerHTML = html
  b.className = cls
  b.onclick = () => {
    click()
    fn?.()
  }
  where.append(b)
  return b
}
const date = (s) => (s.winter ? '2 декабря' : '15 июля')
// ---------- интерфейс, которым пользуется постановщик сцен
const ui = {
  toast(str, ms = 3000) {
    $('notice').textContent = str
    $('notice').style.opacity = 1
    clearTimeout(toastT)
    toastT = setTimeout(() => ($('notice').style.opacity = 0), ms + str.length * 25)
  },
  task() {
    const s = film.s
    if (!s) return
    const h = '<b>' + icon(s.winter ? Snowflake : Sun) + date(s) + ' 2014　·　' + s.time + '</b>' + goal(s).title
    if ($('task').innerHTML !== h) {
      $('task').innerHTML = h
      taskT = 9
    }
  },
  save(slot = 'auto', s) {
    if (!film.s && !s) return
    if (!s && !film.scene && !film.busy) stable = { s: structuredClone(film.s), pos: G.player.mode === 'walk' ? { x: G.player.p.x, y: G.player.p.y, z: G.player.p.z, yaw: G.player.yaw } : null }
    if (!s && film.scene && film.s.stage !== stable?.s.stage) stable = { s: structuredClone(film.s), pos: { x: G.player.p.x, y: G.player.p.y, z: G.player.p.z, yaw: G.player.yaw } }
    const d = s ? { s: structuredClone(s) } : stable
    if (s && slot === 'auto') stable = d
    return d && write(slot, d)
  },
  memory(name, str, final) {
    const isNew = !gallery[name]
    gallery[name] = str
    write('memory', gallery)
    if (isNew && !final) setTimeout(() => ui.toast('Новое воспоминание · ' + name), 900), snd.play('chime', { v: 0.3 })
    if (isNew) this.photo(name)
  },
  // снимок того, что герой видит прямо сейчас, ложится в галерею
  photo(name) {
    shotName = name
  },
  sub(name, str, kind) {
    const e = $('sub')
    e.className = str && cfg.subs ? 'on ' + (kind || '') : ''
    if (str) e.innerHTML = (kind === 'nar' ? '' : '<b>' + name + '</b>') + '<span>' + str + '</span>'
  },
  skip: () => new Promise((ok) => (onSkip = ok)),
  choose(list) {
    return new Promise((ok) => {
      mode = 'ask'
      release()
      const c = $('choice')
      c.innerHTML = ''
      c.hidden = false
      let i = 0
      const pick = (k) => {
          c.hidden = true
          choice = null
          mode = 'play'
          relock()
          ok(k)
        },
        mark = () => [...c.children].forEach((b, k) => b.classList.toggle('sel', k === i))
      list.forEach((t, k) => {
        const b = btn(c, '<kbd>' + (k + 1) + '</kbd>' + t, () => pick(k))
        b.onpointerenter = () => ((i = k), mark())
      })
      mark()
      choice = { move: (d) => ((i = (i + d + list.length) % list.length), mark()), pick: (k = i) => k < list.length && (click(), pick(k)) }
    })
  },
  fade(on, str = '', t = 1) {
    const f = $('fade')
    f.style.transition = t + 's'
    if (on || str) f.textContent = str
    f.className = on ? 'on' : ''
    return new Promise((ok) => setTimeout(ok, t * 1000))
  },
  async blink(t, fn) {
    await this.fade(true, '', 0.35)
    await fn?.()
    await new Promise((ok) => setTimeout(ok, t * 400))
    await this.fade(false, '', 0.45)
  },
  build: (w) => season(w).then(() => void snd.warm(w)),
  resume: () => resume(),
  film: (on) => document.body.classList.toggle('film', on),
  title(t) {
    $('end').textContent = t
    $('end').className = 'on'
  },
  done(e) {
    const f = read('ends', {})
    f[e] = 1
    write('ends', f)
  },
  epilogue(e) {
    $('end').className = ''
    const n = Object.keys(read('ends', {})).length
    panel(endings[e], 'Открыто финалов: ' + n + ' из ' + endings.length + '.\nНикто не скажет, что можно было иначе. Но можно было.', [
      [icon(RotateCcw) + 'Проснуться ещё раз второго декабря', () => start(read('winter'))],
      [icon(Sun) + 'Вернуться в июль', () => start({ s: fresh() })],
      [icon(Heart) + 'Кто это сделал', () => credits(() => ui.epilogue(e))],
      [icon(House) + 'Главное меню', menu],
    ])
  },
  score(n, i) {
    const e = $('score')
    e.hidden = n === undefined
    e.classList.remove('hot')
    if (n !== undefined) e.innerHTML = '<b>' + n + '</b> из 3 　' + '●'.repeat(5 - i) + '○'.repeat(i)
  },
  timer(t) {
    const e = $('score')
    e.hidden = t === undefined
    e.classList.toggle('hot', t < 20)
    if (t !== undefined) e.innerHTML = icon(Clock3) + '<b>' + ((t / 60) | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '</b> до автобуса'
  },
  charge() {
    return new Promise((ok) => {
      const e = $('power')
      e.hidden = false
      this.toast(touch ? 'Целься свайпом. Кнопка действия задаёт силу' : 'Целься мышью. ' + label(cfg.keys.use) + ' или щелчок задаёт силу удара')
      const t0 = performance.now()
      let v = 0
      const id = setInterval(() => {
        v = 0.5 - 0.5 * Math.cos((performance.now() - t0) / 420)
        e.firstChild.style.width = v * 100 + '%'
      }, 16)
      onCharge = () => {
        clearInterval(id)
        e.hidden = true
        onCharge = null
        ok(v)
      }
    })
  },
  arcade: async (w) => {
    mode = 'arcade'
    release()
    $('modal').hidden = false
    $('modal').className = 'crt'
    $('modal').innerHTML = ''
    const ok = await arcade($('modal'), w, (f, t, v) => snd.tone(f, t, v), { joy, axis: () => padAxis })
    $('modal').hidden = true
    mode = 'play'
    relock()
    ui.toast(ok ? (w ? 'Сигнал принят. Приём!' : 'Пять звёзд! Рекорд двора') : 'Почти. Попробуй ещё раз')
    return ok
  },
  splat() {
    $('splat').className = ''
    void $('splat').offsetWidth
    $('splat').className = 'on'
  },
  help() {
    ui.toast(touch ? 'Джойстик слева, обзор свайпом справа' : label(cfg.keys.up) + label(cfg.keys.left) + label(cfg.keys.down) + label(cfg.keys.right) + ' · идти　 Мышь · осмотреться　 ' + label(cfg.keys.use) + ' · действие　 Tab · рюкзак', 5000)
  },
}
let choice = null,
  shotName = null,
  padAxis = 0
const film = new Film(G, ui)
window.LITTLE_APP = { G, film, ui, cfg, keys, clock, fresh, goal, N, start: (d) => start(d), snd, mode: () => mode, choice: () => choice, skip: () => onSkip?.() }
// ---------- загрузка и сезоны
function progress(k, str) {
  $('bar').firstChild.style.width = k * 100 + '%'
  if (str) $('bar').dataset.t = str
}
async function season(w) {
  document.body.classList.toggle('winter', w)
  if (built === w && G.q === cfg.q) return
  built = null
  await G.build(w, cfg.q, (k) => progress(k))
  built = w
  apply()
}
async function boot() {
  const a = read('auto')
  try {
    await G.init($('screen'), cfg.q, (k) => progress(k))
    await season(!!a?.s.winter)
  } catch (e) {
    console.error(e)
    $('load').className = ''
    panel('Не удалось запустить 3D', 'Для игры нужен WebGL 2 и папка data рядом с index.html. Проверь аппаратное ускорение в браузере.\n' + e.message, [['Попробовать ещё раз', () => location.reload()]])
    throw e
  }
  $('load').className = 'off'
  setTimeout(() => ($('load').hidden = true), 1400)
  loadAudio()
}
// ---------- меню
async function menu() {
  mode = 'menu'
  release()
  clear()
  $('fade').className = ''
  ui.film(false)
  ui.sub()
  $('end').className = ''
  const a = read('auto'),
    w = !!a?.s.winter,
    m = $('menu')
  if (built !== w || G.q !== cfg.q) {
    await ui.fade(true, '', 0.4)
    await season(w)
    ui.fade(false, '', 1)
  }
  film.begin({ ...fresh(), winter: w, stage: w ? N.hole : N.volga, time: w ? '16:55' : '19:20', met: {} })
  film.jobs = []
  G.npc('misha') && !w && (G.npc('misha').follow = false)
  film.s = null
  film.end = true
  G.menu = true
  G.frozen = true
  const pts = w
      ? [[-17, 2.5, 0.5], [-6, 2.1, -4], [7, 2.4, -3], [12, 3.0, 8], [2, 2.6, 11], [-12, 2.4, 9]]
      : [[-19, 2.0, -10], [-10, 1.8, -12], [1, 2.1, -11], [9, 2.4, -5], [-2, 2.2, -9], [-14, 2.0, -11]],
    look = w ? [[-9, 3.6, 20], [-10, 3.2, 20], [-12, 3, 19], [-12, 2.6, 13], [-14, 3, 18], [-6, 3.4, 20]] : [[-9, 4.6, 20], [-12, 4.3, 20], [-14, 4, 20], [-14, 3.4, 16], [-12, 4.2, 20], [-6, 4.6, 20]],
    c1 = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true),
    c2 = new THREE.CatmullRomCurve3(look.map((p) => new THREE.Vector3(...p)), true)
  let t = Math.random() * 0.2
  film.camera = (dt) => {
    t = (t + dt / 170) % 1
    c1.getPoint(t, G.R.camera.position)
    G.R.camera.lookAt(c2.getPoint(t))
    G.player.p.copy(G.R.camera.position)
  }
  film.camera(0)
  snd.music('menu', 0.9)
  m.hidden = false
  m.innerHTML = `<h1 id="logo">Когда мы были<span>маленькими</span>
 <svg class="plane" viewBox="0 0 210 130"><path stroke-dasharray="6 8" d="M5 70C26 42 94 52 85 81S37 68 79 48Q103 36 141 44"/><path stroke-width="3" d="M142 39L204 13L174 67L165 49L204 13L158 44Z M158 44L160 61L166 51"/></svg>
 <svg class="line" viewBox="0 0 550 32"><path d="M 0 18 Q173 -3 410 7 Q530 13 547 26 Q461 13 309 11 Q107 10 5 25 L18 21 Z M 153 17 Q330 3 539 29 Q405 16 153 17"/></svg></h1><nav></nav><footer></footer>`
  const nav = m.querySelector('nav'),
    lead = (str, fn) => btn(nav, icon(Play) + str + icon(ArrowRight), fn, 'lead'),
    freshStart = () => start({ s: fresh() })
  if (a) {
    lead('Продолжить', () => start(a))
    btn(nav, icon(RotateCcw) + 'Новая игра', () => panel('Начать заново?', 'Автосохранение будет заменено. Ручное сохранение и галерея останутся.', [['Начать', freshStart]], menu))
  } else lead('Новая игра', freshStart)
  btn(nav, icon(BookOpen) + 'Выбор эпизода', episodes)
  btn(nav, icon(Images) + 'Галерея воспоминаний', memories)
  btn(nav, icon(Settings) + 'Настройки', () => settings(menu))
  const ft = m.querySelector('footer')
  ft.innerHTML = icon(w ? Snowflake : Sun) + '<span>' + (w ? '2 декабря' : '15 июля') + ' 2014</span>'
  const mute = btn(ft, icon(cfg.vol ? Volume2 : VolumeX), () => {
    cfg.vol = cfg.vol ? 0 : 0.8
    apply()
    mute.innerHTML = icon(cfg.vol ? Volume2 : VolumeX)
  })
  mute.title = 'Звук'
  btn(ft, icon(Heart), () => credits(menu)).title = 'Авторы'
  if (document.fullscreenEnabled) {
    const f = btn(ft, icon(document.fullscreenElement ? Minimize : Maximize), () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})))
    f.title = 'Полный экран'
    document.onfullscreenchange = () => (f.innerHTML = icon(document.fullscreenElement ? Minimize : Maximize))
  }
}
function release() {
  if (document.pointerLockElement) document.exitPointerLock()
  keys.clear()
  joy.x = joy.z = 0
  drag = null
  $('stick').firstChild.style.transform = ''
}
function clear() {
  exit = rebinding = null
  $('modal').hidden = $('hud').hidden = true
  $('notice').style.opacity = 0
  $('choice').hidden = $('power').hidden = true
  if (mode === 'menu' || mode === 'load') $('score').hidden = true
}
function panel(title, body, options = [], back) {
  const inMenu = mode === 'menu' || !$('menu').hidden
  mode = 'panel'
  release()
  exit = rebinding = null
  $('hud').hidden = true
  const el = $('modal')
  el.hidden = false
  el.className = inMenu ? 'side' : ''
  el.innerHTML = '<section><h2></h2></section>'
  const box = el.firstChild
  box.firstChild.textContent = title
  if (body) {
    const p = document.createElement('p')
    p.textContent = body
    box.append(p)
  }
  for (const [str, fn, off] of options) btn(box, str, fn).disabled = !!off
  if (back) {
    exit = back
    btn(box, 'Назад', back, 'back')
  }
  return box
}
function episodes() {
  const w = read('winter'),
    b = read('manual')
  panel(
    'Выбор эпизода',
    'Начало эпизода заменит автосохранение.',
    [
      ['I　 Бесконечное лето', () => start({ s: fresh() })],
      ['II　 Зима нашего детства' + (w ? '' : '　·　После лета'), () => start(w), !w],
      ...(b ? [[icon(Save) + 'Ручное сохранение · ' + date(b.s) + ' · ' + b.s.time, () => start(b)]] : []),
    ],
    menu,
  )
}
function memories() {
  const found = Object.keys(gallery),
    e = Object.keys(read('ends', {})).length,
    ph = read('photos', {})
  const b = panel('Галерея воспоминаний', found.length ? 'Открыто финалов: ' + e + ' из ' + endings.length : 'Здесь появятся твои находки, снимки и воспоминания о друзьях.', [], menu)
  const g = document.createElement('div')
  g.className = 'photos'
  b.querySelector('p').after(g)
  for (const n of found) {
    const c = btn(g, '<i></i><em></em>', () => {
      const q = panel(n, gallery[n], [], memories)
      if (ph[n]) {
        const im = new Image()
        im.src = ph[n]
        q.firstChild.after(im)
      }
    })
    if (ph[n]) c.firstChild.style.backgroundImage = 'url(' + ph[n] + ')'
    c.lastChild.textContent = n
  }
}
function credits(back) {
  const b = panel('Спасибо', '', [], null)
  const p = document.createElement('div')
  p.className = 'credits'
  p.innerHTML = $('credits').innerHTML
  b.append(p)
  exit = back
  btn(b, 'Назад', back, 'back')
}
function apply() {
  write('settings', cfg)
  Object.assign(vol, { master: cfg.vol, music: cfg.music, voice: cfg.voice })
  volume()
  const m = $('mobile').style
  m.setProperty('--size', 'clamp(32px,' + cfg.size + 'vmin,92px)')
  m.setProperty('--inset', cfg.inset + '%')
  m.setProperty('--lift', cfg.lift + '%')
  document.body.classList.toggle('touch', touch)
  if (G.R) {
    G.R.camera.fov = cfg.fov
    G.R.camera.far = cfg.far
    G.R.camera.updateProjectionMatrix()
  }
}
function settings(back) {
  const b = panel('Настройки'),
    q0 = G.q
  const row = (k, title, min, max, step, f = (v) => v) => {
    const l = document.createElement('label'),
      i = document.createElement('input'),
      v = document.createElement('small')
    l.textContent = title
    i.type = 'range'
    Object.assign(i, { min, max, step, value: cfg[k] })
    v.textContent = f(cfg[k])
    i.oninput = () => {
      cfg[k] = +i.value
      v.textContent = f(cfg[k])
      apply()
    }
    l.append(i, v)
    b.append(l)
  }
  const pc = (v) => Math.round(v * 100) + '%'
  const q = document.createElement('label')
  q.innerHTML = 'Качество<select>' + PRESETS.map((p) => '<option>' + p.name + '</option>').join('') + '</select>'
  q.lastChild.selectedIndex = cfg.q
  q.lastChild.onchange = () => ((cfg.q = q.lastChild.selectedIndex), apply())
  b.append(q)
  row('far', 'Дальность прорисовки', 60, 520, 20, (v) => v + ' м')
  row('fov', 'Поле зрения', 55, 100, 1, (v) => v + '°')
  row('sens', 'Чувствительность', 0.2, 3, 0.1)
  row('vol', 'Общая громкость', 0, 1, 0.05, pc)
  row('music', 'Музыка', 0, 1, 0.05, pc)
  row('voice', 'Голоса', 0, 1, 0.05, pc)
  const s = document.createElement('label')
  s.innerHTML = 'Субтитры<input type="checkbox">'
  s.lastChild.checked = !!cfg.subs
  s.lastChild.onchange = () => ((cfg.subs = +s.lastChild.checked), apply())
  b.append(s)
  if (touch) {
    row('size', 'Размер кнопок', 7, 13, 1)
    row('inset', 'Отступ от края', 2, 18, 1, (v) => v + '%')
    row('lift', 'Высота кнопок', 2, 30, 1, (v) => v + '%')
  }
  const done = async (to) => {
    if (cfg.q !== q0) {
      $('modal').hidden = true
      await ui.fade(true, 'Одну секунду…', 0.3)
      const s0 = film.s,
        pos = stable?.pos,
        w = built
      if (s0) {
        await season(w)
        await film.begin(structuredClone(stable?.s || s0), pos)
        film.music()
      }
      ui.fade(false, '', 0.8)
    }
    to()
  }
  btn(b, 'Управление', () => controls(back))
  exit = () => done(back)
  btn(b, 'Готово', exit, 'back')
}
function controls(back) {
  const b = panel('Управление', 'Обзор мышью или свайпом. На геймпаде стики двигают и поворачивают, A действие, B прыжок, X рюкзак, Y снежок, RB бег, LB присесть, Start пауза.')
  Object.keys(bindings).forEach((a, i) => {
    const x = btn(b, actions[i] + '<kbd>' + label(cfg.keys[a]) + '</kbd>', () => {
      x.lastChild.textContent = 'Нажми клавишу…'
      rebinding = (code) => {
        const other = Object.keys(cfg.keys).find((k) => cfg.keys[k] === code)
        if (other) cfg.keys[other] = cfg.keys[a]
        if (code !== 'Escape') cfg.keys[a] = code
        apply()
        controls(back)
      }
    }, 'bind')
  })
  btn(b, icon(RotateCcw) + 'Вернуть как было', () => ((cfg.keys = { ...bindings }), apply(), controls(back)))
  exit = () => settings(back)
  btn(b, 'Готово', exit, 'back')
}
let paused = null
function pause() {
  if (!['play', 'ask'].includes(mode) || !film.s || film.end) return
  paused = mode
  if (mode === 'ask') $('choice').hidden = true
  ui.save()
  clock.paused = true
  context().suspend()
  const s = film.s,
    b = read('manual')
  panel('Пауза', date(s) + ' 2014   ·   ' + s.time + '\n' + goal(s).title, [
    [icon(Play) + 'Продолжить', resume],
    [icon(Save) + 'Сохранить', () => ui.save('manual') && (resume(), ui.toast('Игра сохранена'))],
    ...(b ? [[icon(RotateCcw) + 'Загрузить · ' + date(b.s) + ' ' + b.s.time, () => start(b)]] : []),
    [icon(Settings) + 'Настройки', () => settings(() => ((mode = paused || 'play'), pause()))],
    [icon(House) + 'Главное меню', menu],
  ])
  exit = resume
}
function inventory() {
  if (mode !== 'play' || film.busy) return
  const s = film.s,
    items = s.items.concat(s.cart.map((id) => goods[id][0] + ' · ' + goods[id][1] + ' руб'))
  taskT = 6
  paused = mode
  panel('Рюкзак', date(s) + ' 2014   ·   ' + s.time + '\n' + goal(s).title + '\n\n' + (items.length ? items.join('\n') + '\n' : '') + 'В кармане ' + s.money + ' руб' + (s.winter && !touch ? '\n\nСнежок: ' + label(cfg.keys.throw) : ''), [], resume)
  $('modal').className = 'bag'
}
async function start(data) {
  if (!data) return
  mode = 'load'
  clear()
  context()
  await ui.fade(true, data.s.winter ? 'Зима нашего детства' : 'Бесконечное лето', 0.7)
  $('menu').hidden = true
  clock.paused = false
  const s = structuredClone(data.s)
  await season(s.winter)
  snd.warm(s.winter)
  await Promise.race([snd.ready, new Promise((r) => setTimeout(r, 8000))])
  await film.begin(s, data.pos)
  snd.music('')
  ui.task()
  ui.save()
  if (s.stage === 0) {
    mode = 'play'
    await film.say('open')
    resume()
    ui.fade(false, '', 3.2)
    setTimeout(() => film.s === s && film.shout('mum_call', new THREE.Vector3(-11, 5.1, 22)), 2600)
  } else {
    resume()
    ui.fade(false, '', 1.2)
  }
  film.music()
}
function resume() {
  clear()
  ui.film(false)
  clock.paused = false
  context()
  mode = paused === 'ask' && choice ? 'ask' : 'play'
  paused = null
  if (mode === 'ask') $('choice').hidden = false
  $('hud').hidden = false
  ui.task()
  if (mode === 'play') relock()
}
function relock() {
  if (!touch && !padMode && navigator.userActivation?.isActive) lock()
}
function lock() {
  if (document.pointerLockElement || locked) return
  locked = true
  Promise.resolve($('screen').requestPointerLock?.())
    .catch(() => {})
    .finally(() => (locked = false))
}
// ---------- управление
function use() {
  if (mode !== 'play') return
  if (onCharge) return onCharge()
  if (film.busy) return onSkip?.()
  film.use(G.active)
}
function prompt(dt) {
  const s = film.s,
    str = film.busy || !s ? null : film.label(G.active)
  $('use').hidden = !str && !onCharge
  const html = '<kbd>' + (touch ? icon(Hand) : padMode ? 'A' : label(cfg.keys.use)) + '</kbd>' + (onCharge ? 'Удар' : str)
  if ((str || onCharge) && $('use').dataset.str !== html) $('use').innerHTML = $('use').dataset.str = html
  const m = s && !film.busy && !film.scene && G.player.mode !== 'bed' && film.way(),
    t = $('target')
  t.hidden = !m
  if (m) {
    const c = G.R.camera,
      v = m.clone().setY(m.y + 0.28),
      d = v.distanceTo(c.position)
    v.project(c)
    let x = v.x,
      y = v.y
    if (v.z > 1) (x = -Math.sign(x || 1)), (y = -0.2)
    x = Math.max(-0.92, Math.min(0.92, x))
    y = Math.max(-0.7, Math.min(0.72, y))
    t.style.left = 50 + x * 50 + '%'
    t.style.top = 50 - y * 50 + '%'
    t.style.opacity = d < 2.2 ? 0 : 0.35 + 0.65 * Math.min(1, Math.hypot(x, y))
    t.textContent = Math.round(d) + ' м'
  }
  taskT -= dt
  $('task').style.opacity = taskT > 0 ? 1 : 0.42
  const th = $('throw')
  if (th) th.hidden = !G.winter || !!G.room
}
const act = { jump: () => G.player.jump(), use, inventory, throw: () => G.throwSnow() }
document.addEventListener('keydown', (e) => {
  context()
  if (rebinding) {
    e.preventDefault()
    return rebinding(e.code)
  }
  padMode = false
  const a = Object.keys(cfg.keys).find((k) => cfg.keys[k] === e.code)
  if (mode === 'ask') {
    if (e.code === 'Escape') return pause()
    const d = /^(Digit|Numpad)([1-9])$/.exec(e.code)
    if (d) choice?.pick(+d[2] - 1)
    else if (['ArrowUp', cfg.keys.up].includes(e.code)) choice?.move(-1)
    else if (['ArrowDown', cfg.keys.down].includes(e.code)) choice?.move(1)
    else if (!e.repeat && ['Enter', 'Space', cfg.keys.use].includes(e.code)) e.preventDefault(), choice?.pick()
    return
  }
  if (mode === 'arcade') return keys.add(e.code)
  if (mode !== 'play') {
    if (!e.repeat && mode === 'panel' && (e.code === 'Escape' || (a === 'inventory' && exit === resume))) e.preventDefault(), exit?.()
    return
  }
  if (e.code === 'Escape') return pause()
  if (!a) return
  e.preventDefault()
  keys.add(e.code)
  if (!e.repeat) act[a]?.()
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  pause()
})
document.addEventListener('visibilitychange', () => document.hidden && pause())
let lastClick = 0
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'play' && !touch && !padMode && performance.now() - lastClick > 380) pause()
})
document.addEventListener('click', () => (lastClick = performance.now()), true)
document.addEventListener('pointerdown', () => context(), true)
let rz
window.addEventListener('resize', () => {
  clearTimeout(rz)
  rz = setTimeout(() => G.R?.q && G.R.build(), 160)
})
const screen = $('screen')
screen.onpointerdown = (e) => {
  if (mode !== 'play') return
  if (e.pointerType === 'mouse' && !touch) {
    if (document.pointerLockElement) return e.button === 0 ? use() : e.button === 2 && G.throwSnow()
    lock()
  } else if (!touch) {
    touch = true
    apply()
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  screen.setPointerCapture(e.pointerId)
}
document.addEventListener('contextmenu', (e) => e.preventDefault())
const turn = (x, y) => G.player?.look(x * 0.0021 * cfg.sens, y * 0.0021 * cfg.sens)
document.addEventListener('pointermove', (e) => {
  if (mode !== 'play') return
  if (document.pointerLockElement) turn(e.movementX, e.movementY)
  else if (drag?.id === e.pointerId) {
    const m = touch ? 2.4 : 1.2
    turn(m * (e.clientX - drag.x), m * (e.clientY - drag.y))
    drag.x = e.clientX
    drag.y = e.clientY
  }
})
screen.onlostpointercapture = () => (drag = null)
$('sub').onclick = () => onSkip?.()
$('pause').innerHTML = icon(Pause)
$('pause').onclick = pause
$('use').onclick = use
$('task').onclick = inventory
const stick = $('stick')
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const b = stick.getBoundingClientRect(),
    r = b.width * 0.35,
    x = e.clientX - b.left - b.width / 2,
    z = e.clientY - b.top - b.height / 2,
    m = Math.max(r, Math.hypot(x, z))
  joy.x = x / m
  joy.z = z / m
  stick.firstChild.style.transform = 'translate(' + joy.x * r + 'px,' + joy.z * r + 'px)'
}
stick.onlostpointercapture = () => {
  stick.firstChild.style.transform = ''
  joy.x = joy.z = 0
}
for (const [id, svg, fn] of [
  ['inventory', Backpack, inventory],
  ['jump', MoveUp, () => G.player.jump()],
  ['run', ChevronsUp],
  ['crouch', MoveDown],
  ['throw', Crosshair, () => G.throwSnow()],
]) {
  const b = btn($('pad'), icon(svg), null)
  b.id = id
  b.ariaLabel = actions[Object.keys(bindings).indexOf(id)]
  b.onclick = null
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    if (fn) fn()
    else keys.add(cfg.keys[id])
  }
  b.onlostpointercapture = () => keys.delete(cfg.keys[id])
}
let prev = []
function padInput(dt) {
  const gp = navigator.getGamepads?.()?.[0]
  if (!gp) return
  const b = gp.buttons.map((o) => o.pressed),
    down = (i) => b[i] && !prev[i]
  if (b.some(Boolean)) padMode = true
  const a = gp.axes.map((v) => (Math.abs(v) > 0.15 ? v : 0))
  padAxis = a[0] || (b[14] ? -1 : b[15] ? 1 : 0)
  if (mode === 'play') {
    if (down(0)) use()
    else if (down(1)) G.player.jump()
    else if (down(2)) inventory()
    else if (down(3)) G.throwSnow()
    else if (down(9)) pause()
  } else if (mode === 'ask') {
    if (down(12)) choice.move(-1)
    if (down(13)) choice.move(1)
    if (down(0)) choice.pick()
  } else if (mode === 'panel' || mode === 'menu') {
    const list = [...(mode === 'menu' ? $('menu') : $('modal')).querySelectorAll('button:enabled')],
      i = Math.max(0, list.indexOf(document.activeElement))
    if (down(12) || down(13)) list[(i + (down(12) ? -1 : 1) + list.length) % list.length]?.focus()
    if (down(0)) list[i]?.click()
    if (down(1) || down(9)) exit?.()
  }
  prev = b
  if (mode === 'play') turn((a[2] || 0) * dt * 1150, (a[3] || 0) * dt * 900)
  return { x: a[0], z: a[1], run: b[5], crouch: b[4] }
}
function frame(now) {
  requestAnimationFrame(frame)
  const d = Math.min(0.056, (now - last) / 1000)
  last = now
  if (window.LITTLE_APP.manual) return
  const gp = padInput(d)
  if (built === null || !G.world || ['load', 'arcade'].includes(mode)) return
  if (mode === 'panel' && !G.menu) return
  tick(d, gp)
  G.render(d)
  if (shotName) snapshot()
}
function tick(d, gp) {
  if (built === null || !G.world) return
  const held = (a) => +keys.has(cfg.keys[a])
  G.update(d, {
    x: held('right') - held('left') + joy.x + (gp?.x || 0),
    z: held('down') - held('up') + joy.z + (gp?.z || 0),
    run: held('run') || gp?.run,
    crouch: held('crouch') || gp?.crouch,
  })
  ambience(G, d)
  if (mode === 'play') {
    G.aim()
    prompt(d)
  }
}
ui.tick = tick
function snapshot() {
  const n = shotName
  shotName = null
  try {
    const c = document.createElement('canvas'),
      v = G.R.gl.domElement
    c.width = 360
    c.height = 225
    const k = Math.max(360 / v.width, 225 / v.height)
    c.getContext('2d').drawImage(v, (360 - v.width * k) / 2, (225 - v.height * k) / 2, v.width * k, v.height * k)
    const ph = read('photos', {})
    ph[n] = c.toDataURL('image/webp', 0.72)
    write('photos', ph)
  } catch {}
}
window.addEventListener('pagehide', () => {
  if (film.s && !film.end) ui.save()
})
apply()
requestAnimationFrame(frame)
ready = boot().then(menu)
window.LITTLE_APP.ready = ready
