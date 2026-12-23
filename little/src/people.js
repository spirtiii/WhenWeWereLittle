// Люди: скиннинг, захват движений, взгляд, мимика и речь, вид от первого лица
import * as THREE from 'three'
import { bytes, texture } from './assets.js'
import { lit, U } from './mat.js'
const cast = {}
let CL
export function setClips(p) {
  const h = p.head.clips,
    b = bytes(p, 'clips'),
    buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
    nb = h.bones.length
  CL = { bones: h.bones, par: h.par, hip: h.hip, fps: h.fps, c: {} }
  for (const c of h.clips) CL.c[c.n] = { ...c, dur: (c.N - 1) / h.fps, q: new Int16Array(buf, c.o, c.N * nb * 4), p: new Float32Array(buf, c.o + c.N * nb * 8, c.N * 3) }
  const id = (n) => CL.bones.indexOf(n)
  hit.kick = peak('kick', ['thigh_r', 'calf_r', 'thigh_l', 'calf_l'].map(id))
  hit.throw = peak('throw', ['upperarm_r', 'lowerarm_r', 'upperarm_l', 'lowerarm_l'].map(id))
}
// момент самого быстрого движения (удар по мячу, бросок)
function peak(n, bones) {
  const c = CL.c[n],
    nb = CL.bones.length
  let best = 0,
    at = 0
  for (let i = 3; i < c.N - 3; i++) {
    let v = 0
    for (const b of bones) {
      const a = ((i - 2) * nb + b) * 4,
        d = ((i + 2) * nb + b) * 4
      let q = 0
      for (let k = 0; k < 4; k++) q += (c.q[a + k] / 32767) * (c.q[d + k] / 32767)
      v += Math.acos(Math.min(1, Math.abs(q)))
    }
    if (v > best) (best = v), (at = i)
  }
  return at / CL.fps
}
export const hit = {}
export const clip = (n) => CL.c[n]
export function person(p, name) {
  return (cast[name] ??= (async () => {
    const h = p.head[name],
      b = bytes(p, name),
      buf = b.buffer
    let o = b.byteOffset
    const take = (T, n) => {
      const a = new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT))
      o += (n * T.BYTES_PER_ELEMENT + 3) & ~3
      return a
    }
    const n = h.v,
      P = take(Uint16Array, n * 4),
      N = take(Int8Array, n * 4),
      uv = take(Uint16Array, n * 2),
      si = take(Uint8Array, n * 4),
      sw = take(Uint8Array, n * 4),
      cm = take(Uint8Array, n * 4),
      I = take(Uint16Array, h.i),
      L = take(Uint16Array, h.l),
      pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) for (let d = 0; d < 3; d++) pos[i * 3 + d] = h.lo[d] + (P[i * 4 + d] / 65535) * (h.hi[d] - h.lo[d])
    const g = new THREE.BufferGeometry(),
      A = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm))
    A('position', pos, 3)
    A('normal', N, 4, true)
    A('uv', uv, 2, true)
    A('skinIndex', si, 4)
    A('skinWeight', sw, 4, true)
    A('cm', cm, 4, true)
    if (h.m.length) {
      const sel = take(Uint16Array, h.mv),
        D = take(Int8Array, h.mv * h.m.length * 3)
      g.morphAttributes.position = h.m.map((_, m) => {
        const a = new Float32Array(n * 3)
        sel.forEach((v, i) => {
          for (let d = 0; d < 3; d++) a[v * 3 + d] = (D[(m * h.mv + i) * 3 + d] / 127) * h.ms
        })
        return new THREE.BufferAttribute(a, 3)
      })
      g.morphTargetsRelative = true
    }
    g.setIndex(new THREE.BufferAttribute(I, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h.h / 2, 0), h.h * 0.9)
    const g2 = new THREE.BufferGeometry()
    for (const k in g.attributes) g2.setAttribute(k, g.attributes[k])
    g2.setIndex(new THREE.BufferAttribute(L, 1))
    g2.boundingSphere = g.boundingSphere
    const map = await texture(new Uint8Array(buf, b.byteOffset + h.g, h.t), { aniso: 4 })
    return { name, h, g, g2, map, I, cm, si, sw }
  })())
}
export function skin(map, lamps, env, uniforms) {
  const m = new THREE.MeshStandardMaterial({ map, envMap: env, alphaTest: 0.42, side: THREE.DoubleSide, metalness: 0, roughness: 0.8 })
  m.userData.u = uniforms
  return lit(m, lamps, {
    key: 'person',
    wrap: 0.3,
    vert: 'attribute vec4 cm;varying vec4 vC;uniform float uHide,uHideY;',
    vmain: 'vC=cm;if(uHide>0.){float hw=0.;for(int i=0;i<4;i++)if(abs(skinIndex[i]-uHide)<.5)hw+=skinWeight[i];if(hw>.35)transformed=vec3(0.,uHideY,-.02);}',
    frag: 'varying vec4 vC;uniform vec3 uShift;uniform float uFrost;',
    uniforms,
    color: `float kd=floor(vC.x*3.+.5);if(kd>.5&&kd<1.5){diffuseColor.rgb*=1.1;}else diffuseColor.a=1.;
if(kd>1.5&&kd<2.5){diffuseColor.rgb*=uShift;}
if(kd<.5){diffuseColor.rgb*=vec3(1.04,.97,.93);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,.84,.8),uFrost*vC.z*smoothstep(.6,.2,ns(vMapUv*1.3)));}
diffuseColor.rgb*=.55+.45*vC.y;`,
    rough: 'roughnessFactor=kd<.5?.52:kd<1.5?.46:kd<2.5?.88:.09;',
    end: `if(kd<.5){float bl=pow(clamp(1.-dot(normal,geometryViewDir),0.,1.),3.);reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(.5,.16,.08)*bl*.35;}
if(uFrost>0.)reflectedLight.indirectDiffuse*=1.75;`,
  })
}
const _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _v = new THREE.Vector3(),
  _w = new THREE.Vector3(),
  X = new THREE.Vector3(1, 0, 0)
