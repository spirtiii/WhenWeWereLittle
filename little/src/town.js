// Район: дома, двор, гаражи, коробка, парк, дорога, остановка
import * as THREE from 'three'
import { Geo } from './kit.js'
import { Windows } from './world.js'
import { GroundMap, ground, grass, trees, gh } from './veg.js'
import { lit, U, EXTRA, mulberry } from './mat.js'
import { playground, extras, horizon } from './yard.js'
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
export const FL = (k) => 0.9 + 2.8 * k
const BRICK = ['brick', 0xd2c4a8, { k: 0.93 }],
  BRICK2 = ['brick', 0xb6623f, { k: 0.35 }],
  PANEL = ['pebble', 0xc9b48c, { k: 0.75 }],
  PLINTH = ['concrete', 0x8b8374, { k: 0.85 }],
  WHITE = ['plaster', 0xe9e2d2, { k: 0.9 }],
  FRAME = ['plaster', 0xece6d6, { k: 1, gloss: 0.25 }],
  BROWN = ['chip', 0x7a4a2c, { k: 0.8 }],
  CONC = ['concrete', 0xa89f8e, { k: 0.85 }],
  IRON = ['metal', 0x4a4a46, { k: 0.9 }],
  ROOF = ['roof', 0x4c4640, { k: 0.9 }]
