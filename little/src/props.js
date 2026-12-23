// Подвижные предметы двора: штаб, капсула, снеговик, велосипед, кот, голуби, проезжающие машины
import * as THREE from 'three'
import { Geo, Decals } from './kit.js'
import { gh } from './veg.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const FORT = [-35.6, -31.9],
  ICE = [2.2, 13.5, 9.6, 14.6],
  BIRCH = [-27.5, -3.5],
  KEY = [2.0, 6.9]
export function props(W, { winter }) {
  const Z = W.zones.out,
    P = (W.P = {})
  const put = (name, fn, show = true, dec) => {
    const g = new Geo(),
      G = new THREE.Group(),
      d = new Decals()
    fn(g, d)
    const m = g.mesh(Z.mat)
    if (m) G.add(m)
    const q = d.mesh(Z.dmat)
    if (q) G.add(q)
    G.visible = show
    Z.group.add(G)
    return (P[name] = G)
  }
  const [fx, fz] = FORT,
    LID = ['polish', 0x4a2616, { k: 0.8, gloss: 0.5 }],
    OW = ['oldwood', 0x9a7a55, { k: 0.6 }]
  put('lid', (g, d) => {
    g.push(fx + 1.8, 0, -30.42, 0, 0.2)
    g.box(-0.78, 0.02, -0.03, 0.78, 1.32, 0.02, LID)
    g.pop()
  })
  // штаб: стены из дверцы и ящиков, крыша из крышки пианино
  put(
    'fort',
    (g, d) => {
      const s = winter ? 0.12 : 0
      for (const x of [-0.95, 0.95]) for (const z of [-0.75, 0.75]) g.box(fx + x - 0.04, 0, fz + z - 0.04, fx + x + 0.04, 1.34 + (z > 0 ? 0 : 0.16), fz + z + 0.04, OW)
      for (let i = 0; i < 9; i++) g.box(fx - 0.98, 0.02 + i * 0.145, fz - 0.8, fx + 0.98, 0.15 + i * 0.145, fz - 0.76, OW), g.box(fx - 1.0, 0.02 + i * 0.145, fz - 0.78, fx - 0.96, 0.15 + i * 0.145, fz + 0.76, ['planks', [0x8fa39a, 0xb08a5a][i % 2], { k: 0.6 }])
      g.push(fx, 1.44, fz, 0, 0.1)
      g.box(-1.14, 0, -0.98, 1.14, 0.045, 0.95, LID)
      g.pop()
      g.box(fx + 0.93, 0, fz - 0.76, fx + 0.99, 1.1, fz + 0.1, ['cloth', 0x7a8fa8, { k: 0.9 }])
      g.box(fx - 0.85, 0.05, fz - 0.68, fx + 0.85, 0.2, fz - 0.05, ['cloth', 0x6a5a4a, { k: 0.8 }])
      g.box(fx - 0.86, 0, fz + 0.2, fx - 0.4, 0.36, fz + 0.62, ['planks', 0xb08a5a, { k: 0.8 }])
      for (const x of [-0.95, 0.95]) g.tube([[fx + x - 0.07, 1.33, fz + 0.74], [fx + x, 1.42, fz + 0.82], [fx + x + 0.07, 1.33, fz + 0.75], [fx + x, 1.26, fz + 0.82], [fx + x - 0.07, 1.33, fz + 0.74]], 0.012, ['cloth', 0xf0ead8, { k: 1 }], { seg: 5 })
      d.add('sv84', fx - 0.25, 1.52, fz + 0.985, 0.001, 0.001, 0)
      if (s) g.push(fx, 1.5, fz, 0, 0.1).box(-1.15, 0, -1, 1.15, s, 0.97, ['snow']).pop()
    },
    winter,
  )
  put('carve', (g, d) => d.add('sv84', fx + 1.8, 0.85, -30.32, 0.9, 0.42, 0, { rx: 0.2 }))
  // жестянка из-под чая
  const tin = (g) => {
    g.box(-0.095, 0, -0.065, 0.095, 0.15, 0.065, ['metal', 0xa8322a, { k: 1, gloss: 0.45 }])
    g.box(-0.1, 0.15, -0.07, 0.1, 0.178, 0.07, ['metal', 0xd8a83c, { k: 1, gloss: 0.5 }])
    g.box(-0.097, 0.05, -0.067, 0.097, 0.1, 0.067, ['metal', 0xd8a83c, { k: 1, gloss: 0.5 }])
  }
  put('tin', tin, false)
  put('mound', (g) => {
    g.push(BIRCH[0] + 0.55, gh(...BIRCH) - 0.02, BIRCH[1] + 0.75)
    g.cyl(0, 0, 0, 0.42, 0.12, 0.13, ['dirt', 0x5a3f26, { k: 0.7 }], { seg: 11 })
    g.pop()
  }, false)
  put('hole', (g) => {
    g.push(BIRCH[0] + 0.55, gh(...BIRCH) + 0.12, BIRCH[1] + 0.75)
    g.cyl(0, 0, 0, 0.33, 0.33, 0.006, ['dirt', 0x2e2014, { k: 0.85, snow: 0 }], { seg: 14 })
    for (let i = 0; i < 11; i++) g.push(Math.cos(i * 1.1) * 0.42, 0, Math.sin(i * 1.1) * 0.42, i).cyl(0, 0, 0, 0.11, 0.03, 0.09, ['dirt', 0x4a3420, { k: 0.8, snow: 0.05 }], { seg: 7 }).pop()
    g.pop()
  }, false)
  const by = gh(...BIRCH)
  put('ribbon', (g) => g.tube([[-27.33, by + 1.5, -3.36], [-27.2, by + 1.42, -3.3], [-27.24, by + 1.2, -3.27], [-27.17, by + 1.02, -3.3]], 0.013, ['cloth', 0x2f5fc0, { k: 1 }], { seg: 5 }), false)
  put('lace', (g) => g.tube([[-27.33, by + 1.5, -3.36], [-27.2, by + 1.42, -3.3], [-27.24, by + 1.15, -3.27], [-27.17, by + 0.95, -3.3]], 0.007, ['cloth', 0xe9e2d0, { k: 1 }], { seg: 5 }), false)
  put('key', (g) => {
    g.push(KEY[0], 0.02, KEY[1], 0.7, 0, 0)
    g.box(-0.09, 0, -0.011, 0.09, 0.012, 0.011, ['metal', 0xc8c8c4, { gloss: 0.7 }])
    for (const s of [-1, 1]) for (const k of [-1, 1]) g.box(s * 0.09 - 0.008, 0, k * 0.017 - 0.007, s * 0.09 + s * 0.026 + 0.008, 0.013, k * 0.017 + 0.007, ['metal', 0xc8c8c4, { gloss: 0.7 }])
    g.pop()
  }, !winter)
  W.item('fort', 'Крышка от пианино', fx + 0.6, 0.9, fz + 0.4, 1.0)
  W.item('tree', 'Берёза с зарубками', BIRCH[0] + 0.25, by + 0.9, BIRCH[1] + 0.35, 0.8)
  W.item('key', 'Ключ на десять', KEY[0], 0.08, KEY[1], 0.5, { on: !winter })
  W.item('hop', 'Классики', -13.4, 0.1, 13.6, 0.4)
  W.item('busstop', 'Расписание', 35.5, 1.7, 20, 0.7)
  W.item('board', 'Объявления', -6.55, 1.5, 19.9, 0.5)
  W.item('garage', 'Гараж', -31, 1.1, -25.6, 0.6)
  for (const [x, z, a] of [[-6.4, 9.2, Math.PI], [6.4, 0.4, -Math.PI / 2], [-28.8, -0.8, Math.PI / 2], [-13, 1, Math.PI / 2], [-10.6, 18.5, Math.PI]]) W.item('bench', 'Посидеть', x, gh(x, z) + 0.45, z, 0.6, { seat: [x, gh(x, z), z, a + Math.PI, 0.45] })
  for (const [i, s] of W.swings.entries()) W.item('swing', 'Покачаться', s.x, 0.6, s.z, 0.6, { swing: s })
  if (winter) {
    put('snowman', (g) => {
      const S = ['snow', 0xf2f5fa, { k: 0.5 }]
      const ball = (y, r) => {
        const n = 6
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i / n) * Math.PI,
            b = -Math.PI / 2 + ((i + 1) / n) * Math.PI
          g.cyl(1.0, y + Math.sin(a) * r, 8.8, Math.cos(a) * r, Math.cos(b) * r, (Math.sin(b) - Math.sin(a)) * r, S, { seg: 14, caps: false })
        }
      }
      ball(0.4, 0.46)
      ball(1.0, 0.33)
      g.tube([[0.75, 1.05, 8.8], [0.4, 1.3, 8.7]], 0.014, ['bark'], { seg: 5 })
      g.tube([[1.25, 1.05, 8.8], [1.62, 1.22, 8.95]], 0.014, ['bark'], { seg: 5 })
    })
    W.solid(0.6, 8.4, 1.4, 9.2, 0, 1.4)
    put('snowhead', (g) => {
      const n = 6
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / n) * Math.PI,
          b = -Math.PI / 2 + ((i + 1) / n) * Math.PI
        g.cyl(1.0, 1.48 + Math.sin(a) * 0.22, 8.8, Math.cos(a) * 0.22, Math.cos(b) * 0.22, (Math.sin(b) - Math.sin(a)) * 0.22, ['snow', 0xf2f5fa, { k: 0.5 }], { seg: 12, caps: false })
      }
      for (const s of [-0.08, 0.08]) g.box(1 + s - 0.016, 1.52, 8.575, 1 + s + 0.016, 1.552, 8.61, ['leather', 0x111111, { k: 1 }])
      g.push(1.0, 1.47, 8.6, 0, -Math.PI / 2).cyl(0, 0, 0, 0.028, 0.004, 0.17, ['plaster', 0xd9691e, { k: 1 }], { seg: 7 }).pop()
      g.cyl(1.0, 1.64, 8.8, 0.17, 0.13, 0.17, ['metal', 0x8a8f94, { k: 1 }], { seg: 12 })
    }, false)
    const [a, b, c, d] = ICE
    put('ice', (g) => g.box(a, 0.02, b, c, 0.062, d, ['ice', undefined, { snow: 0, gloss: 0.5 }]))
  }
  // следы кед у штаба и ящик-сиденье
  W.item('fortsit', 'Залезть в штаб', fx - 0.1, 0.7, fz + 0.1, 0.8, { on: winter, seat: [fx - 0.05, 0.02, fz - 0.35, Math.PI, 0.22] })
}
export async function movers(W, packs, { winter }) {
  const Z = W.zones.out
  const bike = (W.bike = await Z.solo(packs, 'bike2'))
  bike.position.set(-4.2, 0, 17.4)
  bike.rotation.set(0, 0.3, 0, 'YXZ')
  bike.rotation.x = 0.12
  bike.visible = !winter
  W.bikeItem = W.item('bike', 'Велосипед', -4.2, 0.8, 17.4, 0.7, { on: !winter })
  const ball = (W.ballMesh = await Z.solo(packs, 'ball1'))
  ball.visible = !winter
  const cat = (W.cat = await Z.solo(packs, 'cat1'))
  // рыжая Муська: чёрная шерсть модели перекрашена
  cat.traverse((o) => o.material && o.material.color.setRGB(9, 3.6, 1.1))
  cat.position.set(-33.4, 0, -32.6)
  cat.rotation.y = -0.6
  W.catItem = W.item('cat', 'Муська', -33.4, 0.25, -32.6, 0.6)
  // голуби
  const flock = (W.flock = [])
  for (let i = 0; i < (winter ? 5 : 9); i++) {
    const b = await Z.solo(packs, 'pigeon1')
    const h = [15 + Math.sin(i * 2.3) * 1.6, 11.7 + Math.cos(i * 3.1) * 1.1]
    b.position.set(h[0], 0, h[1])
    b.rotation.order = 'YXZ'
    b.rotation.y = i * 2.1
    flock.push({ m: b, h, t: i * 0.7, fly: 0, a: i * 2.1 })
  }
  if (winter) {
    const v = (W.volga = await Z.solo(packs, 'gaz24', 0xd8d0c0))
    v.position.set(-19.4, 0.03, 15.55)
    v.rotation.y = -1.57
  }
  // машины на дороге
  W.traffic = []
  for (const [n, x, dir, tint, t] of [['gaz24', 41.6, 1, 0xe8d8b0, 4], ['vaz2107', 37.8, -1, 0xd8e0e8, 11], ['izh2715', 41.6, 1, 0xf0e0c0, 22], ['uaz2', 37.8, -1, undefined, 31]]) {
    const m = await Z.solo(packs, n, tint)
    m.rotation.y = dir > 0 ? 0 : Math.PI
    m.visible = false
    const l = [Z.lamps.add(x, 0.9, 0, 0xffe0a8, 9, { range: 13 })]
    l[0].on = 0
    W.traffic.push({ m, x, dir, t, z: dir > 0 ? -94 : 64, on: false, l, odo: 0 })
  }
}
