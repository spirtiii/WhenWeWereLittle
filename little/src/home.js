// Домашние мелочи: фотографии, шведская стенка, гитара, аквариум, глобус, кресло, стиралка
import * as THREE from 'three'
import { lit, U, mulberry } from './mat.js'
import shots from '../photos.webp'
const WOOD = ['oak', 0x8d5a34, { k: 0.7, gloss: 0.15 }],
  DARK = ['polish', 0x5a3320, { k: 0.75, gloss: 0.25 }],
  WHT = ['plaster', 0xefe9da, { k: 1, gloss: 0.5 }],
  GOLD = ['metal', 0xc9a24a, { k: 1, gloss: 0.5 }],
  IRON = ['metal', 0x55524c, { k: 1 }]
const cl = (c, k = 0.95) => ['cloth', c, { k }]
export function cozy(W, { winter, y }) {
  const Z = W.zones.flat,
    g = Z.geo,
    r = mulberry(5)
  // --- фотографии: кадры из этой же игры, в рамках
  const img = new Image(),
    tex = new THREE.Texture(img)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  img.onload = () => (tex.needsUpdate = true)
  img.src = shots
  const paper = Z.paper(tex, false, 0.35)
  const p = [],
    n = [],
    u = [],
    ix = []
  // ry: 0 смотрит на +z; k — кадр в атласе 4 на 2
  const photo = (x, yy, z, w, h, ry, k, tilt = 0) => {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      m = 0.028,
      f = [WOOD, DARK, GOLD, WHT][k % 4]
    g.push(x, yy, z, ry, 0, tilt)
    g.box(-w / 2 - m, -h / 2 - m, 0, w / 2 + m, -h / 2, 0.022, f)
    g.box(-w / 2 - m, h / 2, 0, w / 2 + m, h / 2 + m, 0.022, f)
    for (const q of [-1, 1]) g.box(q < 0 ? -w / 2 - m : w / 2, -h / 2, 0, q < 0 ? -w / 2 : w / 2 + m, h / 2, 0.022, f)
    const o = p.length / 3,
      U0 = (k % 4) / 4,
      V0 = k < 4 ? 0.5 : 0,
      asp = Math.min(1, w / h / 1.28),
      cu = (0.25 * (1 - asp)) / 2
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = new THREE.Vector3((a - 0.5) * w, (b - 0.5) * h, 0.006).applyMatrix4(g.m)
      p.push(q.x, q.y, q.z)
      n.push(s, 0, c)
      u.push(U0 + cu + a * (0.25 - 2 * cu), V0 + b * 0.5)
    }
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3)
    g.pop()
  }
  const E = Math.PI / 2
  // большая комната, стена над телевизором
  photo(-15.89, y + 1.78, 28.85, 0.46, 0.36, E, 0)
  photo(-15.89, y + 1.72, 29.45, 0.5, 0.4, E, 1, 0.02)
  photo(-15.89, y + 1.8, 30.05, 0.44, 0.34, E, 2)
  photo(-15.89, y + 1.33, 30.35, 0.26, 0.2, E, 5, -0.03)
  // комната: над кроватью и на полке
  photo(-15.89, y + 1.5, 24.5, 0.32, 0.25, E, winter ? 3 : 1, 0.03)
  photo(-15.89, y + 1.22, 24.25, 0.2, 0.16, E, 4, -0.05)
  // прихожая
  photo(-15.0, y + 1.62, 25.13, 0.34, 0.27, 0, 6)
  photo(-14.5, y + 1.56, 25.13, 0.26, 0.2, 0, 7, 0.03)
  {
    const e = new THREE.BufferGeometry()
    e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    e.setIndex(ix)
    const m = new THREE.Mesh(e, paper)
    m.receiveShadow = true
    Z.group.add(m)
  }
  W.item('photos', 'Фотографии', -15.8, y + 1.7, 29.45, 0.6)
  W.item('photos', 'Фотографии', -14.75, y + 1.58, 25.16, 0.4)
  W.item('photos', 'Фотография', -15.85, y + 1.42, 24.45, 0.3)
  // --- комната героя
  // шведская стенка
  for (const z of [20.52, 21.36]) g.box(-15.88, y, z - 0.03, -15.76, y + 2.35, z + 0.03, WOOD)
  for (let i = 0; i < 11; i++) g.push(-15.8, y + 0.2 + i * 0.2, 20.52, 0, E).cyl(0, 0, 0, 0.018, 0.018, 0.84, ['oak', 0xb98a50, { k: 0.8, gloss: 0.3 }], { seg: 8 }).pop()
  for (const z of [20.72, 21.16]) g.tube([[-15.76, y + 2.3, z], [-15.35, y + 2.36, z]], 0.018, ['metal', 0x3f7aa8, { k: 1 }], { seg: 6 })
  g.tube([[-15.36, y + 2.36, 20.6], [-15.36, y + 2.36, 21.28]], 0.016, ['metal', 0xc8c4bc, { gloss: 0.5 }], { seg: 7 })
  for (const z of [20.8, 21.08]) g.tube([[-15.36, y + 2.35, z], [-15.36, y + 1.72, z]], 0.007, cl(0xe0d8c0), { seg: 5 }), g.tube(Array.from({ length: 13 }, (_, i) => [-15.36, y + 1.62 + Math.cos((i / 12) * 6.283) * 0.1, z + Math.sin((i / 12) * 6.283) * 0.1]), 0.013, ['oak', 0xc89a5c, { k: 0.7 }], { seg: 6 })
  W.solid(-15.9, 20.4, -15.72, 21.45, y, y + 2)
  // полка над столом: книги, глобус, кубок, машинка
  g.box(-12.76, y + 1.5, 20.62, -12.5, y + 1.525, 22.72, WOOD)
  for (const z of [20.75, 22.55]) g.box(-12.72, y + 1.38, z - 0.012, -12.5, y + 1.5, z + 0.012, WOOD)
  let z = 20.68
  const BK = [0x8a2f26, 0x2f5a7a, 0xc9a04a, 0x3f6a48, 0x6a3a5a, 0xd8cdb0, 0x9a5a2a]
  const books = (x0, x1, yy, from, to) => {
    let q = from
    while (q < to) {
      const w = 0.018 + r() * 0.028,
        h = 0.15 + r() * 0.08,
        t = r() < 0.1
      g.push(x0, yy, q + w / 2, 0, t ? 0.18 : 0)
      g.box(0, 0, -w / 2, x1 - x0 - r() * 0.03, h, w / 2, ['cloth', BK[(r() * 7) | 0], { k: 0.95 }])
      g.pop()
      q += w + 0.002 + (t ? 0.03 : 0)
    }
  }
  books(-12.68, -12.52, y + 1.525, 20.68, 21.45)
  books(-12.68, -12.52, y + 1.525, 22.28, 22.68)
  g.cyl(-12.63, y + 1.525, 21.72, 0.07, 0.05, 0.018, DARK, { seg: 14 })
  g.tube([[-12.63, y + 1.54, 21.72], [-12.63, y + 1.6, 21.72]], 0.008, GOLD, { seg: 5 })
  g.ball(-12.63, y + 1.71, 21.72, 0.105, ['plaster', 0x4f8fb4, { k: 1, gloss: 0.4 }], { seg: 20, rows: 12 })
  for (const [a, b, s] of [[0.3, 0.2, 0.052], [1.4, -0.3, 0.045], [2.6, 0.35, 0.06], [3.9, 0.1, 0.05], [5.0, -0.2, 0.045], [2.1, -0.6, 0.035]]) g.ball(-12.63 + Math.cos(a) * Math.cos(b) * 0.07, y + 1.71 + Math.sin(b) * 0.07, 21.72 + Math.sin(a) * Math.cos(b) * 0.07, s, ['plaster', [0xb8a45a, 0x7a9a4a, 0xc9b06a][(a * 3) & 1], { k: 1, gloss: 0.3 }], { seg: 10, rows: 7 })
  g.tube(Array.from({ length: 11 }, (_, i) => [-12.63, y + 1.71 - Math.cos((i / 10) * Math.PI) * 0.122, 21.72 + Math.sin((i / 10) * Math.PI) * 0.122]), 0.005, GOLD, { seg: 5 })
  W.item('globe', 'Глобус', -12.66, y + 1.7, 21.72, 0.26)
  g.cyl(-12.62, y + 1.525, 22.05, 0.035, 0.03, 0.02, DARK, { seg: 10 })
  g.cyl(-12.62, y + 1.545, 22.05, 0.008, 0.03, 0.05, GOLD, { seg: 10 })
  g.cyl(-12.62, y + 1.595, 22.05, 0.03, 0.045, 0.075, GOLD, { seg: 12 })
  // самолётик под потолком
  g.push(-14.75, y + 2.05, 21.75, 0.6, 0.12, 0.2)
  g.tube([[0, 0, 0.17], [0, 0.005, -0.2]], [0.022, 0.012], ['metal', 0x8a9a78, { k: 1 }], { seg: 8 })
  g.box(-0.24, -0.005, -0.01, 0.24, 0.004, 0.075, ['metal', 0x8a9a78, { k: 1 }])
  g.box(-0.08, 0, -0.2, 0.08, 0.005, -0.16, ['metal', 0x8a9a78, { k: 1 }])
  g.box(-0.003, 0, -0.2, 0.003, 0.07, -0.15, ['metal', 0xb8402f, { k: 1 }])
  g.pop()
  g.tube([[-14.75, y + 2.06, 21.75], [-14.75, y + 2.5, 21.75]], 0.0025, IRON, { seg: 3 })
  // солдатики, кубики и машинка на ковре, тапки
  for (const [a, b, c] of [[-14.9, 22.0, 0xc8452f], [-14.83, 22.09, 0xe0b23c], [-14.99, 22.1, 0x3f78b0], [-14.9, 22.05, 0x4f8f4a]]) {
    const top = c === 0x4f8f4a ? 0.052 : 0
    g.push(a, y + 0.012 + top, b, a * 9).box(-0.026, 0, -0.026, 0.026, 0.052, 0.026, ['planks', c, { k: 1 }]).pop()
  }
  g.push(-14.45, y + 0.012, 21.75, 0.8)
  g.box(-0.045, 0.012, -0.1, 0.045, 0.045, 0.1, ['metal', 0xb8301f, { k: 1, gloss: 0.6 }])
  g.box(-0.038, 0.045, -0.05, 0.038, 0.075, 0.05, ['plaster', 0x2a3338, { k: 1, gloss: 0.8 }])
  for (const a of [-1, 1]) for (const b of [-0.062, 0.062]) g.push(a * 0.046, 0.016, b, 0, 0, E).cyl(0, -0.006, 0, 0.017, 0.017, 0.012, IRON, { seg: 10 }).pop()
  g.pop()
  for (const s of [0, 0.12]) g.push(-14.62 + s, y, 23.7, 0.25).box(-0.045, 0, -0.12, 0.045, 0.02, 0.12, cl(0x6a4a3a)).box(-0.045, 0.02, 0.01, 0.045, 0.06, 0.12, cl(0x9a4a3a)).pop()
  // рост на дверном косяке
  for (const [i, h] of [0.92, 1.0, 1.09, 1.17, 1.26, 1.34, 1.43].entries()) {
    g.box(-12.66, y + h, 24.984, -12.615 + (i % 2) * 0.012, y + h + 0.004, 24.99, ['plaster', 0x2a4a8a, { k: 1 }])
    if (i > 2) g.box(-12.655, y + h + 0.016, 24.984, -12.62, y + h + 0.02, 24.99, ['plaster', 0xb0382a, { k: 1 }])
  }
  W.item('marks', 'Зарубки на косяке', -12.63, y + 1.25, 24.97, 0.25)
  // --- большая комната
  // аквариум с подсветкой
  {
    const x = -15.58,
      q = 28.0
    g.box(x - 0.28, y, q - 0.34, x + 0.26, y + 0.66, q + 0.34, DARK)
    for (const s of [0]) g.box(x + 0.255, y + 0.1, q - 0.3, x + 0.27, y + 0.6, q - 0.01 + s, WOOD), g.box(x + 0.255, y + 0.1, q + 0.01, x + 0.27, y + 0.6, q + 0.3, WOOD)
    g.box(x - 0.17, y + 0.66, q - 0.3, x + 0.17, y + 0.7, q + 0.3, ['pebble', 0xc8a878, { k: 0.7, s: 0.4 }])
    g.box(x - 0.18, y + 1.02, q - 0.31, x + 0.18, y + 1.09, q + 0.31, DARK)
    for (const [a, b] of [[-0.17, -0.3], [0.17, -0.3], [-0.17, 0.3], [0.17, 0.3]]) g.box(x + a - 0.006, y + 0.66, q + b - 0.006, x + a + 0.006, y + 1.02, q + b + 0.006, IRON)
    for (let i = 0; i < 16; i++) {
      const a = x - 0.12 + r() * 0.18,
        b = q - 0.26 + r() * 0.5,
        h = 0.1 + r() * 0.18
      g.tube([[a, y + 0.69, b], [a + 0.02, y + 0.69 + h * 0.5, b + 0.015], [a - 0.01, y + 0.69 + h, b - 0.01]], [0.008, 0.007, 0.002], ['grass', [0x4f8a3a, 0x7a9a3a, 0x8a4a3a][i % 3], { k: 1 }], { seg: 4 })
    }
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.34, 0.59), lit(new THREE.MeshStandardMaterial({ color: 0x5fb8b0, transparent: true, opacity: 0.24, roughness: 0.04, envMap: Z.env, depthWrite: false }), Z.lamps, { key: 'water', snow: false }))
    water.position.set(x, y + 0.86, q)
    water.renderOrder = 5
    Z.group.add(water)
    Z.lamps.add(x + 0.06, y + 0.99, q, 0xc8f0d8, 0.32, { range: 1.6 })
    // рыбки плавают по кругу
    const fish = []
    for (let i = 0; i < 5; i++) {
      const e = new THREE.ConeGeometry(0.012, 0.045, 6)
      e.scale(0.5, 1, 1)
      e.rotateX(E)
      const m = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: [0xff8a2a, 0xffb040, 0xf05a2a, 0x7ac8e0, 0xffd860][i] }))
      Z.group.add(m)
      fish.push(m)
    }
    W.ticks.push(() => {
      const t = U.uTime.value
      fish.forEach((m, i) => {
        const a = t * (0.35 + i * 0.07) + i * 1.9,
          f = (b) => [x + Math.sin(b) * 0.1, y + 0.82 + i * 0.03 + Math.sin(b * 1.7) * 0.03, q + Math.cos(b * 0.7 + i) * 0.22],
          A = f(a),
          B = f(a + 0.05)
        m.position.set(...A)
        m.rotation.y = Math.atan2(B[0] - A[0], B[2] - A[2])
      })
    })
    W.solid(-15.9, 27.64, -15.3, 28.36, y, y + 1.1)
    W.item('aquarium', 'Аквариум', x + 0.1, y + 0.88, q, 0.42)
  }
  // гитара у стены
  g.push(-12.02, y + 0.02, 27.72, -E, -0.13)
  {
    const TOP = ['oak', 0xd08a3a, { k: 0.75, gloss: 0.6 }],
      SIDE = ['polish', 0x5a2a18, { k: 0.8, gloss: 0.6 }],
      disc = (yy, R) => g.push(0, yy, 0, 0, E).cyl(0, -0.045, 0, R, R, 0.09, SIDE, { seg: 22 }).cyl(0, 0.045, 0, R - 0.004, R - 0.004, 0.003, TOP, { seg: 22 }).pop()
    disc(0.19, 0.185)
    disc(0.43, 0.14)
    g.box(-0.11, 0.24, -0.044, 0.11, 0.42, 0.0475, SIDE)
    g.box(-0.108, 0.24, 0.045, 0.108, 0.42, 0.0482, TOP)
    g.push(0, 0.38, 0, 0, E).cyl(0, 0.048, 0, 0.044, 0.044, 0.002, ['leather', 0x140c08, { k: 1 }], { seg: 18 }).pop()
    g.box(-0.024, 0.5, 0.03, 0.024, 0.98, 0.056, SIDE)
    g.box(-0.034, 0.98, 0.022, 0.034, 1.13, 0.045, SIDE)
    g.box(-0.06, 0.16, 0.046, 0.06, 0.18, 0.056, SIDE)
    for (const s of [-0.014, 0, 0.014]) g.box(s - 0.0008, 0.17, 0.058, s + 0.0008, 1.0, 0.0596, ['metal', 0xd8d4c8, { gloss: 0.8 }])
  }
  g.pop()
  W.solid(-12.3, 27.45, -11.85, 28.0, y, y + 0.9)
  W.item('guitar', 'Папина гитара', -12.0, y + 0.6, 27.72, 0.42)
  // журнальный столик, газета, вязаная салфетка, очки
  g.box(-14.05, y + 0.44, 28.95, -13.45, y + 0.465, 29.9, DARK)
  for (const [a, b] of [[-14.0, 29.0], [-13.5, 29.0], [-14.0, 29.85], [-13.5, 29.85]]) g.box(a - 0.018, y, b - 0.018, a + 0.018, y + 0.44, b + 0.018, DARK)
  g.cyl(-13.75, y + 0.466, 29.62, 0.19, 0.19, 0.003, cl(0xf2ead8, 1), { seg: 24 })
  Z.dec.add('news', -13.78, y + 0.472, 29.2, 0.34, 0.46, 0.4, { rx: -E })
  g.cyl(-13.75, y + 0.469, 29.62, 0.045, 0.06, 0.13, ['facet', 0x9ac0c8, { k: 0.6, gloss: 0.9 }], { seg: 12 })
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9
    g.tube([[-13.75, y + 0.55, 29.62], [-13.75 + Math.cos(a) * 0.05, y + 0.72 + (i % 3) * 0.03, 29.62 + Math.sin(a) * 0.05]], 0.003, ['grass', 0x5a7a2c, { k: 1 }], { seg: 4 })
    g.ball(-13.75 + Math.cos(a) * 0.055, y + 0.74 + (i % 3) * 0.03, 29.62 + Math.sin(a) * 0.055, 0.02, cl([0xf2f0ea, 0xf0c030, 0xe07a9a][i % 3], 1), { seg: 7, rows: 5 })
  }
  W.solid(-14.05, 28.95, -13.45, 29.9, y, y + 0.46)
  // кресло с клетчатым пледом у окна
  {
    const F = ['jacquard', 0x7a5a34, { k: 0.75 }]
    g.push(-12.45, y, 31.15, -2.5)
    g.box(-0.36, 0.12, -0.34, 0.36, 0.42, 0.36, F)
    g.box(-0.3, 0.4, -0.24, 0.3, 0.5, 0.36, F)
    g.push(0, 0.42, -0.28, 0, -0.16).box(-0.36, 0, -0.1, 0.36, 0.56, 0.06, F).pop()
    for (const s of [-1, 1]) g.box(s * 0.42 - 0.07, 0.1, -0.34, s * 0.42 + 0.07, 0.62, 0.36, F), g.box(s * 0.42 - 0.055, 0.62, -0.3, s * 0.42 + 0.055, 0.645, 0.36, WOOD)
    g.box(-0.31, 0.5, -0.1, 0.18, 0.515, 0.375, ['carpet', 0x9a3a2c, { k: 0.4 }])
    for (const [a, b] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.3], [0.3, 0.3]]) g.cyl(a, 0, b, 0.02, 0.028, 0.12, DARK, { seg: 8 })
    g.pop()
    W.solid(-12.85, 30.75, -11.85, 31.6, y, y + 0.6)
  }
  // торшер
  g.cyl(-15.55, y, 30.62, 0.14, 0.12, 0.03, DARK, { seg: 16 })
  g.tube([[-15.55, y + 0.03, 30.62], [-15.55, y + 1.45, 30.62]], 0.012, GOLD, { seg: 6 })
  g.cyl(-15.55, y + 1.32, 30.62, 0.2, 0.11, 0.24, cl(0xe8b45a, 1), { seg: 18, caps: false })
  g.cyl(-15.55, y + 1.32, 30.62, 0.195, 0.105, 0.238, cl(0xf0c878, 1), { seg: 18, caps: false })
  const fl = (W.L.floor = Z.lamps.add(-15.55, y + 1.42, 30.62, 0xffb050, 2.2, { range: 5, box: [-16.2, y - 0.2, 26.2, -11.7, y + 3, 32] }))
  fl.set = (on) => (fl.on = on ? 1 : 0)
  fl.set(false)
  W.item('floor_lamp', 'Торшер', -15.5, y + 1.3, 30.62, 0.3, { lamp: fl })
  // часы с маятником и ковровая дорожка
  g.box(-13.95, y + 1.35, 26.335, -13.68, y + 2.1, 26.45, DARK)
  Z.dec.add('clockf', -13.815, y + 1.95, 26.456, 0.21, 0.21, 0)
  g.box(-13.9, y + 1.42, 26.45, -13.73, y + 1.8, 26.455, ['plaster', 0x1c1410, { k: 1, gloss: 0.8 }])
  g.cyl(-13.815, y + 1.52, 26.462, 0.035, 0.035, 0.001, GOLD, { seg: 4 })
  g.push(-13.815, y + 1.53, 26.458, 0, E).cyl(0, 0, 0, 0.038, 0.038, 0.006, GOLD, { seg: 16 }).pop()
  g.tube([[-13.815, y + 1.8, 26.46], [-13.815, y + 1.53, 26.46]], 0.004, GOLD, { seg: 4 })
  // --- кухня
  for (const [i, a] of [21.05, 21.4, 21.75].entries()) g.push(-12.372, y + 1.72 - (i % 2) * 0.12, a, 0, 0, -E).cyl(0, 0, 0, 0.085, 0.11, 0.014, WHT, { seg: 20 }).cyl(0, 0.014, 0, 0.05, 0.05, 0.002, ['plaster', [0xc8452f, 0x3f6fa8, 0x4f8a4a][i], { k: 1, gloss: 0.5 }], { seg: 14 }).pop()
  // чайный гриб в банке под марлей
  g.cyl(-10.75, y + 0.88, 23.1, 0.001, 0.001, 0.001, WHT)
  g.cyl(-9.85, y + 0.88, 23.12, 0.085, 0.085, 0.24, ['facet', 0xc88a34, { k: 0.9, gloss: 0.9 }], { seg: 18 })
  g.cyl(-9.85, y + 1.12, 23.12, 0.085, 0.06, 0.04, cl(0xf0ead8, 1), { seg: 18 })
  // косичка лука, полотенце, магниты, радиоточка
  for (let i = 0; i < 11; i++) g.ball(-12.34, y + 1.95 - i * 0.055, 23.1 + (i % 2 ? 0.03 : -0.03), 0.033, ['leather', [0xc8803a, 0xb8602a][i % 2], { k: 0.9, gloss: 0.4 }], { seg: 8, rows: 6 })
  g.box(-10.3, y + 0.42, 22.62, -10.285, y + 0.8, 22.92, cl(0xd8dfe0))
  for (const h of [0.5, 0.55, 0.7]) g.box(-10.305, y + h, 22.62, -10.284, y + h + 0.02, 22.92, cl(0xb8402f, 1))
  for (const [a, b, c] of [[20.6, 1.3, 0xd84a3a], [20.72, 1.22, 0xf0c030], [20.85, 1.34, 0x4f9a5a], [20.66, 1.12, 0x3f7ac0], [20.9, 1.18, 0xf08030]]) g.box(-10.305, y + b, a - 0.018, -10.285, y + b + 0.035, a + 0.018, ['plaster', c, { k: 1, gloss: 0.4 }])
  g.box(-11.98, y + 1.75, 23.2, -11.72, y + 1.93, 23.29, ['polish', 0xe0d0a8, { k: 1, gloss: 0.4 }])
  for (let i = 0; i < 7; i++) g.box(-11.95 + i * 0.022, y + 1.8, 23.194, -11.94 + i * 0.022, y + 1.9, 23.2, IRON)
  // табуретка, ваза с яблоками, салфетница
  g.box(-12.0, y + 0.42, 20.42, -11.68, y + 0.45, 20.74, ['planks', 0xd8c8a0, { k: 0.9 }])
  for (const [a, b] of [[-11.97, 20.45], [-11.71, 20.45], [-11.97, 20.71], [-11.71, 20.71]]) g.box(a - 0.016, y, b - 0.016, a + 0.016, y + 0.42, b + 0.016, WOOD)
  g.cyl(-11.9, y + 0.738, 21.3, 0.05, 0.115, 0.06, ['facet', 0xb0c8c8, { k: 0.6, gloss: 0.9 }], { seg: 18 })
  for (const [a, b, c] of [[-0.04, 0.02, 0xc84a2a], [0.05, 0.03, 0xd8b43a], [0, -0.05, 0x9ab04a], [0, 0.01, 0xd8602a]]) g.ball(-11.9 + a, y + 0.8 + (c === 0xd8602a ? 0.045 : 0), 21.3 + b, 0.036, ['plaster', c, { k: 1, gloss: 0.5 }], { seg: 10, rows: 7 })
  // --- прихожая: полка с шапками, зонт, веник, санки зимой
  g.box(-11.1, y + 1.82, 23.42, -10.2, y + 1.85, 23.66, WOOD)
  for (const [a, c] of [[-10.95, 0x6a4a34], [-10.68, 0x4a5f86], [-10.4, 0xb8402f]]) winter ? g.ball(a, y + 1.9, 23.54, 0.1, cl(c), { seg: 12, rows: 8 }) : g.cyl(a, y + 1.85, 23.54, 0.12, 0.1, 0.08, cl(c), { seg: 14 })
  g.tube([[-12.2, y + 0.02, 26.1], [-12.26, y + 0.78, 26.16]], [0.012, 0.03], cl(0x2a3a5a), { seg: 8 })
  g.tube([[-12.26, y + 0.78, 26.16], [-12.27, y + 0.9, 26.17], [-12.22, y + 0.93, 26.17]], 0.01, WOOD, { seg: 6 })
  g.box(-12.36, y, 25.7, -12.32, y + 0.04, 25.96, cl(0x3a6a4a))
  for (const s of [0, 0.09]) g.box(-15.86, y, 25.24 + s, -15.82, y + 1.55, 25.3 + s, ['oak', 0xb24a3a, { k: 0.8, gloss: 0.4 }])
  g.box(-15.86, y, 25.62, -15.45, y + 1.95, 26.18, DARK)
  for (const s of [0, 1]) g.box(-15.45, y + 0.05, 25.64 + s * 0.27, -15.43, y + 1.9, 25.89 + s * 0.27, WOOD), g.box(-15.43, y + 0.9, 25.86 + s * 0.05, -15.41, y + 1.05, 25.87 + s * 0.05, GOLD)
  W.solid(-15.9, 25.58, -15.42, 26.2, y, y + 2)
  // --- ванная
  g.box(-11.72, y, 27.2, -11.24, y + 0.8, 27.74, WHT)
  g.push(-11.24, y + 0.44, 27.47, 0, 0, -E).cyl(0, 0, 0, 0.17, 0.17, 0.015, ['metal', 0xc8c8c4, { gloss: 0.7 }], { seg: 22 }).cyl(0, 0.015, 0, 0.13, 0.12, 0.012, ['plaster', 0x20282c, { k: 1, gloss: 0.95 }], { seg: 22 }).pop()
  g.box(-11.245, y + 0.7, 27.24, -11.23, y + 0.78, 27.7, ['plaster', 0xd0ccc0, { k: 1 }])
  W.solid(-11.75, 27.18, -11.22, 27.76, y, y + 0.8)
  g.box(-11.68, y + 0.8, 27.25, -11.3, y + 1.0, 27.66, cl(0x7a9ab0))
  g.box(-9.7, y + 1.28, 26.72, -9.655, y + 1.85, 27.28, ['metal', 0xd0d8d8, { k: 1, gloss: 0.9 }])
  g.box(-9.8, y + 1.2, 26.74, -9.66, y + 1.215, 27.26, WHT)
  for (const [a, c] of [[26.82, 0x3f8ac0], [26.9, 0xd84a5a], [26.98, 0x5ab060]]) g.tube([[-9.74, y + 1.215, 26.9], [-9.73, y + 1.36, a]], 0.005, ['plaster', c, { k: 1 }], { seg: 5 })
  g.cyl(-9.74, y + 1.215, 26.9, 0.03, 0.034, 0.08, ['facet', 0xb8d0d0, { k: 0.6, gloss: 0.9 }], { seg: 12 })
  for (const [a, c, h] of [[27.08, 0x4f9a5a, 0.16], [27.17, 0xe07a9a, 0.13]]) g.cyl(-9.73, y + 1.215, a, 0.028, 0.026, h, ['plaster', c, { k: 1, gloss: 0.5 }], { seg: 10 })
  for (const [a, c] of [[-10.35, 0xc8603a], [-10.0, 0x5a8aa0]]) {
    g.box(a - 0.14, y + 0.95, 26.33, a + 0.14, y + 1.6, 26.36, cl(c, 0.75))
    for (const q of [1.02, 1.07, 1.46]) g.box(a - 0.141, y + q, 26.33, a + 0.141, y + q + 0.025, 26.362, cl(0xf0e8d8, 0.8))
    g.box(a - 0.17, y + 1.59, 26.33, a + 0.17, y + 1.61, 26.35, ['metal', 0xc8c4bc, { gloss: 0.6 }])
  }
  g.box(-10.95, y + 0.003, 26.75, -10.25, y + 0.02, 27.35, ['carpet', 0x5a8a9a, { k: 0.8 }])
  g.ball(-10.4, y + 0.6, 27.92, 0.035, ['plaster', 0xf2c020, { k: 1, gloss: 0.5 }], { seg: 10, rows: 8 })
  g.ball(-10.38, y + 0.64, 27.92, 0.021, ['plaster', 0xf2c020, { k: 1, gloss: 0.5 }], { seg: 8, rows: 6 })
  // новогодние фонарики ждут праздника
  if (winter)
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color([0xff5030, 0xffc040, 0x40a0ff, 0x50e070][i % 4]).multiplyScalar(0.35) }))
      m.position.set(-15.86, y + 2.2 - Math.abs(Math.sin(i * 0.8)) * 0.12, 21.7 + i * 0.2)
      Z.group.add(m)
      ;(W.garland ??= []).push(m)
    }
}