const PAINT = [0x7fa08a, 0xc9a35a, 0x6f8fa8, 0xb7694a, 0xd8cba8, 0x86956a, 0x9a7a5c]
function win(g, W, seed, cx, y, w, h, style, wx) {
  // откосы, рама, подоконник; сам проём утоплен на 13 см
  const d = 0.13,
    x0 = cx - w / 2,
    x1 = cx + w / 2,
    y1 = y + h,
    F = style ? BROWN : FRAME,
    t = 0.055
  g.quad(V3(x0, y, 0), V3(x0, y, d), V3(x0, y1, d), V3(x0, y1, 0), WHITE)
  g.quad(V3(x1, y, d), V3(x1, y, 0), V3(x1, y1, 0), V3(x1, y1, d), WHITE)
  g.quad(V3(x0, y1, 0), V3(x0, y1, d), V3(x1, y1, d), V3(x1, y1, 0), WHITE, [0.6, 0.6, 0.6, 0.6])
  g.box(x0 - 0.05, y - 0.05, -0.07, x1 + 0.05, y, d, ['metal', 0xb9b2a2, { gloss: 0.2 }], { skip: 'yZ' })
  const bar = (a, b, c, e) => g.box(a, b, d - 0.045, c, e, d + 0.02, F, { skip: 'Z' })
  bar(x0, y, x1, y + t)
  bar(x0, y1 - t, x1, y1)
  bar(x0, y + t, x0 + t, y1 - t)
  bar(x1 - t, y + t, x1, y1 - t)
  const n = w > 1.7 ? 3 : 2
  for (let i = 1; i < n; i++) {
    const q = x0 + (w * i) / n + (n === 2 ? (seed % 2 ? 0.12 : -0.12) : 0)
    bar(q - 0.035, y + t, q + 0.035, y1 - t)
  }
  const fx = seed % 3 ? x0 + t : x0 + (w * (n - 1)) / n
  bar(fx, y1 - 0.42, fx + w / n - t, y1 - 0.38)
  if (W) {
    const p = V3(cx, y, d).applyMatrix4(g.m),
      q = V3(0, 0, -1).transformDirection(g.m)
    W.add(p.x, p.y, p.z, w, h, q.x, q.z, seed * 1.37 + wx)
  }
}
// ровная стена с окнами: полосами, без лишних граней
function facade(g, x0, x1, y0, y1, holes, mat, z = 0) {
  const rows = [...new Set(holes.map((h) => h[2] + '|' + h[3]))].map((s) => s.split('|').map(Number)).sort((a, b) => a[0] - b[0])
  let y = y0
  const Q = (a, b, c, d) => b - a > 0.001 && d - c > 0.001 && g.quad(V3(b, c, z), V3(a, c, z), V3(a, d, z), V3(b, d, z), mat, undefined, [-b, c, -a, d])
  for (const [a, b] of rows) {
    if (a < y - 0.001) continue
    Q(x0, x1, y, a)
    let x = x0
    for (const h of holes.filter((h) => h[2] === a && h[3] === b).sort((p, q) => p[0] - q[0])) {
      Q(x, h[0], a, b)
      x = h[1]
    }
    Q(x, x1, a, b)
    y = b
  }
  Q(x0, x1, y, y1)
}
export function house(W, o) {
  const Z = W.zones.out,
    g = Z.chunk(),
    r = mulberry(o.seed),
    { len, dep = 12, floors = 5, ents, wall, wins } = o,
    H = FL(floors) + 0.35,
    x0 = -len / 2,
    x1 = len / 2
  g.push(o.x, 0, o.z, o.ry)
  const front = [],
    pl = []
  for (const c of ents) pl.push([c - 0.75, c + 0.75, 0.15, 2.2])
  const pw = (a, b, z) => (z ? g.quad(V3(a, 0, dep), V3(b, 0, dep), V3(b, 0.9, dep), V3(a, 0.9, dep), PLINTH) : 0)
  const off = [-6.2, -3, 3, 6.2],
    cols = ents.flatMap((c) => off.map((d) => [c + d, Math.abs(d) > 5 ? 1.75 : 1.45, c, d]))
  const holes = []
  for (let f = 0; f < floors; f++)
    for (const [c, w, e, d] of cols) {
      const y = FL(f) + 0.8
      holes.push([c - w / 2, c + w / 2, y, y + 1.48])
      const hero = o.hero && e === o.hero && f === 1 && d < 0
      if (hero) W.heroWins.push([g.m.clone(), c, y, w])
      win(g, hero ? null : wins, (r() * 997) | 0, c, y, w, 1.48, r() < 0.22, o.seed)
    }
  // лестничные окна живут между этажами — у них свои полосы стены
  const cut = ents.map((c) => [c - 0.8, c + 0.8]),
    parts = []
  let p = x0
  for (const [a, b] of cut) {
    parts.push([p, a])
    p = b
  }
  parts.push([p, x1])
  for (const [a, b] of parts) facade(g, a, b, 0.9, H, holes.filter((h) => h[0] > a && h[1] < b), wall)
  for (const [a, b] of parts) facade(g, a, b, -0.3, 0.9, [], PLINTH, -0.04)
  for (const [a, b] of parts) g.box(a, 0.86, -0.04, b, 0.9, 0, PLINTH, { skip: 'yZ' })
  for (const c of ents) {
    const hh = []
    for (let f = 0; f < floors - 1; f++) hh.push([c - 0.65, c + 0.65, FL(f) + 2.15, FL(f) + 3.25])
    facade(g, c - 0.8, c + 0.8, 2.55, H, hh, wall)
    for (const [a, b, y, y2] of hh) o.hero === c ? win(g, null, 1, c, y, 1.3, y2 - y, false, 0) : win(g, wins, (r() * 997) | 0, c, y, 1.3, y2 - y, false, o.seed)
    // вход: козырёк, порог, дверь, лавочки, лампа
    facade(g, c - 0.8, c + 0.8, 0, 2.55, [[c - 0.6, c + 0.6, 0.15, 2.17]], wall)
    g.box(c - 1.45, 2.5, -1.55, c + 1.45, 2.66, 0.05, CONC, { ao: [0.7, 1] })
    g.box(c - 1.45, 2.66, -1.55, c + 1.45, 2.69, 0.05, ROOF)
    g.box(c - 1.25, 0, -1.5, c + 1.25, 0.15, 0.1, CONC)
    for (const s of [-1, 1]) g.box(c + s * 1.32 - 0.1, 0, -1.45, c + s * 1.32 + 0.1, 2.5, -0.02, BRICK2, { ao: [0.65, 0.9] })
    if (o.hero !== c) {
      g.box(c - 0.62, 0.15, 0.02, c + 0.62, 2.18, 0.1, ['metal', 0x5b3a2a, { k: 0.95 }])
      g.box(c + 0.38, 1.05, -0.05, c + 0.42, 1.3, 0.02, ['metal', 0xb8b0a0, { gloss: 0.6 }])
    }
    const lp = V3(c, 2.38, -0.75).applyMatrix4(g.m)
    W.porch.push(Z.lamps.add(lp.x, lp.y, lp.z, 0xffb050, 5, { range: 8 }))
    g.box(c - 0.1, 2.4, -0.85, c + 0.1, 2.5, -0.65, ['plaster', 0xfff0d0, { k: 1 }])
    for (const s of [-1, 1]) {
      const b = V3(c + s * 2.6, 0, -1.5).applyMatrix4(g.m)
      W.benches.push([b.x, b.z, o.ry])
    }
  }
  // задняя стена и торцы
  const bh = []
  for (let f = 0; f < floors; f++)
    for (let x = x0 + 2; x < x1 - 1.5; x += 3.2) {
      const y = FL(f) + 0.8,
        X = -x
      bh.push([X - 0.75, X + 0.75, y, y + 1.48])
    }
  const real = o.hero ? W.rear : null
  g.push(0, 0, dep, Math.PI)
  if (o.back !== false) {
    const list = real ? bh.filter((h) => !(Math.abs((h[0] + h[1]) / 2 - real.x) < 1.6 && h[2] > 4 && h[2] < 5)) : bh
    if (real) list.push([real.x - 0.9, real.x + 0.9, FL(1) + 0.8, FL(1) + 2.28])
    facade(g, x0, x1, 0.9, H, list, wall)
    for (const h of list) {
      const c = (h[0] + h[1]) / 2,
        me = real && c === real.x && Math.abs(h[2] - FL(1) - 0.8) < 0.01
      win(g, me ? null : wins, (r() * 997) | 0, c, h[2], h[1] - h[0], h[3] - h[2], r() < 0.2, o.seed + 50)
      if (me) W.heroWins.push([g.m.clone(), c, h[2], 1.8])
    }
  } else facade(g, x0, x1, 0.9, H, [], wall)
  facade(g, x0, x1, -0.3, 0.9, [], PLINTH, -0.04)
  g.pop()
  for (const s of [-1, 1]) {
    const x = s * (len / 2)
    g.quad(V3(x, -0.3, s > 0 ? dep : 0), V3(x, -0.3, s > 0 ? 0 : dep), V3(x, 0.9, s > 0 ? 0 : dep), V3(x, 0.9, s > 0 ? dep : 0), PLINTH)
    g.quad(V3(x, 0.9, s > 0 ? dep : 0), V3(x, 0.9, s > 0 ? 0 : dep), V3(x, H, s > 0 ? 0 : dep), V3(x, H, s > 0 ? dep : 0), wall)
  }
  // швы панелей
  if (o.panel)
    for (let x = x0; x <= x1 + 0.1; x += 3.2) {
      g.box(x - 0.02, 0.9, -0.006, x + 0.02, H, 0.01, ['concrete', 0x5a5348, { k: 1 }], { skip: 'Zy' })
      for (let f = 1; f <= floors && x < x1 - 1; f++) if (!ents.some((c) => c > x - 0.8 && c < x + 4)) g.box(x, FL(f) - 0.02, -0.006, x + 3.2, FL(f) + 0.02, 0.01, ['concrete', 0x5a5348, { k: 1 }], { skip: 'Zxz' })
    }
  // крыша, парапет, вентшахты, антенны
  g.box(x0 - 0.35, H, -0.35, x1 + 0.35, H + 0.18, dep + 0.35, CONC, { ao: [0.6, 1], top: ROOF })
  for (let x = x0 + 5; x < x1; x += 9) {
    g.box(x - 0.8, H + 0.18, dep / 2 - 0.5, x + 0.8, H + 1.5, dep / 2 + 0.5, BRICK2)
    g.box(x - 0.95, H + 1.5, dep / 2 - 0.65, x + 0.95, H + 1.6, dep / 2 + 0.65, CONC)
    const ax = x + 2.5
    g.tube([[ax, H + 0.1, 3], [ax, H + 3.4, 3]], 0.025, IRON, { seg: 5 })
    for (let k = 0; k < 5; k++) g.tube([[ax - 0.6 + k * 0.05, H + 2.5 + k * 0.17, 3], [ax + 0.6 - k * 0.05, H + 2.5 + k * 0.17, 3]], 0.011, IRON, { seg: 4 })
  }
  // водосток и газовая труба по первому этажу
  for (const x of [x0 + 0.25, x1 - 0.25]) g.tube([[x, 0.25, -0.12], [x, H, -0.12], [x, H + 0.1, 0.1]], 0.055, ['metal', 0xa39c8e], { seg: 6 })
  for (const [a, b] of parts) g.tube([[a + 0.4, 3.45, -0.1], [b - 0.4, 3.45, -0.1]], 0.028, ['metal', 0xd9a92e], { seg: 5 })
  // балконы
  for (const c of ents)
    for (const d of [-6.2, 6.2])
      for (let f = 1; f < floors; f++) {
        const x = c + d,
          y = FL(f) - 0.02,
          hero = o.hero === c && f === 1 && d < 0,
          kind = hero ? 0.1 : r(),
          col = PAINT[(r() * PAINT.length) | 0],
          w = 1.45,
          z = -1.05
        g.box(x - w, y - 0.13, z, x + w, y, 0, CONC, { ao: [0.75, 1] })
        const rail = kind < 0.35 ? null : kind < 0.7 ? ['profile', col, { k: 1 }] : ['planks', col, { k: 0.9 }]
        if (rail) {
          g.box(x - w, y, z, x + w, y + 1, z + 0.04, rail)
          g.box(x - w, y, z, x - w + 0.04, y + 1, 0, rail)
          g.box(x + w - 0.04, y, z, x + w, y + 1, 0, rail)
        } else {
          for (let i = 0; i <= 14; i++) g.box(x - w + (i * 2 * w) / 14 - 0.009, y, z, x - w + (i * 2 * w) / 14 + 0.009, y + 1, z + 0.018, ['metal', col], { skip: 'yY' })
          for (const s of [-1, 1]) for (let i = 1; i < 5; i++) g.box(x + s * (w - 0.01) - 0.009, y, z + (i * 1.05) / 5 - 0.009, x + s * (w - 0.01) + 0.009, y + 1, z + (i * 1.05) / 5 + 0.009, ['metal', col], { skip: 'yY' })
        }
        g.box(x - w - 0.02, y + 1, z - 0.03, x + w + 0.02, y + 1.05, z + 0.07, BROWN)
        if (kind > 0.55 && r() < 0.65) {
          // застеклённый
          for (let i = 0; i <= 4; i++) g.box(x - w + (i * 2 * w) / 4 - 0.03, y + 1.05, z, x - w + (i * 2 * w) / 4 + 0.03, y + 2.45, z + 0.06, FRAME, { skip: 'yY' })
          g.box(x - w, y + 2.45, z, x + w, y + 2.55, 0, FRAME)
          g.box(x - w, y + 1.95, z + 0.01, x + w, y + 1.99, z + 0.05, FRAME)
          for (let i = 0; i < 4; i++) {
            const p = V3(x - w + ((i + 0.5) * 2 * w) / 4, y + 1.05, z + 0.03).applyMatrix4(g.m),
              q = V3(0, 0, -1).transformDirection(g.m)
            wins.add(p.x, p.y, p.z, (2 * w) / 4, 1.4, q.x, q.z, ((r() * 99) | 0) + 300)
          }
        } else if (!hero || true) {
          // бельё, цветы, хлам
          if (r() < 0.7 || hero) {
            g.tube([[x - w, y + 1.95, z + 0.12], [x + w, y + 1.95, z + 0.12]], 0.006, IRON, { seg: 3 })
            let q = x - w + 0.2
            while (q < x + w - 0.45 && !hero) {
              const cw = 0.3 + r() * 0.5,
                p = V3(q + cw / 2, y + 1.95, z + 0.12).applyMatrix4(g.m)
              W.cloth.push([p.x, p.y, p.z, o.ry, cw, 0.45 + r() * 0.55, [0xe9e4da, 0xd9dfe6, 0xc6604c, 0x6d8fb4, 0xe6c988, 0xb9c4a0, 0xdc9a8a][(r() * 7) | 0]])
              q += cw + 0.08
            }
          }
          if (r() < 0.5) g.box(x + 0.6, y, -0.6, x + 1.2, y + 0.55, -0.1, ['oldwood', 0x9a7a55])
          if (r() < 0.35) for (const s of [0, 0.09]) g.box(x - 1.25 + s, y, -0.2, x - 1.19 + s, y + 1.9, -0.17, ['oak', 0xb24a3a])
        }
      }
  g.pop()
  const A = V3(x0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(o.ry).setPosition(o.x, 0, o.z)),
    B = V3(x1, 0, dep).applyMatrix4(new THREE.Matrix4().makeRotationY(o.ry).setPosition(o.x, 0, o.z))
  o.box = [Math.min(A.x, B.x), Math.min(A.z, B.z), Math.max(A.x, B.x), Math.max(A.z, B.z)]
  if (!o.hero) W.solid(...o.box, 0, 20)
}
export async function town(W, packs, { winter, q }) {
  const Z = W.zones.out,
    D = Z.dec,
    r = mulberry(42),
    map = (W.map = new GroundMap(q.grass > 30000 ? 2048 : 1536))
  W.height = gh
  W.porch = []
  W.benches = []
  W.cloth = []
  W.heroWins = []
  W.street = []
  W.rear = { x: 14.1 }
  const wins = (W.wins = new Windows(Z))
  // --- дома
  house(W, { x: 0, z: 20, ry: 0, len: 64, ents: [-24, -8, 8, 24], wall: BRICK, wins, seed: 11, hero: -8 })
  house(W, { x: -46, z: -8, ry: -Math.PI / 2, len: 48, ents: [-16, 0, 16], wall: PANEL, wins, seed: 23, panel: true })
  house(W, { x: -14, z: -40, ry: Math.PI, len: 48, ents: [-16, 0, 16], wall: ['brick', 0xc9a47a, { k: 0.7 }], wins, seed: 37 })
  house(W, { x: 8, z: 62, ry: Math.PI, len: 64, ents: [-24, -8, 8, 24], wall: PANEL, wins, seed: 51, panel: true, back: false })
  D.add('entr', -9.25, 2.0, 19.94, 0.62, 0.24, Math.PI)
  D.add('addr', -30.3, 3.05, 19.93, 1.5, 0.47, Math.PI)
  D.add('notice', -6.55, 1.45, 19.93, 0.66, 0.85, Math.PI)
  D.add('tsoi', 32.03, 1.9, 25, 3.2, 1.06, Math.PI / 2)
  D.add('graf', -45.93, 1.75, 10.8, 2.2, 0.62, Math.PI / 2)
  // --- земля
  const G = map
  G.rect('a', 0, -44, 11.4, 37, 16.8, 0.08)
  G.rect('a', 0, -50.4, 11.4, -44, 16.8, 0.08)
  G.rect('a', 0, 36, -95, 43.4, 65, 0.06)
  G.rect('a', 0, 30, -13.2, 36.5, -8, 0.1)
  G.rect('a', 0, -45.2, -33, -41.5, 14, 0.08)
  G.rect('a', 0, -42, -33.4, 9, -29.5, 0.12)
  G.rect('a', 0, 9, -33.4, 37, -29.8, 0.1)
  for (const c of [-24, -8, 8, 24]) G.rect('a', 0, c - 1.5, 16, c + 1.5, 20, 0.05)
  G.rect('a', 0, 43.4, -8, 47, 16, 0.05)
  G.rect('a', 0, 12, -52, 40, -46, 0.1)
  G.rect('a', 1, -12, -9, 8, 8.5, 1.6, 0.75)
  G.rect('a', 2, -4.2, 1.6, 1.2, 6.2, 0.3)
  G.rect('a', 1, 8, -28, 30, -14.5, 0.3, 1)
  G.rect('a', 1, -40, -29.6, -14, -25, 0.8, 1)
  for (const [a, b, c, d] of [[-32, 20.1, 32, 32], [43.6, -6, 62, 14], [12, -66, 56, -50], [-58, -32, -46, 16], [-38, -52, 10, -40.1]]) G.rect('a', 0, a, b, c, d, 0)
  const P = [
    [[-8, 12], [-7, 7], [-4, 3]],
    [[-10, 0], [-18, -4], [-28, -9], [-40, -14]],
    [[-18, 11.5], [-22, 3], [-26, -6], [-27, -26]],
    [[8, 11.5], [9, 2], [12, -8], [17, -14.5]],
    [[8, -3], [20, -1], [30, -9], [36, -11]],
    [[24, 11.5], [27, 2], [31, -9]],
    [[-4, -9], [-6, -20], [-10, -29.5]],
    [[-42, 9], [-33, 7], [-24, 6], [-12, 4]],
    [[-26, -6], [-24, -1], [-26, 3.4]],
    [[-13, -31], [-12.5, -36], [-40, -35.6]],
  ]
  for (const p of P) {
    G.path('a', 1, p, 1.25, 0.3, 0.95)
    G.path('b', 1, p, 0.85, 0.22, 0.85)
  }
  for (const [x, z, a, b] of [[-15.5, 13.6, 1.7, 0.8], [3.5, 15.2, 1.3, 0.55], [21, 12.8, 1.9, 0.7], [-30, -31.5, 1.8, 0.8], [38.2, -4, 0.8, 2.6], [16, -31.3, 2, 0.6], [-43.4, -2, 0.7, 1.6], [-6.5, 7.2, 0.7, 0.4]]) G.blob('b', 0, x, z, a, b, 0.35)
  G.rect('b', 2, -50, 11.6, 37, 16.4, 0.5, 0.9)
  G.rect('b', 2, 36.2, -95, 43.2, 65, 0.4, 1)
  G.rect('b', 1, -10, -7, 6, 7, 1.6, 0.4)
  G.rect('b', 1, 8, -28, 30, -14.5, 0.6, 0.55)
  G.rect('b', 1, 12, -52, 40, -46, 0.4, 0.7)
  G.rect('b', 1, 43.4, -7, 47, 15, 0.3, 0.8)
  G.rect('b', 1, -42, -33, 36, -30, 0.5, 0.75)
  for (const c of [-24, -8, 8, 24]) G.rect('b', 1, c - 1.3, 16, c + 1.3, 20, 0.3, 0.9), G.rect('b', 2, c - 1.3, 18.3, c + 1.3, 20, 0.05)
  for (const [a, b, c, d] of [[-32, 20.1, 32, 32], [43.6, -6, 62, 14], [12, -66, 56, -50]]) G.rect('b', 2, a, b, c, d, 0)
  map.done()
  Z.group.add((W.groundMesh = ground(map, Z.lamps, Z.env)))
  // --- бордюры, палисадники
  let g = Z.chunk()
  const kerb = (x0, z0, x1, z1) => g.box(x0, -0.1, z0, x1, 0.13, z1, ['concrete', 0xa9a08c, { k: 0.85 }])
  let px = -44
  for (const c of [-24, -8, 8, 24, 40]) {
    if (c < 40) kerb(px, 16.75, c - 1.5, 16.93), (px = c + 1.5)
    else kerb(px, 16.75, 36, 16.93)
  }
  kerb(-41.4, 11.25, 36, 11.43)
  for (const x of [35.85, 43.4]) kerb(x, -95, x + 0.17, x === 35.85 ? -33.4 : -8), kerb(x, x === 35.85 ? 16.9 : 16, x + 0.17, 65)
  kerb(35.85, -29.8, 36.02, -13.2)
  kerb(35.85, -8, 36.02, 11.3)
  const fence = (pts, h, col) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = pts[i],
        [c, d] = pts[i + 1],
        L = Math.hypot(c - a, d - b),
        n = Math.round(L / 0.16)
      for (let k = 0; k <= n; k++) {
        const x = a + ((c - a) * k) / n,
          z = b + ((d - b) * k) / n,
          big = k % 10 === 0
        g.box(x - (big ? 0.025 : 0.009), 0, z - (big ? 0.025 : 0.009), x + (big ? 0.025 : 0.009), h + (big ? 0.08 : 0), z + (big ? 0.025 : 0.009), ['metal', col], { skip: 'y' })
      }
      for (const y of [0.12, h - 0.06]) g.tube([[a, y, b], [c, y, d]], 0.014, ['metal', col], { seg: 4 })
      W.solid(Math.min(a, c) - 0.05, Math.min(b, d) - 0.05, Math.max(a, c) + 0.05, Math.max(b, d) + 0.05, 0, h)
    }
  }
  for (const [a, b] of [[-31.5, -28.4], [-19.6, -12.4], [-3.6, 3.6], [12.4, 19.6], [28.4, 31.5]]) fence([[a, 19.6], [a, 17.4], [b, 17.4], [b, 19.6]], 0.62, 0x6d8a5e)
  // --- детская площадка
  Z.chunk()
  Z.place('play1', -8.2, 0, -2.6, 0.25, 1)
  Z.place('slide1', 3.6, 0, -3.8, 0.5, 1)
  Z.place('car2', 3.4, 0.02, 3.4, 0.4, 1)
  Z.place('play4', -1.8, -0.02, 11.2 - 14.8, 0, 0.0001)
  W.solid(2.9, -6.4, 4.4, -1.2, 0, 2)
  W.solid(2.7, 2.7, 4.1, 4.1, 0, 0.8)
  g = Z.geo
  // песочница с грибком
  for (const [a, b, c, d] of [[-4.3, 1.5, 1.3, 1.72], [-4.3, 6.1, 1.3, 6.32], [-4.3, 1.5, -4.08, 6.32], [1.08, 1.5, 1.3, 6.32]]) {
    g.box(a, 0, b, c, 0.3, d, ['planks', 0xc79a3a, { k: 0.95 }], { ao: [0.7, 1] })
    W.solid(a, b, c, d, 0, 0.24)
  }
  g.tube([[-1.5, 0, 3.9], [-1.5, 2.3, 3.9]], 0.07, ['chip', 0x8a5a3a], { seg: 8 })
  g.cyl(-1.5, 2.1, 3.9, 1.55, 0.05, 0.75, ['planks', 0xb8432f, { k: 1 }], { seg: 10 })
  W.solid(-1.6, 3.8, -1.4, 4, 0, 2)
  for (const [x, z, c] of [[-2.6, 2.8, 0xc8452f], [-0.2, 4.9, 0x3f78b0], [-0.6, 2.6, 0xe0b23c]]) g.cyl(x, 0, z, 0.08, 0.1, 0.14, ['plaster', c, { k: 1, gloss: 0.4 }], { seg: 10 })
  // качели, которые правда качаются
  const sw = (W.swings = [])
  for (const [x, z] of [[-10.6, 4.4], [-8.4, 4.4]]) {
    const G0 = new Geo(),
      S = new Geo(),
      Y = ['metal', 0xc9a13c, { k: 1 }],
      B = ['metal', 0x3f7aa8, { k: 1 }]
    for (const s of [-1, 1]) {
      g.tube([[x - 0.95, 0, z + s * 0.95], [x - 0.95, 2.35, z]], 0.032, B)
      g.tube([[x + 0.95, 0, z + s * 0.95], [x + 0.95, 2.35, z]], 0.032, B)
      W.solid(x + s * 0.95 - 0.06, z - 0.95, x + s * 0.95 + 0.06, z + 0.95, 0, 1.6)
    }
    g.tube([[x - 1, 2.35, z], [x + 1, 2.35, z]], 0.035, Y)
    for (const s of [-1, 1]) S.tube([[s * 0.27, 0, 0], [s * 0.27, -1.85, 0]], 0.014, B), S.tube([[s * 0.27, -1.85, -0.2], [s * 0.27, -1.85, 0.2]], 0.016, B)
    S.box(-0.3, -1.86, -0.17, 0.3, -1.82, 0.17, ['planks', 0xb8432f, { k: 0.9 }])
    S.tube([[-0.27, -1.5, 0.19], [0.27, -1.5, 0.19]], 0.014, B)
    const m = S.mesh(Z.mat)
    m.matrixAutoUpdate = true
    m.position.set(x, 2.35, z)
    Z.group.add(m)
    sw.push({ m, x, z, a: 0.25, w: 0, push: x < -9 ? 0.5 : 0.2 })
  }
  D.add('hop', -13.4, 0.012, 13.6, 1.15, 2.9, 0.2, { rx: -Math.PI / 2 })
  D.add('chalk', 5.2, 0.012, 13.9, 2.7, 1.8, -0.15, { rx: -Math.PI / 2 })
  // ковролупка: стойка и ковёр
  for (const x of [11, 13.4]) g.tube([[x, 0, 6.4], [x, 1.9, 6.4]], 0.04, ['rust'])
  g.tube([[11, 1.9, 6.4], [13.4, 1.9, 6.4]], 0.04, ['rust'])
  if (!winter) g.box(11.4, 0.55, 6.355, 13, 1.96, 6.445, ['carpet', undefined, { uv: [1, 1] }])
  W.solid(10.9, 6.3, 13.5, 6.5, 0, 1.9)
  // турник, шины
  for (const x of [15.5, 16.8, 18.1]) g.tube([[x, 0, 4.5], [x, x < 16 ? 2 : 2.3, 4.5]], 0.035, ['metal', 0x3f7aa8])
  g.tube([[15.5, 2, 4.5], [16.8, 2, 4.5]], 0.022, ['metal', 0xa8a49a, { gloss: 0.4 }])
  g.tube([[16.8, 2.3, 4.5], [18.1, 2.3, 4.5]], 0.022, ['metal', 0xa8a49a, { gloss: 0.4 }])
  for (let i = 0; i < 7; i++) {
    const pts = []
    for (let k = 0; k <= 8; k++) pts.push([7.6 + i * 0.02, Math.sin((k / 8) * Math.PI) * 0.36, -7.6 + i * 1.15 + Math.cos((k / 8) * Math.PI) * 0.36])
    g.tube(pts, 0.1, ['leather', [0xc94f3a, 0x3f7aa8, 0xd8b23c, 0x5a8a4c][i % 4], { k: 0.9 }], { seg: 7 })
  }
  // --- футбольная коробка
  g = Z.chunk()
  const BX = [8, -28, 30, -14.5]
  const board = (x0, z0, x1, z1) => {
    const h = 1.15,
      L = Math.max(x1 - x0, z1 - z0),
      n = Math.round(L / 2)
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n,
        b = z0 + ((z1 - z0) * i) / n,
        c = x0 + ((x1 - x0) * (i + 1)) / n,
        d = z0 + ((z1 - z0) * (i + 1)) / n,
        X = x1 - x0 > z1 - z0
      g.box(a, 0.06, X ? z0 : b, X ? c : x1 + 0.0001 + (X ? 0 : 0.05), h, X ? z0 + 0.05 : d, ['planks', i % 5 === 3 ? 0xc9b48a : 0x5d8f9c, { k: 0.75 }], { ao: [0.75, 1] })
      g.box(a - 0.05, 0, b - 0.05, a + 0.05, h + 0.08, b + 0.05, IRON)
    }
    W.solid(x0, z0, x1 + 0.05, z1 + 0.05, 0, h)
  }
  board(8, -28, 30, -28)
  board(8, -14.5, 17.2, -14.5)
  board(19, -14.5, 30, -14.5)
  board(8, -28, 8, -14.5)
  board(30, -28, 30, -14.5)
  const meshG = [],
    MS = (x0, z0, x1, z1, y0, y1) => meshG.push([x0, z0, x1, z1, y0, y1])
  MS(8, -28, 8, -14.5, 1.15, 3.2)
  MS(30.05, -28, 30.05, -14.5, 1.15, 3.2)
  for (const x of [8.03, 30.05]) for (const z of [-28, -24.6, -21.2, -17.9, -14.5]) g.tube([[x, 0, z], [x, 3.25, z]], 0.035, IRON, { seg: 5 })
  for (const x of [8.03, 30.05]) g.tube([[x, 3.22, -28], [x, 3.22, -14.5]], 0.028, IRON, { seg: 5 })
  for (const [x, s] of [[9.4, -1], [28.6, 1]]) {
    const WH = ['metal', 0xe8e2d4, { k: 1 }]
    g.tube([[x, 0, -22.75], [x, 2.05, -22.75], [x, 2.05, -19.75], [x, 0, -19.75]], 0.05, WH)
    g.tube([[x, 2.05, -22.75], [x + s * 0.8, 0, -22.75]], 0.025, WH)
    g.tube([[x, 2.05, -19.75], [x + s * 0.8, 0, -19.75]], 0.025, WH)
    MS(x + s * 0.62, -22.75, x + s * 0.62, -19.75, 0, 1.7)
    for (const z of [-22.75, -19.75]) W.solid(x - 0.06, z - 0.06, x + 0.06, z + 0.06, 0, 2)
  }
  W.goals = [{ x: 9.4, s: -1 }, { x: 28.6, s: 1 }]
  // --- гаражи и тайный проход со штабом
  g = Z.chunk()
  const GC = [0x6b7f5a, 0x8a5a44, 0x5f7a88, 0x9a8a5c, 0x7a4a3a, 0x64725a, 0x7c8a92]
  for (let i = 0; i < 9; i++) {
    const x = -41 + i * 3.15,
      z0 = -29.9 + 4.2 - 5.6,
      z1 = -25.7,
      c = GC[(i * 3) % 7],
      M = ['metal', c, { k: 0.92 }],
      y = 2.35 + (i % 3) * 0.06
    if (i === 6) continue
    g.box(x, -0.1, z0 + 1, x + 3, y, z1 - 0.04, i % 4 === 1 ? BRICK2 : M, { ao: [0.7, 1], top: ROOF })
    g.box(x - 0.08, y, z0 + 0.9, x + 3.08, y + 0.09, z1 + 0.18, ROOF)
    const D1 = ['profile', GC[(i * 5 + 2) % 7], { k: 1 }]
    for (const s of [0, 1]) {
      const a = x + 0.28 + s * 1.23
      g.box(a, 0.03, z1 - 0.03, a + 1.21, 2.08, z1 + 0.03, i % 2 ? ['metal', GC[(i * 5 + 2) % 7], { k: 0.9 }] : D1)
      for (const h of [0.35, 1.7]) g.box(s ? a + 1.13 : a - 0.02, h, z1 + 0.02, s ? a + 1.25 : a + 0.1, h + 0.14, z1 + 0.06, IRON)
    }
    g.box(x + 1.44, 1, z1 + 0.03, x + 1.58, 1.16, z1 + 0.08, ['rust'])
    W.solid(x - 0.05, z0 + 1, x + 3.05, z1, 0, 3)
  }
  // кирпичная стенка за гаражами: получается закуток
  g.box(-41.2, 0, -33.6, -20.5, 1.9, -33.35, BRICK2, { ao: [0.6, 1] })
  W.solid(-41.2, -33.6, -20.5, -33.35, 0, 2)
  W.solid(-41.3, -33.6, -41.1, -30.2, 0, 2)
  g.box(-41.3, 0, -33.6, -41.1, 1.9, -30.2, BRICK2, { ao: [0.6, 1] })
  // --- трансформаторная будка, помойка, столбы, лавочки
  Z.place('booth', -34, 0, 13.2 - 5.2, 0, 0.0001)
  g = Z.chunk()
  g.box(25.5, 0, -40.6, 29.7, 3.1, -36.8, BRICK2, { ao: [0.65, 1], top: ROOF })
  g.box(25.3, 3.1, -40.8, 29.9, 3.25, -36.6, CONC)
  g.box(26.4, 0.1, -36.82, 27.6, 2.1, -36.76, ['metal', 0x5f6d62])
  D.add('elec', 27, 1.5, -36.74, 0.4, 0.4, 0)
  D.add('tsoi', 25.48, 1.6, -38.7, 2.6, 0.86, -Math.PI / 2)
  W.solid(25.5, -40.6, 29.7, -36.8, 0, 3)
  for (const x of [32, 33.6]) {
    g.box(x, 0.12, -37.6, x + 1.35, 1.15, -36.6, ['metal', 0x4c7358, { k: 0.8 }])
    g.box(x - 0.03, 1.12, -37.63, x + 1.38, 1.18, -36.57, IRON)
  }
  W.solid(32, -37.6, 35, -36.6, 0, 1.2)
  const lamp = (x, z, a = 0, tall = 6.4) => {
    g.cyl(x, 0, z, 0.12, 0.075, tall, CONC, { seg: 8 })
    const dx = Math.sin(a),
      dz = Math.cos(a)
    g.tube([[x, tall - 0.2, z], [x + dx * 0.5, tall + 0.35, z + dz * 0.5], [x + dx * 1.4, tall + 0.45, z + dz * 1.4]], 0.035, IRON, { seg: 6 })
    g.push(x + dx * 1.55, tall + 0.38, z + dz * 1.55, a)
    g.box(-0.13, 0, -0.3, 0.13, 0.12, 0.3, IRON)
    g.box(-0.1, -0.03, -0.24, 0.1, 0, 0.24, ['plaster', 0xffe6b0, { k: 1 }])
    g.pop()
    W.solid(x - 0.13, z - 0.13, x + 0.13, z + 0.13, 0, 5)
    const l = Z.lamps.add(x + dx * 1.5, tall + 0.2, z + dz * 1.5, winter ? 0xffbe84 : 0xffa93e, winter ? 26 : 50, { range: winter ? 13 : 21, cone: 0.12 })
    W.street.push(l)
  }
  lamp(-17, 10.9, 0)
  lamp(1.6, 10.9, 0)
  lamp(19.5, 10.9, 0)
  lamp(-12.6, -9.4, 0.7)
  lamp(9.2, -12.6, -2.4)
  lamp(-26.5, 7.6, 2.6)
  lamp(-24, -22.6, 3.4)
  lamp(35.2, 4, Math.PI / 2, 7.4)
  lamp(35.2, -20, Math.PI / 2, 7.4)
  lamp(35.2, -44, Math.PI / 2, 7.4)
  lamp(44.6, 24, -Math.PI / 2, 7.4)
  lamp(20, -44.4, 3.1)
  lamp(-41, -20, 1.6)
  for (const [x, z, ry] of W.benches) {
    Z.place('bench3', x, 0, z, ry + Math.PI)
    const s = Math.abs(Math.sin(ry)) > 0.5
    W.solid(x - (s ? 0.3 : 0.9), z - (s ? 0.9 : 0.3), x + (s ? 0.3 : 0.9), z + (s ? 0.9 : 0.3), 0, 0.5)
  }
  for (const [x, z, a] of [[-6.4, 9.2, Math.PI], [6.4, 0.4, -Math.PI / 2], [-28.8, -0.8, Math.PI / 2], [-13, 1, Math.PI / 2]]) {
    Z.place('bench3', x, gh(x, z), z, a)
    const s = Math.abs(Math.sin(a)) > 0.5
    W.solid(x - (s ? 0.3 : 0.9), z - (s ? 0.9 : 0.3), x + (s ? 0.3 : 0.9), z + (s ? 0.9 : 0.3), 0, 0.5)
  }
  // стол доминошников
  Z.place('bench1', 13.6, 0, 1.6, 0.3)
  W.solid(12.7, 0.7, 14.5, 2.5, 0, 0.7)
  // --- машины
  const cars = [
    ['vaz2107', -33.5, 15.5, 1.57],
    ['gaz24', -19.4, 15.55, -1.57, 0xd8d0c0],
    ['v2199', -1.8, 15.5, 1.57, 0x9fb0b8],
    ['riva', 13.8, 15.55, 1.57],
    ['uaz2', 30.6, 15.3, -1.57],
    ['gaz21', -43.2, -19, 0.05],
    ['vaz2107', 32.4, -16.5, 0.03, 0xe8c9a0],
    ['v2199', -43, 5.5, 3.1, 0xb06a58],
    ['riva', 3, -31.2, 1.6, 0xa8b8a0],
  ]
  for (const [n, x, z, a, tint] of cars) {
    // зимой «Волга» дяди Серёжи подвижная: её толкают
    const his = winter && x === -19.4
    if (!his) Z.place(n, x, 0.01, z, a, 1, { tint })
    const s = Math.abs(Math.sin(a)) > 0.5
    const box = W.solid(x - (s ? 2.1 : 0.85), z - (s ? 0.85 : 2.1), x + (s ? 2.1 : 0.85), z + (s ? 0.85 : 2.1), 0, 1.4, { car: true })
    if (his) W.volgaBox = box
  }
  W.cars = cars
  // --- остановка и дорога
  {
    // павильон остановки: бетон, волнистая крыша, лавка и объявления
    const C = ['concrete', 0xd2c6a8, { k: 0.8 }],
      B = ['plaster', 0x3f7f9c, { k: 1 }],
      Y = ['plaster', 0xd8a83a, { k: 1 }],
      LV = ['planks', 0x8a4a2c, { k: 0.85 }]
    g.box(32.45, 0, 20.6, 32.62, 2.35, 25.4, C)
    for (const z of [20.6, 25.24]) g.box(32.45, 0, z, 33.75, 2.35, z + 0.16, C)
    g.box(32.625, 0.75, 20.78, 32.635, 1.0, 25.22, B)
    g.box(32.625, 1.02, 20.78, 32.635, 1.12, 25.22, Y)
    for (let i = 0; i < 12; i++) g.box(32.2 + i * 0.19, 2.35 + Math.sin(i * 1.05) * 0.035 + i * 0.012, 20.35, 32.4 + i * 0.19, 2.43 + Math.sin(i * 1.05) * 0.035 + i * 0.012, 25.65, ['profile', 0x5f8fa4, { k: 0.8 }])
    for (const z of [20.75, 25.25]) g.box(34.05, 0, z - 0.05, 34.15, 2.45, z + 0.05, IRON)
    for (const z of [21.4, 23, 24.6]) g.box(32.75, 0, z - 0.05, 33.1, 0.42, z + 0.05, ['concrete', 0x9a9080, { k: 0.8 }])
    for (const x of [32.72, 32.86, 33.0]) g.box(x, 0.42, 21.1, x + 0.11, 0.46, 24.9, LV)
    for (const [n, z, w, h, t] of [['list', 21.5, 0.32, 0.44, 0.03], ['note', 22.0, 0.22, 0.3, -0.05], ['news', 23.6, 0.36, 0.48, 0.02], ['notice', 24.4, 0.3, 0.4, -0.02]]) D.add(n, 32.642, 1.55, z, w, h, Math.PI / 2, { rz: t })
    W.solid(32.4, 20.55, 33.75, 20.8, 0, 2.3)
    W.solid(32.4, 25.2, 33.75, 25.45, 0, 2.3)
    g.cyl(34.4, 0, 20.4, 0.15, 0.19, 0.5, ['metal', 0x6a7a5a, { k: 0.8 }], { seg: 12 })
  }
  W.solid(32.4, 20.6, 32.9, 25.4, 0, 2.3)
  g.tube([[35.5, 0, 20], [35.5, 2.6, 20]], 0.035, IRON)
  D.add('stop', 35.5, 2.15, 19.96, 0.5, 0.67, Math.PI)
  D.add('stop', 35.5, 2.15, 20.04, 0.5, 0.67, 0)
  for (let z = -92; z < 60; z += 6) g.box(39.62, 0.004, z, 39.76, 0.009, z + 2.6, ['plaster', 0xd8d4c4, { k: 1, snow: 0 }], { skip: 'yxXzZ' })
  for (let k = 0; k < 7; k++) g.box(36.4 + k * 1.0, 0.004, -12.6, 36.9 + k * 1.0, 0.009, -9, ['plaster', 0xe0dccb, { k: 1, snow: 0 }], { skip: 'yxXzZ' })
  // большая площадка, мелочи и город до горизонта
  playground(W, { winter })
  extras(W, { winter })
  const more = horizon(W, { winter })
  await Promise.resolve()
  // сетка-рабица
  {
    const p = [],
      n = [],
      u = [],
      ix = []
    for (const [x0, z0, x1, z1, y0, y1] of meshG) {
      const L = Math.hypot(x1 - x0, z1 - z0),
        s = p.length / 3
      p.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0)
      for (let i = 0; i < 4; i++) n.push((z1 - z0) / L, 0, -(x1 - x0) / L)
      u.push(0, 0, L * 4, 0, L * 4, (y1 - y0) * 4, 0, (y1 - y0) * 4)
      ix.push(s, s + 1, s + 2, s, s + 2, s + 3)
    }
    const G2 = new THREE.BufferGeometry()
    G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    G2.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    G2.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    G2.setIndex(ix)
    const m = new THREE.Mesh(G2, lit(new THREE.MeshStandardMaterial({ map: EXTRA.mesh, envMap: Z.env, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6 }), Z.lamps, { key: 'mesh', snow: false }))
    m.castShadow = true
    Z.group.add(m)
  }
  // бельё на ветру
  {
    const p = [],
      n = [],
      c = [],
      u = [],
      ix = [],
      col = new THREE.Color()
    for (const [x, y, z, ry, w, h, k] of W.cloth) {
      col.set(k)
      const cs = Math.cos(ry),
        sn = Math.sin(ry)
      for (let a = 0; a <= 4; a++)
        for (let b = 0; b <= 4; b++) {
          p.push(x + cs * (a / 4 - 0.5) * w, y - (b / 4) * h, z - sn * (a / 4 - 0.5) * w)
          n.push(-sn, 0, -cs)
          u.push(a / 4, b / 4)
          c.push(col.r, col.g, col.b)
        }
      const s = p.length / 3 - 25
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) ix.push(s + a * 5 + b, s + a * 5 + b + 5, s + a * 5 + b + 1, s + a * 5 + b + 5, s + a * 5 + b + 6, s + a * 5 + b + 1)
    }
    const G3 = new THREE.BufferGeometry()
    G3.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    G3.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    G3.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    G3.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
    G3.setIndex(ix)
    const m = new THREE.Mesh(
      G3,
      lit(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: Z.env, side: THREE.DoubleSide, roughness: 0.9 }), Z.lamps, {
        key: 'cloth',
        snow: false,
        wrap: 0.4,
        sway: 'wpos.xyz+=normal*(sin(uTime*2.1+wpos.x*2.+wpos.z*2.+uv.y*2.)*.5+.5)*uv.y*uv.y*.16*uWind;',
        end: 'reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*max(dot(-normal,directionalLights[0].direction),0.)*.22;',
      }),
    )
    m.castShadow = true
    Z.group.add(m)
  }
  // --- деревья
  const T = [
    ['birch', -27.5, -3.5, 1.1], ['birch', -31, -7, 0.95], ['birch', -23.6, -11.5, 1.05], ['birch', -34, -11, 1], ['birch', -38.5, -5, 0.92], ['birch', -22, 1.4, 0.88], ['birch', -39, 0.5, 1.05], ['birch', -25, 8.2, 0.9],
    ['poplar', -20.2, 9.7, 0.95], ['poplar', -3, 9.9, 1.05], ['poplar', 11.6, 9.8, 1], ['poplar', 27.5, 9.6, 1.06], ['poplar', 32.8, 3, 0.96], ['poplar', 33, -27, 1.05], ['poplar', -39, 10, 0.9],
    ['linden', 9.8, -5, 1], ['linden', -19, -9.8, 1.08], ['linden', 20, 2.6, 0.95], ['linden', 25.5, -5.5, 1.1], ['linden', -5, -17, 1.05], ['linden', 3.6, -20.5, 0.95], ['linden', -17.5, -22, 1.1], ['linden', 0, -12.8, 0.8],
    ['poplar', 47.5, 22, 1], ['poplar', 48.5, 33, 1.1], ['poplar', 47, -14, 1.02], ['linden', 47.6, -26, 1.1], ['linden', 9, -44, 1.1], ['birch', 6.4, -52, 1], ['poplar', -47, 24, 1.1], ['poplar', -42, 33, 1.05], ['linden', 52, 44, 1.2], ['linden', -36, 44, 1.2], ['linden', -12, 42, 1.1], ['birch', 3, 41, 1.1], ['poplar', 20, 42, 1], ['poplar', 24, 41.5, 0.95], ['birch', -22, 43, 1.05],
  ]
  const B = []
  for (const [a, b] of [[-31, -28.8], [-19.2, -12.8], [-3.2, 3.2], [12.8, 19.2], [28.8, 31]]) for (let x = a + 0.7; x < b - 0.4; x += 1.7 + r() * 1.6) B.push(['bush', x, 18.6 + r() * 0.5, 0.65 + r() * 0.4])
  for (const [x, z] of [[-17.8, 10], [6.5, 9.8], [-45.2, 15.5], [31.4, 27], [31, 18.6], [-37, 11], [-20, -13.6], [-9, -13], [7, -30.6], [12.6, -31], [-13.8, -26.4], [-43.8, -32.8]]) B.push(['bush', x, z, 0.8 + r() * 0.6])
  T.push(...more)
  for (const [k, x, z, s] of T) if (Math.abs(x) < 60 && z > -60 && z < 60) W.solid(x - 0.2 * s, z - 0.2 * s, x + 0.2 * s, z + 0.2 * s, 0, 4)
  Z.group.add(trees([...T, ...B], Z.mat, Z.env, Z.lamps, winter, q.leaves))
  // зарубки на берёзе
  W.birch = [-27.5, -3.5]
  const gg = Z.geo
  for (const y of [1.18, 1.3]) gg.push(-27.5, y + gh(-27.5, -3.5), -3.5, 0.6).box(-0.075, 0, 0.128, 0.075, 0.022, 0.15, ['oldwood', 0x3a2618, { k: 1 }]).pop()
  if (!winter) {
    const m = grass(map, Z.lamps, Z.env, q.grass)
    if (m) Z.group.add(m)
  }
  await Z.finish(packs)
  // границы района
  W.solid(-60, 32, -32, 33, 0, 9)
  W.solid(32, 31, 33, 60, 0, 9)
  W.solid(-60, 16.9, -32, 20, 0, 9)
  W.solid(50, -100, 52, -6.2, 0, 9)
  W.solid(50, 14.2, 52, 100, 0, 9)
  W.solid(-60, -96, -58, 60, 0, 9)
  W.solid(35, 40, 52, 41, 0, 9)
  W.solid(-60, -60, 12, -58.5, 0, 9)
  W.solid(-60, -53, -38, -52, 0, 9)
  W.solid(-46.2, -40, -38, -32.8, 0, 9)
  W.solid(10, -58, 11, -40, 0, 0)
}
