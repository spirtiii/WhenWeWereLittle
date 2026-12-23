// «Пятёрочка» и школа: залы внутри своих зданий
import * as THREE from 'three'
import { room, innerWindow, lampAt } from './flat.js'
import { mulberry, lit } from './mat.js'
const WH = ['plaster', 0xe9e4d6, { k: 0.95 }],
  METAL = ['metal', 0xd8d6ce, { k: 0.95, gloss: 0.25 }],
  RED = ['plaster', 0xc22a22, { k: 1, gloss: 0.3 }]
const tube = (W, z, x, y, zz, l, ax, power, box) => {
  const Z = W.zones[z],
    g = Z.geo,
    a = ax === 'x' ? [l / 2, 0.05] : [0.05, l / 2]
  g.box(x - a[0], y - 0.05, zz - a[1], x + a[0], y, zz + a[1], METAL)
  const m = new THREE.Mesh(new THREE.BoxGeometry(a[0] * 1.95, 0.03, a[1] * 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeaf4ff).multiplyScalar(2.6) }))
  m.position.set(x, y - 0.065, zz)
  Z.group.add(m)
  if (power) Z.lamps.add(x, y - 0.25, zz, 0xe6f0ff, power, { range: 11, box })
}
// табличка с надписью: рисуется на холсте, свет на неё падает как на обычную вещь
const sign = (Z, w, h, x, y, z, ry, bg, lines, { two } = {}) => {
  const c = document.createElement('canvas'),
    q = c.getContext('2d')
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  const draw = () => {
    q.fillStyle = bg
    q.fillRect(0, 0, c.width, c.height)
    q.textAlign = 'center'
    q.textBaseline = 'middle'
    for (const [str, yy, size, color, a = 0] of lines) {
      q.save()
      q.translate(256, yy * c.height)
      q.rotate(a)
      q.fillStyle = color
      q.font = `800 ${size}px golos-text, sans-serif`
      q.fillText(str, 0, 0, 480)
      q.restore()
    }
    t.needsUpdate = true
  }
  draw()
  document.fonts?.load('800 40px golos-text', 'Ж').then(draw, () => {})
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, envMap: Z.env, side: two ? THREE.DoubleSide : THREE.FrontSide }), Z.lamps, { key: 'sign', snow: false }))
  m.position.set(x, y, z)
  m.rotation.y = ry
  Z.group.add(m)
}
export function shop(W, { winter }) {
  const Z = W.zones.shop,
    O = W.zones.out,
    r = mulberry(9),
    y = 0.16,
    [x0, z0, x1, z1] = [44.2, -5.8, 61.8, 13.8],
    h = 3.1
  // снаружи: коробка магазина, витрины, вывеска
  let g = O.chunk()
  const OW = ['plaster', 0xe6dcc6, { k: 0.9 }]
  g.box(44, 0, -6, 62, 0.35, 14, ['concrete', 0x8b8374, { k: 0.85 }], { skip: 'Yyx' })
  g.box(62, 0, -6, 62.1, 4, 14, OW)
  g.box(44, 0, -6.1, 62, 4, -6, OW)
  g.box(44, 0, 14, 62, 4, 14.1, OW)
  g.box(43.7, 3.5, -6.3, 62.3, 4.3, 14.3, OW, { top: ['roof', 0x4c4640, { k: 0.9 }] })
  g.box(43.55, 3.0, -6.2, 43.75, 4.1, 14.2, RED)
  O.dec.add('five', 43.53, 3.55, 4, 7.4, 0.92, -Math.PI / 2)
  O.dec.add('fivead', 43.93, 1.75, 9.6, 1.5, 1.5, -Math.PI / 2)
  O.dec.add('fivead', 43.93, 1.75, -1.6, 1.5, 1.5, -Math.PI / 2)
  // стена с витринами: общая для улицы и зала
  const holes = [[-4.6, -2.6, 0.7, 2.75], [0.2, 2.6, 0.7, 2.75], [3.2, 4.8, y, 2.4], [5.6, 8.4, 0.7, 2.75], [11, 13.2, 0.7, 2.75]]
  W.wall(g, 'z', 44, -6, 14, 0, 3.6, 0.12, holes, OW, OW)
  g = Z.geo
  W.wall(g, 'z', 44.14, -6, 14, 0, 3.6, 0.12, holes, WH, WH, { solid: false })
  for (const [a, b, c, d] of holes)
    if (c > 0.5) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c), new THREE.MeshStandardMaterial({ color: 0x9fb4b4, transparent: true, opacity: 0.16, roughness: 0.04, envMap: O.env, depthWrite: false, side: THREE.DoubleSide }))
      m.position.set(44.07, (c + d) / 2, (a + b) / 2)
      m.rotation.y = Math.PI / 2
      m.renderOrder = 5
      O.group.add(m)
      O.geo.box(43.98, c, (a + b) / 2 - 0.03, 44.12, d, (a + b) / 2 + 0.03, METAL)
    }
  room(W, 'shop', 'shop', [x0, z0, x1, z1], y, h, { floor: ['tile', 0xcfc8b8, { k: 0.75, gloss: 0.12 }], probe: [51, y + 1.6, 4], ceil: ['plaster', 0xf6f6f0, { k: 1 }] })
  for (let x = 45.4; x < 61.6; x += 1.2) g.box(x - 0.012, y + h - 0.012, z0, x + 0.012, y + h + 0.01, z1, METAL)
  for (let z = -4.6; z < 13.6; z += 1.2) g.box(x0, y + h - 0.012, z - 0.012, x1, y + h + 0.01, z + 0.012, METAL)
  const box = [44, -1, -6, 62, 5, 14]
  W.solid(61.8, -6, 62.2, 14, 0, 4)
  W.solid(44, -6.2, 62, -5.85, 0, 4)
  W.solid(44, 13.85, 62, 14.2, 0, 4)
  g.box(x1 - 0.02, y, z0, x1 + 0.05, y + h, z1, ['tile', 0xe6e2d6, { k: 0.85, gloss: 0.2 }])
  g.box(x0, y, z0 - 0.05, x1, y + h, z0 + 0.02, WH)
  g.box(x0, y, z1 - 0.02, x1, y + h, z1 + 0.05, WH)
  for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.03], [x0, z1 - 0.03, x1, z1], [x1 - 0.03, z0, x1, z1]]) g.box(a, y + 2.45, b, c, y + 2.75, d, RED)
  let k = 0
  for (const x of [47, 51.2, 55.4, 59.4]) for (const z of [-3, 2, 7, 11.4]) tube(W, 'shop', x, y + h - 0.02, z, 2.4, 'z', k++ % 2 === (x > 50 && x < 58 ? 0 : 1) ? 15 : 0, box)
  // стеллажи
  const T = ['p_kefir', 'p_juice', 'p_tarh', 'p_chips', 'p_tea', 'p_buck', 'p_pasta', 'p_sugar', 'p_sguh', 'p_sprat', 'p_cook', 'p_choc', 'p_soap']
  const dims = { p_kefir: [0.075, 0.2, 0.075], p_juice: [0.085, 0.21, 0.06], p_tarh: [0.07, 0.24, 0.07], p_chips: [0.18, 0.25, 0.07], p_tea: [0.12, 0.08, 0.07], p_buck: [0.11, 0.18, 0.06], p_pasta: [0.12, 0.22, 0.06], p_sugar: [0.1, 0.16, 0.08], p_sguh: [0.075, 0.09, 0.075], p_sprat: [0.13, 0.04, 0.09], p_cook: [0.2, 0.07, 0.07], p_choc: [0.09, 0.17, 0.02], p_soap: [0.1, 0.06, 0.05], p_milk: [0.075, 0.24, 0.075], p_bread: [0.24, 0.13, 0.12] }
  W.dims = dims
  const rack = (x, z, l, s, list) => {
    // s: в какую сторону по x смотрит полка
    const d = 0.42
    g.box(x - 0.02, y, z - l / 2, x + 0.02, y + 1.75, z + l / 2, METAL)
    for (let q = 0; q < 5; q++) {
      const yy = y + 0.12 + q * 0.37
      g.box(Math.min(x, x + s * d), yy - 0.03, z - l / 2, Math.max(x, x + s * d), yy, z + l / 2, METAL)
      g.box(x + s * d - 0.006, yy - 0.045, z - l / 2, x + s * d + 0.006, yy + 0.005, z + l / 2, ['plaster', 0xe8c23a, { k: 1 }])
      if (q === 4) continue
      let p = z - l / 2 + 0.06
      while (p < z + l / 2 - 0.2) {
        const n = list ? list[(q + ((p * 3) | 0)) % list.length] : T[(r() * T.length) | 0],
          [w, hh, dd] = dims[n],
          c = 2 + ((r() * 4) | 0)
        Z.dec.add('price', x + s * (d + 0.009), yy - 0.02, p + (c * w) / 2, 0.08, 0.045, s > 0 ? Math.PI / 2 : -Math.PI / 2)
        for (let i = 0; i < c && p < z + l / 2 - w; i++) {
          if (r() < 0.93) for (let a = 0; a < 2; a++) Z.dec.pack(n, x + s * (d - 0.03 - dd / 2 - a * (dd + 0.02)), yy, p + w / 2, w, Math.min(hh, 0.31), dd, (s > 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.1)
          p += w + 0.012
        }
        p += 0.03
      }
    }
  }
  for (const [x, L] of [[49.6, 0], [52.6, 1], [55.6, 2]]) {
    for (const z of [-2.2, 1.0]) rack(x, z, 3.1, 1), rack(x, z, 3.1, -1)
    W.solid(x - 0.45, -3.8, x + 0.45, 2.6, 0, 2)
    for (const z of [-3.78, 2.58]) g.box(x - 0.44, y, z - 0.02, x + 0.44, y + 1.8, z + 0.02, METAL)
  }
  rack(x1 - 0.05, 9.2, 4, -1)
  // хлеб
  rack(x1 - 0.05, 4.2, 3.4, -1, ['p_bread'])
  // витрина с молочкой
  g.box(x1 - 0.85, y, -5.4, x1, y + 0.3, 0.6, METAL)
  g.box(x1 - 0.1, y, -5.4, x1, y + 2.1, 0.6, METAL)
  g.box(x1 - 0.85, y + 2.0, -5.4, x1, y + 2.2, 0.6, RED)
  for (let q = 0; q < 4; q++) {
    const yy = y + 0.32 + q * 0.42
    g.box(x1 - 0.8 + q * 0.07, yy - 0.02, -5.35, x1 - 0.1, yy, 0.55, METAL)
    for (let z = -5.25; z < 0.4; z += 0.092) if (r() < 0.95) Z.dec.pack(z < -2.2 ? 'p_milk' : 'p_kefir', x1 - 0.66 + q * 0.07, yy, z, 0.075, 0.24, 0.075, -Math.PI / 2 + (r() - 0.5) * 0.12)
  }
  tube(W, 'shop', x1 - 0.75, y + 1.98, -2.4, 5.6, 'z', 0)
  W.solid(x1 - 0.9, -5.6, x1, 0.7, 0, 2)
  W.solid(x1 - 0.5, 2.4, x1, 11.3, 0, 2)
  // фрукты в ящиках
  for (let i = 0; i < 4; i++) {
    const z = 8.2 + i * 0.95,
      c = [0xb8322a, 0x9ab03a, 0xd9882e, 0x8a5a38][i]
    g.push(55.4, y + 0.55, z, 0, 0, 0.25)
    for (const [a, b, cc, d] of [[-0.45, -0.42, 0.45, -0.4], [-0.45, 0.4, 0.45, 0.42], [-0.45, -0.42, -0.43, 0.42], [0.43, -0.42, 0.45, 0.42]]) g.box(a, 0, b, cc, 0.2, d, ['planks', 0xc79a6a, { k: 0.8 }])
    g.box(-0.45, 0, -0.42, 0.45, 0.02, 0.42, ['planks', 0xc79a6a, { k: 0.8 }])
    for (let a = 0; a < 9; a++)
      for (let b = 0; b < 8; b++) {
        const X = -0.38 + a * 0.095 + (b % 2) * 0.04,
          Q = -0.35 + b * 0.098,
          yy = 0.1 + r() * 0.05
        g.ball(X, yy + 0.036, Q, 0.043, ['plaster', c, { k: 0.95, gloss: 0.4 }], { seg: 10, rows: 6, lump: 0.08 })
      }
    g.pop()
    g.box(54.95, y, z - 0.4, 55.85, y + 0.5, z + 0.4, ['planks', 0x8a6a48, { k: 0.8 }])
  }
  W.solid(54.9, 7.7, 55.9, 11.5, 0, 1)
  // морозильник с пломбиром
  g.box(50.2, y, 10.6, 52.4, y + 0.82, 11.5, ['plaster', 0xf2f2ee, { k: 1, gloss: 0.4 }], { skip: 'Y' })
  g.box(50.28, y + 0.55, 10.68, 52.32, y + 0.56, 11.42, ['snow'])
  for (let a = 0; a < 14; a++) for (let b = 0; b < 4; b++) if (r() < 0.8) Z.dec.pack('p_ice', 50.4 + a * 0.14, y + 0.56, 10.78 + b * 0.17, 0.1, 0.035, 0.12, r() * 0.5)
  W.solid(50.1, 10.5, 52.5, 11.6, 0, 0.9)
  // кассы
  for (const [z, on] of [[6.2, 1], [9.6, 0]]) {
    Z.place('cash1', 47.6, y, z, Math.PI / 2, 1)
    W.solid(46.95, z - 1, 48.25, z + 1, 0, 1)
  }
  for (const [z, n] of [[6.2, 1], [9.6, 2]]) {
    g.box(47.55, y + 2.1, z - 0.32, 47.65, y + 2.5, z + 0.32, RED)
    for (const s of [-1, 1]) {
      g.box(47.59, y + 2.5, z + s * 0.25 - 0.006, 47.61, y + h, z + s * 0.25 + 0.006, METAL)
      sign(Z, 0.62, 0.38, 47.6 + s * 0.055, y + 2.3, z, (s * Math.PI) / 2, '#c22a22', [['КАССА', 0.27, 104, '#fff'], [String(n), 0.68, 190, '#ffe14a']])
    }
  }
  // над рядами висят указатели отделов
  for (const [x, a, b] of [[49.6, 'Чай · кофе', 'Печенье'], [52.6, 'Крупы', 'Соки · воды'], [55.6, 'Консервы', 'Для дома']])
    for (const s of [-1, 1]) {
      sign(Z, 1.5, 0.34, x, y + 2.45, 2.7 + (s < 0 ? -0.012 : 0), s < 0 ? Math.PI : 0, '#f7f3e6', [[a + '   ' + b, 0.52, 46, '#b3231c']])
      g.box(x + s * 0.6 - 0.005, y + 2.62, 2.69, x + s * 0.6 + 0.005, y + h, 2.7, METAL)
    }
  sign(Z, 2.2, 0.36, x1 - 0.05, y + 2.6, 4.2, -Math.PI / 2, '#c22a22', [['Свежий хлеб', 0.53, 62, '#fff6da']])
  sign(Z, 2.6, 0.2, x1 - 0.86, y + 2.1, -2.4, -Math.PI / 2, '#c22a22', [['Молоко и кефир', 0.55, 34, '#fff']])
  sign(Z, 2.4, 0.42, 55.4, y + 2.3, 9.6, -Math.PI / 2, '#3f8a3a', [['Овощи · фрукты', 0.53, 60, '#fffbe6']], { two: true })
  // плакаты на стенах
  sign(Z, 1.1, 1.5, 47.4, y + 1.45, z0 + 0.04, 0, '#ffd83a', [['АКЦИЯ', 0.14, 120, '#c22a22'], ['Сгущёнка', 0.38, 78, '#2a1a12'], ['29', 0.62, 300, '#c22a22'], ['рублей', 0.87, 64, '#2a1a12']])
  sign(Z, 1.1, 1.5, 59.6, y + 1.45, z0 + 0.04, 0, '#ffd83a', [['К ЧАЮ', 0.14, 120, '#c22a22'], ['Печенье', 0.38, 84, '#2a1a12'], ['17', 0.62, 300, '#c22a22'], ['рублей', 0.87, 64, '#2a1a12']])
  sign(Z, 1.6, 1.1, 47.6, y + 1.5, z1 - 0.04, Math.PI, winter ? '#1f4f8f' : '#f0a02a', winter ? [['С НОВЫМ', 0.24, 88, '#fff'], ['ГОДОМ!', 0.5, 118, '#ffe14a'], ['подарки уже в продаже', 0.8, 38, '#dfeaff']] : [['ЛЕТО!', 0.3, 150, '#fff'], ['мороженое и квас', 0.62, 50, '#5a2410'], ['всегда холодные', 0.8, 44, '#5a2410']])
  sign(Z, 1.5, 0.4, 51.3, y + 1.9, z1 - 0.04, Math.PI, '#dff0fb', [['Мороженое', 0.54, 76, '#1f5fa8']])
  W.item('bread', 'Хлеб · 22 руб', x1 - 0.5, y + 1.0, 4.2, 0.9, { good: 1 })
  W.item('milk', 'Молоко · 39 руб', x1 - 0.8, y + 1.0, -3.6, 1, { good: 1 })
  W.item('apple', 'Яблоки · 32 руб', 55.4, y + 0.8, 8.2, 0.7, { good: 1 })
  W.item('ice', 'Пломбир · 15 руб', 51.3, y + 0.8, 11, 0.8, { good: 1 })
  W.item('soda', 'Тархун · 24 руб', 52.1, y + 1.0, 1.0, 0.8, { good: 1 })
  W.item('cash', 'Касса', 47.2, y + 1.05, 6.4, 0.9)
  W.shopDoor = W.door('shop', 44.07, y, 4.8, Math.PI / 2, 1.6, 2.2, ['metal', 0xc8ccc8, { k: 1, gloss: 0.3 }], { swing: 1.5, sound: 'door_metal' })
}
export function school(W, { winter }) {
  const Z = W.zones.school,
    O = W.zones.out,
    y = 0.2,
    h = 3.2
  // здание: два этажа с большими окнами, вход на +z
  let g = O.chunk()
  const BR = ['brick', 0xc98a5c, { k: 0.75 }],
    PL = ['concrete', 0x8b8374, { k: 0.85 }],
    F = ['plaster', 0xece6d6, { k: 1, gloss: 0.25 }]
  const X = [12, 56],
    Zf = -50
  // вход в 22..24.4, класс: окна x 27..36 настоящие
  const holes = [[21.6, 24.4, y, 2.7]]
  const cls = [[27.4, 29.6], [30.2, 32.4], [33, 35.2]].map(([a, b]) => [a, b, 1.05, 3.05])
  g.push(0, 0, 0)
  const all = []
  for (let x = 13.4; x < 55; x += 3) if (x < 20.5 || x > 37) all.push([x, x + 2.1, 1.05, 3.05])
  W.wall(g, 'x', Zf - 0.1, X[0], X[1], 0, 3.7, 0.2, [...holes, ...cls, ...all], BR, BR)
  const up = []
  for (let x = 13.4; x < 55; x += 3) up.push([x, x + 2.1, 4.7, 6.6])
  W.wall(g, 'x', Zf - 0.1, X[0], X[1], 3.7, 7.6, 0.2, up, BR, BR, { solid: false })
  for (const [a, b, c, d] of [...all, ...up, ...cls]) {
    if (!cls.some((q) => q[0] === a)) W.wins.add((a + b) / 2, c, Zf - 0.12, b - a, d - c, 0, 1, a * 3.7 + c)
    for (const q of [a, (a + b) / 2 - 0.03, b - 0.06]) g.box(q, c, Zf - 0.12, q + 0.06, d, Zf - 0.05, F)
    for (const q of [c, c + (d - c) * 0.68, d - 0.06]) g.box(a, q, Zf - 0.12, b, q + 0.06, Zf - 0.05, F)
    g.box(a - 0.05, c - 0.05, Zf - 0.1, b + 0.05, c, Zf + 0.07, ['metal', 0xb9b2a2])
  }
  g.pop()
  g.box(X[0], 0, -66, X[1], 7.6, -65.8, BR)
  g.box(X[0], 0, -66, X[0] + 0.2, 7.6, Zf - 0.1, BR)
  g.box(X[1] - 0.2, 0, -66, X[1], 7.6, Zf - 0.1, BR)
  g.box(X[0] - 0.3, 7.6, -66.3, X[1] + 0.3, 7.9, Zf + 0.3, PL, { top: ['roof', 0x4c4640, { k: 0.9 }] })
  g.box(X[0], 0, Zf, X[1], 0.45, Zf + 0.05, PL)
  g.box(20.4, 0, Zf, 25.6, y, Zf + 2.6, PL)
  g.box(20.8, 0, Zf + 2.6, 25.2, 0.1, Zf + 3, PL)
  g.box(20.2, 3.1, Zf - 0.1, 25.8, 3.35, Zf + 2.8, PL)
  for (const x of [20.6, 25.4]) g.cyl(x, y, Zf + 2.4, 0.13, 0.13, 3, ['plaster', 0xe8dfc8, { k: 1 }], { seg: 12 }), W.solid(x - 0.14, Zf + 2.26, x + 0.14, Zf + 2.54, 0, 3)
  O.dec.add('school', 23, 3.75, Zf + 0.02, 3.4, 0.7, 0)
  W.floor(20.4, Zf - 0.4, 25.6, Zf + 2.6, y)
  W.porch.push(O.lamps.add(23, 2.95, Zf + 1.4, 0xffc070, 7, { range: 9 }))
  W.solid(X[0], -66, X[0] + 0.2, Zf, 0, 8)
  // --- внутри: вестибюль/коридор и класс
  g = Z.geo
  const LOW = ['plaster', 0x6f9a86, { k: 1, gloss: 0.3 }]
  room(W, 'school', 'schoolhall', [19, -57, 26.8, -50.2], y, h, { floor: ['lino', 0x9a7a52, { k: 0.6, gloss: 0.12 }], probe: [22.8, y + 1.6, -53.6] })
  room(W, 'school', 'class', [27, -57, 36, -50.2], y, h, { floor: ['planks', 0xa05a34, { k: 0.8, gloss: 0.12 }], probe: [31.5, y + 1.7, -53.4] })
  const two = (ax, at, a, b, hh, o, l1 = LOW, l2 = LOW) => {
    W.wall(g, ax, at, a, b, y, y + 1.45, 0.14, hh.map(([p, q, u, v]) => [p, q, u, Math.min(v, y + 1.45)]), l1, l2, { solid: false })
    W.wall(g, ax, at, a, b, y + 1.45, y + h, 0.14, hh.filter((q) => q[3] > y + 1.45).map(([p, q, u, v]) => [p, q, Math.max(u, y + 1.45), v]), WH, WH, { solid: false })
    W.wall({ box() {} }, ax, at, a, b, y, y + h, 0.14, hh, WH, WH)
  }
  const door = [-55.2, -54.2, y, y + 2.1]
  two('x', Zf - 0.27, 19, 27, holes.map(([a, b, c, d]) => [a, b, c, d]), {})
  two('x', Zf - 0.27, 27, 36, cls, {})
  two('z', 26.9, -57, -50.2, [door], {})
  two('z', 18.95, -57, -50.2, [], {})
  two('x', -57.05, 19, 36, [], {})
  two('z', 36.05, -57, -50.2, [], {})
  W.door('school', 26.9, y, -55.2, -Math.PI / 2, 1, 2.08, ['oldwood', 0xe6dfcf, { k: 0.9, gloss: 0.2 }], { swing: 1.5, trim: ['oldwood', 0xe6dfcf, { k: 0.9 }], sound: 'door_wood' })
  W.schoolDoor = W.door('school', 21.62, y, Zf - 0.15, 0, 1.36, 2.45, ['oak', 0x8a5230, { k: 0.8, gloss: 0.15 }], { swing: 1.45, id: 'schooldoor', sound: 'door_wood', trim: ['oak', 0x6e4024, { k: 0.8 }] })
  g.box(23, y, Zf - 0.18, 24.38, y + 2.45, Zf - 0.12, ['oak', 0x8a5230, { k: 0.8, gloss: 0.15 }])
  W.solid(23, Zf - 0.25, 24.4, Zf, 0, 3)
  for (const [a, b] of cls) innerWindow(W, 'school', (a + b) / 2, 1.05, Zf - 0.35, b - a, 2, -1, { rad: true, tulle: false, sill: 0.3 })
  const cb = [26.9, 0, -57.2, 36.2, 4, -50],
    hb = [18.9, 0, -57.2, 26.95, 4, -50]
  for (const [x, z] of [[29.5, -55.2], [29.5, -52], [33.5, -55.2], [33.5, -52]]) tube(W, 'school', x, y + h - 0.02, z, 1.4, 'x', 7, cb)
  for (const x of [21, 24.8]) tube(W, 'school', x, y + h - 0.02, -53.6, 1.4, 'x', 7, hb)
  // доска, стол учителя, парты
  Z.dec.add('board', 35.965, y + 1.75, -53.6, 3.3, 1.2, -Math.PI / 2)
  g.box(35.9, y + 1.1, -55.3, 35.97, y + 1.14, -51.9, ['oak', 0x8a5a34])
  for (const [a, b] of [[y + 1.12, y + 1.16], [y + 2.34, y + 2.38]]) g.box(35.94, a, -55.3, 35.98, b, -51.9, ['oak', 0x8a5a34])
  g.box(33.9, y + 0.72, -52.6, 34.7, y + 0.76, -51.1, ['polish', 0x8a5230, { gloss: 0.3 }])
  g.box(34.62, y, -52.55, 34.68, y + 0.72, -51.15, ['polish', 0x8a5230])
  for (const z of [-52.57, -51.13]) g.box(33.95, y, z - 0.02, 34.65, y + 0.72, z + 0.02, ['polish', 0x8a5230])
  W.solid(33.8, -52.7, 34.8, -51, 0, 1)
  Z.place('books', 34.3, y + 0.76, -51.4, Math.PI / 2, 0.9)
  Z.place('plant2', 27.3, 1.1, -50.55, 0, 0.7)
  Z.place('plant1', 31.4, 1.05, -50.55, 1, 0.8)
  W.seats = []
  for (const x of [28.1, 29.8, 31.5])
    for (const z of [-55.95, -53.7, -51.55])
      for (const d of [-0.42, 0.42]) {
        Z.place('sdesk1', x, y, z + d, -Math.PI / 2, 0.92)
        W.seats.push([x - 0.12, z + d])
        if ((x * 3 + z + d) % 2 > 0.9) Z.dec.add('note', x + 0.2, y + 0.708, z + d, 0.17, 0.22, -Math.PI / 2 + 0.2, { rx: -Math.PI / 2 })
      }
  for (const x of [28.1, 29.8, 31.5]) for (const z of [-55.95, -53.7, -51.55]) W.solid(x - 0.3, z - 0.72, x + 0.38, z + 0.72, 0, 1)
  Z.dec.add('mapw', 31.5, y + 1.85, -56.97, 2.2, 1.4, 0)
  Z.dec.add('notice', 28.6, y + 1.7, -56.97, 0.8, 1.02, 0)
  // вестибюль: гардероб, скамейка, стенд
  for (let i = 0; i < 9; i++) {
    g.tube([[19.2 + i * 0.32, y + 1.62, -56.95], [19.2 + i * 0.32, y + 1.6, -56.85]], 0.01, METAL, { seg: 5 })
    if (winter && i % 4 !== 3) coat(g, 19.2 + i * 0.32, y + 1.58, -56.82, [0x3a4a7a, 0x8a3a3a, 0x4a6a4a, 0x2f2f38, 0x7a5a8a][i % 5])
  }
  Z.dec.add('notice', 24.6, y + 1.65, -56.97, 1.1, 1.42, 0)
  Z.place('bench3', 22.8, y, -56.4, 0, 1)
  W.solid(21.9, -56.8, 23.7, -56.1, 0, 0.5)
  Z.place('plant1', 25.9, y, -51, 0, 1.4)
  W.item('desk', 'Сесть за парту', 29.8, y + 0.8, -53.3, 0.6)
  W.item('blackboard', 'Доска', 35.8, y + 1.6, -53.6, 0.9)
}
function coat(g, x, y, z, c) {
  const m = ['cloth', c, { k: 0.95 }]
  g.cyl(x, y - 0.1, z, 0.1, 0.05, 0.1, m, { seg: 9 })
  g.cyl(x, y - 0.72, z, 0.15, 0.1, 0.62, m, { seg: 9 })
}
