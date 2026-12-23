// Подъезд и квартира героя: стоят внутри дома, вид из окон настоящий
import * as THREE from 'three'
import { FL } from './town.js'
import { lit, U, EXTRA } from './mat.js'
import { Geo } from './kit.js'
import { cozy } from './home.js'
// морозные «перья» на стекле: растут от краёв створки, к углам гуще
let fernTex
function ferns() {
  if (fernTex) return fernTex
  const N = 512,
    c = document.createElement('canvas'),
    x = c.getContext('2d')
  c.width = c.height = N
  x.fillStyle = '#000'
  x.fillRect(0, 0, N, N)
  x.lineCap = 'round'
  let seed = 7
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const leaf = (px, py, a, len, w, lv) => {
    const n = Math.max(4, Math.round(len / (lv ? 5 : 6))),
      bend = (R() - 0.5) * (lv ? 0.5 : 1.3)
    for (let i = 0; i < n; i++) {
      const t = i / n,
        s = len / n,
        qx = px + Math.cos(a) * s,
        qy = py + Math.sin(a) * s,
        v = Math.round(255 * (0.3 + 0.55 * (1 - t)) * (lv === 2 ? 0.7 : 1))
      x.strokeStyle = `rgba(${v},${v},${v},.8)`
      x.lineWidth = Math.max(0.5, w * (1 - t))
      x.beginPath()
      x.moveTo(px, py)
      x.lineTo(qx, qy)
      x.stroke()
      if (lv < 2 && i > 0) for (const d of [-1, 1]) leaf(qx, qy, a + d * (0.85 + R() * 0.25), len * (lv ? 0.2 : 0.3) * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.85)), w * 0.5, lv + 1)
      px = qx
      py = qy
      a += bend / n
    }
  }
  for (let i = 0; i < 34; i++) {
    const k = R(),
      low = k < 0.5,
      side = k < 0.75 ? 0 : 1
    const px = low ? R() * N : side * N,
      py = low ? N : N * (0.25 + 0.75 * Math.sqrt(R())),
      a = low ? -Math.PI / 2 + (R() - 0.5) * 1.3 : (side ? Math.PI : 0) + (side ? 1 : -1) * (0.2 + R() * 0.7)
    leaf(px, py, a, N * (low ? 0.16 + R() * 0.3 : 0.12 + R() * 0.18), 2.6, 0)
  }
  fernTex = new THREE.CanvasTexture(c)
  fernTex.wrapS = THREE.RepeatWrapping
  fernTex.generateMipmaps = true
  fernTex.minFilter = THREE.LinearMipmapLinearFilter
  return fernTex
}
const WH = ['plaster', 0xe8e1d2, { k: 0.95 }],
  CEIL = ['plaster', 0xf0ebe0, { k: 0.95 }],
  WOOD = ['oak', 0x8d5a34, { k: 0.7, gloss: 0.15 }],
  PAINTW = ['oldwood', 0xe6dfcf, { k: 0.92, gloss: 0.2 }],
  DARK = ['polish', 0x5a3320, { k: 0.75, gloss: 0.25 }],
  GREEN = ['plaster', 0x6f9079, { k: 1, gloss: 0.3 }],
  CONC = ['concrete', 0x9a9384, { k: 0.85 }]
