// Большая площадка, мелочи двора и город вокруг: всё, что не должно быть пустым
import * as THREE from 'three'
import { Geo } from './kit.js'
import { gh } from './veg.js'
import { FL } from './town.js'
import { mulberry } from './mat.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const IRON = ['metal', 0x4a4a46, { k: 0.9 }],
  M = (c) => ['metal', c, { k: 1, gloss: 0.15 }],
  P = (c, k = 0.9) => ['planks', c, { k }],
  RED = 0xc8432e,
  YEL = 0xe0ac2e,
  BLU = 0x3a78b4,
  GRN = 0x4f8f4a,
  WHT = 0xeee6d4
const ring = (r, y, n = 24, x = 0, z = 0) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y, z + Math.sin((i / n) * 6.2832) * r])
export const SPIN = [-9, -12.2],
  KVAS = [22.6, 9.7]
export function playground(W, { winter }) {
  const Z = W.zones.out,
    mover = (fn, x, y, z) => {
      const q = new Geo()
      fn(q)
      const m = q.mesh(Z.mat)
      m.matrixAutoUpdate = true
      m.position.set(x, y, z)
      m.rotation.order = 'YXZ'
      Z.group.add(m)
      return m
    }
  let g = Z.chunk()
  // карусель, которую раскручивают руками
  {
    const [x, z] = SPIN
    g.cyl(x, 0, z, 0.3, 0.3, 0.12, ['concrete', 0x9a9384, { k: 0.8 }], { seg: 14 })
    const m = mover((q) => {
      q.cyl(0, 0.2, 0, 1.35, 1.35, 0.05, P(0x9a7a4c), { seg: 24 })
      q.tube([[0, 0.1, 0], [0, 1.0, 0]], 0.06, M(BLU), { seg: 8 })
      q.cyl(0, 0.98, 0, 0.3, 0.3, 0.04, M(YEL), { seg: 16 })
      q.tube(ring(1.42, 0.78, 28), 0.022, M(YEL))
      q.tube(ring(1.35, 0.23, 28), 0.03, M(BLU))
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.2832,
          c = Math.cos(a),
          s = Math.sin(a)
        q.tube([[c * 0.06, 0.7, s * 0.06], [c * 1.42, 0.78, s * 1.42]], 0.016, M(BLU), { seg: 5 })
        q.tube([[c * 1.35, 0.2, s * 1.35], [c * 1.42, 0.78, s * 1.42]], 0.016, M(BLU), { seg: 5 })
        q.push(Math.cos(a + 0.52) * 1.0, 0.43, Math.sin(a + 0.52) * 1.0, -a - 0.52)
        q.box(-0.16, 0, -0.3, 0.16, 0.035, 0.3, P([RED, YEL, GRN][i % 3]))
        q.box(-0.02, -0.2, -0.02, 0.02, 0, 0.02, IRON)
        q.pop()
      }
    }, x, 0, z)
    W.spin = { m, a: 0, w: 0.25, x, z }
    W.spinBox = W.solid(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 0, 0.9)
    W.item('carousel', 'Прокатиться на карусели', x, 0.8, z, 1.1, { toy: 'spin' })
  }
  // ракета-лазалка
  {
    const x = -18,
      z = 1.2,
      y = gh(x, z),
      R = [[1.15, 0], [1.2, 0.9], [1.15, 1.8], [0.95, 2.7], [0.62, 3.6], [0.05, 4.7]]
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832
      g.tube(R.map(([r, h]) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]), 0.024, M(i % 2 ? RED : WHT), { seg: 6 })
    }
    for (const [h, r, c] of [[0.45, 1.18, BLU], [0.9, 1.2, YEL], [1.35, 1.18, BLU], [1.8, 1.15, YEL], [2.25, 1.06, BLU], [2.7, 0.95, YEL], [3.15, 0.8, BLU], [3.6, 0.62, YEL]]) g.tube(ring(r, y + h, 24, x, z), 0.018, M(c), { seg: 5 })
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.2832 + 0.4,
        c = Math.cos(a),
        s = Math.sin(a)
      g.quad(V(x + c * 1.15, y, z + s * 1.15), V(x + c * 1.9, y, z + s * 1.9), V(x + c * 1.75, y + 0.35, z + s * 1.75), V(x + c * 1.18, y + 1.4, z + s * 1.18), M(RED))
      g.quad(V(x + c * 1.9, y, z + s * 1.9), V(x + c * 1.15, y, z + s * 1.15), V(x + c * 1.18, y + 1.4, z + s * 1.18), V(x + c * 1.75, y + 0.35, z + s * 1.75), M(RED))
    }
    g.cyl(x, y + 1.78, z, 1.05, 1.05, 0.05, P(0x9a7a4c), { seg: 18 })
    g.cyl(x, y + 4.68, z, 0.05, 0.01, 0.6, M(YEL), { seg: 8 })
    W.solid(x - 0.9, z - 0.9, x + 0.9, z + 0.9, 0, 4)
    W.item('rocket', 'Залезть в ракету', x + 0.9, y + 1.1, z, 0.9, { toy: 'climb', top: [x, y + 1.83, z] })
  }
  // пружинные лошадка и машинка
  W.springs = [[-1.4, -9.7, RED, 0.4], [0.6, -10.4, BLU, -0.5]].map(([x, z, c, a], k) => {
    const co = []
    for (let i = 0; i <= 30; i++) co.push([x + Math.cos(i * 0.9) * 0.1, 0.02 + i * 0.0125, z + Math.sin(i * 0.9) * 0.1])
    g.tube(co, 0.018, IRON, { seg: 5 })
    const m = mover((q) => {
      q.box(-0.11, 0, -0.38, 0.11, 0.06, 0.38, P(0x9a7a4c))
      for (const s of [-1, 1]) {
        q.box(s * 0.12 - 0.02, -0.02, -0.42, s * 0.12 + 0.02, 0.34, 0.4, M(c))
        q.cyl(s * 0.12, 0.1, -0.5, 0.0001, 0.0001, 0.0001, M(c))
      }
      q.box(-0.13, 0.3, -0.62, 0.13, 0.62, -0.4, M(k ? YEL : c))
      if (!k) q.box(-0.1, 0.55, -0.82, 0.1, 0.72, -0.5, M(c)), q.box(-0.015, 0.6, -0.5, 0.015, 0.82, -0.3, M(WHT))
      q.tube([[-0.27, 0.55, -0.36], [0.27, 0.55, -0.36]], 0.018, M(YEL))
      q.box(-0.15, 0.32, -0.12, 0.15, 0.36, 0.26, P(YEL))
    }, x, 0.4, z)
    m.rotation.y = a
    W.solid(x - 0.3, z - 0.4, x + 0.3, z + 0.4, 0, 0.6)
    const s = { m, a: 0, w: 0, x, z, ry: a }
    W.item('spring', k ? 'Покачаться на машинке' : 'Покачаться на лошадке', x, 0.8, z, 0.6, { toy: 'spring', s })
    return s
  })
  // доска-качалка: на ней двое
  {
    const x = 4.9,
      z = -11
    for (const s of [-1, 1]) g.tube([[x - 0.25, 0, z + s * 0.25], [x, 0.55, z + s * 0.25], [x + 0.25, 0, z + s * 0.25]], 0.03, M(BLU))
    g.tube([[x, 0.55, z - 0.27], [x, 0.55, z + 0.27]], 0.03, M(YEL))
    W.saw = {
      x,
      z,
      m: mover((q) => {
        q.box(-1.7, 0, -0.13, 1.7, 0.05, 0.13, P(RED))
        for (const s of [-1, 1]) q.tube([[s * 1.15, 0.05, -0.18], [s * 1.15, 0.34, -0.18], [s * 1.15, 0.34, 0.18], [s * 1.15, 0.05, 0.18]], 0.018, M(YEL))
      }, x, 0.57, z),
    }
    W.solid(x - 1.6, z - 0.2, x + 1.6, z + 0.2, 0, 0.8)
  }
  // бревенчатый домик
  {
    g.push(-14.3, gh(-14.3, -6.6), -6.8, 0.25)
    const L = ['oldwood', 0xa8804c, { k: 0.8 }]
    for (let i = 0; i < 7; i++) {
      const y = 0.09 + i * 0.17
      for (const s of [-1, 1]) g.push(-1.05, y, s * 0.75, 0, 0, -Math.PI / 2).cyl(0, 0, 0, 0.085, 0.085, i > 0 && i < 6 && s > 0 ? 0.55 : 2.1, L, { seg: 8 }).pop()
      if (i > 0 && i < 6) g.push(0.5, y, 0.75, 0, 0, -Math.PI / 2).cyl(0, 0, 0, 0.085, 0.085, 0.55, L, { seg: 8 }).pop()
      for (const s of [-1, 1]) if (s < 0 || i < 3 || i > 5) g.push(s * 0.9, y + 0.085, -0.9, 0, Math.PI / 2).cyl(0, 0, 0, 0.085, 0.085, 1.8, L, { seg: 8 }).pop()
    }
    for (const s of [-1, 1]) g.push(0, 1.72, 0, 0, s * 0.72).box(-1.25, -0.02, s > 0 ? 0 : -1.25, 1.25, 0.03, s > 0 ? 1.25 : 0, P(s > 0 ? RED : 0xb23a28)).pop()
    g.box(-0.45, 0.38, -0.6, 0.45, 0.42, -0.3, P(YEL))
    g.pop()
    W.solid(-15.4, -7.8, -13.2, -7.3, 0, 2)
    W.item('bench', 'Спрятаться в домике', -14.4, 0.8, -6.6, 0.7, { seat: [-14.42, gh(-14.4, -7.1), -7.0, Math.PI + 0.25, 0.4] })
  }
  // стол для пинг-понга, турники-«лесенки», баскетбольный щит
  g.box(23.1, 0.7, 3.4, 25.8, 0.78, 4.9, ['concrete', 0x7f9a8a, { k: 0.9 }])
  for (const x of [23.6, 25.3]) g.box(x - 0.1, 0, 3.7, x + 0.1, 0.7, 4.6, ['concrete', 0x9a9384, { k: 0.8 }])
  g.box(24.42, 0.78, 3.4, 24.48, 0.93, 4.9, IRON)
  W.solid(23.1, 3.4, 25.8, 4.9, 0, 0.8)
  for (let i = 0; i <= 6; i++) g.tube([[-22.5 + i * 0.36, gh(-22, 4.6) + 2.05, 4.3], [-22.5 + i * 0.36, gh(-22, 4.6) + 2.05, 5.0]], 0.018, M(YEL), { seg: 5 })
  for (const z of [4.3, 5.0]) g.tube([[-22.5, 0, z], [-22.5, gh(-22, 4.6) + 2.05, z], [-20.34, gh(-22, 4.6) + 2.05, z], [-20.34, 0, z]], 0.028, M(GRN), { seg: 6 })
  g.tube([[30.6, 0, -21.25], [30.6, 3.1, -21.25], [29.9, 3.3, -21.25]], 0.05, IRON)
  g.box(29.82, 2.75, -22.15, 29.88, 3.8, -20.35, P(WHT))
  g.box(29.805, 2.95, -21.55, 29.82, 3.35, -20.95, P(RED))
  g.tube(ring(0.23, 3.05, 16, 29.56, -21.25), 0.012, M(RED))
}
// карусель, пружины и доска живут сами, а с героем веселее
export function rides(W, dt, t, sound) {
  const s = W.spin
  if (!s) return
  s.a += s.w * dt
  s.w += ((W.spinKids ? 0.75 : 0.12) - s.w) * Math.min(1, dt * (s.w > 1 ? 0.12 : 0.4))
  s.m.rotation.y = -s.a
  if (((s.a / 2.1) | 0) !== s.tick) (s.tick = (s.a / 2.1) | 0), s.w > 0.4 && sound('swing', V(s.x, 0.8, s.z), 0.13, 0.75)
  for (const q of W.springs) {
    q.w += (-q.a * 42 - q.w * 1.1) * dt
    q.a += q.w * dt
    q.m.rotation.x = q.a
  }
  if (W.saw) W.saw.m.rotation.z = W.saw.a = Math.sin(t * 1.9) * (W.sawKids ? 0.2 : 0) + (W.sawKids ? 0 : 0.22)
}
export function extras(W, { winter }) {
  const Z = W.zones.out,
    D = Z.dec,
    r = mulberry(77)
  let g = Z.chunk()
  // бочка с квасом
  if (!winter) {
    const [x, z] = KVAS
    g.push(x, 0.95, z, 0, 0, Math.PI / 2)
    g.cyl(0, -1.15, 0, 0.62, 0.62, 2.3, ['metal', 0xe8b423, { k: 1, gloss: 0.25 }], { seg: 24 })
    for (const y of [-1.16, 1.12]) g.cyl(0, y, 0, 0.64, 0.64, 0.05, M(0xc9922a), { seg: 24 })
    g.pop()
    for (const q of [-0.55, 0.55]) g.push(x + q, 0.27, z, 0, Math.PI / 2).cyl(0, -0.62, 0, 0.27, 0.27, 0.16, ['leather', 0x2a2624, { k: 1 }], { seg: 16 }).cyl(0, 0.46, 0, 0.27, 0.27, 0.16, ['leather', 0x2a2624, { k: 1 }], { seg: 16 }).pop()
    g.box(x - 1.15, 0.32, z - 0.45, x + 1.15, 0.4, z + 0.45, IRON)
    g.tube([[x + 1.15, 0.36, z], [x + 2.0, 0.2, z]], 0.04, IRON)
    g.box(x - 0.35, 0.72, z + 0.66, x + 0.35, 0.76, z + 0.95, M(0xb8b4a8))
    g.tube([[x, 0.98, z + 0.6], [x, 0.98, z + 0.74], [x, 0.9, z + 0.76]], 0.02, M(0xd8d4c8))
    for (let i = 0; i < 4; i++) g.cyl(x - 0.24 + i * 0.13, 0.76, z + 0.82, 0.035, 0.04, 0.11, ['facet', 0xc8d0c8, { k: 0.6, gloss: 0.9 }], { seg: 10 })
    sign(W, 'КВАС', x, 1.0, z + 0.631, 1.15, 0.42, 0, '#b3261e', null)
    // зонтик и продавщица сидит под ним
    g.tube([[x - 1.6, 0, z + 0.9], [x - 1.6, 2.35, z + 0.9]], 0.022, M(0xd8d4c8))
    g.cyl(x - 1.6, 2.05, z + 0.9, 1.15, 0.04, 0.42, ['cloth', 0xd8582e, { k: 1 }], { seg: 10, caps: false })
    g.cyl(x - 1.6, 2.045, z + 0.9, 1.14, 0.03, 0.41, ['cloth', 0xf0d890, { k: 1 }], { seg: 10, caps: false })
    g.box(x - 1.85, 0, z + 0.55, x - 1.35, 0.44, z + 1.0, P(0xa88a5c))
    W.solid(x - 1.2, z - 0.65, x + 1.2, z + 0.65, 0, 1.7)
    W.item('kvas', 'Бочка с квасом', x, 1.0, z + 0.8, 0.7)
  }
  // лебеди из шин, клумбы и мальвы у подъездов
  const flower = (x, z, c, h) => {
    const y = gh(x, z)
    g.box(x - 0.006, y, z - 0.006, x + 0.006, y + h, z + 0.006, ['grass', 0x5a7a2c, { k: 0.8 }], { skip: 'yY' })
    g.push(x, y + h, z, r() * 3, 0.5 + r() * 0.4)
    g.cyl(0, 0, 0, 0.045, 0.02, 0.012, ['cloth', c, { k: 1 }], { seg: 6 })
    g.cyl(0, 0.012, 0, 0.014, 0.014, 0.008, ['cloth', 0xf0b820, { k: 1 }], { seg: 5 })
    g.pop()
  }
  if (!winter) {
    const C = [0xe84a3a, 0xf2f0ea, 0xe8a0c0, 0xf0c030, 0xb060c0, 0xf08030]
    for (const [a, b] of [[-31, -28.8], [-19.2, -12.8], [-3.2, 3.2], [12.8, 19.2], [28.8, 31]]) for (let x = a; x < b; x += 0.17 + r() * 0.24) flower(x, 17.65 + r() * 0.55, C[(r() * 6) | 0], 0.18 + r() * 0.5)
    for (let i = 0; i < 260; i++) {
      const x = -42 + r() * 76,
        z = -12 + r() * 22
      if (W.map.at('a', 0, x, z) + W.map.at('a', 1, x, z) + W.map.at('a', 2, x, z) < 0.1) flower(x, z, r() < 0.6 ? 0xf6c81e : 0xf4f0e6, 0.09 + r() * 0.08)
    }
    // мальвы и подсолнухи
    for (let x = -31; x < 31; x += 0.9 + r() * 1.4) {
      if ([-24, -8, 8, 24].some((c) => Math.abs(x - c) < 2.6)) continue
      const z = 19.1 + r() * 0.4,
        h = 1.1 + r() * 0.7,
        sun = r() < 0.3
      g.tube([[x, 0, z], [x + 0.04, h, z - 0.05]], 0.012, ['grass', 0x55752c, { k: 0.8 }], { seg: 4 })
      if (sun) g.push(x + 0.04, h, z - 0.08, Math.PI, 1.2).cyl(0, 0, 0, 0.13, 0.13, 0.015, ['cloth', 0xf2b71c, { k: 1 }], { seg: 12 }).cyl(0, 0.015, 0, 0.07, 0.07, 0.012, ['dirt', 0x3a2618, { k: 0.9 }], { seg: 10 }).pop()
      else for (let i = 0; i < 6; i++) g.push(x + 0.03 + (r() - 0.5) * 0.09, h * (0.45 + i * 0.1), z - 0.05, r() * 6, 1).cyl(0, 0, 0, 0.055, 0.02, 0.03, ['cloth', [0xd84a78, 0xf0a0b8, 0xb02848][(x * 7) & 1], { k: 1 }], { seg: 7 }).pop()
    }
  }
  for (const [x, z, a] of [[-29.6, 18.3, 0.4], [-13.7, 18.2, -0.3], [2.3, 18.2, 0.3], [18.2, 18.25, 0.2]]) {
    g.push(x, 0, z, a)
    const W1 = ['leather', WHT, { k: 1 }],
      t = []
    for (let k = 0; k <= 10; k++) t.push([Math.cos((k / 10) * Math.PI) * 0.3, 0.05 + Math.sin((k / 10) * Math.PI) * 0.34, 0])
    g.tube(t, 0.09, W1, { seg: 8 })
    g.tube([[0.3, 0.1, 0], [0.42, 0.45, 0], [0.34, 0.75, 0], [0.44, 0.88, 0], [0.56, 0.82, 0]], [0.06, 0.05, 0.045, 0.05, 0.03], W1, { seg: 7 })
    g.tube([[0.56, 0.82, 0], [0.68, 0.78, 0]], [0.028, 0.008], ['cloth', 0xd8432e, { k: 1 }], { seg: 6 })
    g.pop()
  }
  // верёвки с бельём
  const post = (x, z) => (g.tube([[x, 0, z], [x, 2.05, z]], 0.04, ['rust']), g.tube([[x, 2, z - 0.55], [x, 2, z + 0.55]], 0.025, ['rust']), W.solid(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 0, 2))
  for (const [x0, x1, z] of [[17.6, 23.4, -10.8], [-35.5, -30, -20.4]]) {
    post(x0, z)
    post(x1, z)
    for (const q of [-0.45, 0, 0.45]) {
      g.tube([[x0, 2, z + q], [(x0 + x1) / 2, 1.94, z + q], [x1, 2, z + q]], 0.005, IRON, { seg: 3 })
      let x = x0 + 0.3
      while (x < x1 - 0.7) {
        const w = 0.5 + r() * 0.9
        if (r() < (winter ? 0.25 : 0.72)) W.cloth.push([x + w / 2, 1.96, z + q, 0, w, 0.7 + r() * 0.75, [0xf2ede2, 0xe4ecf4, 0xf0dfae, 0xd8705a, 0x8fb4d4, 0xf6f2e8, 0xc8d8a8][(r() * 7) | 0]])
        x += w + 0.1
      }
    }
  }
  // всякое: доски, кирпичи, покрышки, крапивные бочки у гаражей, забытые игрушки
  for (let i = 0; i < 5; i++) g.push(-13.5 + i * 0.12, 0.02 + i * 0.05, -25.4, 0.05 * i).box(-1.4, 0, -0.1, 1.4, 0.045, 0.1, ['oldwood', 0x9a7a55, { k: 0.7 }]).pop()
  for (let i = 0; i < 16; i++) g.box(-11 + (i % 4) * 0.27, ((i / 4) | 0) * 0.075, -24.6, -10.76 + (i % 4) * 0.27, 0.07 + ((i / 4) | 0) * 0.075, -24.48, ['brick', 0xa8553a, { k: 0.6 }])
  for (const [x, z] of [[-15, -30.6], [-14.3, -31.2]]) g.cyl(x, 0, z, 0.29, 0.29, 0.85, ['rust'], { seg: 16 }), W.solid(x - 0.27, z - 0.27, x + 0.27, z + 0.27, 0, 0.9)
  if (!winter) {
    for (const [x, z, c, k] of [[-3.2, 5.2, RED, 0], [-2.1, 4.9, YEL, 0], [0.4, 3.3, GRN, 0], [-1.9, 2.3, BLU, 1], [-0.9, 5.5, YEL, 1]]) k ? g.push(x, 0.03, z, x).box(-0.05, 0, -0.12, 0.05, 0.05, 0.12, M(c)).box(-0.04, 0.05, -0.12, 0.04, 0.1, -0.02, M(c)).pop() : g.cyl(x, 0.01, z, 0.07, 0.095, 0.13, ['plaster', c, { k: 1, gloss: 0.4 }], { seg: 10 })
    // куличики
    for (let i = 0; i < 7; i++) g.cyl(-3.4 + (i % 4) * 0.24, 0.01, 2.6 + ((i / 4) | 0) * 0.26, 0.085, 0.065, 0.1, ['sand', 0xd8b878, { k: 0.8 }], { seg: 10 })
  }
  D.add('chalk', -16.6, 0.012, 13.8, 2.4, 1.6, 0.1, { rx: -Math.PI / 2 })
  D.add('hop', 11.6, 0.012, 13.8, 1.1, 2.7, -0.15, { rx: -Math.PI / 2 })
}
// надпись на своём холсте
export function sign(W, str, x, y, z, w, h, ry, color, bg, zone = 'out') {
  const c = document.createElement('canvas'),
    k = c.getContext('2d')
  c.width = 256
  c.height = Math.round((256 * h) / w)
  if (bg) (k.fillStyle = bg), k.fillRect(0, 0, 256, c.height)
  k.fillStyle = color
  k.font = 'bold ' + Math.round(c.height * 0.86) + 'px Arial,sans-serif'
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillText(str, 128, c.height * 0.54, 246)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const Z = W.zones[zone],
    m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Z.paper(t, !bg))
  m.position.set(x, y, z)
  m.rotation.y = ry
  m.receiveShadow = true
  Z.group.add(m)
  return m
}
// --- город до самого горизонта
export function horizon(W, { winter }) {
  const Z = W.zones.out,
    r = mulberry(303)
  let g = Z.chunk()
  // земля за пределами двора
  const S = winter ? ['snow', 0xdfe8f4, { k: 0.4 }] : ['grass', 0x8f8a42, { k: 0.75 }]
  for (const [a, b, c, d] of [[-420, -420, 420, -95], [-420, 65, 420, 420], [-420, -95, -75, 65], [85, -95, 420, 65]]) {
    const n = 4
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.box(a + ((c - a) * i) / n, -0.4, b + ((d - b) * j) / n, a + ((c - a) * (i + 1)) / n, -0.02, b + ((d - b) * (j + 1)) / n, S, { skip: 'yxXzZ' })
  }
  // дорога уходит в обе стороны
  const A = ['asphalt', winter ? 0xb8c4d8 : 0x6f6a5e, { k: 0.7, snow: 0.35 }]
  g.box(36, -0.3, -420, 43.4, 0.0, -95, A, { skip: 'yzZ' })
  g.box(36, -0.3, 65, 43.4, 0.0, 420, A, { skip: 'yzZ' })
  // дальние дома: коробка, настоящие окна со светом, балконные ленты
  const block = (x, z, ry, len, floors, wall, dep = 13) => {
    g = Z.chunk()
    g.push(x, 0, z, ry)
    const H = floors * 2.8 + 1.6,
      a = -len / 2,
      b = len / 2
    g.box(a, -0.4, -dep / 2, b, H, dep / 2, wall, { top: ['roof', 0x5a5248, { k: 0.9 }] })
    g.box(a - 0.2, H, -dep / 2 - 0.2, b + 0.2, H + 0.35, dep / 2 + 0.2, ['concrete', 0x8f887a, { k: 0.85 }], { skip: 'y', top: ['roof', 0x5a5248, { k: 0.9 }] })
    for (let i = a + 6; i < b; i += 14) g.box(i - 1, H + 0.35, -1, i + 1, H + 2, 1, ['brick', 0xa86a4c, { k: 0.5 }])
    const q = new THREE.Vector3(),
      n = new THREE.Vector3(),
      cols = Math.floor(len / 3.2)
    for (const s of [-1, 1]) {
      for (let f = 0; f < floors; f++)
        for (let i = 0; i < cols; i++) {
          const wx = a + (len * (i + 0.5)) / cols
          q.set(wx, 1.7 + f * 2.8, s * (dep / 2 + 0.03)).applyMatrix4(g.m)
          n.set(0, 0, s).transformDirection(g.m)
          W.wins.add(q.x, q.y, q.z, i % 5 === 2 ? 2.1 : 1.5, 1.45, n.x, n.z, r() * 900)
        }
      for (let i = 2; i < cols; i += 5) {
        const wx = a + (len * (i + 0.5)) / cols
        for (let f = 1; f < floors; f++) g.box(wx - 1.5, 0.5 + f * 2.8, s > 0 ? dep / 2 : -dep / 2 - 0.9, wx + 1.5, 1.45 + f * 2.8, s > 0 ? dep / 2 + 0.9 : -dep / 2, ['profile', [0x8fa39a, 0xc9a35a, 0xb7694a, 0x7f95a8][(i + f) & 3], { k: 0.9 }], { skip: 'y' })
      }
      for (let i = 0; i <= cols; i += 2) g.box(a + (len * i) / cols - 0.05, 0, s > 0 ? dep / 2 : -dep / 2 - 0.02, a + (len * i) / cols + 0.05, H, s > 0 ? dep / 2 + 0.02 : -dep / 2, ['concrete', 0x6a6256, { k: 1 }], { skip: 'yY' })
    }
    g.pop()
  }
  const TAN = ['pebble', 0xcbb489, { k: 0.8 }],
    WH = ['brick', 0xd6c9ae, { k: 0.9 }],
    OCH = ['brick', 0xc99a62, { k: 0.7 }],
    PNK = ['plaster', 0xd8a888, { k: 0.85 }]
  for (const [x, z, ry, l, f, w] of [
    [84, -20, 1.57, 60, 9, TAN], [92, 42, 1.45, 48, 9, WH], [112, 6, 1.57, 40, 12, TAN], [74, 82, 0.1, 56, 9, TAN],
    [66, -92, 0.15, 46, 5, OCH], [18, -98, 0, 56, 9, TAN], [-30, -92, 0, 44, 5, WH], [-66, -88, 0.35, 40, 9, TAN],
    [-86, -34, 1.57, 56, 9, WH], [-88, 22, 1.6, 44, 5, OCH], [-66, 58, 0.1, 40, 5, PNK], [-38, 92, 0.05, 60, 9, TAN], [24, 96, 0, 50, 5, OCH], [118, -72, 1.2, 50, 12, WH], [-118, -76, 0.6, 46, 12, TAN], [108, 100, 0.8, 50, 12, TAN], [-6, -134, 0, 70, 12, WH],
  ])
    block(x, z, ry, l, f, w)
  // частный сектор за дорогой: избы с наличниками, заборами и яблонями
  const izba = (x, z, ry, wall, trim, roofC) => {
    g.push(x, 0, z, ry)
    g.box(-3.6, -0.3, -3, 3.6, 0.45, 3, ['brick', 0x9a6a50, { k: 0.5 }])
    g.box(-3.5, 0.45, -2.9, 3.5, 3.1, 2.9, ['planks', wall, { k: 0.85 }])
    const R = ['profile', roofC, { k: 0.9 }]
    for (const s of [-1, 1]) g.quad(V(-4, 2.95, s * 3.5), V(4, 2.95, s * 3.5), V(4, 5.5, 0), V(-4, 5.5, 0), R), g.quad(V(4, 2.95, s * 3.5), V(-4, 2.95, s * 3.5), V(-4, 5.5, 0), V(4, 5.5, 0), R)
    for (const s of [-1, 1]) for (const e of [0, 1]) e ? g.quad(V(s * 3.5, 3.1, 2.9), V(s * 3.5, 3.1, -2.9), V(s * 3.5, 5.4, 0), V(s * 3.5, 5.4, 0), ['planks', trim, { k: 0.8 }]) : g.quad(V(s * 3.5, 3.1, -2.9), V(s * 3.5, 3.1, 2.9), V(s * 3.5, 5.4, 0), V(s * 3.5, 5.4, 0), ['planks', trim, { k: 0.8 }])
    g.box(0.8, 4.6, -0.35, 1.5, 6.3, 0.35, ['brick', 0xb0603e, { k: 0.5 }])
    for (const [a, s] of [[-2, 1], [0.2, 1], [2.3, 1], [-1.4, -1], [1.6, -1]]) {
      const q = V(a, 1.25, s * 2.93).applyMatrix4(g.m),
        n = V(0, 0, s).transformDirection(g.m)
      W.wins.add(q.x, q.y, q.z, 0.95, 1.25, n.x, n.z, r() * 900)
      for (const [i, j, k, l] of [[-0.62, 1.12, 0.62, 1.25], [-0.68, 2.5, 0.68, 2.78], [-0.62, 1.25, -0.47, 2.5], [0.47, 1.25, 0.62, 2.5]]) g.box(a + i, j, s > 0 ? 2.9 : -2.97, a + k, l, s > 0 ? 2.97 : -2.9, ['planks', trim, { k: 1 }])
    }
    // штакетник по улице
    for (let i = -7; i <= 7; i += 0.34) g.box(i - 0.06, 0, 6.2, i + 0.06, 1.15 + (Math.round(i * 3) & 1) * 0.06, 6.23, ['planks', trim, { k: 0.8 }], { skip: 'y' })
    for (const y of [0.35, 0.9]) g.box(-7, y, 6.17, 7, y + 0.06, 6.2, ['planks', trim, { k: 0.8 }])
    g.pop()
  }
  const LIST = [[56, -30, -1.57, 0x5f8f6a, WHT, 0x8a4a38], [56.5, -46, -1.5, 0xc9963c, WHT, 0x5a6a5a], [57, 26, -1.57, 0x4f7fa8, WHT, 0x7a3a2c], [58, 43, -1.6, 0x9a6a3e, 0xd8e0d0, 0x4f6a78], [57, 60, -1.55, 0x7a9a4a, WHT, 0x8a4a38], [66, -62, -1.4, 0xa84a38, WHT, 0x5a5a54], [54, -68, -1.6, 0x6a8fa0, WHT, 0x8a5a3a], [70, 30, -1.57, 0xc9b060, 0x6f8f62, 0x6a4038], [71, -38, -1.6, 0x8f6f4a, WHT, 0x3f6a58]]
  g = Z.chunk()
  LIST.forEach((a, i) => (i % 3 === 0 && (g = Z.chunk()), izba(...a)))
  // завод: трубы, корпуса, водонапорная башня, золотой купол
  g = Z.chunk()
  const chim = (x, z, h, r0) => {
    for (let i = 0; i < 8; i++) g.cyl(x, (h * i) / 8, z, r0 * (1 - i * 0.055), r0 * (1 - (i + 1) * 0.055), h / 8, ['brick', i > 5 && i % 2 ? 0xe8e0d0 : 0xb0583a, { k: 0.8 }], { seg: 14, caps: i === 7 })
  }
  chim(-104, -120, 58, 3.2)
  chim(-92, -132, 46, 2.8)
  g.box(-140, 0, -128, -78, 13, -112, ['brick', 0xa86a50, { k: 0.6 }])
  g.box(-128, 0, -112, -96, 9, -100, ['concrete', 0x9a9484, { k: 0.8 }])
  const wx = 70,
    wz = -8
  g.cyl(wx, 0, wz, 2.0, 1.6, 15, ['brick', 0xb8683f, { k: 0.6 }], { seg: 16 })
  g.cyl(wx, 15, wz, 1.7, 3.0, 1.4, ['brick', 0xc98a5a, { k: 0.7 }], { seg: 16 })
  g.cyl(wx, 16.4, wz, 3.0, 3.0, 4.4, ['planks', 0x7a5a40, { k: 0.8 }], { seg: 16 })
  g.cyl(wx, 20.8, wz, 3.3, 0.1, 2.4, ['profile', 0x5f7a6a, { k: 0.9 }], { seg: 16 })
  const cx = 128,
    cz = -26
  g.box(cx - 6, 0, cz - 5, cx + 6, 11, cz + 5, ['plaster', 0xf0ead8, { k: 0.95 }])
  g.cyl(cx, 11, cz, 3, 3, 5, ['plaster', 0xf0ead8, { k: 0.95 }], { seg: 16 })
  for (const [x, y, R] of [[0, 16, 3.2], [-4.4, 11, 1.4], [4.4, 11, 1.4]]) g.cyl(cx + x, y, cz, R, R * 1.18, R * 0.7, ['metal', 0xf0b428, { k: 1, gloss: 0.8 }], { seg: 16 }), g.cyl(cx + x, y + R * 0.7, cz, R * 1.18, R * 0.12, R * 1.5, ['metal', 0xf0b428, { k: 1, gloss: 0.8 }], { seg: 16 })
  // линия электропередачи вдоль дороги
  g = Z.chunk()
  let last
  for (let z = -200; z <= 200; z += 32) {
    const x = 47.8
    if (z > -10 && z < 18) continue
    g.cyl(x, 0, z, 0.15, 0.1, 9, ['oldwood', 0x7a6a55, { k: 0.8 }], { seg: 7 })
    g.box(x - 0.9, 8.3, z - 0.05, x + 0.9, 8.42, z + 0.05, ['oldwood', 0x7a6a55, { k: 0.8 }])
    if (last !== undefined) for (const q of [-0.8, 0, 0.8]) g.tube([[x + q, 8.5, last], [x + q, 7.7, (last + z) / 2], [x + q, 8.5, z]], 0.014, IRON, { seg: 3 })
    last = z
  }
  // лес на горизонте: две гряды
  for (const [R, h, c] of [[172, 11, winter ? 0x7088b0 : 0x6f7a34], [230, 20, winter ? 0x8aa0c8 : 0x8c9048]]) {
    const n = 220,
      p = [],
      col = [],
      ix = [],
      k = new THREE.Color(c)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.2832,
        t = h * (0.62 + 0.25 * Math.sin(i * 0.31) + 0.13 * Math.sin(i * 1.7) + 0.2 * r())
      p.push(Math.cos(a) * R, -1, Math.sin(a) * R, Math.cos(a) * (R + 3), t, Math.sin(a) * (R + 3))
      col.push(k.r * 0.5, k.g * 0.5, k.b * 0.5, k.r, k.g, k.b)
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const e = new THREE.BufferGeometry()
    e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    e.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    e.setIndex(ix)
    const u = (W.woods ??= { k: { value: new THREE.Color(1, 1, 1) } })
    const m = new THREE.Mesh(e, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: u.k }, vertexShader: 'attribute vec3 color;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;uniform vec3 k;void main(){gl_FragColor=vec4(c*k,1.);}' }))
    m.frustumCulled = false
    Z.group.add(m)
  }
  // деревья вокруг, чтобы за домами не было голо
  const T = []
  for (const [x, , , ,] of LIST) void x
  for (const [x, z] of LIST) for (let i = 0; i < 3; i++) T.push([r() < 0.6 ? 'linden' : 'birch', x + 4 + r() * 9, z - 7 + r() * 14, 0.55 + r() * 0.35])
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.2832,
      R = 62 + r() * 46,
      x = -5 + Math.cos(a) * R,
      z = -14 + Math.sin(a) * R
    if (x > 33 && x < 48) continue
    if (x > -40 && x < 44 && z > 54 && z < 78) continue
    T.push([['linden', 'poplar', 'birch'][(r() * 3) | 0], x, z, 0.9 + r() * 0.5])
  }
  return T
}
// вкладыши от жвачки, спрятанные по двору
const SPOTS = () => [
  [-13.4, 0.03, 15.2], [6.0, 0.5, 0.35], [-33.6, 0.05, -30.4], [-2.9, 0.33, 1.6], [13.6, 0.8, 1.6], [27.2, 0.05, -24.4], [-18.6, 0, 0.2], [33.6, 0.5, 23.2], [-28.7, 0.5, -1.4], [11.2, 0.05, 6.9], [-10.9, 0.32, -24.5], [2.2, TOPY(), 23.4],
]
function TOPY() {
  return FL(5) + 0.55
}
export function wraps(W) {
  const Z = W.zones.out
  W.wraps = SPOTS().map(([x, y, z], k) => {
    const g = new Geo(),
      Y = y < 0.3 ? gh(x, z) + Math.max(0.03, y) : y
    g.push(x, Y, z, k * 1.7, 0.12)
    g.box(-0.055, 0, -0.035, 0.055, 0.004, 0.035, ['cloth', [0xf04a3a, 0x3aa0e8, 0xf2c020, 0x50b850][k % 4], { k: 1, gloss: 0.6, snow: 0 }])
    g.box(-0.04, 0.004, -0.02, 0.04, 0.005, 0.02, ['cloth', 0xf6f2e8, { k: 1, snow: 0 }])
    g.pop()
    const m = g.mesh(Z.mat)
    Z.group.add(m)
    return { m, it: W.item('wrap', 'Вкладыш', x, Y + 0.05, z, 0.35, { k }) }
  })
}
