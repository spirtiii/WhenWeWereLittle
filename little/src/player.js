// Герой: ходьба, прыжок, присед, лестницы, своё тело, качели, велосипед
import * as THREE from 'three'
import { reach } from './people.js'
import { U } from './mat.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const M = THREE.MathUtils
export const EYE = 1.37
export class Player {
  constructor(game, actor) {
    this.g = game
    this.p = V()
    this.v = V()
    this.vy = 0
    this.yaw = 0
    this.pitch = 0
    this.by = 0 // поворот тела
    this.ground = true
    this.low = 0
    this.eyeY = EYE
    this.mode = 'walk'
    this.steps = { l: false, r: false }
    this.handT = 0
    this.handP = V()
    this.off = V()
    this.drop = 0
    this.air = 0
    this.lean = 0
    this.wide = 0
    this.wear(actor)
  }
  // сменить одежду: другое тело, те же движения
  wear(actor) {
    if (this.a === actor) return
    if (this.a) this.a.root.visible = false
    this.a = actor
    actor.root.visible = true
    actor.mat.userData.u.uHide.value = actor.src.h.bones.indexOf('head')
    actor.mat.userData.u.uHideY.value = actor.src.h.h * 0.86
    this.B = Object.fromEntries(['thigh', 'calf', 'foot', 'upperarm', 'lowerarm', 'hand'].flatMap((n) => ['l', 'r'].map((s) => [n + s, actor.bone(n + '_' + s)])))
  }
  place(x, y, z, yaw = this.yaw, pitch = 0) {
    this.p.set(x, y, z)
    this.v.set(0, 0, 0)
    this.vy = 0
    this.yaw = yaw
    this.by = yaw + Math.PI
    this.pitch = pitch
    this.camY = null
    this.mode = 'walk'
    this.roll = 0
  }
  dir(k = 1) {
    return V(-Math.sin(this.yaw) * k, 0, -Math.cos(this.yaw) * k)
  }
  look(dx, dy) {
    this.yaw -= dx
    this.pitch = M.clamp(this.pitch - dy, -1.35, 1.35)
  }
  reachTo(p, t = 0.6) {
    this.handP.copy(p)
    this.handT = this.handL = t
  }
  jump() {
    if (this.mode === 'walk' && this.ground && !this.g.frozen) {
      this.vy = 3.7
      this.ground = false
      this.g.sfx('jump1', this.p, 0.25)
    }
  }
  sit(p, yaw, h = 0.45) {
    this.mode = 'sit'
    this.back = this.p.clone()
    this.seat = { p, yaw, h }
    this.yaw = yaw
  }
  stand() {
    if (this.mode === 'bike') this.g.dropBike()
    if (this.back && this.mode !== 'bike') this.p.copy(this.back)
    this.mode = 'walk'
    this.back = null
  }
  update(dt, inp) {
    const G = this.g,
      W = G.world,
      still = G.frozen || this.mode === 'bed'
    let ix = still ? 0 : inp.x || 0,
      iz = still ? 0 : inp.z || 0
    const m = Math.hypot(ix, iz)
    if (m > 1) (ix /= m), (iz /= m)
    const crouch = (G.crouch || (!still && inp.crouch)) && this.mode === 'walk'
    this.low += ((crouch ? 1 : 0) - this.low) * Math.min(1, dt * 9)
    const run = inp.run && !crouch && m > 0.2
    if (this.mode === 'walk' || this.mode === 'bike') {
      const snow = G.snow && G.room === null ? G.snow.depth(this.p.x, this.p.z) : 0
      const ice = G.winter && G.room === null && G.iceAt(this.p.x, this.p.z)
      let sp = (run ? 4.1 : 1.75) * (1 - this.low * 0.5) * (1 - snow * 1.3)
      if (this.mode === 'bike') {
        // велосипед: разгон, накат, повороты
        this.sp = M.clamp((this.sp || 0) + (-iz * (run ? 5 : 3.4) - (this.sp || 0) * 0.55 - Math.sign(this.sp || 0) * 0.25) * dt, -1.2, run ? 7.5 : 5.2)
        const st = -ix * dt * M.clamp(Math.abs(this.sp) * 0.9, 0, 1.9) * Math.sign(this.sp || 1)
        this.yaw += st
        this.lean += (ix * M.clamp(this.sp / 6, 0, 1) * 0.22 - this.lean) * Math.min(1, dt * 5)
        this.v.copy(this.dir(this.sp))
      } else {
        this.lean *= 1 - Math.min(1, dt * 6)
        const f = this.dir(),
          want = V(-f.z * ix - f.x * iz, 0, f.x * ix - f.z * iz).multiplyScalar(sp),
          k = Math.min(1, dt * (!this.ground ? 1.5 : ice ? 0.7 : 11))
        this.v.lerp(want, k)
        this.slide = ice && this.v.length() > 2.2
      }
      const o = this.p.clone()
      this.p.x += this.v.x * dt
      this.p.z += this.v.z * dt
      W.collide(this.p, this.mode === 'bike' ? 0.42 : 0.23, 1.45 - this.low * 0.5)
      G.bodies(this.p, 0.24)
      const dx = (this.p.x - o.x) / Math.max(dt, 1e-4),
        dz = (this.p.z - o.z) / Math.max(dt, 1e-4)
      if (Math.hypot(dx, dz) < this.v.length() - 0.2) {
        this.v.x += (dx - this.v.x) * 0.6
        this.v.z += (dz - this.v.z) * 0.6
        if (this.mode === 'bike') this.sp *= 0.9
      }
      const h = W.ground(this.p.x, this.p.z, this.p.y)
      if (this.ground) {
        if (h < this.p.y - 0.45) this.ground = false
        else this.p.y += (h - this.p.y) * Math.min(1, dt * 16)
      }
      if (!this.ground) {
        this.vy -= 10.5 * dt
        this.p.y += this.vy * dt
        if (this.p.y <= h && this.vy <= 0) {
          this.p.y = h
          this.ground = true
          this.land = Math.min(1, -this.vy / 5)
          G.step(this.p, this.by, true, this.vy < -2 ? 2 : 1.2, true)
          G.step(this.p, this.by, false, 1, true)
          this.vy = 0
        }
      }
    } else this.v.set(0, 0, 0)
    this.land = (this.land || 0) * (1 - Math.min(1, dt * 7))
    this.air += ((this.ground ? 0 : 1) - this.air) * Math.min(1, dt * 10)
    this.pose(dt, inp)
  }
  pose(dt, inp) {
    const G = this.g,
      a = this.a,
      W = G.world,
      cam = G.R.camera,
      sp = Math.hypot(this.v.x, this.v.z),
      seated = this.mode === 'sit' || this.mode === 'swing' || this.mode === 'bike'
    // какое движение играть
    const f = this.dir(),
      fwd = sp > 0.05 ? (this.v.x * f.x + this.v.z * f.z) / sp : 1
    let want = this.yaw + Math.PI
    if (this.mode === 'sit') want = this.seat.yaw + Math.PI
    else if (this.mode === 'walk' && sp > 0.35) {
      let side = Math.atan2(this.v.x, this.v.z) - want
      side = Math.atan2(Math.sin(side), Math.cos(side))
      if (Math.abs(side) > 1.7) side -= Math.sign(side) * Math.PI
      want += M.clamp(side, -0.9, 0.9)
    }
    let d = Math.atan2(Math.sin(want - this.by), Math.cos(want - this.by))
    if (sp > 0.3 || seated || Math.abs(d) > 0.75 || this.turn) {
      this.turn = Math.abs(d) > 0.08 && sp < 0.3 && !seated
      this.by += d * Math.min(1, dt * (seated ? 20 : 8))
    }
    d = Math.atan2(Math.sin(want - this.by), Math.cos(want - this.by))
    if (Math.abs(d) > 1.25) this.by += d - Math.sign(d) * 1.25
    const n = a.k * a.root.scale.x
    if (this.mode === 'bed') a.play('idle')
    else if (seated) a.play('sit2')
    else if (this.slide || !this.ground) a.play('idle', { fade: 0.2 })
    else if (sp > 2.4) a.play('run', { speed: (sp / (2.53 * n)) * Math.sign(fwd + 0.3), fade: 0.18 })
    else if (sp > 0.18 || this.turn) a.play('walk', { speed: (Math.max(sp, 0.6) / (1.085 * n)) * (fwd < -0.3 ? -1 : 1), fade: 0.22 })
    else a.play('idle', { fade: 0.3 })
    a.update(dt)
    const R = a.root,
      run = M.smoothstep(sp, 1.9, 3.6)
    const back = 0.1 + run * 0.1 + Math.max(0, -this.pitch - 0.7) * 0.05
    R.rotation.set(0, this.by, 0)
    R.position.set(this.p.x - f.x * back, this.p.y, this.p.z - f.z * back)
    let eye = EYE - this.low * 0.42
    if (this.mode === 'sit') {
      R.position.set(this.seat.p.x, this.seat.p.y + this.seat.h - a.pel.position.y * R.scale.x + 0.09, this.seat.p.z)
      this.p.copy(this.seat.p)
      eye = this.seat.h + 0.62
    } else if (this.mode === 'swing') {
      const s = this.sw,
        q = this.swingSeat(s)
      R.position.set(q.x, q.y - a.pel.position.y * R.scale.x + 0.1, q.z)
      R.rotation.set(-s.a * Math.cos(this.by), this.by, 0)
      this.p.set(s.x, 0, s.z)
      eye = null
    } else if (this.mode === 'bike') {
      R.position.set(this.p.x - f.x * 0.16, this.p.y + 0.86 - a.pel.position.y * R.scale.x, this.p.z - f.z * 0.16)
      eye = 1.42
    }
    R.updateMatrixWorld(true)
    const B = this.B
    if (this.mode === 'walk' && !G.lite) {
      // ноги стоят на ступеньках, бордюрах и в снегу, а не висят
      const F = {}
      let low = 0
      for (const s of ['l', 'r']) {
        const q = B['foot' + s].getWorldPosition(V())
        const h = this.ground ? M.clamp(W.ground(q.x, q.z, this.p.y + 0.05) - this.p.y, -0.3, 0.36) : 0
        F[s] = { q, h }
        low = Math.min(low, h)
      }
      this.drop += (low - this.low * 0.4 - this.land * 0.16 - this.drop) * Math.min(1, dt * 14)
      a.pel.position.y += this.drop / R.scale.y
      a.pel.updateWorldMatrix(false, true)
      const pole = V(Math.sin(this.by), 0, Math.cos(this.by))
      for (const s of ['l', 'r']) {
        const { q, h } = F[s]
        const st = (this['h' + s] = (this['h' + s] ?? 0) + (h - (this['h' + s] ?? 0)) * Math.min(1, dt * 18))
        q.y += st + this.air * (s === 'l' ? 0.2 : 0.1)
        // удар по мячу: правая нога вперёд
        const kk = s === 'r' && G.kickT > 0 ? Math.sin((1 - G.kickT / 0.45) * Math.PI) : 0
        if (kk) q.addScaledVector(pole, kk * 0.5), (q.y += kk * 0.24)
        if (kk || Math.abs(st) + Math.abs(this.drop) + this.air > 0.004) reach(B['thigh' + s], B['calf' + s], B['foot' + s], q, pole)
        // шаг — в тот миг, когда ступня коснулась земли
        const fy = (q.y - this.p.y - st) / R.scale.y,
          rest = a.src.h.b[a.src.h.bones.indexOf('foot_' + s) * 3 + 1],
          down = fy < rest + 0.035
        if (down && !this.steps[s] && sp > 0.5 && this.ground && !this.slide) G.step(q, this.by, s === 'l', 0.55 + run * 0.6 - this.low * 0.4, true)
        this.steps[s] = down
      }
    } else if (this.mode === 'bike') {
      const b = G.bike
      b.position.set(this.p.x, this.p.y + 0.0, this.p.z)
      b.rotation.set(0, this.yaw + Math.PI / 2, 0, 'YXZ')
      b.rotation.z = 0
      b.rotation.x = -this.lean
      b.updateMatrixWorld(true)
      this.ped = (this.ped || 0) + this.sp * dt * 2.4
      const pole = this.dir(),
        r = V(-f.z, 0, f.x)
      for (const [s, o, k] of [['l', 0, -1], ['r', Math.PI, 1]]) {
        const q = this.p.clone().addScaledVector(f, 0.12 + Math.sin(this.ped + o) * 0.15).addScaledVector(r, k * 0.1)
        q.y += 0.36 + Math.cos(this.ped + o) * 0.15
        reach(B['thigh' + s], B['calf' + s], B['foot' + s], q, pole)
        const h = this.p.clone().addScaledVector(f, 0.42).addScaledVector(r, k * 0.24)
        h.y += 0.93
        reach(B['upperarm' + s], B['lowerarm' + s], B['hand' + s], h, V(0, -1, 0))
      }
    } else if (this.mode === 'swing') {
      const q = this.swingSeat(this.sw),
        r = V(1, 0, 0)
      for (const [s, k] of [['l', -1], ['r', 1]]) {
        const h = q.clone().addScaledVector(r, k * 0.27 * Math.sign(Math.cos(this.by) || 1) * -1)
        h.y += 0.62
        reach(B['upperarm' + s], B['lowerarm' + s], B['hand' + s], h, V(0, -1, 0))
      }
    }
    // рука тянется к тому, что трогаем
    if (this.handT > 0) {
      this.handT -= dt
      const k = Math.sin(Math.PI * M.clamp(1 - this.handT / this.handL, 0, 1)),
        s = B.upperarmr.getWorldPosition(V()),
        t = this.handP.clone().sub(s)
      t.setLength(Math.min(t.length(), 0.52))
      reach(B.upperarmr, B.lowerarmr, B.handr, t.add(s), V(0, -1, 0), k, false)
    } else if (this.hold) {
      const e = cam.position.clone().addScaledVector(V(0.17, -0.2, -0.4).applyQuaternion(cam.quaternion), 1)
      reach(B.upperarmr, B.lowerarmr, B.handr, e, V(0, -1, 0), 0.9, false)
    }
    a.mesh.skeleton.update()
    // камера: чуть живёт вместе с телом, но не трясёт
    if (this.mode === 'bed') {
      cam.position.copy(this.p)
      cam.position.y += 0.02 * Math.sin(U.uTime.value * 1.1) * 0.3
    } else if (this.mode === 'swing') {
      const q = this.swingSeat(this.sw)
      cam.position.set(q.x + f.x * 0.06, q.y + 0.66, q.z + f.z * 0.06)
    } else {
      const hb = a.head.getWorldPosition(V()),
        hy = hb.y - this.p.y + 0.06,
        y = this.p.y + (this.mode === 'walk' ? M.lerp(eye - this.land * 0.14, hy, 0.38) : eye)
      this.camY = this.camY === null || this.camY === undefined || Math.abs(this.camY - y) > 0.9 ? y : this.camY + (y - this.camY) * Math.min(1, dt * 17)
      const sx = (hb.x - R.position.x) * 0.25,
        sz = (hb.z - R.position.z) * 0.25,
        side = V(-f.z, 0, f.x),
        lat = sx * side.x + sz * side.z
      cam.position.set((this.mode === 'sit' ? this.seat.p.x + f.x * 0.1 : this.p.x) + side.x * lat * 0.5 + f.x * 0.03, this.camY, (this.mode === 'sit' ? this.seat.p.z + f.z * 0.1 : this.p.z) + side.z * lat * 0.5 + f.z * 0.03)
    }
    cam.rotation.set(this.pitch, this.yaw, -this.lean * 0.6 + (this.roll || 0), 'YXZ')
    a.mesh.visible = this.mode !== 'bed' && !G.menu
  }
  swingSeat(s) {
    // угол качелей: сиденье качается вдоль z
    return V(s.x, 2.35 - Math.cos(s.a) * 1.83, s.z + Math.sin(s.a) * 1.83)
  }
}
