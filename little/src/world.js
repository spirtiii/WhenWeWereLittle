// Каркас мира: зоны, коллизии, двери, предметы, расстановка моделей
import * as THREE from 'three'
import { Geo, Decals } from './kit.js'
import { Lamps, worldMaterial, lit, U, DECOR, EXTRA } from './mat.js'
import { model } from './assets.js'
// Грубая копия модели для дальнего плана: вершины слипаются по сетке, выродившиеся треугольники выпадают
function coarse(M, part, cell) {
  const P = M.g.attributes.position,
    N = M.g.attributes.normal,
    I = M.g.index,
    first = new Map(),
    out = [],
    seen = new Set()
  const id = (v) => {
    const nx = N ? N.getX(v) : 0,
      ny = N ? N.getY(v) : 1,
      nz = N ? N.getZ(v) : 0,
      ax = Math.abs(nx),
      ay = Math.abs(ny),
      az = Math.abs(nz),
      f = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5,
      k = Math.round(P.getX(v) / cell) + ',' + Math.round(P.getY(v) / cell) + ',' + Math.round(P.getZ(v) / cell) + ',' + f
    if (!first.has(k)) first.set(k, v)
    return first.get(k)
  }
  const at = (v) => Math.round(P.getX(v) / cell) + ',' + Math.round(P.getY(v) / cell) + ',' + Math.round(P.getZ(v) / cell)
  for (let i = part.s; i < part.s + part.c; i += 3) {
    const a = id(I.getX(i)),
      b = id(I.getX(i + 1)),
      c = id(I.getX(i + 2)),
      p = at(a),
      q = at(b),
      r = at(c)
    if (p === q || q === r || p === r) continue
    const k = [p, q, r].sort().join('|')
    if (seen.has(k)) continue
    seen.add(k)
    out.push(a, b, c)
  }
  return out
}
export class Zone {
  constructor(W, name, env, out) {
    this.W = W
    this.name = name
    this.lamps = new Lamps()
    this.group = new THREE.Group()
    this.geo = new Geo()
    this.dec = new Decals()
    this.chunks = []
    this.inst = {}
    this.lods = []
    this.env = env
    this.mat = worldMaterial(this.lamps, env, out)
    this.dmat = lit(new THREE.MeshStandardMaterial({ map: DECOR.map, envMap: env, alphaTest: 0.35, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.lamps, { key: 'decal', snow: false })
    this.out = out
  }
  // лист с картинкой: вывеска, фотография, рисунок
  paper(map, transparent = false, roughness = 0.6) {
    return lit(new THREE.MeshStandardMaterial({ map, transparent, alphaTest: transparent ? 0.08 : 0, envMap: this.env, roughness, polygonOffset: transparent, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.lamps, { key: 'photo', snow: false })
  }
  // новый участок — отдельный меш, чтобы отсекался по камере
  chunk() {
    if (this.geo.i.length) this.chunks.push(this.geo)
    return (this.geo = new Geo())
  }
  place(name, x, y, z, ry = 0, s = 1, o = {}) {
    ;(this.inst[name] ??= []).push({ x, y, z, ry, s, ...o })
  }
  modelMat(part, tex, tint) {
    const m = new THREE.MeshStandardMaterial({
      map: part.t >= 0 ? tex[part.t] : null,
      envMap: this.env,
      vertexColors: true,
      roughness: Math.max(0.12, Math.min(0.95, part.r)),
      metalness: Math.min(0.5, part.m),
      alphaTest: part.a === 1 ? 0.4 : 0,
      side: part.a === 1 || part.d ? THREE.DoubleSide : THREE.FrontSide,
    })
    if (part.a === 2) Object.assign(m, { transparent: true, opacity: Math.max(0.25, part.o), roughness: 0.05, depthWrite: false })
    if (tint) m.color.set(+tint)
    if (this.out) m.defines = { ...m.defines, SNOWY: 1 }
    return lit(m, this.lamps, { key: 'model' })
  }
  async finish(packs) {
    this.chunk()
    for (const g of this.chunks) {
      const m = g.mesh(this.mat)
      if (m) this.group.add(m)
    }
    const d = this.dec.mesh(this.dmat)
    if (d) this.group.add(d)
    await Promise.all(
      Object.entries(this.inst).map(async ([name, L]) => {
        const p = packs.find((p) => p.head[name]),
          M = await model(p, name),
          by = {}
        for (const i of L) (by[i.tint || ''] ??= []).push(i)
        for (const tint in by)
          for (const part of M.parts) {
            const g = new THREE.BufferGeometry()
            for (const k in M.g.attributes) g.setAttribute(k, M.g.attributes[k])
            g.setIndex(M.g.index)
            g.setDrawRange(part.s, part.c)
            g.boundingSphere = M.g.boundingSphere
            const I = by[tint],
              im = new THREE.InstancedMesh(g, this.modelMat(part, M.tex, tint), I.length),
              o = new THREE.Object3D()
            o.rotation.order = 'YXZ'
            I.forEach((i, k) => {
              o.position.set(i.x, i.y, i.z)
              o.rotation.set(i.rx || 0, i.ry, i.rz || 0)
              o.scale.setScalar(i.s)
              if (i.sy) o.scale.y = i.sy
              o.updateMatrix()
              im.setMatrixAt(k, o.matrix)
            })
            im.castShadow = part.a !== 2
            im.receiveShadow = true
            im.computeBoundingSphere()
            this.group.add(im)
            if (part.c / 3 < 260) continue
            const size = Math.max(...M.size),
              ix = (part.far ??= coarse(M, part, size / 26))
            if (ix.length > part.c * 0.7) continue
            const g2 = new THREE.BufferGeometry()
            for (const k in M.g.attributes) g2.setAttribute(k, M.g.attributes[k])
            g2.setIndex(ix)
            g2.boundingSphere = M.g.boundingSphere
            const far = new THREE.InstancedMesh(g2, im.material, I.length)
            far.castShadow = im.castShadow
            far.receiveShadow = true
            far.count = 0
            this.group.add(far)
            this.lods.push({ im, far, all: im.instanceMatrix.array.slice(), I, near: Math.max(7, size * 4.5), was: '' })
          }
      }),
    )
    this.geo = new Geo()
    this.dec = new Decals()
    this.chunks = []
    this.inst = {}
  }
  // что рядом, рисуется подробно, что далеко, грубо
  lod(p, k) {
    for (const l of this.lods) {
      let was = ''
      for (const i of l.I) was += Math.hypot(i.x - p.x, i.y - p.y, i.z - p.z) < l.near * k * (i.s || 1) ? 1 : 0
      if (was === l.was) continue
      l.was = was
      let a = 0,
        b = 0
      for (let i = 0; i < was.length; i++) (was[i] === '1' ? l.im : l.far).instanceMatrix.array.set(l.all.subarray(i * 16, i * 16 + 16), 16 * (was[i] === '1' ? a++ : b++))
      l.im.count = a
      l.far.count = b
      for (const m of [l.im, l.far]) {
        m.visible = m.count > 0
        m.instanceMatrix.needsUpdate = true
        if (m.count) m.computeBoundingSphere()
      }
    }
  }
  more(packs) {
    return this.finish(packs)
  }
  // смена отражённого света комнаты
  setEnv(t) {
    this.env = t
    this.group.traverse((o) => {
      if (o.material?.isMeshStandardMaterial) {
        if (!!o.material.envMap !== !!t) o.material.needsUpdate = true
        o.material.envMap = t
      }
    })
  }
  // одиночная модель, которой можно двигать
  async solo(packs, name, tint) {
    const M = await model(packs.find((p) => p.head[name]), name),
      G = new THREE.Group()
    for (const part of M.parts) {
      const g = new THREE.BufferGeometry()
      for (const k in M.g.attributes) g.setAttribute(k, M.g.attributes[k])
      g.setIndex(M.g.index)
      g.setDrawRange(part.s, part.c)
      g.boundingSphere = M.g.boundingSphere
      const m = new THREE.Mesh(g, this.modelMat(part, M.tex, tint))
      m.castShadow = part.a !== 2
      m.receiveShadow = true
      G.add(m)
    }
    G.userData.size = M.size
    this.group.add(G)
    return G
  }
}
export class World {
  constructor(scene, envs) {
    this.scene = scene
    this.zones = {}
    for (const z of ['out', 'stairs', 'flat', 'shop', 'school', 'cellar']) {
      this.zones[z] = new Zone(this, z, envs[z] || envs.out, z === 'out')
      scene.add(this.zones[z].group)
    }
    this.solids = []
    this.floors = []
    this.items = []
    this.doors = []
    this.ticks = []
    this.glows = []
    this.height = () => 0
  }
  solid(x0, z0, x1, z1, y0 = 0, y1 = 3, o) {
    const s = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, on: true, ...o }
    this.solids.push(s)
    return s
  }
  // пол: плоский или наклонный (лестница): y в точке a и в точке b вдоль оси
  floor(x0, z0, x1, z1, y, ramp) {
    this.floors.push({ x0, x1, z0, z1, y, ...ramp })
  }
  ground(x, z, y, step = 0.42) {
    let h = this.height(x, z),
      best = h <= y + step ? h : -99
    for (const f of this.floors)
      if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) {
        const v = f.axis ? f.y + (f.y2 - f.y) * THREE.MathUtils.clamp((f.axis === 'x' ? x - f.x0 : z - f.z0) / (f.axis === 'x' ? f.x1 - f.x0 : f.z1 - f.z0), 0, 1) : f.y
        if (v <= y + step && v > best) best = v
      }
    return best < -50 ? h : best
  }
  item(id, label, x, y, z, r = 0.5, o = {}) {
    const i = { id, label, p: new THREE.Vector3(x, y, z), r, on: true, ...o }
    this.items.push(i)
    return i
  }
  // дверь на петле: x,z — петля; ry — угол закрытой двери; w — ширина
  door(zone, x, y, z, ry, w, h, mat, { swing = 1.5, id, locked, sound = 'door_wood1', decal, glass, handle = 0xb9a47a, trim } = {}) {
    const Z = this.zones[zone],
      g = new Geo(),
      piv = new THREE.Group(),
      t = 0.045
    g.box(0, 0.01, -t / 2, w, h, t / 2, mat)
    if (trim)
      for (const [a, b, c, d] of [
        [0.12, 0.12, w - 0.12, h * 0.42],
        [0.12, h * 0.48, w - 0.12, h - 0.12],
      ])
        for (const s of [-1, 1]) {
          const zz = s * (t / 2 + 0.006)
          g.box(a, b, zz - 0.006, c, b + 0.025, zz + 0.006, trim)
          g.box(a, d - 0.025, zz - 0.006, c, d, zz + 0.006, trim)
          g.box(a, b, zz - 0.006, a + 0.025, d, zz + 0.006, trim)
          g.box(c - 0.025, b, zz - 0.006, c, d, zz + 0.006, trim)
        }
    for (const s of [-1, 1]) {
      g.box(w - 0.1, h * 0.46, s > 0 ? t / 2 : -t / 2 - 0.045, w - 0.07, h * 0.485, s > 0 ? t / 2 + 0.045 : -t / 2, ['metal', handle, { gloss: 0.6 }])
      g.box(w - 0.19, h * 0.462, s * (t / 2 + 0.045) - 0.008, w - 0.07, h * 0.482, s * (t / 2 + 0.045) + 0.008, ['metal', handle, { gloss: 0.6 }])
    }
    piv.add(g.mesh(Z.mat))
    if (decal) {
      const d = new Decals()
      d.add(decal[0], decal[1], decal[2], -t / 2 - 0.004, decal[3], decal[4], Math.PI, { crop: decal[5] })
      piv.add(d.mesh(Z.dmat))
    }
    piv.position.set(x, y, z)
    piv.rotation.y = ry
    Z.group.add(piv)
    const c = Math.cos(ry),
      s = Math.sin(ry),
      ex = x + c * w,
      ez = z - s * w,
      th = 0.09
    const D = { piv, ry, swing, a: 0, t: 0, id, sound, locked, w, x, z, y, mid: new THREE.Vector3(x + (c * w) / 2, y + 1, z - (s * w) / 2) }
    D.solid = this.solid(Math.min(x, ex) - (Math.abs(s) > 0.5 ? th : 0), Math.min(z, ez) - (Math.abs(c) > 0.5 ? th : 0), Math.max(x, ex) + (Math.abs(s) > 0.5 ? th : 0), Math.max(z, ez) + (Math.abs(c) > 0.5 ? th : 0), y, y + h)
    D.item = this.item(id || 'door', 'Открыть', D.mid.x, y + 1, D.mid.z, 0.55, { door: D })
    this.doors.push(D)
    return D
  }
  // стена с проёмами. axis 'x' — тянется по x при z=at; holes: [a,b,y0,y1]
  wall(geo, axis, at, a, b, y0, y1, th, holes, m1, m2, { solid = true, trim } = {}) {
    const B = (p, q, u, v) => {
      if (q - p < 0.001 || v - u < 0.001) return
      const t = th / 2
      if (axis === 'x') {
        geo.box(p, u, at - t, q, v, at + t, m1, { skip: 'Z' })
        geo.box(p, u, at - t, q, v, at + t, m2 || m1, { skip: 'zxXyY' })
      } else {
        geo.box(at - t, u, p, at + t, v, q, m1, { skip: 'X' })
        geo.box(at - t, u, p, at + t, v, q, m2 || m1, { skip: 'xzZyY' })
      }
    }
    const H = [...holes].sort((p, q) => p[0] - q[0])
    let c = a
    const S = (p, q, u, v) => solid && q - p > 0.02 && (axis === 'x' ? this.solid(p, at - th / 2, q, at + th / 2, u, v) : this.solid(at - th / 2, p, at + th / 2, q, u, v))
    for (const [p, q, u, v] of H) {
      B(c, p, y0, y1)
      S(c, p, y0, y1)
      B(p, q, y0, u)
      B(p, q, v, y1)
      if (u > y0 + 0.3) S(p, q, y0, y1)
      if (trim) {
        const w = 0.07,
          o = th / 2 + 0.012
        for (const [x0, x1, yy0, yy1] of [
          [p - w, p, u, v + w],
          [q, q + w, u, v + w],
          [p, q, v, v + w],
        ])
          axis === 'x' ? geo.box(x0, yy0, at - o, x1, yy1, at + o, trim) : geo.box(at - o, yy0, x0, at + o, yy1, x1, trim)
      }
      c = q
    }
    B(c, b, y0, y1)
    S(c, b, y0, y1)
  }
  update(dt) {
    for (const d of this.doors) {
      d.a += (d.t - d.a) * Math.min(1, dt * 4.5)
      d.piv.rotation.y = d.ry + d.a
      d.solid.on = Math.abs(d.a) < 0.35 && Math.abs(d.t) < 0.1
    }
    for (const f of this.ticks) f(dt)
  }
  // столкновение цилиндра с миром
  collide(p, r, h) {
    let hit = null
    for (let k = 0; k < 2; k++)
      for (const s of this.solids) {
        if (!s.on || p.y + h < s.y0 || p.y + Math.min(0.3, h * 0.5) > s.y1) continue
        const x = THREE.MathUtils.clamp(p.x, s.x0, s.x1),
          z = THREE.MathUtils.clamp(p.z, s.z0, s.z1),
          dx = p.x - x,
          dz = p.z - z,
          d = dx * dx + dz * dz
        if (d >= r * r) continue
        hit = s
        if (d > 1e-8) {
          const l = Math.sqrt(d)
          p.x = x + (dx / l) * r
          p.z = z + (dz / l) * r
        } else {
          const a = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z],
            i = a.indexOf(Math.min(...a))
          if (i === 0) p.x = s.x0 - r
          else if (i === 1) p.x = s.x1 + r
          else if (i === 2) p.z = s.z0 - r
          else p.z = s.z1 + r
        }
      }
    return hit
  }
}
// Окна домов: за стеклом видна комната (параллакс), шторы, свет по вечерам
export class Windows {
  constructor(zone) {
    this.z = zone
    this.p = []
    this.n = []
    this.u = []
    this.s = []
    this.i = []
    this.uWin = { value: 0 }
  }
  add(x, y, z, w, h, nx, nz, seed) {
    const tx = nz,
      tz = -nx,
      o = this.p.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      this.p.push(x + tx * (a - 0.5) * w, y + b * h, z + tz * (a - 0.5) * w)
      this.n.push(nx, 0, nz)
      this.u.push(a, b)
      this.s.push(seed, w, h)
    }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  mesh() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2))
    g.setAttribute('sd', new THREE.Float32BufferAttribute(this.s, 3))
    g.setIndex(this.i)
    const m = lit(new THREE.MeshStandardMaterial({ envMap: this.z.env, color: 0x050607, roughness: 0.06, metalness: 0, envMapIntensity: 1.7 }), this.z.lamps, {
      key: 'glass',
      snow: false,
      uniforms: { uWin: this.uWin },
      vert: 'attribute vec3 sd;flat varying vec3 vS;varying vec2 vQ;varying vec3 vWn;',
      vmain: 'vS=sd;vQ=uv;vWn=normal;',
      frag: `flat varying vec3 vS;varying vec2 vQ;varying vec3 vWn;uniform float uWin;float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}`,
      emissive: `{float s=vS.x;vec3 n=normalize(vWn),t=vec3(n.z,0.,-n.x),V=normalize(vW-cameraPosition);vec3 rd=vec3(dot(V,t),V.y,-dot(V,n));vec2 p=vQ*vS.yz;
vec3 lo=vec3(-.75,-.85,0.),hi=vec3(vS.y+.75,1.75,3.4+h1(s*3.)*1.2);vec3 ro=vec3(p,.02),iv=1./(rd+vec3(1e-5));vec3 tm=max((lo-ro)*iv,(hi-ro)*iv);float d=min(tm.x,min(tm.y,tm.z));vec3 q=ro+rd*d;
vec3 wc=.35+.4*cos(6.28*(h1(s)+vec3(0.,.12,.3)));wc=mix(vec3(.62,.5,.36),wc,.35);vec3 c;
if(d==tm.y)c=rd.y>0.?vec3(.75):vec3(.26,.16,.09);else if(d==tm.z){c=wc*(.85+.15*step(.5,fract(q.x*4.)));vec2 r=abs(q.xy-vec2(vS.y*.5,.75));if(h1(s*7.)>.5&&r.x<.8&&r.y<.55)c=mix(vec3(.38,.07,.06),vec3(.6,.45,.28),step(.72,max(r.x/.8,r.y/.55))*step(max(r.x/.8,r.y/.55),.86));if(q.y<.1&&h1(s*9.)>.4)c=vec3(.2,.11,.07);}else c=wc*.8;
float lt=step(h1(s*1.7),uWin),tv=lt*step(.88,h1(s*5.1));vec3 L=mix(vec3(1.,.50,.17),vec3(1.,.74,.40),h1(s*2.3));if(h1(s*11.)>.85)L=vec3(.8,.92,1.);
vec3 lp=vec3(vS.y*.5,1.6,1.8);float g=1.3/(1.+dot(q-lp,q-lp)*.8);vec3 e=c*L*lt*g*2.4;if(tv>0.)e=c*vec3(.3,.5,1.)*(.7+.3*sin(uTime*7.+s)*sin(uTime*3.1))*1.1;e+=c*(1.-lt)*.05*(1.-uWin);e+=lt*L*4.*smoothstep(.16,.1,length((ro+rd*((lp.z-ro.z)/max(rd.z,.01)))-lp))*(1.-tv);
float cu=h1(s*13.),fx=abs(vQ.x-.5)*2.;float fold=.8+.2*sin(p.x*46.+sin(p.x*13.)*2.);float side=smoothstep(.62-.25*cu,.66-.25*cu,fx+sin(p.y*2.)*.03);float tul=(1.-side)*.42*step(.3,h1(s*17.));vec3 cc=mix(vec3(.82,.76,.62),.5+.35*cos(6.28*(h1(s*19.)+vec3(0.,.1,.25))),step(.45,cu)*.6);
vec3 back=cc*fold*(L*lt*.55+vec3(.05)*(1.-uWin));e=mix(e,back,side);e=mix(e,vec3(.9,.86,.78)*fold*(L*lt*.5+vec3(.07)*(1.-uWin)),tul);
if(h1(s*23.)>.93){vec2 b=vec2(p.x-vS.y*.42-sin(uTime*.3+s)*.04,p.y);float hd=min(length((b-vec2(0.,.62))*vec2(1.15,1.))-.105,max(abs(b.x)-.21+max(0.,b.y-.3)*.9,b.y-.5));e=mix(e,mix(vec3(.05,.035,.03),vec3(.3,.2,.14),1.-lt)*.6,smoothstep(.02,0.,hd));}
totalEmissiveRadiance+=e;}`,
    })
    return new THREE.Mesh(g, m)
  }
}
export { EXTRA }
