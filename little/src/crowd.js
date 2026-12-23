// Жители двора: кто где живёт, ходит, играет и разговаривает
import * as THREE from 'three'
import { Actor, person, hit, clip } from './people.js'
import { Geo } from './kit.js'
import { FL } from './town.js'
import { TOP } from './places.js'
import { N } from '../story.js'
const M = THREE.MathUtils,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const H = Math.PI / 2
// Летний и зимний состав. at: [x, z, поворот]; when: на каких шагах сюжета человек во дворе; ride: сидит на карусели, качелях или доске
const S = (a, b = a) => (s) => s.stage >= N[a] && s.stage <= N[b]
const DAY1 = S('window', 'letter'),
  PLAY = S('window', 'loft'),
  DAY2 = S('desk', 'bus'),
  CLASS = S('desk')
export const CAST = {
  s: [
    { id: 'mum', who: 'mom_s', y: FL(1), at: [-10.75, 21.6, H], clip: 'idle3', talk: 'mum', when: S('bed', 'letter') },
    { id: 'mum', who: 'mom_s', y: FL(1), at: [-11.12, 21.62, -H], clip: 'sit2', seat: 0.46, talk: 'mum', when: S('dinner', 'night') },
    { id: 'misha', who: 'misha_s', at: [-13.3, 13.7, 0], clip: 'idle2', talk: 'misha', when: S('bed', 'window') },
    { id: 'misha', who: 'misha_s', at: [-9.5, 6.0, 0.15], clip: 'idle', talk: 'misha', when: S('food', 'letter'), friend: 1 },
    { id: 'lena', who: 'lena_s', at: [-13.02, 1.0, H], clip: 'sit2', seat: 0.46, talk: 'lena', when: DAY1, side: -1 },
    { id: 'aunt', who: 'aunt_s', at: [-5.4, 18.42, Math.PI], clip: 'sit2', seat: 0.47, talk: 'aunt', when: DAY1 },
    { id: 'serega', who: 'serega_s', at: [-22.35, 15.5, H], clip: 'idle2', talk: 'serega', when: DAY1 },
    { id: 'slava', who: 'teen_s', at: [5.6, -5.4, -1.9], clip: 'sweep', talk: 'slava', when: S('window', 'volga') },
    { id: 'slava', who: 'teen_s', at: [27.6, -21.25, -H], clip: 'idle', talk: 'slava', when: S('goal', 'letter') },
    { id: 'gramps', who: 'gramps_s', at: [-28.75, -0.8, H], clip: 'sit2', seat: 0.46, talk: 'gramps', when: DAY1 },
    { id: 'dimka', who: 'boy_s', path: [[-6.5, -5.5], [-1.5, -7.6], [1.9, -1], [2.4, 7.4], [-5.6, 7.6], [-7, 0.5]], clip: 'run', speed: 2.5, talk: 'dimka', when: PLAY },
    { id: 'katya', who: 'girl_s', at: [-12.6, -5.2, -2.6], clip: 'idle3', talk: 'katya', when: PLAY },
    // футбол: двое на двое
    { id: 'kid1', who: 'boy_s', shift: [0.7, 0.9, 1.3], ball: [14, -21], goal: 1, when: DAY1 },
    { id: 'kid2', who: 'misha_s', shift: [1.3, 0.8, 0.5], ball: [21, -18], goal: -1, when: DAY1 },
    { id: 'kid3', who: 'boy_s', shift: [1.4, 1.2, 0.6], ball: [17, -25], goal: 1, when: DAY1 },
    { id: 'kid4', who: 'hero_s', shift: [1.4, 0.7, 0.7], ball: [23, -23.5], goal: -1, when: DAY1 },
    // площадка
    { id: 'spin1', who: 'girl_s', shift: [1.3, 1.1, 0.6], scale: 0.9, ride: ['spin', 1], when: PLAY },
    { id: 'spin2', who: 'boy_s', shift: [0.8, 1.2, 0.9], scale: 0.88, ride: ['spin', 3], when: PLAY },
    { id: 'spin3', who: 'girl_s', shift: [0.8, 0.9, 1.4], scale: 0.86, ride: ['spin', 5], when: PLAY },
    { id: 'swing', who: 'girl_s', shift: [1.4, 0.8, 0.8], scale: 0.92, ride: ['swing', 1], when: PLAY },
    { id: 'saw1', who: 'boy_s', shift: [1.3, 1, 0.6], scale: 0.86, ride: ['saw', -1], when: PLAY },
    { id: 'saw2', who: 'girl_s', shift: [0.7, 1.1, 1.2], scale: 0.86, ride: ['saw', 1], when: PLAY },
    { id: 'sand1', who: 'boy_s', shift: [1.2, 0.7, 1.1], scale: 0.72, at: [-2.7, 1.62, 0], clip: 'sit2', seat: 0.24, when: PLAY },
    { id: 'sand2', who: 'girl_s', shift: [1.1, 1.2, 0.7], scale: 0.7, at: [-0.4, 6.2, Math.PI], clip: 'sit2', seat: 0.24, when: PLAY },
    { id: 'tag1', who: 'girl_s', shift: [0.7, 1.2, 0.8], scale: 0.95, path: [[-16.5, -3], [-21, -7.5], [-19.5, 3.8], [-15.6, 5]], clip: 'run', speed: 2.4, when: PLAY },
    { id: 'hop1', who: 'girl_s', shift: [1.3, 0.8, 1.2], scale: 0.9, at: [11.9, 12.4, 0.1], clip: 'child', when: PLAY },
    // взрослые
    { id: 'kvass', who: 'woman_s', shift: [1.4, 1.2, 1], at: [21.0, 10.45, 0.25], clip: 'sit2', seat: 0.46, when: DAY1 },
    { id: 'queue1', who: 'man_s', shift: [0.7, 0.9, 1.2], at: [22.5, 11.35, Math.PI], clip: 'idle2', when: DAY1 },
    { id: 'queue2', who: 'woman_s', shift: [0.8, 1.1, 1.3], at: [23.3, 11.9, Math.PI + 0.3], clip: 'idle3', when: DAY1 },
    { id: 'domino1', who: 'gramps_s', shift: [1.2, 1, 0.8], at: [13.05, 1.1, 0.75], clip: 'talk', when: DAY1 },
    { id: 'domino2', who: 'man_s', shift: [1.3, 0.9, 0.7], at: [14.7, 2.55, -2.4], clip: 'idle', when: DAY1 },
    { id: 'walk1', who: 'woman_s', path: [[-40, 12.4], [-20, 12.2], [0, 12.4], [20, 12.2], [34.6, 12.4], [34.8, -10.8], [43.65, -10.8], [43.65, 3.4], [43.65, -10.8], [34.8, -10.8], [34.4, 11.9], [20, 11.9], [-10, 11.9], [-40, 11.9]], clip: 'walk', speed: 1.15, when: DAY1 },
    { id: 'walk2', who: 'man_s', path: [[36.2, 40], [35, 14], [20, 14.3], [8, 14.2], [8, 17.2], [8, 14.2], [30, 14.4], [35, 14], [35.2, -30]], clip: 'walkman', speed: 1.1, when: DAY1, end: 'loop' },
    { id: 'walk3', who: 'woman_s', shift: [0.6, 0.85, 1.3], path: [[-12, -36], [-13, -30.9], [-7.4, -22], [-5.4, -9], [-13, -2], [-22, -5], [-27, -20], [-13, -30.9]], clip: 'stroll', speed: 0.85, when: DAY1 },
    { id: 'stopman', who: 'man_s', shift: [1.2, 0.8, 0.6], at: [33.6, 22.4, H], clip: 'phone', when: DAY1 },
    { id: 'chat1', who: 'woman_s', shift: [1.3, 1, 0.7], at: [9.4, 14.2, -1.2], clip: 'talk', when: DAY1, far: 1 },
    { id: 'chat2', who: 'aunt_s', shift: [0.8, 0.9, 1.3], at: [8.4, 14.55, 1.94], clip: 'talk2', when: DAY1, far: 1 },
    { id: 'cash', who: 'cashier', y: 0.16, at: [48.75, 6.3, -H], clip: 'idle3', talk: 'cash', when: DAY1 },
    { id: 'shopper', who: 'man_s', shift: [0.8, 1.1, 0.8], y: 0.16, path: [[54.1, -4], [54.1, 3.6], [57, 5], [60.6, 7], [57, 6], [54.1, 3.6]], clip: 'stroll', speed: 0.7, when: DAY1 },
  ],
  w: [
    { id: 'mum', who: 'mom_w', y: FL(1), at: [-10.75, 21.6, H], clip: 'idle3', talk: 'mum', when: S('wbed', 'desk') },
    { id: 'mum', who: 'mom_w', y: FL(1), at: [-11.12, 21.62, -H], clip: 'sit2', seat: 0.46, talk: 'mum', when: S('shop', 'bus') },
    { id: 'janitor', who: 'man_w', at: [2.5, 13.4, -1.2], clip: 'sweep', when: CLASS },
    { id: 'dimka', who: 'boy_w', at: [-3.2, 8.4, 0.3], clip: 'idle', talk: 'dimka', when: (s) => DAY2(s) && (s.stage < N.chase || s.stage > N.hole) },
    { id: 'dimka', who: 'boy_w', at: [43.6, 0.4, -0.3], clip: 'idle2', talk: 'dimka', hat: 1, when: S('chase') },
    { id: 'katya', who: 'girl_w', at: [1.9, 7.6, 2.1], clip: 'child', talk: 'katya', when: DAY2 },
    { id: 'slava', who: 'teen_s', y: 0.2, at: [21, -54.4, 0.7], clip: 'idle', talk: 'slava', when: CLASS },
    { id: 'slava', who: 'teen_w', at: [-11.6, 12.9, 0.5], clip: 'cold', talk: 'slava', when: S('key') },
    { id: 'teacher', who: 'teacher', y: 0.2, at: [34.9, -53.4, -H], clip: 'idle3', talk: 'teacher', when: CLASS },
    { id: 'lena', who: 'lena_c_w', y: 0.2, at: [31.95, -53.28, H], clip: 'sit2', seat: 0.45, talk: 'lena', when: CLASS },
    { id: 'lena', who: 'lena_w', at: [-11.6, 5.7, 1.2], clip: 'idle', talk: 'lena', when: S('shop', 'bus') },
    { id: 'misha', who: 'misha_w', zone: 'out', y: TOP, at: [3.1, 25.7, Math.PI], clip: 'cold', talk: 'misha', when: (s) => s.stage === N.top && s.trust >= 1 },
    { id: 'misha', who: 'misha_w', at: [36.05, 21.5, -H], clip: 'cold', talk: 'misha', when: S('bus') },
    ...[[28.22, -55.53], [28.22, -53.28], [29.92, -55.53], [29.92, -51.13], [31.62, -56.37], [31.62, -51.97], [28.22, -51.13]].map(([x, z], i) => ({ id: 'mate' + i, who: ['boy_c_w', 'girl_c_w', 'boy_c_w', 'girl_c_w', 'boy_c_w', 'lena_c_w', 'teen_s'][i], shift: [[1.2, 0.8, 0.7], [0.7, 0.9, 1.2], [0.7, 1.1, 0.8], [1.3, 0.8, 1], [0.8, 0.8, 1.2], [0.8, 1.1, 0.7], [1.1, 1, 0.8]][i], y: 0.2, at: [x + 0.33, z, H], clip: 'sit2', seat: 0.45, when: CLASS, bark: i === 1 ? ['b_copy'] : i === 0 ? ['b_pen'] : null })),
    { id: 'aunt', who: 'aunt_w', at: [-13.4, 14.1, 1.5], clip: 'cold', talk: 'aunt', when: S('shop', 'bus') },
    { id: 'serega', who: 'serega_w', at: [-16.4, 15.5, -H], clip: 'push', talk: 'serega', when: S('shop', 'bus') },
    { id: 'tag1', who: 'boy_w', shift: [0.7, 0.9, 1.3], path: [[12, -26], [26, -25], [25, -17], [12, -16.6]], clip: 'run', speed: 2.3, when: S('shop', 'bus') },
    { id: 'tag2', who: 'girl_w', shift: [1.2, 0.8, 0.8], path: [[25, -17], [12, -16.6], [12, -26], [26, -25]], clip: 'run', speed: 2.35, when: S('shop', 'bus') },
    { id: 'walk1', who: 'woman_w', path: [[-40, 12.4], [-20, 12.2], [0, 12.4], [20, 12.2], [34.6, 12.4], [34.8, -10.8], [43.65, -10.8], [43.65, 3.4], [43.65, -10.8], [34.8, -10.8], [34.4, 11.9], [20, 11.9], [-10, 11.9], [-40, 11.9]], clip: 'walk', speed: 1.05, when: DAY2 },
    { id: 'walk2', who: 'man_w', path: [[36.2, 40], [35, 14], [20, 14.3], [8, 14.2], [8, 17.2], [8, 14.2], [30, 14.4], [35, 14], [35.2, -30], [35.2, -44]], clip: 'walkman', speed: 1.1, when: DAY2 },
    { id: 'walk3', who: 'woman_w', shift: [0.7, 0.9, 1.3], path: [[-12, -36], [-13, -30.9], [-7.4, -22], [-5.4, -9], [-13, -2], [-22, -5], [-27, -20], [-13, -30.9]], clip: 'walk', speed: 0.95, when: DAY2 },
    { id: 'pupil', who: 'misha_w', shift: [0.8, 0.9, 1.3], path: [[24, 13], [27, 2], [31, -9], [33, -28], [31, -45], [24, -47], [31, -45], [33, -28], [31, -9], [27, 2]], clip: 'walk', speed: 1.2, when: CLASS },
    { id: 'stopman', who: 'man_w', shift: [1.2, 0.8, 0.6], at: [33.6, 22.4, H], clip: 'cold', when: S('desk', 'top') },
    { id: 'cash', who: 'cashier', y: 0.16, at: [48.75, 6.3, -H], clip: 'idle3', talk: 'cash', when: DAY2 },
    { id: 'shopper', who: 'woman_w', shift: [1.2, 0.9, 0.7], y: 0.16, path: [[54.1, -4], [54.1, 3.6], [57, 5], [60.6, 7], [57, 6], [54.1, 3.6]], clip: 'stroll', speed: 0.7, when: DAY2 },
    { id: 'shopper2', who: 'man_w', shift: [0.8, 0.9, 1.2], y: 0.16, at: [57.4, -1, 0.2], clip: 'idle', when: DAY2 },
  ],
}
export class Npc {
  constructor(G, d, a) {
    this.G = G
    this.d = d
    this.a = a
    this.id = d.id
    this.p = V()
    this.ry = 0
    this.i = 0
    this.wait = 0
    this.v = 0
    this.say = 0
    this.phase = Math.random() * 9
    this.steps = {}
    this.zone = zoneOf(d)
    this.reset()
    if (d.talk) this.item = G.world.item(d.talk, '', 0, 0, 0, 0.55, { npc: this })
  }
  reset() {
    const d = this.d,
      z = zoneOf(d)
    this.goal = null
    if (d.at) this.p.set(d.at[0], 0, d.at[1]), (this.ry = d.at[2])
    else if (d.path) {
      this.i = (Math.random() * d.path.length) | 0
      this.p.set(d.path[this.i][0], 0, d.path[this.i][1])
    } else if (d.ball) this.p.set(d.ball[0], 0, d.ball[1])
    this.a.play(d.clip || 'idle')
    this.act = null
    this.follow = false
    this.y = undefined
    if (this.zone !== z) this.toZone(z)
  }
  // человек переходит в другую зону: свет и отражения берёт оттуда
  toZone(name) {
    const Z = this.G.world.zones[name],
      m = this.a.mat
    this.zone = name
    this.y = undefined
    Z.group.add(this.a.root)
    m.envMap = Z.env
    m.userData.lamps = Z.lamps.u
    Object.assign(m.userData.shader?.uniforms || {}, Z.lamps.u)
  }
  // аттракционы: место на карусели, качелях, доске
  ride(dt) {
    const W = this.G.world,
      [k, i] = this.d.ride,
      R = this.a.root,
      sit = this.a.pel.position.y * R.scale.x - 0.09
    if (k === 'spin') {
      const f = 0.52 + i * 1.0472 + W.spin.a
      this.p.set(W.spin.x + Math.cos(f) * 0.98, 0, W.spin.z + Math.sin(f) * 0.98)
      this.ry = Math.atan2(-Math.cos(f), -Math.sin(f))
      R.position.set(this.p.x, 0.47 - sit, this.p.z)
      R.rotation.set(0, this.ry, 0)
    } else if (k === 'swing') {
      const s = W.swings[i]
      s.push = 0.62
      this.p.set(s.x, 0, s.z)
      this.ry = 0
      R.position.set(s.x, 2.35 - Math.cos(s.a) * 1.83 - sit, s.z + Math.sin(s.a) * 1.83)
      R.rotation.set(-s.a, 0, 0)
    } else {
      const s = W.saw,
        a = s.a || 0
      this.p.set(s.x + i * 1.38 * Math.cos(a), 0, s.z)
      this.ry = -i * H
      R.position.set(this.p.x, 0.62 + i * 1.38 * Math.sin(a) - sit, s.z)
      R.rotation.set(-i * a * i, this.ry, 0)
    }
    this.y = this.p.y = R.position.y
  }
  get head() {
    return this.p.clone().setY((this.y || 0) + this.a.h * 0.92 - (this.d.seat && !this.follow && !this.goal ? 0.42 : 0))
  }
  // идти в точку; вернёт обещание
  go(x, z, { speed = 1.5, ry } = {}) {
    return new Promise((ok) => (this.goal = { x, z, speed, ry, ok }))
  }
  // разовое движение
  do(c, { from = 0, len = 1.6, speed = 1 } = {}) {
    this.act = { t: len }
    this.a.play(c, { t: from, speed, fade: 0.2, once: () => {} })
  }
  walkTo(x, z, sp, dt) {
    const dx = x - this.p.x,
      dz = z - this.p.z,
      d = Math.hypot(dx, dz)
    let want = Math.atan2(dx, dz),
      t = Math.atan2(Math.sin(want - this.ry), Math.cos(want - this.ry))
    this.ry += t * Math.min(1, dt * (sp > 2 ? 7 : 4))
    this.v += ((Math.abs(t) > 1.6 ? 0.25 : 1) * sp - this.v) * Math.min(1, dt * 5)
    const st = Math.min(this.v * dt, d)
    this.p.x += Math.sin(this.ry) * st
    this.p.z += Math.cos(this.ry) * st
    return d
  }
  gait(base) {
    const c = this.v > 1.9 ? 'run' : this.v > 0.08 ? (base && base !== 'run' ? base : 'walk') : null
    if (c) this.a.play(c, { speed: Math.max(0.35, this.v / (clip(c).speed * this.a.k * this.a.root.scale.x)), fade: 0.25 })
    return !!c
  }
  update(dt, n) {
    const G = this.G,
      d = this.d,
      pl = G.player,
      dist = Math.hypot(this.p.x - pl.p.x, this.p.z - pl.p.z),
      far = dist > G.R.q.npc
    this.dist = Math.abs(this.p.y - pl.p.y) > 8 && dist < 60 ? 60 : dist
    this.a.root.visible = !this.hidden && !far
    this.a.mesh.castShadow = dist < 26
    if (d.ride) G.world[d.ride[0] + 'Kids'] = !this.hidden
    if (this.item) this.item.on = !this.hidden && !this.busy
    if (this.hidden) return
    this.say = Math.max(0, this.say - dt)
    const near = dist < 1.05 && Math.abs(this.p.y - pl.p.y) < 1
    let moving = false
    if (this.act) {
      this.act.t -= dt
      if (this.act.t <= 0) (this.act = null), this.a.play(d.clip && !this.follow ? d.clip : 'idle', { fade: 0.35 })
    } else if (this.goal) {
      const g = this.goal
      if (this.walkTo(g.x, g.z, g.speed, dt) < 0.22) {
        this.goal = null
        this.v = 0
        if (g.ry !== undefined) this.face = g.ry
        this.a.play('idle')
        g.ok()
      } else moving = this.gait()
    } else if (this.follow) {
      const b = pl.dir(),
        e = d.side || 1,
        tx = pl.p.x - b.x * 1.1 + b.z * e,
        tz = pl.p.z - b.z * 1.1 - b.x * e,
        q = Math.hypot(tx - this.p.x, tz - this.p.z)
      this.halt = Math.max(0, (this.halt || 0) - dt)
      if (!this.halt && (q > 1.6 || (this.v > 0.3 && q > 0.7))) this.walkTo(tx, tz, q > 4 ? 4.2 : q > 2.2 ? 2.6 : 1.5, dt)
      else {
        this.v *= 1 - Math.min(1, dt * (this.halt ? 14 : 6))
        if (this.v < 0.1) this.turnTo(Math.atan2(pl.p.x - this.p.x, pl.p.z - this.p.z), dt, 0.8)
      }
      // друзья не проходят друг сквозь друга
      for (const o of G.npcs) {
        if (o === this || o.hidden || o.zone !== this.zone) continue
        const ox = this.p.x - o.p.x,
          oz = this.p.z - o.p.z,
          od = Math.hypot(ox, oz) || 0.01
        if (od < 0.62) (this.p.x += (ox / od) * (0.62 - od) * 0.4), (this.p.z += (oz / od) * (0.62 - od) * 0.4)
      }
      G.world.collide(this.p, 0.22, 1.3)
      // упёрся в стену: стоит и ждёт, а не бежит на месте; когда на него не смотрят, догоняет
      const real = this.lx === undefined ? 9 : Math.hypot(this.p.x - this.lx, this.p.z - this.lz) / Math.max(dt, 0.001)
      this.lx = this.p.x
      this.lz = this.p.z
      if (!this.halt) this.jam = this.v > 0.5 && real < this.v * 0.4 ? (this.jam || 0) + dt : Math.max(0, (this.jam || 0) - dt)
      if (this.jam > 0.35) (this.halt = 1.4), (this.jam = 0), (this.lost = (this.lost || 0) + 1)
      else if (q < 2) this.lost = 0
      if (this.zone === 'out' && !G.room && !this.talking && !G.frozen && (dist > 26 || (this.lost && dist > 3.5 && !G.sees(this.head)))) G.behind(this), (this.lost = this.halt = 0)
      moving = this.gait()
      if (!moving) this.a.play('idle')
    } else if (d.path && !this.talking) {
      if (this.wait > 0) {
        this.wait -= dt
        this.v = 0
        this.a.play(this.wclip || 'idle')
      } else {
        const t = d.path[this.i],
          jx = Math.sin(this.phase + this.i * 5) * 0.35
        this.v = near ? 0 : this.v
        if (!near && this.walkTo(t[0] + jx, t[1] + jx, d.speed, dt) < 0.5) {
          this.i = (this.i + 1) % d.path.length
          if (Math.random() < 0.22) (this.wait = 2 + Math.random() * 5), (this.wclip = ['idle', 'phone', 'idle3'][(Math.random() * 3) | 0])
        }
        moving = this.gait(d.clip)
        if (!moving) this.a.play('idle')
      }
    } else if (d.ball) moving = this.play(dt)
    else if (this.face !== undefined) this.turnTo(this.face, dt)
    if (this.talking && !d.seat && !this.goal) this.turnTo(Math.atan2(pl.p.x - this.p.x, pl.p.z - this.p.z), dt)
    // высота земли под ногами
    const gy = d.y !== undefined ? d.y : G.world.ground(this.p.x, this.p.z, this.follow && (this.zone === 'cellar' || pl.p.y > 10) ? pl.p.y : 1.2, 1)
    this.y = this.y === undefined || Math.abs(this.y - gy) > 1 ? gy : this.y + (gy - this.y) * Math.min(1, dt * 9)
    this.p.y = this.y
    const R = this.a.root
    if (d.ride && !this.goal && !this.follow) this.ride(dt)
    else {
      R.position.copy(this.p)
      R.rotation.y = this.ry
    }
    if (this.item) this.item.p.copy(this.head).y -= 0.12
    if (far) return
    // дальние обновляются реже
    const every = dist > 45 ? 4 : dist > 22 ? 2 : 1
    this.acc = (this.acc || 0) + dt
    if ((n + ((this.phase * 10) | 0)) % every) return
    const near2 = dist < 4.2 && Math.abs(this.p.y - pl.p.y) < 1.6
    this.a.look = this.eyes || (near2 || this.talking ? G.R.camera.position : null)
    this.a.mouth = this.voice ? this.voice() : 0
    this.a.update(this.acc)
    this.acc = 0
    if (d.seat && !this.follow && !this.goal) R.position.y = this.y + d.seat + 0.09 - this.a.pel.position.y * R.scale.x
    this.a.mesh.geometry = dist > 9 ? this.a.src.g2 : this.a.src.g
    if (moving && dist < 24) this.foot(dist)
    if (G.winter && this.zone === 'out' && dist < 14 && (this.br = (this.br || Math.random() * 4) - dt * every) < 0) {
      this.br = 3.2
      G.breath(this.head, V(Math.sin(this.ry), 0, Math.cos(this.ry)))
    }
  }
  foot(dist) {
    for (const s of ['l', 'r']) {
      const f = (this['f' + s] ??= this.a.bone('foot_' + s)),
        m = f.matrixWorld.elements,
        rest = (this.rest ??= this.a.src.h.b[this.a.src.h.bones.indexOf('foot_l') * 3 + 1]) * this.a.root.scale.x,
        down = m[13] - this.y < rest + 0.03
      if (down && !this.steps[s]) this.G.step(V(m[12], this.y, m[14]), this.ry, s === 'l', this.v > 2 ? 0.8 : 0.4, false, this.zone !== 'out')
      this.steps[s] = down
    }
  }
  turnTo(a, dt, dead = 0) {
    const t = Math.atan2(Math.sin(a - this.ry), Math.cos(a - this.ry))
    if (Math.abs(t) > dead) this.ry += t * Math.min(1, dt * 4)
  }
  // футбол во дворе: бежит к мячу и бьёт
  play(dt) {
    const b = this.G.ball
    if (!b || b.own || !this.G.inBox(b.p)) {
      this.v *= 0.9
      this.a.play('idle')
      return false
    }
    this.cool = Math.max(0, (this.cool || 0) - dt)
    const me = Math.hypot(b.p.x - this.p.x, b.p.z - this.p.z),
      mate = this.G.npcs.find((n) => n !== this && n.d.ball && n.d.goal === this.d.goal && !n.hidden),
      him = mate ? Math.hypot(b.p.x - mate.p.x, b.p.z - mate.p.z) : 99
    if (me < him + 0.4) {
      if (this.walkTo(b.p.x, b.p.z, 3.1, dt) < 0.55 && !this.cool && b.p.y < 0.7) {
        this.cool = 1.2
        const gx = this.d.goal > 0 ? 28.8 : 9.2,
          pass = mate && Math.random() < 0.35,
          tx = pass ? mate.p.x : gx,
          tz = pass ? mate.p.z : -21.2 + (Math.random() - 0.5) * 5,
          a = Math.atan2(tx - b.p.x, tz - b.p.z),
          f = pass ? 4.4 : 6.6
        b.v.set(Math.sin(a) * f, (pass ? 0.6 : 1.4) + Math.random(), Math.cos(a) * f)
        this.G.sfx('kick', b.p, 0.5)
        this.do('kick', { from: hit.kick - 0.12, len: 0.7 })
      }
    } else {
      const f = this.d.goal * 3.2
      if (this.walkTo(M.clamp(b.p.x + f, 10, 28), this.d.ball[1] + Math.cos(b.p.x * 0.6) * 2, 2.2, dt) < 0.5) this.v = 0
    }
    this.p.x = M.clamp(this.p.x, 9.8, 28.2)
    this.p.z = M.clamp(this.p.z, -27.3, -15.2)
    const k = this.gait()
    if (!k) this.a.play('idle')
    return k
  }
}
// чья это комната, такой и свет
const zoneOf = (d) => d.zone || (d.y === undefined ? 'out' : d.y > 1 ? 'flat' : d.at?.[1] < -40 ? 'school' : 'shop')
export async function crowd(G, packs, winter) {
  const Z = G.world.zones,
    out = []
  for (const d of CAST[winter ? 'w' : 's']) {
    const P = packs.find((p) => p.head[d.who]),
      src = await person(P, d.who),
      zone = zoneOf(d),
      a = new Actor(src, Z[zone].lamps, Z[zone].env, { shift: d.shift, scale: d.scale, winter: winter && zone === 'out' })
    if (/_w$/.test(d.who) && !/_c_w$/.test(d.who)) a.curl(0.2)
    Z[zone].group.add(a.root)
    if (d.ride) d.clip = 'sit2'
    if (d.hat) hat(G, a)
    out.push(new Npc(G, d, a))
  }
  return out
}
// красная вязаная шапка с помпоном: по ней Димку и узнают
function hat(G, a) {
  const Z = G.world.zones.out,
    g = new Geo(),
    C = ['cloth', 0xd8201a, { k: 1, snow: 0 }],
    h = a.src.h,
    i = h.bones.indexOf('head'),
    top = h.h - h.b[i * 3 + 1]
  g.cyl(0, top - 0.115, -h.b[i * 3 + 2], 0.108, 0.1, 0.05, ['cloth', 0xf4eee2, { k: 1, snow: 0 }], { seg: 16 })
  for (const [r0, r1, y, hh] of [[0.1, 0.092, -0.065, 0.035], [0.092, 0.064, -0.03, 0.035], [0.064, 0.012, 0.005, 0.03]]) g.cyl(0, top + y, -h.b[i * 3 + 2], r0, r1, hh, C, { seg: 16 })
  g.ball(0, top + 0.055, -h.b[i * 3 + 2], 0.036, ['cloth', 0xf4eee2, { k: 1, snow: 0 }], { seg: 10, rows: 7, lump: 0.3 })
  const m = g.mesh(Z.mat)
  m.matrixAutoUpdate = true
  a.head.add(m)
}
