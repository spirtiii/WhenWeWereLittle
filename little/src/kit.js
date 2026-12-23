// Конструктор геометрии: всё складывается в один буфер на участок (мало вызовов отрисовки)
import * as THREE from 'three'
import { LAYER, DECOR } from './mat.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
export class Geo {
  constructor() {
    this.p = []
    this.n = []
    this.u = []
    this.l = []
    this.c = []
    this.i = []
    this.m = new THREE.Matrix4()
    this.st = []
    this.solid = null
  }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.st.push(this.m.clone())
    this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
    return this
  }
  pop() {
    this.m = this.st.pop()
    return this
  }
  // mat: 'brick' | ['brick', 0xrrggbb, {k, snow, ao, gloss, s, rot}]
  mat(m) {
    const [name, col, o = {}] = Array.isArray(m) ? m : [m]
    return { layer: LAYER[name] ?? 0, col: col === undefined ? [255, 255, 255, 0] : [...hex(col), (o.k ?? 1) * 255], snow: o.snow ?? 1, ao: o.ao ?? 1, gloss: o.gloss ?? 0, s: o.s ?? 1, rot: o.rot || 0, uv: o.uv }
  }
  vert(v, n, u, w, m, ao = 1) {
    const a = v.clone().applyMatrix4(this.m),
      b = n.clone().transformDirection(this.m)
    this.p.push(a.x, a.y, a.z)
    this.n.push(b.x, b.y, b.z)
    this.u.push(m.rot ? w * m.s : u * m.s, m.rot ? u * m.s : w * m.s)
    this.l.push(m.layer, m.snow * 255, m.ao * ao * 255, m.gloss * 255)
    this.c.push(...m.col)
    return this.p.length / 3 - 1
  }
  // четыре угла против часовой, uv в метрах
  quad(a, b, c, d, mt, ao = [1, 1, 1, 1], uv) {
    const m = mt.col ? mt : this.mat(mt),
      n = V().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(),
      w = b.distanceTo(a),
      h = d.distanceTo(a),
      q = uv || (m.uv ? [0, 0, m.uv[0], m.uv[1]] : null) || [0, 0, w, h]
    const k = [this.vert(a, n, q[0], q[1], m, ao[0]), this.vert(b, n, q[2], q[1], m, ao[1]), this.vert(c, n, q[2], q[3], m, ao[2]), this.vert(d, n, q[0], q[3], m, ao[3])]
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3])
  }
  // параллелепипед от минимума к максимуму; skip — какие грани не нужны (букв: x X y Y z Z)
  box(x0, y0, z0, x1, y1, z1, mt, { skip = '', top, ao = [1, 1] } = {}) {
    const m = this.mat(mt),
      t = top ? this.mat(top) : m,
      [a, b] = ao,
      A = [a, a, b, b]
    const P = (x, y, z) => V(x, y, z)
    if (!skip.includes('Z')) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), m, A, m.uv ? null : [x0, y0, x1, y1])
    if (!skip.includes('z')) this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), m, A, m.uv ? null : [-x1, y0, -x0, y1])
    if (!skip.includes('X')) this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), m, A, m.uv ? null : [-z1, y0, -z0, y1])
    if (!skip.includes('x')) this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), m, A, m.uv ? null : [z0, y0, z1, y1])
    if (!skip.includes('Y')) this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), t, [b, b, b, b], t.uv ? null : [x0, -z1, x1, -z0])
    if (!skip.includes('y')) this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), m, [a * 0.6, a * 0.6, a * 0.6, a * 0.6], m.uv ? null : [x0, z0, x1, z1])
    return this
  }
  // короб с центром основания и размерами
  cube(x, y, z, w, h, d, mt, o) {
    return this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, mt, o)
  }
  // цилиндр/конус вдоль Y
  // шар, чуть неровный: снежный ком слеплен руками
  ball(x, y, z, r, mt, { seg = 22, rows = 14, lump = 0 } = {}) {
    const m = this.mat(mt),
      s = this.p.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2,
          b = (j / rows - 0.5) * Math.PI,
          n = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)),
          k = r * (1 + lump * (Math.sin(n.x * 5 + y * 9) * Math.sin(n.y * 6 + x) + Math.sin(n.z * 7 + y * 4)) * 0.5)
        this.vert(V(x + n.x * k, y + n.y * k, z + n.z * k), n, a * r, b * r, m)
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const k = s + j * (seg + 1) + i
        this.i.push(k, k + seg + 1, k + seg + 2, k, k + seg + 2, k + 1)
      }
    return this
  }
  cyl(x, y, z, r0, r1, h, mt, { seg = 10, caps = true, arc = Math.PI * 2 } = {}) {
    const m = this.mat(mt),
      s = this.p.length / 3
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * arc,
        c = Math.cos(a),
        d = Math.sin(a),
        n = V(c, (r0 - r1) / h, d).normalize()
      this.vert(V(x + c * r0, y, z + d * r0), n, a * Math.max(r0, 0.02), 0, m)
      this.vert(V(x + c * r1, y + h, z + d * r1), n, a * Math.max(r0, 0.02), h, m)
    }
    for (let i = 0; i < seg; i++) {
      const k = s + i * 2
      this.i.push(k, k + 1, k + 3, k, k + 3, k + 2)
    }
    if (caps)
      for (const [yy, r, up] of [
        [y + h, r1, 1],
        [y, r0, -1],
      ]) {
        if (r < 0.001) continue
        const c = this.vert(V(x, yy, z), V(0, up, 0), 0, 0, m)
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * arc
          this.vert(V(x + Math.cos(a) * r, yy, z + Math.sin(a) * r), V(0, up, 0), Math.cos(a) * r, Math.sin(a) * r, m)
        }
        for (let i = 0; i < seg; i++) up > 0 ? this.i.push(c, c + i + 2, c + i + 1) : this.i.push(c, c + i + 1, c + i + 2)
      }
    return this
  }
  // труба по точкам
  tube(pts, r, mt, { seg = 6, closed = false } = {}) {
    const m = this.mat(mt),
      P = pts.map((p) => V(...p)),
      s = this.p.length / 3,
      N = P.length
    let len = 0,
      up = V(0, 1, 0)
    for (let i = 0; i < N; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(N - 1, i + 1)],
        t = b.clone().sub(a).normalize()
      if (Math.abs(t.dot(up)) > 0.95) up = V(1, 0, 0.01).normalize()
      const x = V().crossVectors(up, t).normalize(),
        y = V().crossVectors(t, x)
      up = y.clone()
      if (i) len += P[i].distanceTo(P[i - 1])
      const R = Array.isArray(r) ? r[i] : r
      for (let j = 0; j <= seg; j++) {
        const q = (j / seg) * Math.PI * 2,
          n = x.clone().multiplyScalar(Math.cos(q)).addScaledVector(y, Math.sin(q))
        this.vert(P[i].clone().addScaledVector(n, R), n, (j / seg) * R * 6.28, len, m)
      }
    }
    for (let i = 0; i < N - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = s + i * (seg + 1) + j,
          b = a + seg + 1
        this.i.push(a, a + 1, b + 1, a, b + 1, b)
      }
    return this
  }
  // выдавленный многоугольник [x,z] на высоту
  prism(pts, y, h, mt, top) {
    const m = this.mat(mt),
      t = top ? this.mat(top) : m,
      n = pts.length
    let L = 0
    for (let i = 0; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      this.quad(V(b[0], y, b[1]), V(a[0], y, a[1]), V(a[0], y + h, a[1]), V(b[0], y + h, b[1]), m, undefined, [L + l, y, L, y + h])
      L += l
    }
    const f = THREE.ShapeUtils.triangulateShape(
        pts.map((p) => new THREE.Vector2(...p)),
        [],
      ),
      s = this.p.length / 3
    for (const p of pts) this.vert(V(p[0], y + h, p[1]), V(0, 1, 0), p[0], p[1], t)
    const area = THREE.ShapeUtils.area(pts.map((p) => new THREE.Vector2(...p)))
    for (const q of f) area > 0 ? this.i.push(s + q[0], s + q[2], s + q[1]) : this.i.push(s + q[0], s + q[1], s + q[2])
    return this
  }
  build() {
    const g = new THREE.BufferGeometry(),
      n = this.p.length / 3
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2))
    g.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(this.l), 4, true))
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true))
    g.setIndex(n > 65535 ? this.i : new THREE.BufferAttribute(new Uint16Array(this.i), 1))
    g.computeBoundingSphere()
    return g
  }
  mesh(mat, cast = true) {
    if (!this.i.length) return null
    const m = new THREE.Mesh(this.build(), mat)
    m.castShadow = cast
    m.receiveShadow = true
    m.matrixAutoUpdate = false
    return m
  }
}
// Картинки из атласа: вывески, плакаты, книги, упаковки
export class Decals {
  constructor() {
    this.p = []
    this.n = []
    this.u = []
    this.i = []
    this.m = new THREE.Matrix4()
  }
  // центр, ширина, высота, поворот; flat=true — лежит на земле
  add(name, x, y, z, w, h, ry = 0, { rx = 0, rz = 0, crop } = {}) {
    const r = DECOR.r[name]
    if (!r) throw new Error('нет картинки ' + name)
    const [W, H] = DECOR.size,
      m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z).premultiply(this.m),
      s = this.p.length / 3,
      n = V(0, 0, 1).transformDirection(m)
    let [a, b, c, d] = [r[0] / W, r[1] / H, (r[0] + r[2]) / W, (r[1] + r[3]) / H]
    if (crop) [a, b, c, d] = [a + (c - a) * crop[0], b + (d - b) * crop[1], a + (c - a) * crop[2], b + (d - b) * crop[3]]
    for (const [X, Y, u, v] of [
      [-0.5, -0.5, a, d],
      [0.5, -0.5, c, d],
      [0.5, 0.5, c, b],
      [-0.5, 0.5, a, b],
    ]) {
      const q = V(X * w, Y * h, 0).applyMatrix4(m)
      this.p.push(q.x, q.y, q.z)
      this.n.push(n.x, n.y, n.z)
      this.u.push(u, v)
    }
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3)
    return this
  }
  // коробка с этикеткой со всех сторон
  pack(name, x, y, z, w, h, d, ry = 0) {
    const c = Math.cos(ry),
      s = Math.sin(ry)
    this.add(name, x + (s * d) / 2, y + h / 2, z + (c * d) / 2, w, h, ry)
    this.add(name, x + (c * w) / 2, y + h / 2, z - (s * w) / 2, d, h, ry + Math.PI / 2, { crop: [0, 0.6, 0.6, 1] })
    this.add(name, x - (c * w) / 2, y + h / 2, z + (s * w) / 2, d, h, ry - Math.PI / 2, { crop: [0, 0.6, 0.6, 1] })
    this.add(name, x, y + h, z, w, d, ry, { rx: -Math.PI / 2, crop: [0, 0.62, 0.6, 0.98] })
    return this
  }
  mesh(mat) {
    if (!this.i.length) return null
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2))
    g.setIndex(this.i)
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true
    return m
  }
}