const UPPER = new Set(['spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'])
const TOP = { cold: 'cold', phone: 'phone' },
  // где наклон головы и кисти сделаны нарочно
  BENT = new Set(['laugh', 'child', 'sweep', 'push', 'throw', 'kick', 'stretch'])
const ID = new THREE.Quaternion(),
  FW = new THREE.Vector3()
export class Actor {
  constructor(src, lamps, env, { shift = [1, 1, 1], scale = 1, winter = false } = {}) {
    const h = src.h
    this.src = src
    this.h = h.h * scale
    this.bones = h.bones.map(() => new THREE.Bone())
    h.parents.forEach((p, i) => {
      const b = this.bones[i],
        at = (j, d) => (j < 0 ? 0 : h.b[j * 3 + d])
      b.position.set(at(i, 0) - at(p, 0), at(i, 1) - at(p, 1), at(i, 2) - at(p, 2))
      if (p >= 0) this.bones[p].add(b)
    })
    const inv = this.bones.map((_, i) => new THREE.Matrix4().makeTranslation(-h.b[i * 3], -h.b[i * 3 + 1], -h.b[i * 3 + 2]))
    this.mat = skin(src.map, lamps, env, { uShift: { value: new THREE.Vector3(...shift) }, uFrost: { value: winter ? 0.8 : 0 }, uHide: { value: 0 }, uHideY: { value: 0 } })
    const m = (this.mesh = new THREE.SkinnedMesh(src.g, this.mat))
    m.add(this.bones[0])
    m.bind(new THREE.Skeleton(this.bones, inv), new THREE.Matrix4())
    m.castShadow = m.receiveShadow = true
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h.h / 2, 0), h.h * 0.95)
    this.root = new THREE.Group()
    this.root.add(m)
    this.root.scale.setScalar(scale)
    this.root.rotation.order = 'YXZ'
    this.at = CL.bones.map((b) => h.bones.indexOf(b))
    this.up = CL.bones.map((b) => UPPER.has(b))
    this.k = h.b[h.bones.indexOf('pelvis') * 3 + 1] / CL.hip
    this.bone = (n) => this.bones[h.bones.indexOf(n)]
    this.pel = this.bone('pelvis')
    this.pel0 = this.pel.position.clone()
    this.head = this.bone('head')
    this.neck = this.bone('neck_01')
    this.a = { c: 'idle', t: Math.random() * 3, v: 1 }
    this.b = null
    this.f = 1
    this.over = null
    this.ow = 0
    this.yaw = this.pitch = 0
    this.look = null
    this.mouth = 0
    this.mood = 0
    this.blink = 1 + Math.random() * 4
    this.sway = Math.random() * 9
    this.chain = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'].map(this.bone)
    this.hands = ['hand_l', 'hand_r'].map(this.bone)
    this.curl(0.62)
  }
  // расслабленно согнутые пальцы (или кулак)
  curl(k) {
    for (const s of ['l', 'r']) {
      const g = (n) => {
        const i = this.src.h.bones.indexOf(n + '_' + s)
        return new THREE.Vector3().fromArray(this.src.h.b, i * 3)
      }
      const a = g('pinky_01').sub(g('index_01')).normalize(),
        mid = g('middle_02').sub(g('middle_01')).normalize()
      if (s === 'r') a.negate()
      for (const f of ['index', 'middle', 'ring', 'pinky'])
        for (const j of [1, 2, 3]) {
          const q = this.bone(`${f}_0${j}_${s}`).quaternion.setFromAxisAngle(a, -k * (j === 1 ? 0.7 : 1.1) * (f === 'index' ? 0.75 : 1))
          // пальцы вместе, а не веером
          if (j === 1) q.multiply(_q.setFromUnitVectors(g(f + '_02').sub(g(f + '_01')).normalize(), mid))
        }
      const d = g('thumb_02').sub(g('thumb_01')).normalize()
      this.bone('thumb_01_' + s).quaternion.setFromUnitVectors(d, d.clone().lerp(mid, 0.55).normalize())
      for (const j of [2, 3]) this.bone(`thumb_0${j}_${s}`).quaternion.setFromAxisAngle(new THREE.Vector3().crossVectors(d, a).normalize(), k * 0.5)
    }
  }
  play(c, { fade = 0.28, speed = 1, t, once } = {}) {
    // ноги стоят спокойно, а руки греются или держат телефон
    const top = TOP[c]
    if (top) c = 'idle'
    if (top || this.top) this.overlay(top, 0.92)
    this.top = top
    if (c === 'idle2') c = 'idle3'
    if (!CL.c[c]) throw new Error('нет движения ' + c)
    if (this.a.c === c && !once) {
      this.a.v = speed
      return
    }
    this.b = this.a
    this.a = { c, t: t ?? (CL.c[c].loop && !once ? Math.random() * CL.c[c].dur : 0), v: speed, once }
    this.f = 0
    this.fd = fade
  }
  overlay(c, w = 1) {
    if (c && this.over?.c !== c) this.over = { c, t: 0, v: 1 }
    this.owT = c ? w : 0
  }
  put(l, w, upper) {
    const c = CL.c[l.c],
      f = THREE.MathUtils.clamp((l.t / c.dur) * (c.N - 1), 0, c.N - 1.001),
      i = f | 0,
      k = f - i,
      nb = this.at.length
    for (let j = 0; j < nb; j++) {
      if (upper && !this.up[j]) continue
      const a = (i * nb + j) * 4,
        b = a + nb * 4,
        q = c.q
      _q.set(q[a] + (q[b] - q[a]) * k, q[a + 1] + (q[b + 1] - q[a + 1]) * k, q[a + 2] + (q[b + 2] - q[a + 2]) * k, q[a + 3] + (q[b + 3] - q[a + 3]) * k).normalize()
      const B = this.bones[this.at[j]].quaternion
      if (w >= 1) B.copy(_q)
      else B.slerp(_q, w)
    }
    if (!upper) {
      const a = i * 3,
        p = c.p,
        K = this.k,
        g = (d) => p[a + d] + (p[a + 3 + d] - p[a + d]) * k
      _v.set(this.pel0.x + g(0) * K, g(1) * K, this.pel0.z + g(2) * K)
      if (w >= 1) this.pel.position.copy(_v)
      else this.pel.position.lerp(_v, w)
    }
  }
  step(l, dt) {
    const c = CL.c[l.c]
    l.t += dt * l.v
    if (c.loop && !l.once) l.t = ((l.t % c.dur) + c.dur) % c.dur
    else if (l.t > c.dur) {
      l.t = c.dur
      if (l.once && !l.done) {
        l.done = true
        l.once()
      }
    }
  }
  update(dt) {
    this.step(this.a, dt)
    if (this.b && this.f < 1) {
      this.step(this.b, dt)
      this.f = Math.min(1, this.f + dt / this.fd)
      this.put(this.b, 1)
      this.put(this.a, this.f * this.f * (3 - 2 * this.f))
    } else this.put(this.a, 1)
    if (this.over) {
      this.ow += ((this.owT || 0) - this.ow) * Math.min(1, dt * 5)
      this.step(this.over, dt)
      if (this.ow > 0.01) this.put(this.over, this.ow, true)
      else if (!this.owT) this.over = null
    }
    this.sway += dt
    this.bone('spine_02').quaternion.multiply(_q.setFromAxisAngle(X, Math.sin(this.sway * 1.7) * 0.012))
    // кисти продолжают руку, подбородок поднят: в записях движений люди смотрят под ноги
    for (const h of this.hands) h.quaternion.slerp(ID, 0.72)
    if (!BENT.has(this.a.c)) {
      if (this.a.c === 'sit2') {
        // сидя спина почти прямая
        _q.identity()
        for (let i = 0; i < 4; i++) _q.multiply(this.chain[i].quaternion)
        FW.set(0, 1, 0).applyQuaternion(_q)
        const lean = Math.atan2(FW.z, FW.y) - 0.1
        if (lean > 0) for (const i of [1, 2]) this.chain[i].quaternion.multiply(_q.setFromAxisAngle(X, -lean * 0.36 * (this.f < 1 ? this.f : 1)))
      }
      _q.identity()
      for (const b of this.chain) _q.multiply(b.quaternion)
      FW.set(0, 0, 1).applyQuaternion(_q)
      const down = Math.asin(THREE.MathUtils.clamp(-FW.y, -1, 1)) - 0.05
      if (down > 0) {
        this.neck.quaternion.multiply(_q.setFromAxisAngle(X, -down * 0.45))
        this.head.quaternion.multiply(_q.setFromAxisAngle(X, -down * 0.5))
      }
    }
    // взгляд на цель
    let ty = 0,
      tp = 0
    if (this.look) {
      this.root.updateWorldMatrix(true, false)
      _v.copy(this.look)
      this.root.worldToLocal(_v)
      _w.set(0, this.src.h.h * 0.93 + (this.pel.position.y - this.pel0.y), 0)
      _v.sub(_w)
      ty = THREE.MathUtils.clamp(Math.atan2(_v.x, _v.z), -1.15, 1.15)
      if (Math.abs(Math.atan2(_v.x, _v.z)) > 2.2) ty = 0
      tp = THREE.MathUtils.clamp(-Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), -0.6, 0.6)
    }
    this.yaw += (ty - this.yaw) * Math.min(1, dt * 4)
    this.pitch += (tp - this.pitch) * Math.min(1, dt * 4)
    if (Math.abs(this.yaw) + Math.abs(this.pitch) > 0.004) {
      this.neck.quaternion.multiply(_q.setFromEuler(_e.set(this.pitch * 0.4, this.yaw * 0.45, 0, 'YXZ')))
      this.head.quaternion.multiply(_q.setFromEuler(_e.set(this.pitch * 0.6, this.yaw * 0.5, 0, 'YXZ')))
    }
    const mi = this.mesh.morphTargetInfluences
    if (mi) {
      this.blink -= dt
      if (this.blink < 0) this.blink = 1.6 + Math.random() * 4
      const m = this.src.h.m
      mi[m.indexOf('eyeBlink')] = this.blink < 0.16 ? 1 - Math.abs(this.blink - 0.08) / 0.08 : 0
      mi[m.indexOf('jawOpen')] += (this.mouth - mi[m.indexOf('jawOpen')]) * Math.min(1, dt * 22)
      mi[m.indexOf('pucker')] = Math.max(0, Math.sin(this.sway * 7.3)) * Math.min(1, this.mouth * 1.4) * 0.5
      mi[m.indexOf('smile')] += (Math.max(0, this.mood) - mi[m.indexOf('smile')]) * Math.min(1, dt * 3)
      mi[m.indexOf('sad')] += (Math.max(0, -this.mood) - mi[m.indexOf('sad')]) * Math.min(1, dt * 3)
      mi[m.indexOf('browUp')] += (this.mouth * 0.35 - mi[m.indexOf('browUp')]) * Math.min(1, dt * 5)
    }
  }
}

