import {
  Play,
  BookOpen,
  Images,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Sun,
  Snowflake,
  ArrowRight,
  Pause,
  Backpack,
  MoveUp,
  ChevronsUp,
  MoveDown,
  RotateCcw,
  Save,
  House,
  Hand,
  Crosshair,
} from 'lucide'
import { Engine } from './engine.js'
import { fresh, goal, goods, interact, endings } from './story.js'
import { audio, volume, sound, ambience, voice } from './audio.js'
const $ = (id) => document.getElementById(id)
const engine = new Engine()
const storeKey = 'little.2014.'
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
    toast('Браузер запретил запись сохранения')
    return false
  }
}
const bindings = {
  up: 'KeyW',
  left: 'KeyA',
  down: 'KeyS',
  right: 'KeyD',
  run: 'ShiftLeft',
  jump: 'Space',
  crouch: 'ControlLeft',
  use: 'KeyE',
  inventory: 'Tab',
  throw: 'KeyF',
}
const actions = [
  'Вперёд',
  'Влево',
  'Назад',
  'Вправо',
  'Бег',
  'Прыжок',
  'Присесть',
  'Действие',
  'Рюкзак',
  'Снежок',
]
const label = (k) => k.replace(/^Key|^Digit|Left$/g, '') || k
let touch = matchMedia('(pointer:coarse)').matches
const cfg = Object.assign(
  { sens: 1, q: touch ? 1 : 3, fov: 69, far: 90, vol: 0.5, size: 9, inset: 6, keys: bindings },
  read('settings', {}),
)
const gallery = read('memory', {}),
  keys = new Set()
let s,
  mode = 'menu',
  initialized,
  exit,
  rebinding,
  drag,
  joy = { x: 0, z: 0 },
  last = 0,
  timer,
  padMode = false,
  miniTimer,
  locked = false
