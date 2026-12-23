// Тайные места двора: подвал с тремя пробками, крыша с голубятней, окно Мишки напротив
import * as THREE from 'three'
import { FL } from './town.js'
import { room, lampAt } from './flat.js'
import { Geo } from './kit.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const X = 200,
  Y = 1 // подвал стоит далеко за городом, туда попадают через дверь под лестницей
export const TOP = FL(5) + 0.53
export const CELL = { door: [X + 1.1, Y, 5, -Math.PI / 2], y: Y }
export const ROOF = { hatch: [-8, TOP, 22.7, 0], y: TOP, loft: [5.4, 28.2] }
export const HERWIN = V(-11, FL(4) + 1.54, -39.9)
const PLANK = ['oldwood', 0x8a7354, { k: 0.75 }],
  PIPE = ['metal', 0x8b8f86, { k: 0.9 }],
  WRAP = ['cloth', 0xb9ad92, { k: 0.85 }],
  IRON = ['metal', 0x4a4a46, { k: 0.9 }],
  RUST = ['rust'],
  WET = ['concrete', 0x6f6a5e, { k: 0.8 }]
export function cellar(W, { winter }) {
  const Z = W.zones.cellar,
    g = Z.geo,
    D = Z.dec,
    h = 2.35,
    x1 = X + 14,
    z1 = 10
  room(W, 'cellar', 'cellar', [X, 0, x1, z1], Y, h, { floor: ['concrete', 0x6a6254, { k: 0.75 }], ceil: ['concrete', 0x7d766a, { k: 0.8 }], probe: [X + 6, Y + 1.4, 5] })
  const BR = ['brick', 0x9a7a62, { k: 0.75 }],
    w = (ax, at, a, b, holes = [], m = BR, th = 0.2) => W.wall(g, ax, at, a, b, Y, Y + h, th, holes, m, m)
  w('x', -0.1, X, x1)
  w('x', z1 + 0.1, X, x1)
  w('z', X - 0.1, 0, z1)
  w('z', x1 + 0.1, 0, z1)
  // котельная за стенкой с проёмом
  w('z', X + 9, 0, z1, [[4.1, 5.9, Y, Y + 2.05]])
  // сарайчики из горбыля
  for (const [a, b] of [[2.6, 5.4], [5.6, 8.4]]) {
    for (const x of [a, b]) for (let k = 0; k < 11; k++) g.box(X + x - 0.02, Y + 0.05, 0.05 + k * 0.27, X + x + 0.02, Y + 2.05 + (k % 3) * 0.05, 0.27 + k * 0.27, PLANK)
    for (const x of [a, b]) W.solid(X + x - 0.06, 0, X + x + 0.06, 3, Y, Y + 2.2)
    for (let k = 0; k < 4; k++) g.box(X + a + 0.05 + k * 0.24, Y + 0.05, 3, X + a + 0.26 + k * 0.24, Y + 2.0, 3.04, PLANK)
    W.solid(X + a, 2.95, X + a + 1.0, 3.08, Y, Y + 2.1)
    // приоткрытая дверца
    g.push(X + b, Y, 3.02, 0.5)
    for (let k = 0; k < 4; k++) g.box(-0.05 - k * 0.23, 0.08, 0.02, 0.15 - k * 0.23, 1.95, 0.05, PLANK)
    for (const y of [0.4, 1.6]) g.box(-0.75, y, 0.05, 0.14, y + 0.1, 0.08, PLANK)
    g.pop()
    for (const y of [0.55, 1.1, 1.62]) g.box(X + a + 0.1, Y + y, 0.02, X + b - 0.1, Y + y + 0.035, 0.42, PLANK)
  }
  // банки с огурцами и вареньем
  let k = 0
  for (const [a, b] of [[2.75, 5.3], [5.75, 8.3]])
    for (const y of [0.585, 1.135, 1.655])
      for (let x = a; x < b; x += 0.19) {
        if ((k++ * 7) % 11 < 3) continue
        g.cyl(X + x, Y + y, 0.2, 0.075, 0.075, 0.2, ['facet', [0x6f7a3a, 0x7a2f22, 0xa8742c, 0x4a5a30][k % 4], { k: 1, gloss: 0.6 }], { seg: 10 })
        g.cyl(X + x, Y + y + 0.2, 0.2, 0.05, 0.055, 0.03, ['metal', 0xc8b87a, { gloss: 0.5 }], { seg: 10 })
      }
  Z.place('bike2', X + 4.6, Y, 1.6, 1.4, 0.95)
  g.box(X + 6.2, Y, 1.0, X + 7.2, Y + 0.5, 1.7, ['planks', 0xa88a5c, { k: 0.8 }])
  g.box(X + 7.4, Y, 1.7, X + 8.1, Y + 0.72, 2.5, ['cloth', 0x8a7a58, { k: 0.85 }])
  W.solid(X + 6.2, 0.9, X + 8.2, 1.75, Y, Y + 0.6)
  // санки, лыжи, старая стиральная машина, ковёр в рулоне
  for (const s of [0, 0.5]) g.tube([[X + 1.2, Y + 0.03, 8.4 + s], [X + 2.4, Y + 0.03, 8.4 + s], [X + 2.6, Y + 0.22, 8.4 + s]], 0.015, ['metal', 0x3f7aa8])
  for (let q = 0; q < 6; q++) g.box(X + 1.3 + q * 0.17, Y + 0.24, 8.35, X + 1.42 + q * 0.17, Y + 0.26, 8.95, ['planks', [0xc9452f, 0xd8b23c][q % 2]])
  for (const s of [0, 0.12]) g.box(X + 0.08, Y, 9.2 + s, X + 0.12, Y + 1.9, 9.27 + s, ['oak', 0xb24a3a])
  g.cyl(X + 3.6, Y, 9.3, 0.33, 0.33, 0.8, ['plaster', 0xd8d4c4, { k: 1, gloss: 0.3 }], { seg: 18 })
  g.cyl(X + 3.6, Y + 0.8, 9.3, 0.3, 0.26, 0.06, ['metal', 0xb8b4a4], { seg: 18 })
  W.solid(X + 3.2, 8.9, X + 4, 9.8, Y, Y + 0.9)
  g.push(X + 5.4, Y + 0.16, 9.5, 0, 0, 0).tube([[0, 0, 0], [2.4, 0.02, 0.05]], 0.16, ['carpet', 0x8a3a30, { k: 0.6 }], { seg: 12 }).pop()
  W.solid(X + 5.2, 9.2, X + 8, 9.9, Y, Y + 0.4)
  g.box(X + 4.2, Y, 6.6, X + 5.0, Y + 0.45, 7.2, ['planks', 0x9a8258, { k: 0.8 }])
  g.box(X + 4.4, Y + 0.45, 6.65, X + 5.1, Y + 0.85, 7.15, ['planks', 0x8a7450, { k: 0.8 }])
  W.solid(X + 4.2, 6.6, X + 5.1, 7.2, Y, Y + 0.85)
  // трубы под потолком и сырость под ними
  for (const [z, r, m] of [[3.5, 0.09, WRAP], [3.78, 0.07, PIPE], [6.3, 0.05, RUST]]) {
    g.tube([[X, Y + 2.12, z], [x1, Y + 2.12, z]], r, m, { seg: 9 })
    for (let x = X + 1; x < x1; x += 2.6) g.box(x - 0.02, Y + 2.12, z - 0.02, x + 0.02, Y + h, z + 0.02, IRON)
  }
  g.cyl(X + 6.8, Y - 0.005, 6.3, 0.8, 0.8, 0.012, ['ice', 0x2a2a26, { k: 0.95, gloss: 0.9 }], { seg: 24 })
  // тёплый великан: котёл с заслонкой и манометрами
  g.push(X + 11.6, Y, 8.3)
  g.cyl(0, 0.35, 0, 1.0, 1.0, 1.5, ['metal', 0x8f4a34, { k: 0.85 }], { seg: 24 })
  g.cyl(0, 1.85, 0, 1.0, 0.35, 0.32, ['metal', 0x8f4a34, { k: 0.85 }], { seg: 24 })
  for (const y of [0.45, 1.1, 1.72]) g.cyl(0, y, 0, 1.03, 1.03, 0.06, IRON, { seg: 24 })
  for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) g.box(a - 0.08, 0, b - 0.08, a + 0.08, 0.4, b + 0.08, IRON)
  g.box(-0.32, 0.6, -1.08, 0.32, 1.1, -0.92, IRON)
  g.box(-0.26, 0.66, -1.12, 0.26, 1.04, -1.07, ['metal', 0x2e2a28, { k: 1 }])
  for (const x of [-0.45, 0.45]) g.push(x, 1.45, -0.92, 0, Math.PI / 2).cyl(0, 0, 0, 0.1, 0.1, 0.05, ['plaster', 0xf0ead8, { k: 1 }], { seg: 14 }).pop()
  g.tube([[0, 2.1, 0], [0, 2.35, 0]], 0.18, WRAP, { seg: 12 })
  g.pop()
  W.solid(X + 10.6, 7.3, X + 12.6, 9.3, Y, Y + 2.2)
  // три трубы у дальней стены, тайник за третьей
  for (const [i, z] of [1.4, 2.4, 3.4].entries()) {
    g.tube([[x1 - 0.42, Y, z], [x1 - 0.42, Y + h, z]], 0.15, [WRAP, PIPE, WRAP][i], { seg: 14 })
    g.push(x1 - 0.42, Y + 1.0, z, 0, 0, Math.PI / 2)
    g.tube([[0, 0.17, 0], [0, 0.3, 0]], 0.025, RUST)
    const c = []
    for (let q = 0; q <= 14; q++) c.push([Math.cos((q / 14) * 6.283) * 0.12, 0.3, Math.sin((q / 14) * 6.283) * 0.12])
    g.tube(c, 0.016, ['metal', 0xb8402f, { k: 1 }], { seg: 6 })
    g.box(-0.12, 0.29, -0.01, 0.12, 0.31, 0.01, ['metal', 0xb8402f])
    g.pop()
    W.solid(x1 - 0.6, z - 0.17, x1 - 0.2, z + 0.17, Y, Y + h)
  }
  D.add('sv84', x1 - 0.005, Y + 1.45, 3.95, 0.5, 0.24, -Math.PI / 2)
  D.add('graf', X + 8.89, Y + 1.5, 8.2, 1.6, 0.45, -Math.PI / 2)
  D.add('tsoi', X + 4.6, Y + 1.5, 9.99, 2.2, 0.73, Math.PI)
  D.add('elec', X + 0.012, Y + 1.98, 7.4, 0.22, 0.22, Math.PI / 2)
  // щиток у входа
  g.box(X + 0.01, Y + 1.15, 7.12, X + 0.14, Y + 1.82, 7.68, ['metal', 0x6d7a72, { k: 0.95 }])
  g.box(X + 0.14, Y + 1.2, 7.17, X + 0.15, Y + 1.77, 7.63, ['plaster', 0x2c2a28, { k: 1 }])
  g.tube([[X + 0.06, Y + 1.82, 7.4], [X + 0.06, Y + h, 7.4]], 0.02, IRON)
  // дверь наверх
  g.box(X + 0.005, Y, 4.5, X + 0.06, Y + 2.0, 5.5, ['metal', 0x5f5346, { k: 0.9 }])
  g.box(X + 0.06, Y + 0.95, 5.3, X + 0.1, Y + 1.1, 5.36, IRON)
  // продухи под потолком: оттуда падает уличный свет
  for (const x of [3.9, 7]) {
    g.box(X + x - 0.35, Y + 1.95, z1 - 0.02, X + x + 0.35, Y + 2.25, z1 + 0.01, ['plaster', winter ? 0x9fb4e0 : 0xffe9b0, { k: 1 }])
    for (let q = 0; q < 5; q++) g.box(X + x - 0.3 + q * 0.15 - 0.008, Y + 1.95, z1 - 0.04, X + x - 0.3 + q * 0.15 + 0.008, Y + 2.25, z1 - 0.02, IRON)
  }
  const box = [X - 0.2, Y - 0.3, -0.2, x1 + 0.2, Y + h + 0.1, z1 + 0.2],
    left = [...box.slice(0, 3), X + 9, Y + h + 0.1, z1 + 0.2],
    right = [X + 9, Y - 0.3, -0.2, x1 + 0.2, Y + h + 0.1, z1 + 0.2]
  for (const x of [3.9, 7]) Z.lamps.add(X + x, Y + 1.95, z1 - 0.4, 0xffd890, 0.7, { range: 5, box: left })
  // у котла тлеет заслонка
  Z.lamps.add(X + 11.6, Y + 0.85, 6.9, 0xff5a1e, 0.8, { range: 4.5, box: right })
  W.cellarLamps = [lampAt(W, 'cellar', X + 2, Y + h, 5, left, { kind: 1, power: 2.6 }), lampAt(W, 'cellar', X + 6.6, Y + h, 5, left, { kind: 1, power: 2.6 }), lampAt(W, 'cellar', X + 11.6, Y + h, 4.4, right, { kind: 1, power: 3 })]
  // --- предметы
  const spots = [[X + 4.0, Y + 1.14, 0.36], [X + 13.1, Y + 0.1, 8.7], [X + 6.7, Y + 0.5, 1.35]]
  W.plugs = spots.map(([x, y, z], i) => {
    const q = new Geo()
    q.cyl(0, 0, 0, 0.03, 0.033, 0.05, ['plaster', 0xf2ede0, { k: 1, gloss: 0.6 }], { seg: 12 })
    q.cyl(0, 0.05, 0, 0.022, 0.018, 0.03, ['metal', 0xd8a83c, { k: 1, gloss: 0.7 }], { seg: 12 })
    const m = new THREE.Group()
    m.add(q.mesh(Z.mat))
    m.position.set(x, y, z)
    m.scale.setScalar(1.5)
    Z.group.add(m)
    const it = W.item('plug', 'Пробка', x, y + 0.04, z, 0.45, { k: i, on: false })
    Z.lamps.add(x, y + 0.25, z + 0.1, 0xffe0a0, 0.16, { range: 1.6 })
    return { m, it }
  })
  g.box(X + 12.85, Y, 8.45, X + 13.35, Y + 0.1, 8.95, ['planks', 0x9a8258, { k: 0.8 }])
  W.item('panel', 'Электрощиток', X + 0.15, Y + 1.45, 7.4, 0.5)
  W.item('pipe', 'Третья труба', x1 - 0.45, Y + 0.95, 3.55, 0.6)
  W.item('kittens', 'Муська и котята', X + 13.2, Y + 0.25, 6.6, 0.5, { on: false })
  g.box(X + 12.9, Y, 6.3, X + 13.6, Y + 0.12, 6.95, ['cloth', 0x9a6a4a, { k: 0.8 }])
  // дверь в подъезде
  W.cellar = W.item('cellar', 'Дверь в подвал', -8.75, 0.95, 22.3, 0.6)
}
// котята — та же рыжая кошка, только маленькая
export async function kittens(W, packs) {
  const Z = W.zones.cellar,
    G = (W.kittens = new THREE.Group())
  for (const [x, z, r, s] of [[13.2, 6.6, -1.9, 1], [12.98, 6.42, 0.4, 0.42], [13.1, 6.86, -2.6, 0.4], [13.42, 6.45, 1.9, 0.44], [13.4, 6.84, -0.6, 0.38]]) {
    const c = await Z.solo(packs, 'cat1')
    c.traverse((o) => o.material && o.material.color.setRGB(9, s < 1 ? 4.6 : 3.6, 1.1))
    c.position.set(X + x, Y + 0.12, z)
    c.rotation.y = r
    c.scale.setScalar(s)
    G.add(c)
  }
  G.visible = false
  Z.group.add(G)
}
export function roof(W, { winter }) {
  const Z = W.zones.out
  let g = Z.chunk()
  const y = TOP,
    BLUE = ['planks', 0x5f8fa0, { k: 0.8 }],
    GREEN = ['planks', 0x6f8f62, { k: 0.8 }]
  W.floor(-32.3, 19.7, 32.3, 32.3, y)
  for (const [a, b, c, d] of [[-33, 19, 33, 19.95], [-33, 32.05, 33, 33], [-33, 19, -32.05, 33], [32.05, 19, 33, 33]]) W.solid(a, b, c, d, y - 0.2, y + 3)
  for (let x = -27; x < 32; x += 9) W.solid(x - 0.95, 25.35, x + 0.95, 26.65, y - 0.1, y + 1.4)
  // ограждение по краю
  for (const z of [19.8, 32.2]) {
    for (const h of [0.32, 0.62]) g.tube([[-32.2, y + h, z], [32.2, y + h, z]], 0.018, IRON, { seg: 4 })
    for (let x = -32.2; x <= 32.3; x += 1.84) g.box(x - 0.014, y, z - 0.014, x + 0.014, y + 0.64, z + 0.014, IRON, { skip: 'yY' })
  }
  // люк
  g.box(-8.55, y, 23.5, -7.45, y + 0.34, 24.5, ['metal', 0x6f7a72, { k: 0.9 }])
  g.box(-8.45, y + 0.34, 23.6, -7.55, y + 0.345, 24.4, ['plaster', 0x181614, { k: 1, snow: 0 }])
  g.push(-8, y + 0.34, 24.5, 0, -0.35).box(-0.55, 0, -0.03, 0.55, 1.0, 0.02, ['metal', 0x6f7a72, { k: 0.9 }]).pop()
  W.solid(-8.6, 23.45, -7.4, 24.6, y - 0.1, y + 0.9)
  W.hatch2 = W.item('hatch2', 'Спуститься', -8, y + 0.45, 24, 0.75)
  // голубятня: домик на ножках с сеткой
  const [lx, lz] = ROOF.loft
  g.push(lx, y, lz)
  for (const [a, b] of [[-1.5, -0.9], [1.5, -0.9], [-1.5, 0.9], [1.5, 0.9], [0, -0.9]]) g.box(a - 0.05, 0, b - 0.05, a + 0.05, 2.25, b + 0.05, PLANK)
  g.box(-1.6, 0.42, -1, 1.6, 0.5, 1, PLANK)
  for (let i = 0; i < 13; i++) {
    const m = i % 3 ? BLUE : GREEN
    g.box(-1.55 + i * 0.24, 0.5, 0.92, -1.33 + i * 0.24, 2.1, 0.96, m)
    if (i < 6) g.box(-1.55 + i * 0.24, 0.5, -0.98, -1.33 + i * 0.24, 1.0 + (i % 2) * 0.02, -0.94, m)
  }
  for (const x of [-1.55, 1.51]) for (let i = 0; i < 8; i++) g.box(x, 0.5, -0.95 + i * 0.24, x + 0.04, 2.1, -0.73 + i * 0.24, i % 3 ? BLUE : GREEN)
  for (const x of [-1.4, -1.1, -0.8, -0.5, -0.2]) g.box(x - 0.006, 1.0, -0.96, x + 0.006, 2.1, -0.95, IRON)
  for (let q = 1.1; q < 2.1; q += 0.16) g.box(-1.5, q, -0.965, 0, q + 0.012, -0.955, IRON)
  // полки с гнёздами внутри
  for (const q of [0.95, 1.45]) g.box(-1.5, q, 0.45, 1.5, q + 0.03, 0.92, PLANK)
  for (let i = 0; i < 7; i++) g.box(-1.5 + i * 0.5 - 0.015, 0.98, 0.5, -1.5 + i * 0.5 + 0.015, 1.9, 0.92, PLANK)
  g.box(-0.2, 0.98, 0.2, 0.3, 1.14, 0.5, ['metal', 0x7a8a5a, { k: 1 }])
  g.push(0, 2.2, 0, 0, 0.16).box(-1.85, 0, -1.25, 1.85, 0.05, 1.25, ['roof', 0x6a4a3a, { k: 0.8 }]).pop()
  for (let i = 0; i < 4; i++) g.box(1.62, 0.12 + i * 0.13, -0.5, 1.85, 0.16 + i * 0.13, 0.3, PLANK)
  g.pop()
  W.solid(lx - 1.65, lz - 1.02, lx + 1.65, lz + 1.02, y - 0.1, y + 2.3)
  Z.dec.add('sv84', lx + 0.75, y + 0.78, lz - 0.985, 0.5, 0.24, Math.PI)
  W.item('loft', 'Голубятня', lx, y + 1.1, lz - 0.9, 0.9)
  // место, где явно кто-то сидел: ящики, раскладушка, гирлянда из лампочек
  g.box(1.2, y, 22.6, 1.8, y + 0.42, 23.2, ['planks', 0xb08a5a, { k: 0.8 }])
  g.box(2.3, y, 22.2, 2.9, y + 0.42, 22.8, ['planks', 0x9a7a50, { k: 0.8 }])
  W.solid(1.2, 22.6, 1.8, 23.2, y - 0.1, y + 0.45)
  W.solid(2.3, 22.2, 2.9, 22.8, y - 0.1, y + 0.45)
  W.item('bench', 'Посидеть', 1.5, y + 0.45, 22.9, 0.5, { seat: [1.5, y, 22.75, 0, 0.42] })
  for (const [a, b] of [[-13, -9.6], [10.5, 15.5]]) for (let i = 0; i <= 5; i++) g.box(a + ((b - a) * i) / 5 - 0.02, y, 30.6, a + ((b - a) * i) / 5 + 0.02, y + 0.9, 30.64, IRON)
  // телевизионные «рога» и тарелка
  for (const x of [-20, -3.5, 13.5, 24]) {
    g.tube([[x, y, 28], [x, y + 2.8, 28]], 0.022, IRON, { seg: 5 })
    for (let q = 0; q < 6; q++) g.tube([[x - 0.55 + q * 0.05, y + 2 + q * 0.14, 28], [x + 0.55 - q * 0.05, y + 2 + q * 0.14, 28]], 0.01, IRON, { seg: 3 })
  }
  const pts = []
  for (let i = 0; i <= 18; i++) pts.push([-5 + i * 0.6, y + 2.05 - Math.sin((i / 18) * Math.PI) * 0.35, 24.4])
  for (const x of [-5, 5.8]) g.tube([[x, y, 24.4], [x, y + 2.1, 24.4]], 0.03, PLANK, { seg: 5 })
  g.tube(pts, 0.006, IRON, { seg: 3 })
  W.roofBulbs = []
  for (let i = 1; i < 18; i += 1) {
    const c = [0xffc060, 0xff7040, 0xffe08a, 0x80c0ff][i % 4],
      m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }))
    m.position.set(pts[i][0], pts[i][1] - 0.05, 24.4)
    m.visible = false
    Z.group.add(m)
    W.roofBulbs.push(m)
  }
  W.roofLamps = [-2.5, 0.5, 3.5].map((x) => Z.lamps.add(x, y + 1.9, 24.3, 0xffb060, 3.2, { range: 7 }))
  for (const l of W.roofLamps) l.on = 0
  W.roofLight = (on) => {
    for (const l of W.roofLamps) l.on = on ? 1 : 0
    for (const m of W.roofBulbs) m.visible = !!on
  }
  // решётка в подъезде: за ней лестница к люку
  const s = W.zones.stairs.geo
  for (let i = 0; i <= 9; i++) s.box(-7.84 + i * 0.148 - 0.011, FL(1) + 1.4, 22.2, -7.84 + i * 0.148 + 0.011, FL(1) + 3.6, 22.222, ['metal', 0x4a5f52, { k: 1 }], { skip: 'yY' })
  for (const q of [1.5, 2.45, 3.5]) s.box(-7.88, FL(1) + q, 22.195, -6.5, FL(1) + q + 0.04, 22.23, ['metal', 0x4a5f52, { k: 1 }])
  s.box(-7.3, FL(1) + 2.36, 22.14, -7.12, FL(1) + 2.6, 22.2, ['metal', 0xb08a4a, { k: 1, gloss: 0.5 }])
  W.hatch = W.item('hatch', 'Лестница на крышу', -7.2, FL(1) + 2.45, 22.15, 0.6)
  // окно Мишки напротив: три вспышки
  const m = (W.signal = new THREE.Group()),
    mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe0a0).multiplyScalar(9), fog: false }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.35), mat)
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float r=length(q);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.78,.42)*exp(-r*r*7.)*(1.-r)*1.6,1.);}' }),
  )
  halo.position.z = 0.4
  halo.renderOrder = 20
  m.add(q, halo)
  m.position.copy(HERWIN)
  m.visible = false
  Z.group.add(m)
}
// рейсовый ПАЗик: ждёт у остановки ровно до пяти
export function bus(W, { winter }) {
  const Z = W.zones.out,
    G = (W.bus = new THREE.Group()),
    g = new Geo(),
    WHT = ['metal', 0xe9e4d4, { k: 1, gloss: 0.3 }],
    BL = ['metal', 0x2f6fa8, { k: 1, gloss: 0.3 }],
    GL = ['plaster', 0x1c2428, { k: 1, gloss: 0.95, snow: 0 }],
    YL = ['plaster', 0xffd890, { k: 1, snow: 0 }]
  // вдоль z, нос в сторону −z
  g.box(-1.2, 0.45, -3.6, 1.2, 1.15, 3.5, BL)
  g.box(-1.2, 1.15, -3.6, 1.2, 2.55, 3.5, WHT)
  g.box(-1.12, 2.55, -3.45, 1.12, 2.72, 3.35, WHT)
  g.box(-1.215, 1.12, -3.615, 1.215, 1.2, 3.515, WHT)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -2.4 + i * 1.02
      if (s < 0 && (i === 0 || i === 5)) continue
      g.box(s > 0 ? 1.2 : -1.215, 1.42, z - 0.42, s > 0 ? 1.215 : -1.2, 2.25, z + 0.42, GL)
    }
    for (const z of [-2.3, 1.9]) g.push(s * 1.05, 0.42, z, 0, 0, Math.PI / 2).cyl(0, -0.14, 0, 0.42, 0.42, 0.28, ['leather', 0x22201e, { k: 1, snow: 0.2 }], { seg: 18 }).cyl(0, s > 0 ? -0.16 : 0.13, 0, 0.2, 0.2, 0.03, ['metal', 0xc8c4b8], { seg: 14 }).pop()
    g.box(s * 0.85 - 0.14, 0.75, -3.66, s * 0.85 + 0.14, 1.0, -3.6, YL)
    g.box(s * 1.0 - 0.1, 0.75, 3.5, s * 1.0 + 0.1, 1.0, 3.54, ['plaster', 0xc0281e, { k: 1, snow: 0 }])
  }
  // двери справа по ходу
  for (const z of [-2.75, 2.35]) for (const q of [0, 0.38]) g.box(-1.235, 0.5, z + q - 0.18, -1.2, 2.35, z + q + 0.18, WHT), g.box(-1.245, 1.1, z + q - 0.13, -1.235, 2.2, z + q + 0.13, GL)
  g.box(-1.0, 1.4, -3.62, 1.0, 2.35, -3.6, GL)
  g.box(-0.95, 1.45, 3.5, 0.95, 2.3, 3.52, YL)
  g.box(-1.25, 0.4, -3.75, 1.25, 0.62, -3.6, WHT)
  g.box(-1.25, 0.4, 3.5, 1.25, 0.6, 3.65, WHT)
  G.add(g.mesh(Z.mat))
  G.position.set(37.75, winter ? 0.03 : 0, 24)
  G.visible = false
  Z.group.add(G)
  W.busBox = W.solid(36.5, 20.4, 39, 27.6, 0, 2.7)
  W.busBox.on = false
  W.busLamp = Z.lamps.add(37.75, 1.6, 27, 0xffc878, 5, { range: 7 })
  W.busLamp.on = 0
}
