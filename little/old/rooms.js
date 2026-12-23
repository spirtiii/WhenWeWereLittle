import { pi, random, pick, T } from './kit.js'
import { fridge, television } from './extras.js'
import { person } from './people.js'
const white = 0xffefcf,
  blue = 0x328488,
  metal = 0x4c4946,
  brown = 0x884530,
  red = 0xb33928
function door(k, x, z, ang, id, name, text, color, y = 0) {
  const { group, box, round, card, sign, hit, egg } = k
  const g = group(x, y, z, ang)
  box(0, 1.08, 0, 1.45, 2.2, 0.1, metal, g)
  box(0, 1.035, 0.051, 1.29, 2.07, 0.08, color, g)
  for (const i of [1, -1]) for (const j of [0.52, 1.5]) box(0.287 * i, j, 0.104, 0.499, 0.83, 0.03, color, g)
  egg(0.47, 0.96, 0.157, 0.105, 0.106, 0.112, 0xffbb4a, g)
  card(0, 1.58, 0.125, 0.73, 0.219, sign(text), 0, g)
  hit(id, name, x, 1.27 + y, z, 1.9)
}
function shell(k, w, d, wall, floor) {
  const { box, solid } = k
  box(0, -0.061, 0, w, 0.12, d, floor).castShadow = false
  box(0, 3.01, 0, w, 0.08, d, white).castShadow = false
  for (const i of [-1, 1]) {
    box((i * w) / 2, 1.5, 0, 0.12, 3, d, wall).castShadow = false
    box(0, 1.5, (i * d) / 2, w, 3, 0.12, wall).castShadow = false
    box(i * (w / 2 - 0.07), 0.077, 0, 0.06, 0.154, d, brown)
    box(0, 0.077, i * (d / 2 - 0.07), w, 0.154, 0.06, brown)
    solid((i * w) / 2, 0, 0.18, d)
    solid(0, (i * d) / 2, w, 0.18)
  }
}
function table(k, x, z, w, d, c) {
  const { box, round, solid, shade } = k
  round(x, 0.772, z, w, 0.089, d, c)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      box(x + i * (w / 2 - 0.099), 0.37, z + j * (d / 2 - 0.099), 0.069, 0.74, 0.069, brown)
  solid(x, z, w, d)
  shade(x, 0, z, w * 1.65, d * 1.65)
}
function plant(k, x, y, z) {
  k.pole(x, y + 0.105, z, 0.257, 0.21, 0.257, 0xad4f30)
  k.pole(x, y + 0.209, z, 0.266, 0.036, 0.266, brown)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    let o = k.egg(
      x + 0.112 * Math.cos(a),
      y + 0.295 + random() * 0.19,
      z + 0.112 * Math.sin(a),
      0.089,
      0.36,
      0.069,
      pick([0x408635, 0x597930, 0x92ad41]),
    )
    o.rotation.order = 'YXZ'
    o.rotation.y = pi / 2 - a
    o.rotation.x = random() * 1.25
  }
}
function bulb(k, x, z, winter) {
  k.pole(x, 2.831, z, 0.02, 0.28, 0.02, metal)
  k.egg(x, 2.65, z, 0.56, 0.23, 0.56, k.flat(winter ? 0xffdd97 : 0xe9c493))
  if (winter) k.glow(x, 2.5, z, 1.7)
  return k.light(x, 2.46, z, 0xffc280, winter ? 6.4 : 2.1, 7)
}
export function home(k, s) {
  const { box, round, card, tex, sign, flat, shade, hit, solid, egg, pole, scene, light, glow, moves } = k
  const winter = s.winter,
    night = winter || s.stage >= 7
  const wall = tex('t1', 4, 1.4),
    wood = tex('wood_c', 1, 1, 0xaf805c)
  shell(k, 10, 6, wall, tex('t2', 3.3, 2))
  for (let [z, d] of [
    [-1.305, 3.39],
    [2.5, 1],
  ]) {
    box(0.4, 1.5, z, 0.15, 3, d, tex('t1', 1.8, 1.4))
    solid(0.4, z, 0.15, d)
  }
  box(0.4, 2.61, 1.2, 0.155, 0.78, 1.65, brown)
  for (let z of [0.38, 2.01]) box(0.4, 1.14, z, 0.192, 2.28, 0.092, brown)
  const lamp = bulb(k, -2.14, 0.18, night)
  bulb(k, 2.7, 0.1, true)
  hit('light', 'Свет', 0.26, 1.25, 0.115, 1.2, {
    toggle: () => {
      lamp.intensity = lamp.intensity ? 0 : 8
    },
  })
  box(0.278, 1.24, 0.115, 0.1, 0.152, 0.113, white)
  // window, opened casement and gathered curtains
  for (const x of [-2.32, 2.83]) {
    box(x, 1.75, -2.89, 2.8, 1.91, 0.083, white)
    card(
      x,
      1.75,
      -2.838,
      2.68,
      1.78,
      flat(night ? 0xc7d7ff : 0xffffff, k.texture(winter ? 'dec' : night ? 'july' : 'view')),
    )
    for (let i of [-1, 1]) {
      box(x + i * 0.46, 1.75, -2.8, 0.058, 1.82, 0.095, white)
      for (let j = 0; j < 9; j++) {
        const c = pole(
          x + i * (1.15 + j * 0.061),
          1.565,
          -2.61 + Math.sin(j * 2) * 0.054,
          0.116,
          2.55,
          0.105,
          j % 2 ? 0xe9bd81 : 0xe6ca9d,
        )
        c.rotation.z = i * 0.033
      }
    }
    box(x, 2.23, -2.78, 2.69, 0.048, 0.077, white)
    box(x, 0.816, -2.751, 2.9, 0.09, 0.378, white)
    pole(x, 2.85, -2.6, 0.049, 3.52, 0.045, brown).rotation.z = pi / 2
    for (let j = -8; j <= 8; j++) round(x + 0.119 * j, 0.414, -2.804, 0.114, 0.61, 0.163, 0xe1dfc7)
    plant(k, x + 0.85, 0.86, -2.71)
    glow(x, 1.9, -2.55, 4, night ? 0x92b5ff : 0xffe9ad, night ? 0.16 : 0.53)
  }
  const sash = k.group(-2.78, 0, -2.73, 0, scene)
  for (let x of [0, 0.9]) box(x, 1.53, 0, 0.048, 1.38, 0.05, white, sash)
  for (let y of [0.86, 2.2]) box(0.45, y, 0, 0.9, 0.049, 0.05, white, sash)
  let open = !winter
  sash.rotation.y = open ? -1.24 : 0
  moves.push((t, d) => (sash.rotation.y += ((open ? -1.24 : 0) - sash.rotation.y) * Math.min(d * 6, 1)))
  hit('window', 'Створка окна', -2.37, 1.57, -2.6, 1.82, { toggle: () => (open = !open) })
  light(-2, 1.68, -2.3, night ? 0x8bc4ff : 0xffdc9e, night ? 1.7 : 8, 5)
  // handwoven rugs and bed
  card(-4.922, 1.58, 1.28, 3.16, 1.794, tex('t0'), pi / 2)
  card(-2, 0.012, 0.39, 2.32, 3.46, tex('t0', 1, 1, 0xd3beaa)).rotation.x = -pi / 2
  card(0.306, 1.66, -1.62, 1.14, 1.51, tex('t3'), -pi / 2)
  box(-4.23, 0.25, 1.518, 1.32, 0.366, 2.58, wood)
  solid(-4.23, 1.518, 1.32, 2.58)
  box(-4.23, 0.59, 2.762, 1.334, 1.13, 0.089, wood)
  round(-4.23, 0.481, 1.51, 1.29, 0.214, 2.46, white)
  round(-4.23, 0.66, 2.3, 0.864, 0.237, 0.59, white)
  round(-4.23, 0.59, 1.07, 1.357, 0.153, 1.57, 0x477892)
  for (let j = 0; j < 5; j++) box(-4.23, 0.67, 0.5 + j * 0.22, 1.264, 0.008, 0.023, 0xb7d4d7)
  shade(-4.23, 0, 1.5, 2.34, 4)
  hit('bed', 'Кровать', -3.68, 0.7, 1.61, 1.91)
  // desk with CRT and keyboard
  table(k, -1.62, -2.058, 2.18, 0.92, wood)
  box(-1.11, 1.143, -2.26, 0.686, 0.65, 0.557, 0xd6c6a9)
  round(-1.11, 1.165, -1.976, 0.59, 0.483, 0.068, 0x444541)
  card(-1.11, 1.165, -1.937, 0.546, 0.423, sign('►  СТАРТ', '#264259', '#d4e5ac', 2))
  box(-0.818, 0.897, -1.975, 0.027, 0.014, 0.01, flat(0x82ff65))
  round(-1.31, 0.84, -1.744, 0.732, 0.04, 0.235, white)
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 4; j++)
      box(-1.635 + i * 0.053, 0.868, -1.825 + j * 0.052, 0.045, 0.02, 0.046, 0xb9ae95)
  egg(-0.767, 0.869, -1.72, 0.1, 0.067, 0.159, white)
  box(-0.84, 0.336, -2, 0.346, 0.68, 0.513, 0xc0b492)
  hit('pc', 'Играть на компьютере', -1.15, 1.19, -1.72, 1.67)
  for (let i = 0; i < 4; i++)
    box(-2.291, 0.84 + i * 0.048, -1.97, 0.45, 0.048, 0.294, [blue, red, white, brown][i]).rotation.y =
      i * 0.11
  // sideboard, books, clock and little phone
  box(-1.26, 0.604, 2.594, 2.41, 1.22, 0.542, wood)
  solid(-1.26, 2.594, 2.41, 0.542)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      box(-2.04 + i * 0.778, 0.331 + j * 0.55, 2.31, 0.73, 0.51, 0.04, brown)
      egg(-2.04 + i * 0.778, 0.44 + j * 0.55, 2.256, 0.08, 0.05, 0.06, 0xf5c268)
    }
  for (let i = 0; i < 12; i++) {
    let h = 0.24 + random() * 0.16
    box(-1.08 + i * 0.063, 1.22 + h / 2, 2.58, 0.058, h, 0.294, pick([blue, red, brown, white]))
  }
  round(-1.569, 1.34, 2.58, 0.598, 0.246, 0.21, metal)
  card(-1.569, 1.35, 2.468, 0.519, 0.185, sign(s.time, '#161810', '#ff7354', 3), pi)
  card(-1.76, 1.992, 2.91, 0.83, 0.603, sign(winter ? '2 ДЕКАБРЯ' : '15 ИЮЛЯ', '#fff6da', '#b44821', 2.2), pi)
  box(-2.17, 1.325, 2.502, 0.126, 0.221, 0.052, 0x151d27)
  card(-2.17, 1.364, 2.472, 0.098, 0.097, flat(0x317aae), pi)
  hit('phone', 'Телефон', -2.17, 1.35, 2.4, 1.42)
  // football and backpack
  egg(-3.89, 0.182, -0.466, 0.365, 0.365, 0.365, white)
  for (let a = 0; a < 6; a++)
    egg(
      -3.89 + 0.144 * Math.cos(a * 1.047),
      0.238,
      -0.466 + 0.144 * Math.sin(a * 1.047),
      0.079,
      0.09,
      0.081,
      metal,
    )
  round(-3.96, 0.28, -1.52, 0.485, 0.585, 0.277, 0x294474)
  round(-3.96, 0.195, -1.367, 0.418, 0.319, 0.113, 0xbb4336)
  hit('bag', 'Школьный рюкзак', -3.95, 0.49, -1.37, 1.52)
  // kitchen
  box(4.436, 0.458, -0.746, 0.924, 0.92, 3.99, blue)
  solid(4.436, -0.746, 0.924, 3.99)
  box(4.434, 0.95, -0.746, 0.94, 0.085, 4, white)
  for (let i = 0; i < 5; i++) {
    box(3.96, 0.46, -2.32 + i * 0.79, 0.04, 0.788, 0.746, 0x81b5ad)
    box(3.921, 0.698, -2.36 + i * 0.79, 0.08, 0.036, 0.26, metal)
    box(4.64, 2.24, -2.32 + i * 0.79, 0.524, 0.964, 0.755, white)
    pole(4.336, 2.1, -2.5 + i * 0.79, 0.026, 0.186, 0.035, metal)
  }
  for (let i of [0, 1])
    for (let j of [0, 1]) pole(4.24 + i * 0.36, 1, -1.5 + j * 0.37, 0.285, 0.031, 0.285, metal)
  pole(4.241, 1.133, -1.5, 0.323, 0.224, 0.32, red)
  pole(4.241, 1.256, -1.5, 0.33, 0.041, 0.33, white)
  egg(4.241, 1.3, -1.5, 0.09, 0.08, 0.09, metal)
  table(k, 2.36, -1.3, 1.95, 1.12, 0xffdca2)
  for (let i of [0, 1]) {
    pole(1.95 + i * 0.77, 0.83, -1.16, 0.388, 0.043, 0.388, white)
    for (let j = 0; j < 4; j++) pole(1.95 + i * 0.77, 0.867 + j * 0.024, -1.16, 0.285, 0.035, 0.28, 0xd38a35)
    pole(2.07 + i * 0.77, 0.927, -1.639, 0.161, 0.21, 0.161, red)
  }
  person(k, 3.56, -0.39, 0xb64d40, { adult: true, girl: true, angle: -1.64 })
  hit('mum', s.stage === 7 ? 'Ужин с мамой' : 'Поговорить с мамой', 3.33, 1.417, -0.47, 2.45)
  fridge(k)
  television(k)
  box(1.05, 1.17, -2.49, 0.914, 2.35, 0.67, wood)
  solid(1.05, -2.49, 0.914, 0.67)
  hit('coat', winter ? 'Куртка и сапоги' : 'Футболка и кеды', 1.076, 1.25, -2.111, 1.66)
  door(k, 2.49, 2.872, pi, 'stairs', 'Выйти из квартиры', '24', brown)
}
export function stairs(k) {
  const { box, solid, tex, card, sign, hit, rod, pole } = k
  shell(k, 4, 8, tex('concrete_c', 4, 2, 0xffedc9), tex('concrete_c', 2, 3))
  k.height = (x, z) => Math.min(1.05, Math.max(0, Math.round((1 - z) / 0.32) * 0.15))
  for (let i = 0; i < 7; i++)
    box(0, 0.075 + i * 0.15, -1.58 - 0.16 * i, 3.998, 0.149, 4.84 - i * 0.32, tex('concrete_c', 2, 2))
  for (let i of [-1, 1]) {
    box(i * 1.919, 0.8, 0, 0.061, 1.6, 8, blue)
    box(i * 1.919, 1.32, -2.066, 0.061, 2.38, 3.86, blue)
    rod([i * 1.72, 2, -1.37], [i * 1.72, 0.96, 1.17], 0.068, brown)
    for (let j = 0; j < 7; j++) pole(i * 1.72, 0.47 + 0.15 * j, 0.82 - j * 0.32, 0.037, 1, 0.037, metal)
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      box(-1.77, 0.84 + j * 0.231, 1.579 + i * 0.392, 0.232, 0.218, 0.369, 0x779494)
      box(-1.639, 0.88 + j * 0.231, 1.579 + i * 0.392, 0.02, 0.036, 0.29, metal)
    }
  hit('mail', 'Ящик № 24', -1.577, 1.2, 2.44, 1.53)
  card(1.861, 1.57, 2.52, 1.44, 0.95, sign('НЕ ХЛОПАТЬ!', '#b4a57b', '#392c22'), -pi / 2)
  door(k, 0, -3.84, 0, 'home', 'Домой', '24', brown, 1.05)
  door(k, 0, 3.84, pi, 'yard', 'Во двор', 'ВЫХОД', 0x37534f)
  bulb(k, 0, 1, true)
}
export function school(k, s) {
  const { box, tex, card, sign, hit, pole } = k
  shell(k, 10, 10, 0xffe6bc, tex('t2', 4, 4))
  door(k, 0, 4.86, pi, 'yard', 'После уроков во двор', 'ВЫХОД', brown)
  box(0, 1.548, -4.88, 4.78, 1.86, 0.094, brown)
  card(0, 1.56, -4.817, 4.67, 1.74, sign('2 декабря    •    Классная работа', '#295546', '#f3f5dd', 6))
  for (let i = -1; i < 2; i++)
    for (let j = 0; j < 3; j++) {
      let x = i * 3,
        z = -2.3 + j * 2
      table(k, x, z, 1.8, 0.77, 0xc88e54)
      for (let b of [-1, 1]) {
        box(x + b * 0.5, 0.442, z + 0.79, 0.51, 0.081, 0.48, brown)
        box(x + b * 0.5, 0.72, z + 1, 0.51, 0.382, 0.078, brown)
        for (let a of [-1, 1]) pole(x + b * 0.5 + 0.19 * a, 0.336, z + 0.91, 0.038, 0.7, 0.038, metal)
        box(x + b * 0.47, 0.828, z, 0.341, 0.021, 0.269, 0x89ae87)
      }
      k.solid(x, z + 0.83, 1.59, 0.48)
    }
  for (let j of [-3, 0, 3]) card(-4.92, 1.78, j, 2.36, 1.91, k.flat(0xa6c8ef, k.texture('dec')), pi / 2)
  person(k, -2.86, -3.82, blue, { adult: true, girl: true })
  person(k, 1.45, -1.98, red, { girl: true })
  person(k, -1.592, 1.97, 0x3e5095)
  hit('note', 'Записка от Лены', 1.25, 1.28, -2.09, 2.25)
  for (let j of [-2, 2]) bulb(k, 0, j, true)
}
export function shop(k, s) {
  const { box, round, pole, card, sign, hit, solid, tex } = k
  shell(k, 12, 10, 0xf4ebe1, tex('concrete_c', 5, 4, 0xfff9ea))
  door(k, 0, 4.85, pi, 'yard', 'На улицу', 'ВЫХОД', metal)
  card(0, 2.676, -4.908, 3.54, 0.609, sign('Пятёрочка', '#c63221', '#fffceb'))
  const goods = [
    ['bread', 'Хлеб', 0xd88a38],
    ['milk', 'Молоко', 0x98c6ff],
    ['apple', 'Яблоки', 0xba3826],
    ['ice', 'Пломбир', 0xfee068],
    ['soda', 'Лимонад', 0x689542],
  ]
  goods.forEach(([id, label, c], i) => {
    let x = -4.5 + i * 2.25,
      z = -3.37
    box(x, 1, z - 0.46, 2.2, 2, 0.079, white)
    solid(x, z, 2.22, 1)
    card(x, 2.05, z + 0.36, 2.12, 0.402, sign(label, '#216239'))
    for (let j = 0; j < 4; j++) {
      let y = 0.2 + j * 0.426
      box(x, y, z, 2.22, 0.061, 0.799, white)
      box(x, y, z + 0.404, 2.22, 0.054, 0.024, red)
      for (let a = 0; a < 7; a++) {
        let u = x - 0.9 + a * 0.299
        if (i === 2) k.egg(u, y + 0.143, z, 0.237, 0.225, 0.245, a % 2 ? c : 0x9dbc30)
        else if (i === 4) {
          pole(u, y + 0.183, z, 0.17, 0.3, 0.17, c)
          pole(u, y + 0.36, z, 0.085, 0.068, 0.084, red)
        } else {
          round(u, y + 0.172, z, 0.244, 0.268, 0.281, c)
          box(u, y + 0.17, z + 0.144, 0.19, 0.084, 0.013, i === 1 ? blue : white)
        }
      }
    }
    hit(id, label, x, 1.305, z + 0.45, 1.84)
  })
  for (let j of [-1, 1]) {
    table(k, j * 3.86, -0.25, 2.68, 1.43, red)
    for (let i = 0; i < 7; i++)
      for (let a = 0; a < 3; a++)
        round(
          j * 3.86 - 0.99 + i * 0.33,
          0.965,
          -0.58 + a * 0.34,
          0.291,
          0.266,
          0.298,
          pick([red, white, blue, 0xee8e21]),
        )
  }
  table(k, 3.4, 2.97, 3, 0.887, blue)
  box(3.61, 1.114, 3, 0.711, 0.556, 0.183, metal)
  person(k, 3, 3.898, red, { adult: true, girl: true, angle: pi })
  person(k, -2.82, -1.62, 0x4a6391, { adult: true, coat: true, angle: pi })
  hit('cash', 'На кассу', 2.79, 1.19, 2.69, 2)
  for (let i of [-3, 3]) bulb(k, i, 0, true)
}