export function room(W, zone, name, b, y, h, { floor, ceil = CEIL, wall, skirt, probe }) {
  const Z = W.zones[zone],
    g = Z.geo,
    [x0, z0, x1, z1] = b
  g.box(x0, y - 0.12, z0, x1, y, z1, floor, { skip: 'xXzZy' })
  g.box(x0, y + h, z0, x1, y + h + 0.05, z1, ceil, { skip: 'xXzZY' })
  W.floor(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, y)
  ;(W.rooms ??= []).push({ zone, name, x0, z0, x1, z1, y0: y - 0.3, y1: y + h + 0.1, probe: new THREE.Vector3(...(probe || [(x0 + x1) / 2, y + 1.35, (z0 + z1) / 2])) })
}
// окно изнутри: откосы, подоконник, створки на петлях, батарея, тюль и шторы на карнизе; зимой морозный узор
// open: сколько створок открывается; локально +z смотрит внутрь комнаты
export function innerWindow(W, zone, x, y, z, w, h, dir, { curtain, rad = true, tulle = true, sill = 0.24, open = 0 } = {}) {
  const Z = W.zones[zone],
    g = Z.geo,
    turn = dir > 0 ? 0 : Math.PI,
    F = ['oldwood', 0xeae4d6, { k: 0.95, gloss: 0.25 }],
    BR = ['metal', 0xb9a47a, { gloss: 0.6 }]
  g.push(x, y, z, turn)
  for (const s of [-1, 1]) g.box(s > 0 ? w / 2 : -w / 2 - 0.02, 0, -0.2, s > 0 ? w / 2 + 0.02 : -w / 2, h, 0.004, WH)
  g.box(-w / 2, h, -0.2, w / 2, h + 0.02, 0.004, WH)
  g.box(-w / 2 - 0.1, -0.045, -0.2, w / 2 + 0.1, 0, sill, PAINTW)
  // коробка
  for (const [a, b, c, d] of [[-w / 2, 0, w / 2, 0.035], [-w / 2, h - 0.035, w / 2, h], [-w / 2, 0.035, -w / 2 + 0.035, h - 0.035], [w / 2 - 0.035, 0.035, w / 2, h - 0.035]]) g.box(a, b, -0.19, c, d, -0.12, F)
  g.pop()
  const c = Math.cos(turn)
  // створка: s — сторона петли, рисуется от петли к середине
  const sash = (G, s) => {
    const L = w / 2 - 0.035,
      B = (a, b, p, q) => G.box(Math.min(-s * a, -s * p), b, -0.025, Math.max(-s * a, -s * p), q, 0.025, F)
    B(0, 0.04, L, 0.1)
    B(0, h - 0.1, L, h - 0.04)
    B(0, 0.1, 0.06, h - 0.1)
    B(L - 0.055, 0.1, L, h - 0.1)
    G.box(-s * (L - 0.03) - 0.012, h * 0.42, 0.025, -s * (L - 0.03) + 0.012, h * 0.42 + 0.1, 0.055, BR)
  }
  const glass = (u0) =>
    lit(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 1, roughness: 0.05, envMap: Z.env, depthWrite: false, side: THREE.DoubleSide }), Z.lamps, {
      key: 'pane',
      snow: false,
      uniforms: { uFern: { value: ferns() }, uHalf: { value: u0 } },
      color: `{vec2 e=vec2(abs(vUv2.x-.5)*2.,vUv2.y);float edge=min((1.-e.x)*${f(w / 4)},min(vUv2.y,1.-vUv2.y)*${f(h)}+vUv2.y*.1);float fr=uSnow*smoothstep(.42+.3*ns(vUv2*vec2(.3,.5)+uHalf),.0,edge);float fern=texture2D(uFern,vec2(vUv2.x+uHalf,vUv2.y)).r;float k=uSnow*clamp(fern*(.35+fr*.75)+fr*fr*.5,0.,.95);diffuseColor=vec4(mix(vec3(.55,.6,.62),vec3(.74,.84,.98),min(1.,k*2.)),k+.045);}`,
      vert: 'varying vec2 vUv2;',
      vmain: 'vUv2=uv;',
      frag: 'varying vec2 vUv2;uniform sampler2D uFern;uniform float uHalf;',
      rough: 'roughnessFactor=.08+.6*step(.2,diffuseColor.a);',
    })
  const P = { t: 0, a: 0, d: 0, dt: 0, x, y, z, w, h, c, sash: [], cloth: [], zone }
  for (const [i, s] of [-1, 1].entries()) {
    const piv = new THREE.Group(),
      G = new Geo(),
      L = w / 2 - 0.035,
      gm = new THREE.Mesh(new THREE.PlaneGeometry(L, h - 0.1), glass(i * 0.5))
    sash(G, s)
    piv.position.set(x + c * s * (w / 2 - 0.035), y, z - c * 0.145)
    piv.rotation.y = turn
    gm.position.set((-s * L) / 2, h / 2, 0)
    gm.renderOrder = 5
    piv.add(G.mesh(Z.mat), gm)
    Z.group.add(piv)
    // правая створка есть всегда, левая открывается, если на подоконнике пусто
    if (open === 2 || (open === 1 && s > 0)) P.sash.push({ piv, s })
  }
  if (rad) Z.place('rad1', x, y - 0.72, z + c * 0.08, turn, 1.05)
  // ткань висит от края к середине: сдвигается к своему краю, собираясь в складки
  const cloth = (mat, s, x0, x1, amp, zz, y0, y1, key, wind, min) => {
    const n = 26,
      m0 = 8,
      p = [],
      u = [],
      ix = [],
      L = Math.abs(x1 - x0),
      e = new THREE.BufferGeometry()
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m0; j++) {
        p.push(0, 0, 0)
        u.push((i / n) * L * 1.35, j / m0)
      }
    for (let i = 0; i < n; i++) for (let j = 0; j < m0; j++) ix.push(i * 9 + j, i * 9 + j + 9, i * 9 + j + 1, i * 9 + j + 9, i * 9 + j + 10, i * 9 + j + 1)
    e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    e.setIndex(ix)
    const set = (k) => {
      // k: 1 — закрыто, 0 — собрано у края
      const A = e.attributes.position,
        q = min + (1 - min) * k,
        deep = amp * (1 + (1 - k) * 0.9)
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m0; j++) {
          const t = i / n,
            v = j / m0,
            r = t * L
          A.setXYZ(i * 9 + j, x + c * (x0 + (x1 - x0) * t * q), y1 + (y0 - y1) * v, z + c * (zz + Math.sin(r * 21 + Math.sin(t * 9 + s) * 1.2) * deep * (0.55 + v * 0.45)))
        }
      A.needsUpdate = true
      e.computeVertexNormals()
    }
    set(1)
    e.computeBoundingSphere()
    const m = new THREE.Mesh(
      e,
      lit(mat, Z.lamps, {
        key: 'curt' + key,
        snow: false,
        wrap: 0.5,
        vert: 'varying vec2 vCu;',
        vmain: 'vCu=uv;',
        frag: 'varying vec2 vCu;',
        color: key === 'tulle' ? '{float fo=.5+.5*sin(vCu.x*15.6);vec2 q=vec2(vCu.x*7.,vCu.y*9.);vec2 c0=fract(q)-.5;float fl=smoothstep(.3,.22,length(c0)*(1.+.35*cos(atan(c0.y,c0.x)*5.)))*step(.62,vCu.y);float hem=step(.965,vCu.y);diffuseColor.a=clamp(.16+.2*fo+.34*fl+.4*hem,0.,.8);}' : '{float band=smoothstep(.02,.0,abs(vCu.y-.9)-.012);diffuseColor.rgb*=mix(1.,.72,band);}',
        sway: `wpos.z+=${f(c)}*(sin(uTime*1.3+wpos.x*2.2)*.5+.5)*uv.y*uv.y*${f(wind)}*(1.-uSnow*.8);`,
        end: `{float bk=max(dot(-normal,directionalLights[0].direction),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*bk*${key === 'tulle' ? '.16' : '.16'}*(1.-uSnow);}`,
      }),
    )
    m.castShadow = key !== 'tulle'
    m.receiveShadow = true
    m.renderOrder = key === 'tulle' ? 6 : 7
    Z.group.add(m)
    P.cloth.push(set)
  }
  for (const s of [-1, 1]) {
    if (tulle) cloth(new THREE.MeshStandardMaterial({ color: 0xf6ecd4, transparent: true, side: THREE.DoubleSide, roughness: 0.9, envMap: Z.env, depthWrite: false }), s, s * (w / 2 + 0.16), 0, 0.016, 0.268, y - 0.32, y + h + 0.17, 'tulle', 0.03, 0.2)
    if (curtain) cloth(new THREE.MeshStandardMaterial({ color: curtain, side: THREE.DoubleSide, roughness: 0.85, envMap: Z.env }), s, s * (w / 2 + 0.36), 0, 0.03, 0.365, y - 0.75, y + h + 0.17, 'side', 0.02, 0.27)
  }
  if (tulle || curtain) g.tube([[x - w / 2 - 0.42, y + h + 0.18, z + c * 0.31], [x + w / 2 + 0.42, y + h + 0.18, z + c * 0.31]], 0.014, WOOD, { seg: 6 })
  if (curtain) {
    for (const s of [-1, 1]) g.ball(x + s * (w / 2 + 0.43), y + h + 0.18, z + c * 0.31, 0.026, WOOD)
    P.draw = (k, now) => {
      P.dt = k
      if (now) P.d = k
      P.dirty = true
    }
    P.swing = (on, now) => {
      P.t = on ? 1 : 0
      if (now) P.a = P.t
    }
    P.dirty = true
    W.ticks.push((dt) => {
      if (P.dirty) {
        P.d += Math.sign(P.dt - P.d) * Math.min(Math.abs(P.dt - P.d), dt * 1.15)
        const k = P.d * P.d * (3 - 2 * P.d)
        for (const f of P.cloth) f(1 - k)
        if (P.d === P.dt) P.dirty = false
      }
      if (Math.abs(P.t - P.a) > 0.0005) P.a += (P.t - P.a) * Math.min(1, dt * 3.6)
      for (const q of P.sash) q.piv.rotation.y = turn + q.s * P.a * 1.5 * (1 + 0.02 * Math.sin(U.uTime.value * 0.9 + q.s))
    })
    ;(W.panes ??= []).push(P)
  }
  return P
}
const f = (n) => n.toFixed(3)
// лампа под потолком с абажуром
export function lampAt(W, zone, x, y, z, box, { color = 0xffb468, power = 5, shade = 0xe8b06a, kind = 0 } = {}) {
  const Z = W.zones[zone],
    g = Z.geo,
    l = Z.lamps.add(x, y - (kind ? 0.12 : 0.42), z, color, power, { range: 9, box })
  l.max = power
  if (kind) g.cyl(x, y - 0.09, z, 0.15, 0.19, 0.09, ['plaster', 0xfff2d8, { k: 1 }], { seg: 14 })
  else {
    g.tube([[x, y, z], [x, y - 0.3, z]], 0.008, ['metal', 0x3a2f28], { seg: 4 })
    g.cyl(x, y - 0.46, z, 0.2, 0.09, 0.17, ['cloth', shade, { k: 1 }], { seg: 14, caps: false })
    g.cyl(x, y - 0.455, z, 0.19, 0.085, 0.165, ['cloth', shade, { k: 1 }], { seg: 14, caps: false })
  }
  const m = new THREE.Mesh(new THREE.SphereGeometry(kind ? 0.11 : 0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(kind ? 2.2 : 7) }))
  m.position.set(x, y - (kind ? 0.1 : 0.4), z)
  m.scale.y = kind ? 0.35 : 1
  Z.group.add(m)
  l.bulb = m
  l.set = (on) => {
    l.on = on ? 1 : 0
    m.visible = !!on
  }
  l.set(false)
  return l
}
const sw = (W, zone, x, y, z, lamp, label = 'Свет', ax = 'z') => {
  const g = W.zones[zone].geo
  g.box(x - (ax === 'z' ? 0.04 : 0.012), y - 0.04, z - (ax === 'z' ? 0.012 : 0.04), x + (ax === 'z' ? 0.04 : 0.012), y + 0.04, z + (ax === 'z' ? 0.012 : 0.04), ['plaster', 0xefe9da, { k: 1, gloss: 0.4 }])
  return W.item('switch', label, x, y, z, 0.35, { lamp })
}
export function stairs(W, { winter }) {
  const Z = W.zones.stairs,
    g = Z.geo,
    D = Z.dec,
    x0 = -9.5,
    x1 = -6.5,
    Y1 = FL(0),
    Y2 = FL(1),
    TOP = FL(2) + 0.1
  // стены: низ — масляная краска, верх — побелка
  const wall = (ax, at, a, b, y0, y1, face) => {
    const cut = [y0]
    for (const e of [Y1 + 1.45, Y2 + 1.45]) if (e > y0 && e < y1) cut.push(e)
    for (const e of [Y1 + 0, Y2 + 0]) if (e > y0 + 0.1 && e < y1) cut.push(e)
    cut.push(y1)
    cut.sort((p, q) => p - q)
    for (let i = 0; i < cut.length - 1; i++) {
      const lo = cut[i],
        hi = cut[i + 1],
        mid = (lo + hi) / 2,
        green = mid < Y1 + 1.45 || (mid > Y2 && mid < Y2 + 1.45),
        m = green ? GREEN : WH
      if (ax === 'x') g.box(a, lo, at - 0.06, b, hi, at + 0.06, m, { skip: 'yY' })
      else g.box(at - 0.06, lo, a, at + 0.06, hi, b, m, { skip: 'yY' })
    }
  }
  // передняя стена с дверью и окнами между этажами
  const front = (y0, y1, a, b) => g.box(a, y0, 20.1, b, y1, 20.22, y0 > Y1 + 1.4 && y0 < Y2 ? WH : GREEN, { skip: 'yY' })
  front(0.1, 2.32, x0, -8.6)
  front(0.1, 2.32, -7.4, x1)
  g.box(x0, 2.17, 20.1, x1, FL(0) + 2.15, 20.22, WH)
  for (const [a, b] of [[x0, -8.65], [-7.35, x1]]) g.box(a, FL(0) + 2.15, 20.1, b, FL(0) + 3.25, 20.22, WH), g.box(a, FL(1) + 2.15, 20.1, b, FL(1) + 3.25, 20.22, WH)
  g.box(x0, FL(0) + 3.25, 20.1, x1, FL(1) + 2.15, 20.22, WH)
  g.box(x0, FL(1) + 3.25, 20.1, x1, FL(1) + 4, 20.22, WH)
  for (const [a, b] of [[x0, -8.6], [-7.4, x1]]) W.solid(a, 20, b, 20.22, 0, 2.4)
  W.solid(x0, 20, x1, 20.22, 2.2, 8)
  wall('z', x0 - 0.06, 20.2, 24.6, -0.1, TOP + 1)
  wall('z', x0 - 0.06, 24.6, 25.7, -0.1, Y2 - 0.1)
  wall('z', x0 - 0.06, 25.7, 26, -0.1, TOP + 1)
  g.box(x0 - 0.12, Y2 + 2.05, 24.6, x0, TOP + 1, 25.7, WH, { skip: 'yY' })
  wall('z', x1 + 0.06, 20.2, 26, -0.1, TOP + 1)
  wall('x', 26.06, x0, x1, -0.1, TOP + 1)
  W.solid(x0 - 0.2, 20, x0, 24.62, -1, 9)
  W.solid(x0 - 0.2, 25.68, x0, 26.2, -1, 9)
  W.solid(x0 - 0.2, 24.6, x0, 25.7, -1, Y2 - 0.3)
  W.solid(x1, 20, x1 + 0.2, 26.2, -1, 9)
  W.solid(x0, 26, x1, 26.2, -1, 9)
  g.box(x0, FL(1) + 4, 20.1, x1, FL(1) + 4.1, 26, WH)
  // площадки
  const slab = (z0, z1, y, a = x0, b = x1) => {
    g.box(a, y - 0.14, z0, b, y, z1, WH, { top: ['cfloor', 0x8f897b, { k: 0.8 }], skip: 'xX' })
    W.floor(a, z0, b, z1, y)
  }
  slab(20.15, 22.35, 0.15)
  W.floor(x0, 19.6, x1, 20.4, 0.15)
  slab(24.5, 26, Y1)
  slab(20.2, 21.45, Y1 + 1.4)
  slab(24.5, 26, Y2)
  slab(20.2, 21.45, Y2 + 1.4)
  // марши
  const flight = (a, b, zA, yA, zB, yB, n) => {
    const dz = (zB - zA) / n,
      dy = (yB - yA) / n
    for (let i = 0; i < n; i++) {
      const p = zA + dz * i,
        q = zA + dz * (i + 1),
        y = yA + dy * (i + 1)
      g.box(a, y - dy, Math.min(p, q), b, y, Math.max(p, q), CONC, { top: ['cfloor', 0x9b9486, { k: 0.7 }], skip: 'xXyY'.slice(0, 2) + 'y', ao: [0.75, 1] })
    }
    const lo = zA < zB
    g.quad(V(a, yA - 0.12, zA), V(b, yA - 0.12, zA), V(b, yB - 0.16, zB), V(a, yB - 0.16, zB), WH)
    g.quad(V(b, yA - 0.12, zA), V(a, yA - 0.12, zA), V(a, yB - 0.16, zB), V(b, yB - 0.16, zB), WH)
    for (const x of [a, b]) for (const s of [0, 1]) g.quad(...(s ? [V(x, yA - 0.12, zA), V(x, yB - 0.16, zB), V(x, yB, zB), V(x, yA + dy, zA)] : [V(x, yB - 0.16, zB), V(x, yA - 0.12, zA), V(x, yA + dy, zA), V(x, yB, zB)]), WH)
    W.floor(a, Math.min(zA, zB), b, Math.max(zA, zB), lo ? yA : yB, { axis: 'z', y2: lo ? yB : yA })
  }
  const L = [-9.5, -8.12],
    R = [-7.88, -6.5]
  flight(...R, 22.35, 0.15, 24.5, Y1, 5)
  flight(...L, 24.5, Y1, 21.45, Y1 + 1.4, 9)
  flight(...R, 21.45, Y1 + 1.4, 24.5, Y2, 9)
  flight(...L, 24.5, Y2, 21.45, Y2 + 1.4, 9)
  flight(...R, 21.45, Y2 + 1.4, 24.5, FL(2), 9)
  W.solid(-7.88, 22.1, -6.5, 22.4, Y2 + 1.3, 9)
  // чулан под лестницей и подвал
  g.box(L[0], 0.1, 22.35, -8.02, Y1, 24.5, GREEN, { skip: 'xYy' })
  W.solid(L[0], 22.35, -7.95, 24.3, -1, 1.1)
  g.box(-9.1, 0.18, 22.3, -8.4, 1.6, 22.34, ['metal', 0x5f5346, { k: 0.9 }])
  // перила
  const rail = (x, zA, yA, zB, yB) => {
    const n = 9
    for (let i = 0; i <= n; i++) {
      const z = zA + ((zB - zA) * i) / n,
        y = yA + ((yB - yA) * i) / n
      g.box(x - 0.008, y, z - 0.008, x + 0.008, y + 0.88, z + 0.008, ['metal', 0x4a5f52, { k: 1 }], { skip: 'yY' })
    }
    g.tube([[x, yA + 0.9, zA], [x, yB + 0.9, zB]], 0.026, ['polish', 0x7a4428, { k: 0.9, gloss: 0.4 }], { seg: 7 })
    g.tube([[x, yA + 0.12, zA], [x, yB + 0.12, zB]], 0.009, ['metal', 0x4a5f52], { seg: 4 })
  }
  rail(-8.12, 24.45, Y1, 21.5, Y1 + 1.4)
  rail(-7.88, 21.5, Y1 + 1.4, 24.45, Y2)
  rail(-8.12, 24.45, Y2, 21.5, Y2 + 1.4)
  rail(-7.88, 22.4, 0.15, 24.45, Y1)
  W.solid(-8.14, 21.45, -7.86, 24.5, Y1 + 0.2, 9)
  // двери соседей
  const nb = (x, y, z, ry, c, num) => {
    g.push(x, y, z, ry)
    g.box(-0.46, 0, -0.02, 0.46, 2.02, 0.03, c)
    for (const [a, b] of [[0.12, 0.95], [1.1, 1.9]]) for (const s of [0, 1]) g.box(-0.36 + s * 0.02, a + s * 0.02, 0.03, 0.36 - s * 0.02, b - s * 0.02, 0.04 + s * 0.012, c)
    g.box(-0.52, 0, -0.03, -0.45, 2.1, 0.05, PAINTW)
    g.box(0.45, 0, -0.03, 0.52, 2.1, 0.05, PAINTW)
    g.box(-0.52, 2.02, -0.03, 0.52, 2.1, 0.05, PAINTW)
    g.box(0.34, 0.98, 0.04, 0.4, 1.02, 0.09, ['metal', 0xc0a468, { gloss: 0.7 }])
    g.box(-0.25, 0, 0.06, 0.25, 0.015, 0.5, ['runner', undefined, { s: 2 }])
    g.pop()
  }
  const LE = ['leather', 0x6e2f22, { k: 0.85, gloss: 0.2 }]
  nb(-6.52, Y1, 25.2, -Math.PI / 2, LE)
  nb(-8, Y1, 25.97, Math.PI, ['oak', 0x7a4a2c, { k: 0.8 }])
  nb(-9.48, Y1, 25.2, Math.PI / 2, ['metal', 0x6d7a80, { k: 0.9 }])
  nb(-6.52, Y2, 25.2, -Math.PI / 2, ['leather', 0x3c2a22, { k: 0.9, gloss: 0.2 }])
  nb(-8, Y2, 25.97, Math.PI, LE)
  W.item('aunt_door', 'Позвонить в дверь', -6.6, Y2 + 1.1, 25.2, 0.5)
  // почтовые ящики, доска, перечёркнутые надписи
  Z.place('mailbox', -9.38, 1.62, 21.3, Math.PI / 2, 1)
  Z.place('mailbox', -9.38, 2.12 - 1.0, 21.3, Math.PI / 2, 1)
  W.item('mail', 'Почтовые ящики', -9.3, 1.5, 21.3, 0.6)
  D.add('notice', -9.485, Y1 + 1.5, 23.8, 0.5, 0.64, Math.PI / 2)
  D.add('graf', -6.515, Y1 + 2.05, 22.4, 1.5, 0.42, -Math.PI / 2)
  D.add('tsoi', -9.485, Y2 + 2.0 - 0.2, 22.6, 1.35, 0.45, Math.PI / 2)
  D.add('sv84', -6.515, Y2 + 1.35, 23.4, 0.42, 0.2, -Math.PI / 2)
  Z.place('intercom', -7.28, 1.45, 19.97, Math.PI, 1)
  // окна подъезда: просто стекло и батарея
  for (const y of [FL(0) + 2.15, FL(1) + 2.15]) innerWindow(W, 'stairs', -8, y, 20.22, 1.3, 1.1, 1, { tulle: false, rad: false, sill: 0.12 })
  Z.place('rad1', -9, Y1 + 1.45, 20.3, 0, 0.95)
  Z.place('plant3', -8.35, FL(0) + 2.15, 20.28, 0.4, 0.8)
  Z.place('bike2', -7.2, Y2 + 1.4, 20.55, 0.1, 0.95)
  // трубы
  for (const x of [-9.38, -9.27]) g.tube([[x, 0.1, 20.32], [x, 9, 20.32]], 0.022, ['metal', 0x6f9079], { seg: 6 })
  const box = [x0 - 0.2, -1, 20, x1 + 0.2, 9, 26.2]
  W.stairLamps = [lampAt(W, 'stairs', -8, Y1 + 2.62, 25.2, box, { kind: 1, power: 3.4, color: 0xffc070 }), lampAt(W, 'stairs', -8, FL(2) - 0.14, 25.2, box, { kind: 1, power: 3.4, color: 0xffb050 }), lampAt(W, 'stairs', -8, 2.16, 20.9, box, { kind: 1, power: 1.7, color: 0xffb050 })]
  ;(W.rooms ??= []).push({ zone: 'stairs', name: 'stairs', x0, z0: 20.05, x1, z1: 26.1, y0: -0.5, y1: 9, probe: new THREE.Vector3(-8, Y1 + 1.5, 24.9) })
  W.entry = W.door('stairs', -7.4, 0.15, 20.06, Math.PI, 1.2, 2.02, ['metal', 0x5b3a2a, { k: 0.95 }], { swing: -1.75, sound: 'door_steel', id: 'entry' })
}
const V = (x, y, z) => new THREE.Vector3(x, y, z)
export function flat(W, { winter }) {
  const Z = W.zones.flat,
    g = Z.geo,
    D = Z.dec,
    y = FL(1),
    h = 2.5,
    yw = y + 0.8,
    HW = W.wall.bind(W, g)
  const X0 = -15.9,
    X1 = -9.66
  // комнаты
  room(W, 'flat', 'hero', [X0, 20.3, -12.5, 25], y, h, { floor: ['parquet', undefined], probe: [-14.1, y + 1.4, 22.8] })
  room(W, 'flat', 'kitchen', [-12.38, 20.3, X1, 23.3], y, h, { floor: ['tile', undefined], probe: [-11, y + 1.4, 21.9] })
  room(W, 'flat', 'hall', [-12.38, 23.42, X1, 26.2], y, h, { floor: ['lino', undefined], probe: [-11.4, y + 1.4, 25.4] })
  room(W, 'flat', 'hall', [X0, 25.12, -12.38, 26.2], y, h, { floor: ['lino', undefined], probe: [-11.4, y + 1.4, 25.4] })
  room(W, 'flat', 'living', [X0, 26.32, -11.85, 31.72], y, h, { floor: ['parquet', undefined], probe: [-13.9, y + 1.4, 29] })
  room(W, 'flat', 'bath', [-11.73, 26.32, X1, 28.6], y, h, { floor: ['tile', undefined], probe: [-10.6, y + 1.5, 27.4] })
  W.floor(-9.8, 24.6, -9.3, 25.7, y)
  const RW = ['rosewall', undefined],
    KW = ['kitwall', undefined],
    HL = ['hallwall', undefined],
    LW = ['rosewall', 0xb7ad82, { k: 0.72 }],
    T = { trim: PAINTW }
  // наружные стены
  HW('x', 20.22, X0 - 0.1, -12.44, y, y + h, 0.16, [[-14.2 - 0.875, -14.2 + 0.875, yw, yw + 1.48]], HL, RW)
  HW('x', 20.22, -12.44, X1 + 0.1, y, y + h, 0.16, [[-11.725, -10.275, yw, yw + 1.48]], HL, KW)
  HW('x', 31.8, X0 - 0.1, X1, y, y + h, 0.16, [[-15, -13.2, yw, yw + 1.48]], LW, LW)
  HW('z', X0 - 0.06, 20.2, 25.06, y, y + h, 0.12, [], HL, RW)
  HW('z', X0 - 0.06, 25.06, 26.26, y, y + h, 0.12, [], HL, HL)
  HW('z', X0 - 0.06, 26.26, 31.8, y, y + h, 0.12, [], HL, LW)
  // внутренние
  HW('z', -12.44, 20.2, 23.36, y, y + h, 0.12, [], RW, KW)
  HW('z', -12.44, 23.36, 25.06, y, y + h, 0.12, [], RW, HL)
  HW('x', 25.06, X0, -12.38, y, y + h, 0.12, [[-13.5, -12.68, y, y + 2.02]], RW, HL, T)
  HW('x', 23.36, -12.5, X1, y, y + h, 0.12, [[-12.1, -11.28, y, y + 2.02]], KW, HL, T)
  HW('x', 26.26, X0, -11.79, y, y + h, 0.12, [[-13.5, -12.68, y, y + 2.02]], HL, LW, T)
  HW('x', 26.26, -11.79, X1, y, y + h, 0.12, [[-11.2, -10.5, y, y + 2.02]], HL, ['tile', 0xa9c4c0, { k: 0.7, gloss: 0.3 }], T)
  HW('z', -11.79, 26.26, 31.8, y, y + h, 0.12, [], LW, ['tile', 0xa9c4c0, { k: 0.7, gloss: 0.3 }])
  HW('x', 28.66, -11.8, X1, y, y + h, 0.12, [], ['tile', 0xa9c4c0, { k: 0.7, gloss: 0.3 }], HL)
  HW('z', X1 + 0.03, 20.2, 24.7, y, y + h, 0.06, [], KW, KW)
  HW('z', X1 + 0.03, 24.7, 26.3, y, y + h, 0.06, [[24.72, 25.58, y, y + 2.02]], HL, HL, T)
  HW('z', X1 + 0.03, 26.3, 28.7, y, y + h, 0.06, [], ['tile', 0xa9c4c0, { k: 0.7 }], HL)
  // плинтусы
  for (const [a, b, c, d] of [[X0, 20.3, -12.5, 25], [X0, 26.32, -11.85, 31.72]])
    for (const [p, q, r, s] of [[a, b, c, b + 0.02], [a, b, a + 0.02, d], [c - 0.02, b, c, d]]) g.box(p, y, q, r, y + 0.07, s, WOOD)
  // двери
  const dr = PAINTW
  W.door('flat', -13.5, y, 25.06, 0, 0.8, 2, dr, { swing: 1.45, trim: PAINTW, sound: 'door_wood' })
  W.door('flat', -13.5, y, 26.26, 0, 0.8, 2, dr, { swing: -1.45, trim: PAINTW, sound: 'door_wood' })
  W.door('flat', -11.2, y, 26.26, 0, 0.7, 2, dr, { swing: -1.4, trim: PAINTW, sound: 'door_wood' })
  W.front = W.door('flat', X1 + 0.02, y, 25.58, Math.PI / 2, 0.86, 2.02, ['leather', 0x5a2a20, { k: 0.85, gloss: 0.2 }], { swing: 1.5, id: 'front', sound: 'door_wood' })
  // --- комната героя
  innerWindow(W, 'flat', -14.2, yw, 20.3, 1.75, 1.48, 1, { curtain: winter ? 0x4a5f86 : 0xc08f3e, tulle: !winter, open: 2 })
  innerWindow(W, 'flat', -11, yw, 20.3, 1.45, 1.48, 1, { curtain: 0xc77f3a, tulle: !winter, open: 1 })
  innerWindow(W, 'flat', -14.1, yw, 31.72, 1.8, 1.48, -1, { curtain: 0x8a4a2e, open: 1 })
  // кровать: металлическая с одеялом
  Z.place('bed1', -15.32, y, 23.55, Math.PI, 1)
  W.solid(-15.9, 22.5, -14.8, 24.6, y, y + 0.6)
  quilt(W, Z, -15.32, y, 23.55, winter)
  Z.place('desk1', -12.98, y, 21.75, Math.PI, 0.98)
  W.solid(-13.45, 20.7, -12.5, 22.8, y, y + 0.8)
  Z.place('pc1', -12.86, y + 0.745, 21.45, -Math.PI / 2, 0.92)
  Z.place('chair1', -13.72, y, 21.5, Math.PI / 2, 1)
  Z.place('books', -12.75, y + 0.745, 22.45, -Math.PI / 2, 0.8)
  Z.place('plant3', -12.8, y + 1.79, 23.7, 0.5, 0.75)
  Z.place('alarm', -14.62, y + 0.62, 24.75, 1.9, 1.15)
  Z.place('cab3', -14.62, y, 24.78, Math.PI, 1)
  // стеллаж: внизу дверцы, выше книги и коробки
  {
    const a = -12.96,
      b = -12.5,
      c = 22.96,
      d = 24.04
    for (const q of [c, d - 0.025]) g.box(a, y, q, b, y + 1.78, q + 0.025, WOOD)
    for (const q of [0.04, 0.46, 0.82, 1.18, 1.48, 1.755]) g.box(a + 0.01, y + q, c, b, y + q + 0.025, d, WOOD)
    g.box(b - 0.015, y, c, b, y + 1.78, d, ['oak', 0x6d4426, { k: 0.75 }])
    for (const q of [0, 1]) g.box(a - 0.012, y + 0.07, c + 0.03 + q * 0.515, a + 0.006, y + 0.455, c + 0.535 + q * 0.515, ['oak', 0x9c6a3e, { k: 0.75, gloss: 0.25 }]), g.ball(a - 0.02, y + 0.28, 23.45 + q * 0.1, 0.014, ['metal', 0xc9a24a, { gloss: 0.6 }], { seg: 8, rows: 6 })
    let q = c + 0.04
    for (let i = 0; q < d - 0.42; i++) {
      const w = 0.02 + ((i * 7) % 5) * 0.006,
        hh = 0.17 + ((i * 13) % 6) * 0.018
      g.box(a + 0.1, y + 0.485, q, b - 0.05, y + 0.485 + hh, q + w, ['cloth', [0x7a2a24, 0x2f4f6a, 0xb8923e, 0x3a5a40, 0xcfc4a4, 0x5a3450][(i * 5) % 6], { k: 0.95 }])
      q += w + 0.003
    }
    g.box(a + 0.06, y + 0.485, d - 0.36, b - 0.08, y + 0.64, d - 0.06, ['cloth', 0xc8762e, { k: 0.9 }])
    g.box(a + 0.05, y + 0.6, d - 0.37, b - 0.07, y + 0.655, d - 0.05, ['cloth', 0xe0a04a, { k: 0.9 }])
    for (let i = 0; i < 9; i++) g.box(a + 0.08, y + 0.845 + i * 0.013, c + 0.08, b - 0.1, y + 0.856 + i * 0.013, c + 0.36, ['cloth', [0xd8c8a0, 0xb85a3a, 0x4a7a9a][i % 3], { k: 1 }])
    g.cyl(a + 0.2, y + 0.845, d - 0.2, 0.05, 0.06, 0.16, ['facet', 0xa8d0c8, { k: 0.6, gloss: 0.9 }], { seg: 14 })
  }
  W.solid(-13.05, 22.95, -12.5, 24.05, y, y + 2)
  Z.place('teddy', -15.55, y + 0.62, 24.25, 1.2, 0.75)
  Z.place('books', -12.8, y + 1.2, 23.55, -Math.PI / 2, 0.75)
  Z.place('ball1', -12.68, y, 24.5, 0, 1)
  g.box(-15.2, y + 0.004, 21.2, -13.6, y + 0.012, 23.6, ['carpet', undefined, { uv: [1, 1] }])
  D.add('rocket', -14.75, y + 1.72, 24.992, 0.62, 0.84, Math.PI)
  D.add('foot', -12.515, y + 1.62, 24.5, 0.6, 0.8, -Math.PI / 2)
  D.add('mapw', -15.885, y + 1.72, 23.4, 1.35, 0.86, Math.PI / 2)
  D.add('phone', -13.0, y + 0.76, 22.1, 0.001, 0.001, 0)
  for (const [i, id] of [['0', 'window'], ['1', 'pane'], ['2', 'pane']]) {
    const p = W.panes[+i]
    p.item = W.item(id, 'Открыть окно', p.x, p.y + 0.62, p.z + p.c * 0.02, 0.62, { pane: p })
    W.item('curtain', 'Занавеска', p.x + p.c * (p.w / 2 + 0.2), p.y + 0.75, p.z + p.c * 0.36, 0.34, { pane: p, curtain: true })
    W.item('curtain', 'Занавеска', p.x - p.c * (p.w / 2 + 0.2), p.y + 0.75, p.z + p.c * 0.36, 0.34, { pane: p, curtain: true })
  }
  // синий свет от окна, когда в комнате темно
  if (winter)
    W.panes.forEach((p, i) => {
      const [a, b, c, d] = [[-16.2, 20, -12.44, 25.06], [-12.44, 20, -9.4, 23.36], [-16.2, 26.2, -11.7, 32]][i]
      p.moon = Z.lamps.add(p.x, p.y + p.h * 0.62, p.z + p.c * 0.42, 0x3f6cff, i ? 0.7 : 1.15, { range: 6, box: [a, y - 0.2, b, c, y + 3, d] })
      p.moon.on = 0
    })
  W.item('pc', 'Старый компьютер', -13.05, y + 1.05, 21.5, 0.5)
  W.item('bag', 'Собрать рюкзак', -13.7, y + 0.2, 22.65, 0.45)
  W.bag = new THREE.Group()
  Z.group.add(W.bag)
  W.item('bed', 'Лечь спать', -15.3, y + 0.55, 23.4, 0.7)
  W.item('alarm', 'Будильник', -14.6, y + 0.72, 24.72, 0.25)
  W.item('ball', 'Мяч', -12.68, y + 0.12, 24.5, 0.3)
  const B = (n, x, z, X, Z2, o = {}) => (W.L ??= {}, (W.L[n] = lampAt(W, 'flat', x, y + h, z, [X[0], y - 0.2, Z2[0], X[1], y + 3, Z2[1]], o)))
  B('hero', -14.1, 22.8, [-16.2, -12.44], [20, 25.06], { shade: 0x4f7ea8, power: 3 })
  B('kitchen', -11, 21.9, [-12.44, -9.4], [20, 23.36], { shade: 0xd9782e, power: 2.5 })
  B('hall', -11, 24.9, [-16.2, -9.4], [23.3, 26.3], { kind: 1, power: 2.6 })
  B('living', -13.9, 29, [-16.2, -11.7], [26.2, 32], { shade: 0xe8a04c, power: 4.2 })
  B('bath', -10.7, 27.4, [-11.85, -9.4], [26.2, 28.8], { kind: 1, power: 3.4, color: 0xffd9a0 })
  // настольная лампа
  g.cyl(-12.68, y + 0.745, 20.95, 0.075, 0.06, 0.02, ['metal', 0x2f6f5a, { gloss: 0.4 }], { seg: 12 })
  g.tube([[-12.68, y + 0.76, 20.95], [-12.62, y + 1.0, 21.0], [-12.82, y + 1.17, 21.12]], 0.01, ['metal', 0xb8b0a0, { gloss: 0.5 }], { seg: 6 })
  g.cyl(-12.84, y + 1.09, 21.13, 0.09, 0.04, 0.1, ['metal', 0x2f6f5a, { gloss: 0.4 }], { seg: 12 })
  W.L.desk = Z.lamps.add(-12.86, y + 1.08, 21.15, 0xffb060, 1.5, { range: 3.4, box: [-16, y - 0.2, 20, -12.44, y + 3, 25.06] })
  W.L.desk.set = (on) => (W.L.desk.on = on ? 1 : 0)
  W.L.desk.set(false)
  W.item('desk_lamp', 'Настольная лампа', -12.8, y + 1.0, 21.0, 0.28, { lamp: W.L.desk })
  sw(W, 'flat', -13.8, y + 1.1, 24.985, W.L.hero)
  sw(W, 'flat', -11.0, y + 1.1, 23.285, W.L.kitchen)
  sw(W, 'flat', -12.36, y + 1.1, 24.62, W.L.hall, 'Свет', 'x')
  sw(W, 'flat', -13.8, y + 1.1, 26.335, W.L.living)
  sw(W, 'flat', -10.2, y + 1.1, 26.185, W.L.bath)
  // --- кухня
  Z.place('fridge1', -9.98, y, 20.72, -Math.PI / 2, 1)
  W.solid(-10.4, 20.3, -9.6, 21.12, y, y + 1.6)
  Z.place('stove1', -9.99, y, 21.5, -Math.PI / 2, 0.93)
  W.solid(-10.35, 21.15, -9.6, 21.85, y, y + 1)
  Z.place('kettle', -10.05, y + 0.885, 21.36, 0.8, 1)
  Z.place('fryp', -9.95, y + 0.885, 21.66, 2.4, 0.9)
  const KC = ['polish', 0xd8cdb0, { k: 0.95, gloss: 0.25 }],
    KD = ['oak', 0xb58a5c, { k: 0.6, gloss: 0.2 }]
  g.box(-10.22, y + 0.08, 21.88, -9.64, y + 0.84, 23.28, KC)
  g.box(-10.27, y + 0.84, 21.86, -9.63, y + 0.88, 23.3, ['tile', 0x8a7a62, { k: 0.8, gloss: 0.3 }])
  for (let i = 0; i < 3; i++) g.box(-10.245, y + 0.11, 21.9 + i * 0.46, -10.22, y + 0.82, 22.33 + i * 0.46, KD), g.box(-10.27, y + 0.66, 22.24 + i * 0.46, -10.245, y + 0.76, 22.26 + i * 0.46, ['metal', 0xb8b0a0, { gloss: 0.6 }])
  g.box(-9.98, y + 1.45, 21.2, -9.64, y + 2.12, 23.28, KC)
  for (let i = 0; i < 4; i++) g.box(-10.005, y + 1.47, 21.22 + i * 0.515, -9.98, y + 2.1, 21.71 + i * 0.515, KD)
  W.solid(-10.3, 21.8, -9.6, 23.3, y, y + 0.9)
  g.box(-10.12, y + 0.72, 22.5, -9.72, y + 0.885, 22.95, ['metal', 0xc8c8c4, { gloss: 0.5 }], { skip: 'Y' })
  g.tube([[-9.72, y + 0.88, 22.72], [-9.72, y + 1.08, 22.72], [-9.82, y + 1.13, 22.72], [-9.92, y + 1.06, 22.72]], 0.012, ['metal', 0xd0d0cc, { gloss: 0.8 }], { seg: 7 })
  Z.place('pan', -9.9, y + 0.88, 22.2, 0.6, 1)
  // стол с клеёнкой
  g.box(-12.3, y + 0.7, 20.95, -11.35, y + 0.73, 22.1, WOOD)
  g.box(-12.32, y + 0.732, 20.93, -11.33, y + 0.738, 22.12, ['kitwall', undefined, { s: 1.4, gloss: 0.4 }])
  for (const [a, b] of [[-12.25, 21], [-11.4, 21], [-12.25, 22.05], [-11.4, 22.05]]) g.box(a - 0.025, y, b - 0.025, a + 0.025, y + 0.7, b + 0.025, WOOD)
  W.solid(-12.4, 20.9, -11.3, 22.15, y, y + 0.75)
  Z.place('chair1', -11.1, y, 21.6, -Math.PI / 2, 0.96)
  Z.place('chair1', -11.85, y, 22.45, Math.PI, 0.96)
  Z.place('teapot', -12.05, y + 0.738, 21.15, 2.2, 1)
  Z.place('bread1', -12.0, y + 0.745, 21.9, 0.4, 0.9)
  plate(W, Z, -11.62, y + 0.74, 21.58, winter)
  for (const [a, b] of [[-11.95, 21.5], [-11.6, 21.2]]) g.cyl(a, y + 0.738, b, 0.028, 0.036, 0.085, ['plaster', 0xe8dfd0, { k: 1, gloss: 0.5 }], { seg: 12 })
  Z.place('plant1', -11.3, yw, 20.44, 0.2, 0.6)
  Z.place('plant2', -11.58, yw, 20.42, 1.2, 0.5)
  D.add(winter ? 'cal_w' : 'cal_s', -12.375, y + 1.55, 22.7, 0.36, 0.52, Math.PI / 2)
  D.add('clockf', -11.0, y + 2.18, 23.292, 0.28, 0.28, Math.PI)
  W.item('fridge', 'Холодильник', -10.3, y + 0.9, 20.75, 0.5)
  W.item('kettle', 'Чайник', -10.05, y + 1.0, 21.4, 0.4)
  W.item('calendar', 'Календарь', -12.35, y + 1.5, 22.7, 0.4)
  W.item('table', 'Стол', -11.7, y + 0.8, 21.6, 0.5, { on: false })
  // --- прихожая
  Z.place('cab3', -9.95, y, 23.75, -Math.PI / 2, 1.05)
  Z.place('ph3', -9.95, y + 0.65, 23.75, -Math.PI / 2, 1)
  W.solid(-10.2, 23.45, -9.6, 24.0, y, y + 0.7)
  W.item('phone', 'Телефон', -9.95, y + 0.75, 23.75, 0.45)
  g.box(-15.88, y + 1.62, 25.15, -14.6, y + 1.7, 25.2, WOOD)
  // шкаф и вешалка
  g.box(-10.95, y + 1.55, 23.425, -10.35, y + 1.63, 23.45, WOOD)
  for (let i = 0; i < 4; i++) g.tube([[-10.88 + i * 0.16, y + 1.59, 23.45], [-10.88 + i * 0.16, y + 1.57, 23.52], [-10.88 + i * 0.16, y + 1.62, 23.54]], 0.007, ['metal', 0xb8a070, { gloss: 0.6 }], { seg: 5 })
  coat(g, -10.88, y + 1.58, 23.5, winter ? 0x2f4a78 : 0x7a8a5a, winter ? 1 : 0.75)
  coat(g, -10.56, y + 1.58, 23.5, 0x8a4a3a, 0.95)
  g.box(-15.8, y, 25.14, -14.5, y + 0.02, 25.5, ['runner', undefined, { s: 1.4 }])
  g.box(-12.3, y + 0.003, 24.45, -9.75, y + 0.012, 25.25, ['runner', undefined])
  for (const [a, b, c] of [[-10.95, 23.62, 0x3a3a44], [-10.68, 23.62, 0x9a5a3a], [-10.42, 23.62, 0x5a6a8a]]) for (const s of [0, 0.11]) shoe(g, a + s, y, b, c, winter)
  W.item('coat', 'Одеться', -10.7, y + 1.2, 23.6, 0.6)
  mirror(W, Z, -12.37, y + 1.35, 25.0 - 0.45)
  // --- большая комната
  Z.place('cab2', -14.9, y, 26.8, 0, 1)
  Z.place('cab2', -13.95 - 2.3 + 0.0, y, 26.8, 0, 0.0001)
  W.solid(-15.6, 26.32, -14.2, 27.3, y, y + 2)
  Z.place('sofa', -12.35, y, 29.4, -Math.PI / 2, 1)
  W.solid(-12.85, 28.35, -11.85, 30.45, y, y + 0.45)
  g.box(-11.9, y + 0.9, 28.1, -11.86, y + 2.3, 30.7, ['carpet', undefined, { uv: [1, 1], rot: true }])
  g.box(-15.0, y + 0.004, 27.8, -13.0, y + 0.014, 30.8, ['carpet', undefined, { uv: [1, 1] }])
  g.box(-15.85, y, 28.75, -15.3, y + 0.6, 30.05, DARK)
  W.solid(-15.9, 28.7, -15.25, 30.1, y, y + 0.6)
  Z.place('tv2', -15.55, y + 0.6, 29.4, Math.PI / 2, 1.05)
  Z.place('plant1', -15.45, y, 31.2, 0.8, 1.2)
  Z.place('books', -15.6, y + 0.6, 28.95, Math.PI / 2, 0.8)
  D.add('view_s', -15.885, y + 1.75, 30.2, 0.001, 0.001, Math.PI / 2)
  W.item('tv', 'Телевизор', -15.4, y + 0.9, 29.4, 0.55)
  W.item('sofa', 'Посидеть', -12.5, y + 0.5, 29.4, 0.6)
  W.item('cabinet', 'Сервант', -14.9, y + 1.1, 26.9, 0.6)
  cozy(W, { winter, y })
  // ванная
  Z.place('bath', -10.95 + 0.0, y, 28.2, 0, 0.98)
  W.solid(-11.75, 27.85, -10.15, 28.6, y, y + 0.6)
  g.cyl(-9.95, y + 0.72, 27.0, 0.16, 0.24, 0.14, ['plaster', 0xf2efe6, { k: 1, gloss: 0.6 }], { seg: 14 })
  g.cyl(-9.95, y, 27.0, 0.07, 0.07, 0.72, ['plaster', 0xf2efe6, { k: 1, gloss: 0.6 }], { seg: 10 })
  g.tube([[-9.7, y + 0.95, 27.0], [-9.7, y + 1.05, 27.0], [-9.85, y + 1.06, 27.0], [-9.9, y + 0.98, 27]], 0.012, ['metal', 0xd0d0cc, { gloss: 0.8 }], { seg: 6 })
  W.item('tap', 'Кран', -9.95, y + 0.95, 27.0, 0.4)
  tvScreen(W, Z, y)
}
function quilt(W, Z, x, y, z, winter) {
  const nx = 14,
    nz = 24,
    p = [],
    u = [],
    ix = []
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const a = (i / nx - 0.5) * 1.16,
        b = (j / nz) * 1.52 - 1.0,
        e = Math.max(0, Math.abs(a) - 0.4)
      p.push(x + a - Math.sign(a) * e * 0.3, y + 0.735 + 0.03 * Math.sin(b * 5 + a * 3) * Math.cos(a * 6) + 0.035 * Math.max(0, 1 - Math.abs(b - 0.45) * 8) - e * 1.9, z + b)
      u.push(a * 1.6, b * 1.6)
    }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) ix.push(i * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j, (i + 1) * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1)
  const g = Z.geo,
    m = g.mat(['jacquard', winter ? 0x8a3f33 : 0x7f9ab0, { k: 0.8 }]),
    s = g.p.length / 3,
    e = new THREE.BufferGeometry()
  e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  e.setIndex(ix)
  e.computeVertexNormals()
  const N = e.attributes.normal
  for (let i = 0; i < p.length / 3; i++) g.vert(V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), V(N.getX(i), N.getY(i), N.getZ(i)), u[i * 2], u[i * 2 + 1], m)
  for (const i of ix) g.i.push(s + i)
  // подушка
  const c = ['cloth', 0xe9e4d8, { k: 0.95 }]
  g.push(x, y + 0.77, z + 0.74, 0.06, 0.16)
  for (const [w, hh, d] of [[0.62, 0.05, 0.38], [0.54, 0.09, 0.31], [0.42, 0.115, 0.22]]) g.box(-w / 2, -hh / 2, -d / 2, w / 2, hh / 2, d / 2, c)
  g.pop()
}
function plate(W, Z, x, y, z, winter) {
  const g = Z.geo
  g.cyl(x, y, z, 0.07, 0.125, 0.018, ['plaster', 0xf4efe4, { k: 1, gloss: 0.6 }], { seg: 20 })
  if (winter) g.cyl(x, y + 0.012, z, 0.09, 0.105, 0.012, ['sand', 0xe0c890, { k: 0.95 }], { seg: 18 })
  else for (let i = 0; i < 4; i++) g.cyl(x + Math.sin(i * 2) * 0.012, y + 0.018 + i * 0.011, z + Math.cos(i * 3) * 0.012, 0.075, 0.07, 0.011, ['sand', 0xc98a3c, { k: 0.95 }], { seg: 16 })
}
function coat(g, x, y, z, c, l) {
  const m = ['cloth', c, { k: 0.95 }]
  g.cyl(x, y - 0.12, z, 0.11, 0.05, 0.12, m, { seg: 10 })
  g.cyl(x, y - 0.82 * l, z, 0.17, 0.11, 0.7 * l, m, { seg: 10 })
  for (const s of [-1, 1]) g.tube([[x + s * 0.1, y - 0.12, z], [x + s * 0.17, y - 0.35, z + 0.02], [x + s * 0.165, y - 0.62, z + 0.03]], [0.05, 0.05, 0.042], m, { seg: 7 })
}
function shoe(g, x, y, z, c, boot) {
  const m = ['leather', c, { k: 0.9 }]
  g.box(x - 0.04, y, z - 0.13, x + 0.04, y + 0.03, z + 0.13, ['leather', 0x2a2624, { k: 1 }])
  g.box(x - 0.037, y + 0.03, z - 0.01, x + 0.037, y + 0.075, z + 0.12, m)
  g.box(x - 0.038, y + 0.03, z - 0.125, x + 0.038, y + (boot ? 0.24 : 0.1), z - 0.01, m)
}
function mirror(W, Z, x, y, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 1.05), lit(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMap: Z.env, envMapIntensity: 2.6 }), Z.lamps, { key: 'mirror', snow: false }))
  m.position.set(x + 0.02, y, z - 0.35)
  m.rotation.y = Math.PI / 2
  Z.group.add(m)
  const g = Z.geo
  g.box(x, y - 0.57, z - 0.61, x + 0.015, y + 0.57, z - 0.09, WOOD)
}
function tvScreen(W, Z, y) {
  const u = { on: { value: 0 }, uTime: U.uTime }
  const mk = (w, h, x, yy, z, ry, frag) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: frag }))
    m.position.set(x, yy, z)
    m.rotation.y = ry
    m.visible = false
    Z.group.add(m)
    return m
  }
  W.tv = mk(0.42, 0.33, -15.265, y + 0.865, 29.475, Math.PI / 2, `varying vec2 v;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){vec2 p=v*2.-1.;float t=uTime;vec3 c=mix(vec3(.12,.3,.75),vec3(.5,.75,1.),v.y);c=mix(c,vec3(.15,.5,.2),step(v.y,.3+.06*sin(v.x*7.)));float s=length((p-vec2(.45,.45))*vec2(1.3,1.));c=mix(c,vec3(1.,.85,.25),smoothstep(.2,.17,s));vec2 q=p-vec2(-.35+.02*sin(t),-.25);float b=smoothstep(.02,0.,max(abs(q.x)-.16+q.y*.12,abs(q.y+.2)-.38));c=mix(c,vec3(.45,.1,.15),b);c=mix(c,vec3(.95,.72,.55),smoothstep(.15,.13,length((q-vec2(0.,.33))*vec2(1.2,1.))));c=mix(c,vec3(.9,.9,.95),step(v.y,.14)*step(.05,v.x)*step(v.x,.95));c*=.85+.15*sin(v.y*420.);c+=.09*(h(floor(v*160.)+fract(t)*9.)-.5);c*=1.-.35*dot(p,p)*.5;gl_FragColor=vec4(c*1.7,1.);}`)
  W.pc = mk(0.27, 0.2, -13.012, y + 1.075, 21.33, -Math.PI / 2, 'varying vec2 v;void main(){vec2 g=floor(v*vec2(40.,18.));float h=fract(sin(dot(g,vec2(1.3,7.7)))*999.);gl_FragColor=vec4(vec3(.12,1.,.35)*step(.55,h)*step(g.x,8.+h*30.)*step(4.,g.y)*1.3+vec3(.0,.03,.01),1.);}')
}