// Двухзвенная обратная кинематика (нога или рука тянется к точке мира)
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  AB = new THREE.Vector3(),
  AC = new THREE.Vector3(),
  AT = new THREE.Vector3(),
  CB = new THREE.Vector3(),
  ax0 = new THREE.Vector3(),
  ax1 = new THREE.Vector3(),
  qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  qc = new THREE.Quaternion(),
  q0 = new THREE.Quaternion(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion()
const ang = (u, v) => Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1))
export function reach(a, b, c, T, pole, w = 1, keep = true) {
  a.getWorldPosition(A)
  b.getWorldPosition(B)
  c.getWorldPosition(C)
  if (keep) c.getWorldQuaternion(qc)
  const t = w < 1 ? AT.copy(C).lerp(T, w).clone() : T,
    lab = A.distanceTo(B),
    lcb = B.distanceTo(C),
    lat = THREE.MathUtils.clamp(A.distanceTo(t), 0.06, (lab + lcb) * 0.998)
  AC.copy(C).sub(A).normalize()
  AB.copy(B).sub(A).normalize()
  CB.copy(C).sub(B).normalize()
  const a0 = ang(AC, AB),
    b0 = ang(AB.clone().negate(), CB),
    a1 = Math.acos(THREE.MathUtils.clamp((lcb * lcb - lab * lab - lat * lat) / (-2 * lab * lat), -1, 1)),
    b1 = Math.acos(THREE.MathUtils.clamp((lat * lat - lab * lab - lcb * lcb) / (-2 * lab * lcb), -1, 1))
  ax0.crossVectors(AC, a0 > 0.03 ? AB : pole).normalize()
  AT.copy(t).sub(A).normalize()
  const c0 = ang(AC, AT)
  ax1.crossVectors(AC, AT)
  if (ax1.lengthSq() < 1e-9) ax1.set(1, 0, 0)
  ax1.normalize()
  a.getWorldQuaternion(qa).invert()
  b.getWorldQuaternion(qb).invert()
  q0.setFromAxisAngle(ax0.clone().applyQuaternion(qa), a1 - a0)
  q2.setFromAxisAngle(ax1.applyQuaternion(qa), c0)
  q1.setFromAxisAngle(ax0.applyQuaternion(qb), b1 - b0)
  a.quaternion.multiply(q2).multiply(q0)
  b.quaternion.multiply(q1)
  a.updateWorldMatrix(false, true)
  if (keep) {
    b.getWorldQuaternion(qb).invert()
    c.quaternion.copy(qb.multiply(qc))
    c.updateWorldMatrix(false, true)
  }
}