function icon(obj) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    obj
      .map(
        ([tag, attr]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(attr)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
const btn = (where, text, fn, cls = '') => {
  let b = document.createElement('button')
  b.innerHTML = text
  b.className = cls
  b.onclick = () => {
    audio()
    sound('ui')
    fn?.()
  }
  where.append(b)
  return b
}
function toast(str, ms = 2800) {
  $('notice').textContent = str
  $('notice').style.opacity = 1
  clearTimeout(timer)
  timer = setTimeout(() => ($('notice').style.opacity = 0), ms)
}
function release() {
  if (document.pointerLockElement) document.exitPointerLock()
  keys.clear()
  joy.x = joy.z = 0
  drag = null
  $('stick').firstChild.style.transform = ''
}
function clear() {
  exit = null
  rebinding = null
  clearInterval(miniTimer)
  $('modal').hidden = true
  $('hud').hidden = true
  $('notice').style.opacity = 0
}
function menu() {
  mode = 'menu'
  release()
  clear()
  let a = read('auto'),
    w = a?.s.winter
  const m = $('menu')
  m.hidden = false
  $('cover').hidden = false
  document.body.classList.toggle('winter', !!w)
  $('cover').style.setProperty('--bg', 'url(' + ART[w ? 'dec' : 'july'] + ')')
  ambience({ zone: 'menu', winter: w })
  $('dust').replaceChildren()
  for (let n = 0; n < (w ? 127 : 52); n++) {
    let el = document.createElement('i'),
      size = 1 + Math.random() * 3.5
    el.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;top:' +
      (w ? 100 + Math.random() * 9 : Math.random() * 100) +
      '%;width:' +
      size +
      'px;height:' +
      size +
      'px;animation-duration:' +
      (5 + Math.random() * 11) +
      's;animation-delay:-' +
      Math.random() * 17 +
      's'
    $('dust').append(el)
  }
  m.innerHTML = `<h1 id="logo">Когда мы были<span>маленькими</span>
 <svg class="plane" viewBox="0 0 210 130"><path stroke-dasharray="6 8" d="M5 70C26 42 94 52 85 81S37 68 79 48Q103 36 141 44"/><path stroke-width="3" d="M142 39L204 13L174 67L165 49L204 13L158 44Z M158 44L160 61L166 51"/></svg>
 <svg class="line" viewBox="0 0 550 32"><path d="M 0 18 Q173 -3 410 7 Q530 13 547 26 Q461 13 309 11 Q107 10 5 25 L18 21 Z M 153 17 Q330 3 539 29 Q405 16 153 17"/></svg></h1><nav></nav><footer></footer>`
  const nav = m.querySelector('nav')
  const lead = (str, fn) => btn(nav, icon(Play) + str + icon(ArrowRight), fn, 'lead')
  if (a) lead('Продолжить', () => start(a))
  const freshStart = () => start({ s: fresh() })
  if (a)
    btn(nav, icon(RotateCcw) + 'Новая игра', () =>
      panel(
        'Начать заново?',
        'Автосохранение будет заменено. Ручное сохранение и галерея останутся.',
        [['Начать', freshStart]],
        menu,
      ),
    )
  else lead('Новая игра', freshStart)
  btn(nav, icon(BookOpen) + 'Выбор эпизода', episodes)
  btn(nav, icon(Images) + 'Галерея воспоминаний', memories)
  btn(nav, icon(Settings) + 'Настройки', () => settings(menu))
  const ft = m.querySelector('footer')
  ft.innerHTML = icon(w ? Snowflake : Sun) + '<span>' + (w ? '2 декабря' : '15 июля') + ' 2014</span>'
  const mute = btn(ft, icon(cfg.vol ? Volume2 : VolumeX), () => {
    cfg.vol = cfg.vol ? 0 : 0.5
    apply()
    mute.innerHTML = icon(cfg.vol ? Volume2 : VolumeX)
  })
  mute.title = 'Звук'
  if (document.fullscreenEnabled) {
    const fullscreen = btn(ft, icon(document.fullscreenElement ? Minimize : Maximize), () =>
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
    )
    fullscreen.title = 'Полный экран'
    document.onfullscreenchange = () =>
      (fullscreen.innerHTML = icon(document.fullscreenElement ? Minimize : Maximize))
  }
}
function panel(title, body, options, back, talk = false) {
  mode = 'panel'
  release()
  clear()
  const el = $('modal')
  el.hidden = false
  el.className = talk ? 'talk' : ''
  el.innerHTML = '<section><h2></h2></section>'
  const box = el.firstChild
  box.firstChild.textContent = title
  if (body) {
    let p = document.createElement('p')
    p.textContent = body
    box.append(p)
  }
  for (let [str, fn, disabled] of options) btn(box, str, fn).disabled = !!disabled
  if (back) {
    exit = back
    btn(box, 'Назад', back, 'back')
  }
  return box
}
function episodes() {
  let w = read('winter'),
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
function date(s) {
  return s.winter ? '2 декабря' : '15 июля'
}
function memory(name, text) {
  gallery[name] = text
  write('memory', gallery)
}
function memories() {
  let found = Object.keys(gallery)
  panel(
    'Галерея воспоминаний',
    found.length
      ? 'Открыто финалов　' + endings.filter((e) => gallery[e[0]]).length + ' / 6'
      : 'Здесь появятся твои находки и воспоминания о друзьях.',
    found.map((name) => [
      icon(Images) + name,
      () => {
        let b = panel(name, gallery[name], [], memories)
        let img = new Image()
        img.src = ART[endings.some((e) => e[0] === name) || name === 'Первый снег' ? 'dec' : 'july']
        img.style.width = '100%'
        b.firstChild.after(img)
      },
    ]),
    menu,
  )
}
function apply() {
  write('settings', cfg)
  volume(cfg.vol)
  $('mobile').style.setProperty('--size', 'clamp(32px,' + cfg.size + 'vmin,92px)')
  $('mobile').style.setProperty('--inset', cfg.inset + '%')
  document.body.classList.toggle('touch', touch)
}
function settings(back) {
  let b = panel('Настройки', '', [], null)
  const oldQ = cfg.q,
    oldFar = cfg.far
  function row(k, title, min, max, step) {
    let l = document.createElement('label')
    l.textContent = title
    let i = document.createElement('input')
    i.type = 'range'
    Object.assign(i, { min, max, step, value: cfg[k] })
    let value = document.createElement('small')
    value.textContent = i.value
    i.oninput = () => {
      cfg[k] = +i.value
      value.textContent = i.value
      apply()
    }
    l.append(i, value)
    b.append(l)
  }
  let q = document.createElement('label')
  q.innerHTML =
    'Качество<select>' +
    ['Низкое', 'Среднее', 'Высокое', 'Ультра', 'Кинематографическое']
      .map((v) => '<option>' + v + '</option>')
      .join('') +
    '</select>'
  q.lastChild.selectedIndex = cfg.q
  q.lastChild.onchange = () => {
    cfg.q = q.lastChild.selectedIndex
    apply()
  }
  b.append(q)
  row('vol', 'Громкость', 0, 1, 0.05)
  row('sens', 'Чувствительность', 0.2, 3, 0.1)
  row('fov', 'Поле зрения', 50, 97, 1)
  row('far', 'Дальность, м', 40, 140, 5)
  row('size', 'Сенсорные кнопки', 7, 13, 1)
  row('inset', 'Отступ, %', 2, 18, 1)
  function refresh() {
    if (back !== menu) {
      if (cfg.q !== oldQ || cfg.far !== oldFar) engine.load(s, cfg, '', engine.snapshot())
      engine.resize()
    }
  }
  btn(b, 'Управление', () => {
    refresh()
    controls(back)
  })
  exit = () => {
    refresh()
    back()
  }
  btn(b, 'Готово', exit, 'back')
}
function controls(back) {
  const b = panel(
    'Управление',
    'Обзор мышью или свайпом. На геймпаде используй стики, A для действия, B для прыжка, X для рюкзака, Y для снежка. Пауза — Esc или Start.',
    [],
  )
  Object.keys(cfg.keys).forEach((a, i) => {
    let button = btn(b, actions[i] + '　·　' + label(cfg.keys[a]), () => {
      button.textContent = 'Нажми клавишу…'
      rebinding = (code) => {
        const other = Object.keys(cfg.keys).find((k) => cfg.keys[k] === code)
        if (other) cfg.keys[other] = cfg.keys[a]
        if (code !== 'Escape') cfg.keys[a] = code
        apply()
        controls(back)
      }
    })
  })
  exit = () => settings(back)
  btn(b, 'Готово', exit, 'back')
}
function save(slot = 'auto') {
  if (s && engine.k) return write(slot, { s, pos: engine.snapshot() })
}
function pause() {
  if (mode !== 'play') return
  save()
  let b = read('manual')
  panel('Пауза', date(s) + ' 2014   ·   ' + s.time + '\n' + goal(s).title, [
    [icon(Play) + 'Продолжить', resume],
    [
      icon(Save) + 'Сохранить',
      () => {
        if (save('manual')) {
          resume()
          toast('Игра сохранена')
        }
      },
    ],
    ...(b ? [[icon(RotateCcw) + 'Загрузить · ' + date(b.s) + ' ' + b.s.time, () => start(b)]] : []),
    [icon(Settings) + 'Настройки', () => settings(pauseFromSettings)],
    [icon(House) + 'Главное меню', menu],
  ])
  exit = resume
}
function pauseFromSettings() {
  mode = 'play'
  pause()
}
function inventory() {
  if (mode !== 'play') return
  const items = s.items.concat(s.cart.map((id) => goods[id][0] + ' · ' + goods[id][1] + ' ₽'))
  panel(
    'Рюкзак',
    date(s) +
      ' 2014   ·   ' +
      s.time +
      '\n' +
      goal(s).title +
      '\n\n' +
      (items.length ? items.join('\n') + '\n' : '') +
      'В кармане ' +
      s.money +
      ' ₽\n\n' +
      (touch
        ? 'Свайп для обзора. Ромб указывает, куда идти.'
        : 'WASD — идти, Shift — бег, E — действие, Tab — рюкзак. Ромб указывает, куда идти.') +
      (s.winter ? '\nСнежок — ' + label(cfg.keys.throw) : ''),
    [],
    resume,
  )
}
async function start(data) {
  mode = 'load'
  clear()
  audio()
  $('fade').style.transition = '.25s'
  $('fade').textContent = data.s.winter ? 'Зима 2014' : 'Лето 2014'
  $('fade').className = 'on'
  try {
    initialized ??= engine.init($('screen'))
    await initialized
    s = structuredClone(data.s)
    engine.load(s, cfg, 'start', data.pos)
  } catch (e) {
    console.error(e)
    $('fade').className = ''
    panel(
      'Не удалось запустить 3D',
      'Для игры нужен WebGL 2. Проверь аппаратное ускорение в браузере. ' + e.message,
      [],
      menu,
    )
    initialized = null
    return
  }
  $('menu').hidden = $('cover').hidden = true
  $('fade').className = ''
  save()
  resume()
  if (s.stage === 0) {
    toast('Мама из кухни · Вставай! Оладьи остывают!', 4800)
    voice('Вставай! Оладьи остывают!')
  }
}
function resume() {
  clear()
  mode = 'play'
  $('hud').hidden = false
  ambience(s)
  task()
  if (!touch && !padMode && navigator.userActivation?.isActive) lock()
}
function lock() {
  if (!document.pointerLockElement && !locked) {
    locked = true
    Promise.resolve($('screen').requestPointerLock?.())
      .catch(() => {})
      .finally(() => (locked = false))
  }
}
function task() {
  $('task').innerHTML =
    '<b>' + icon(s.winter ? Snowflake : Sun) + date(s) + ' 2014　·　' + s.time + '</b>' + goal(s).title
  $('throw').hidden = !s.winter || s.zone !== 'yard'
}
function next() {
  if ([0, 9].includes(s.stage)) {
    engine.pos.x = -2.94
    engine.pos.z = 1.42
    toast(touch ? 'Джойстик слева, обзор свайпом' : 'WASD · идти　 Мышь · осмотреться　 Tab · рюкзак', 4800)
  }
  s.stage++
  s.time = goal(s).time
  task()
  save()
}
function go(zone, same = false) {
  let from = s.zone
  sound('door')
  s.zone = zone
  engine.load(s, cfg, from, same ? engine.snapshot() : null)
  task()
  ambience(s)
  save()
  if (zone === 'yard' && s.stage === 7) {
    toast('Мама из окна · Домой! Ужин на столе!')
    voice('Домой! Ужин на столе!')
  }
  if (zone === 'yard' && s.stage === 14) {
    toast('Мама · За хлебом, молоком и яблоками не забудь!', 5200)
    voice('За хлебом, молоком и яблоками не забудь!')
  }
}
function sleep() {
  mode = 'sleep'
  release()
  clear()
  $('fade').style.transition = '2.4s'
  $('fade').textContent = '15 июля 2014\n23:47'
  $('fade').className = 'on'
  setTimeout(() => {
    Object.assign(s, { zone: 'home', winter: true, stage: 9, time: '06:00', items: [], money: 0 })
    ambience(s)
    $('fade').textContent = '2 декабря 2014\n06:00'
    engine.load(s, cfg)
    save('winter')
    save()
    voice('Вставай давай, уже шесть утра. В школу опоздаешь.')
  }, 2900)
  setTimeout(() => {
    $('fade').className = ''
    resume()
    toast('Мама · Вставай давай, уже шесть утра. В школу опоздаешь.', 5800)
  }, 5400)
}
function finish(i) {
  const [title, text] = endings[i]
  memory(title, text)
  panel(title, text, [
    ['Главное меню', menu],
    ['Заново со второго декабря', () => start(read('winter'))],
  ])
}
function say(title, text, choices) {
  panel(
    title,
    text,
    choices.map(([str, fn]) => [
      str,
      () => {
        resume()
        fn?.()
        if (mode === 'play') save()
      },
    ]),
    null,
    true,
  )
}
function mini() {
  const b = panel('Звездолёт', 'Поймай 5 звёзд за 12 секунд. Нажимай на них мышью или пальцем.', [], resume)
  const f = document.createElement('div')
  f.style =
    'height:32vh;position:relative;background:radial-gradient(#abb7af 1px, transparent 1px) 0 0/37px 43px,#10182a'
  b.firstChild.nextSibling.after(f)
  let timer = 12,
    score = 0
  function move() {
    star.style.left = Math.random() * 80 + '%'
    star.style.top = Math.random() * 68 + '%'
  }
  let star = btn(f, '★', () => {
    if (++score === 5) {
      if (s.winter) {
        s.code = true
        memory('Сигнал', 'На экране мигнуло «Приём!». Кто-то ждёт тебя на другом конце линии.')
      } else {
        s.star = true
        if (!s.items.includes('Звёздочка')) s.items.push('Звёздочка')
      }
      save()
      resume()
      toast(s.winter ? 'Сигнал принят!' : 'Приз · Бумажная звёздочка')
    } else move()
  })
  star.style =
    'position:absolute;width:52px;height:52px;padding:0;justify-content:center;color:#ffca66;font-size:32px;margin:0'
  move()
  miniTimer = setInterval(() => {
    b.firstChild.textContent = '★ ' + score + ' / 5　·　' + --timer + ' с'
    if (timer <= 0) {
      resume()
      toast('Время вышло. Попробуй ещё!')
    }
  }, 1000)
}
function use() {
  if (mode !== 'play' || !engine.active) return
  sound('ui')
  engine.hand = 1
  interact(engine.active, {
    s,
    say,
    toast,
    next,
    go,
    save,
    memory,
    sleep,
    finish,
    mini,
    action: (o) => engine.action(o, toast),
  })
}
function prompt() {
  const o = engine.active
  $('use').hidden = !o
  if (o) {
    let str = engine.ride ? 'Слезть' : [0, 9].includes(s.stage) ? 'Встать с кровати' : o.label
    const html = '<kbd>' + (touch ? icon(Hand) : padMode ? 'A' : label(cfg.keys.use)) + '</kbd>' + str
    if ($('use').dataset.str !== html) {
      $('use').innerHTML = html
      $('use').dataset.str = html
    }
  }
  const m = engine.marker()
  $('target').hidden = !m
  if (m) {
    $('target').style.left = m[0] + '%'
    $('target').style.top = m[1] + '%'
    $('target').textContent = m[2] + ' м'
  }
}
$('pause').innerHTML = icon(Pause)
$('pause').onclick = pause
$('use').onclick = use
$('task').onclick = inventory
const screen = $('screen')
document.addEventListener('keydown', (e) => {
  if (rebinding) {
    e.preventDefault()
    rebinding(e.code)
    return
  }
  padMode = false
  const a = Object.keys(cfg.keys).find((k) => cfg.keys[k] === e.code)
  if (mode !== 'play') {
    if (!e.repeat && mode === 'panel' && (e.code === 'Escape' || (a === 'inventory' && exit === resume)))
      exit?.()
    return
  }
  if (e.code === 'Escape') return pause()
  if (!a) return
  e.preventDefault()
  keys.add(e.code)
  if (!e.repeat) ({ jump: () => engine.jump(), use, inventory, throw: () => engine.snow() })[a]?.()
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  pause()
})
document.addEventListener('pointerlockchange', () => {
  if (
    !document.pointerLockElement &&
    mode === 'play' &&
    !touch &&
    !padMode &&
    performance.now() - lastResume > 380
  )
    pause()
})
let lastResume = 0
document.addEventListener('click', () => (lastResume = performance.now()), true)
window.addEventListener('resize', () => {
  if (engine.k) engine.resize()
})
screen.onpointerdown = (e) => {
  if (mode !== 'play') return
  if (e.pointerType === 'mouse' && !touch) lock()
  else if (!touch) {
    touch = true
    apply()
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  screen.setPointerCapture(e.pointerId)
}
document.addEventListener('pointermove', (e) => {
  if (mode !== 'play') return
  if (document.pointerLockElement) engine.look(e.movementX, e.movementY)
  else if (drag?.id === e.pointerId) {
    let m = touch ? 2.16 : 1
    engine.look(m * (e.clientX - drag.x), m * (e.clientY - drag.y))
    drag.x = e.clientX
    drag.y = e.clientY
  }
})
screen.onlostpointercapture = () => (drag = null)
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
    z = e.clientY - b.top - b.height / 2
  const m = Math.max(r, Math.hypot(x, z))
  joy.x = x / m
  joy.z = z / m
  stick.firstChild.style.transform = 'translate(' + joy.x * r + 'px,' + joy.z * r + 'px)'
}
stick.onlostpointercapture = () => {
  stick.firstChild.style.transform = ''
  joy.x = joy.z = 0
}
for (let [id, svg, fn] of [
  ['inventory', Backpack, inventory],
  ['jump', MoveUp, () => engine.jump()],
  ['run', ChevronsUp],
  ['crouch', MoveDown],
  ['throw', Crosshair, () => engine.snow()],
]) {
  let b = btn($('pad'), icon(svg), fn)
  b.id = id
  if (!fn) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      keys.add(cfg.keys[id])
    }
    b.onlostpointercapture = () => keys.delete(cfg.keys[id])
  }
}
let prev = []
function padInput(dt) {
  let gp = navigator.getGamepads?.()?.[0]
  if (!gp) return
  const b = gp.buttons.map((o) => o.pressed),
    down = (i) => b[i] && !prev[i]
  if (b.some(Boolean)) padMode = true
  if (mode === 'play') {
    if (down(0)) use()
    else if (down(1)) engine.jump()
    else if (down(2)) inventory()
    else if (down(3)) engine.snow()
    else if (down(9)) pause()
  } else if (mode === 'panel' || mode === 'menu') {
    const list = [...(mode === 'menu' ? $('menu') : $('modal')).querySelectorAll('button:enabled')]
    let idx = Math.max(0, list.indexOf(document.activeElement))
    if (down(12) || down(13)) list[(idx + (down(12) ? -1 : 1) + list.length) % list.length]?.focus()
    if (down(0)) list[idx]?.click()
    if (down(1) || down(9)) exit?.()
  }
  prev = b
  let a = gp.axes.map((v) => (Math.abs(v) > 0.15 ? v : 0))
  if (mode === 'play') engine.look((a[2] || 0) * dt * 913, (a[3] || 0) * dt * 913)
  return { x: a[0], z: a[1], run: b[5], crouch: b[4] }
}
function frame(now) {
  requestAnimationFrame(frame)
  let d = Math.min(0.056, (now - last) / 1000)
  last = now
  let gp = padInput(d)
  if (mode !== 'play') return
  const held = (a) => +keys.has(cfg.keys[a])
  engine.update(
    d,
    {
      x: held('right') - held('left') + joy.x + (gp?.x || 0),
      z: held('down') - held('up') + joy.z + (gp?.z || 0),
      run: held('run') || gp?.run,
      crouch: held('crouch') || gp?.crouch,
    },
    toast,
    sound,
  )
  prompt()
}
window.addEventListener('pagehide', () => {
  if (mode === 'play') save()
})
window.speechSynthesis?.getVoices()
apply()
menu()
requestAnimationFrame(frame)
