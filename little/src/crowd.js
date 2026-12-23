// Жители двора: кто где живёт, ходит, играет и разговаривает
import * as THREE from 'three'
import { Actor, person, hit, clip, reach } from './people.js'
import { FL } from './town.js'
const M = THREE.MathUtils,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const H = Math.PI / 2
// Летний и зимний состав. at: [x, z, поворот]; when: на каких шагах сюжета человек во дворе
const S = (a, b) => (s) => s.stage >= a && s.stage <= b
export const CAST = {
  s: [
    { id: 'mum', who: 'mom_s', y: FL(1), at: [-10.75, 21.6, H], clip: 'idle3', talk: 'mum', when: S(0, 6) },
    { id: 'mum', who: 'mom_s', y: FL(1), at: [-11.12, 21.62, -H], clip: 'sit2', seat: 0.46, talk: 'mum', when: S(7, 8) },
    { id: 'misha', who: 'misha_s', at: [-9.5, 6.0, 0.15], clip: 'idle', talk: 'misha', when: S(1, 6), friend: 1 },
    { id: 'lena', who: 'lena_s', at: [-13.02, 1.0, H], clip: 'sit2', seat: 0.46, talk: 'lena', when: S(1, 7) },
    { id: 'aunt', who: 'aunt_s', at: [-5.7, 18.45, Math.PI], clip: 'sit2', seat: 0.47, talk: 'aunt', when: S(1, 7) },
    { id: 'serega', who: 'serega_s', at: [-22.35, 15.5, H], clip: 'idle2', talk: 'serega', when: S(1, 7) },
    { id: 'slava', who: 'teen_s', at: [27.6, -21.25, -H], clip: 'idle', talk: 'slava', when: S(1, 7) },
    { id: 'gramps', who: 'gramps_s', at: [-28.75, -0.8, H], clip: 'sit2', seat: 0.46, talk: 'gramps', when: S(1, 7) },
    { id: 'dimka', who: 'boy_s', path: [[-6.5, -5.5], [-1.5, -6.6], [2.2, -1], [-0.5, 7.3], [-5.6, 7.6], [-7, 0.5]], clip: 'run', speed: 2.5, talk: 'dimka', bark: ['b_catch', 'dimka_count'], when: S(1, 6) },
    { id: 'katya', who: 'girl_s', at: [-2.6, 3.4, 0.9], clip: 'chin', talk: 'katya', bark: ['b_fair'], when: S(1, 6) },
    { id: 'kid1', who: 'boy_s', shift: [0.7, 0.9, 1.3], ball: [14, -21], when: S(1, 7), bark: ['b_pass'], voice: 'slava' },
    { id: 'kid2', who: 'misha_s', shift: [1.3, 0.8, 0.5], ball: [21, -18], when: S(1, 7) },
    { id: 'walk1', who: 'woman_s', path: [[-40, 12.4], [-20, 12.2], [0, 12.4], [20, 12.2], [34.6, 12.4], [34.8, -10.5], [44, -9.4], [44.6, 2], [45.4, 10], [36, 10.8], [20, 11.9], [-10, 11.9], [-40, 11.9]], clip: 'walk', speed: 1.15, when: S(1, 7) },
    { id: 'walk2', who: 'man_s', path: [[36.2, 40], [35, 14], [20, 14.3], [8, 14.2], [8, 17.2], [8, 14.2], [30, 14.4], [35, 14], [35.2, -30]], clip: 'walkman', speed: 1.1, when: S(1, 7), end: 'loop' },
    { id: 'walk3', who: 'woman_s', shift: [0.6, 0.85, 1.3], path: [[-12, -36], [-13, -30.9], [-6, -22], [-4, -9], [-10, 0], [-22, -5], [-27, -20], [-13, -30.9]], clip: 'stroll', speed: 0.85, when: S(1, 7) },
    { id: 'stopman', who: 'man_s', shift: [1.2, 0.8, 0.6], at: [33.6, 22.4, H], clip: 'phone', when: S(1, 7) },
    { id: 'chat1', who: 'woman_s', shift: [1.3, 1, 0.7], at: [9.4, 14.2, -1.2], clip: 'talk', when: S(1, 7), far: 1 },
    { id: 'chat2', who: 'aunt_s', shift: [0.8, 0.9, 1.3], at: [8.4, 14.55, 1.94], clip: 'talk2', when: S(1, 7), far: 1 },
    { id: 'cash', who: 'cashier', y: 0.16, at: [48.75, 6.3, -H], clip: 'idle3', talk: 'cash', when: S(1, 7) },
    { id: 'shopper', who: 'man_s', shift: [0.8, 1.1, 0.8], y: 0.16, path: [[54.1, -4], [54.1, 3.6], [57, 5], [60.6, 7], [57, 6], [54.1, 3.6]], clip: 'stroll', speed: 0.7, when: S(1, 7) },
  ],
  w: [
    { id: 'mum', who: 'mom_w', y: FL(1), at: [-10.75, 21.6, H], clip: 'idle3', talk: 'mum', when: S(0, 13) },
    { id: 'mum', who: 'mom_w', y: FL(1), at: [-11.12, 21.62, -H], clip: 'sit2', seat: 0.46, talk: 'mum', when: S(14, 19) },
    { id: 'janitor', who: 'man_w', at: [2.5, 13.4, -1.2], clip: 'sweep', when: S(12, 13) },
    { id: 'dimka', who: 'boy_w', at: [-3.2, 8.4, 0.3], clip: 'idle', talk: 'dimka', bark: ['b_catch'], when: S(12, 18) },
    { id: 'katya', who: 'girl_w', at: [1.9, 7.6, 2.1], clip: 'child', talk: 'katya', bark: ['b_fair'], when: S(12, 18) },
    { id: 'slava', who: 'teen_s', y: 0.2, at: [21, -54.4, 0.7], clip: 'idle', talk: 'slava', when: S(12, 13) },
    { id: 'teacher', who: 'teacher', y: 0.2, at: [34.9, -53.4, -H], clip: 'idle3', talk: 'teacher', when: S(12, 13) },
    { id: 'lena', who: 'lena_c_w', y: 0.2, at: [31.95, -53.28, H], clip: 'sit2', seat: 0.45, talk: 'lena', when: S(12, 13) },
    { id: 'lena', who: 'lena_w', at: [-11.6, 5.7, 1.2], clip: 'idle', talk: 'lena', when: S(14, 18) },
    ...[[28.22, -55.53], [28.22, -53.28], [29.92, -55.53], [29.92, -51.13], [31.62, -56.37], [31.62, -51.97], [28.22, -51.13]].map(([x, z], i) => ({ id: 'mate' + i, who: ['boy_c_w', 'girl_c_w', 'boy_c_w', 'girl_c_w', 'boy_c_w', 'lena_c_w', 'teen_s'][i], shift: [[1.2, 0.8, 0.7], [0.7, 0.9, 1.2], [0.7, 1.1, 0.8], [1.3, 0.8, 1], [0.8, 0.8, 1.2], [0.8, 1.1, 0.7], [1.1, 1, 0.8]][i], y: 0.2, at: [x + 0.33, z, H], clip: 'sit2', seat: 0.45, when: S(12, 13), bark: i === 1 ? ['b_copy'] : i === 0 ? ['b_pen'] : null, voice: i === 1 ? 'katya' : 'dimka' })),
    { id: 'aunt', who: 'aunt_w', at: [-13.4, 14.1, 1.5], clip: 'cold', talk: 'aunt', when: S(14, 18) },
    { id: 'serega', who: 'serega_w', at: [-16.4, 15.5, -H], clip: 'push', talk: 'serega', when: S(14, 18) },
    { id: 'walk1', who: 'woman_w', path: [[-40, 12.4], [-20, 12.2], [0, 12.4], [20, 12.2], [34.6, 12.4], [34.8, -10.5], [44, -9.4], [44.6, 2], [45.4, 10], [36, 10.8], [20, 11.9], [-10, 11.9], [-40, 11.9]], clip: 'walk', speed: 1.05, when: S(12, 18) },
    { id: 'walk2', who: 'man_w', path: [[36.2, 40], [35, 14], [20, 14.3], [8, 14.2], [8, 17.2], [8, 14.2], [30, 14.4], [35, 14], [35.2, -30], [35.2, -44]], clip: 'walkman', speed: 1.1, when: S(12, 18) },
    { id: 'walk3', who: 'woman_w', shift: [0.7, 0.9, 1.3], path: [[-12, -36], [-13, -30.9], [-6, -22], [-4, -9], [-10, 0], [-22, -5], [-27, -20], [-13, -30.9]], clip: 'walk', speed: 0.95, when: S(12, 18) },
    { id: 'pupil', who: 'misha_w', shift: [0.8, 0.9, 1.3], path: [[24, 13], [27, 2], [31, -9], [33, -28], [31, -45], [24, -47], [31, -45], [33, -28], [31, -9], [27, 2]], clip: 'walk', speed: 1.2, when: S(12, 13) },
    { id: 'stopman', who: 'man_w', shift: [1.2, 0.8, 0.6], at: [33.6, 22.4, H], clip: 'cold', when: S(12, 18) },
    { id: 'cash', who: 'cashier', y: 0.16, at: [48.75, 6.3, -H], clip: 'idle3', talk: 'cash', when: S(12, 18) },
    { id: 'shopper', who: 'woman_w', shift: [1.2, 0.9, 0.7], y: 0.16, path: [[54.1, -4], [54.1, 3.6], [57, 5], [60.6, 7], [57, 6], [54.1, 3.6]], clip: 'stroll', speed: 0.7, when: S(12, 18) },
    { id: 'shopper2', who: 'man_w', shift: [0.8, 0.9, 1.2], y: 0.16, at: [57.4, -1, 0.2], clip: 'idle', when: S(12, 18) },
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
    this.reset()
    if (d.talk) this.item = G.world.item(d.talk, '', 0, 0, 0, 0.55, { npc: this })
  }
  reset() {
    const d = this.d
    this.goal = null
    if (d.at) this.p.set(d.at[0], 0, d.at[1]), (this.ry = d.at[2])
    else if (d.path) {
      this.i = (Math.random() * d.path.length) | 0
      this.p.set(d.path[this.i][0], 0, d.path[this.i][1])
    } else if (d.ball) this.p.set(d.ball[0], 0, d.ball[1])
    this.a.play(d.clip || 'idle')
    this.act = null
    this.follow = false
  }
  get head() {
    return this.p.clone().setY(this.y + this.a.h * 0.92 - (this.d.seat && !this.follow && !this.goal ? 0.42 : 0))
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
    this.dist = dist
    this.a.root.visible = !this.hidden && !far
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
        tx = pl.p.x - b.x * 1.1 + b.z * 1.0,
        tz = pl.p.z - b.z * 1.1 - b.x * 1.0,
        q = Math.hypot(tx - this.p.x, tz - this.p.z)
      if (q > 1.6 || (this.v > 0.3 && q > 0.7)) this.walkTo(tx, tz, q > 4 ? 4.2 : q > 2.2 ? 2.6 : 1.5, dt)
      else {
        this.v *= 1 - Math.min(1, dt * 6)
        if (this.v < 0.1) this.turnTo(Math.atan2(pl.p.x - this.p.x, pl.p.z - this.p.z), dt, 0.8)
      }
      G.world.collide(this.p, 0.22, 1.3)
      if (dist > 26) G.behind(this)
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
    const gy = d.y !== undefined ? d.y : G.world.ground(this.p.x, this.p.z, 1.2, 1)
    this.y = this.y === undefined || Math.abs(this.y - gy) > 1 ? gy : this.y + (gy - this.y) * Math.min(1, dt * 9)
    this.p.y = this.y
    const R = this.a.root
    R.position.copy(this.p)
    R.rotation.y = this.ry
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
    if (G.winter && d.y === undefined && dist < 14 && (this.br = (this.br || Math.random() * 4) - dt * every) < 0) {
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
      if (down && !this.steps[s]) this.G.step(V(m[12], this.y, m[14]), this.ry, s === 'l', this.v > 2 ? 0.8 : 0.4, false, this.d.y !== undefined)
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
      other = this.G.npcs.find((n) => n !== this && n.d.ball && !n.hidden),
      him = other ? Math.hypot(b.p.x - other.p.x, b.p.z - other.p.z) : 99
    if (me < him + 0.6) {
      if (this.walkTo(b.p.x, b.p.z, 3.1, dt) < 0.55 && !this.cool) {
        this.cool = 1.2
        const gx = this.d.id === 'kid1' ? 27.5 : 10.5,
          a = Math.atan2(gx - b.p.x, -21.2 + (Math.random() - 0.5) * 5 - b.p.z)
        b.v.set(Math.sin(a) * 6, 1.6 + Math.random() * 1.5, Math.cos(a) * 6)
        this.G.sfx('kick', b.p, 0.5)
        this.do('kick', { from: hit.kick - 0.12, len: 0.7 })
        if (Math.random() < 0.2 && this.d.bark) this.G.bark(this)
      }
    } else this.walkTo(this.d.ball[0] + Math.sin(b.p.z) * 2, this.d.ball[1] + Math.cos(b.p.x) * 2, 2.1, dt)
    this.p.x = M.clamp(this.p.x, 9.8, 28.2)
    this.p.z = M.clamp(this.p.z, -27.3, -15.2)
    const k = this.gait()
    if (!k) this.a.play('idle')
    return k
  }
}
export async function crowd(G, packs, winter) {
  const Z = G.world.zones,
    out = []
  for (const d of CAST[winter ? 'w' : 's']) {
    const P = packs.find((p) => p.head[d.who]),
      src = await person(P, d.who),
      zone = d.y === undefined ? 'out' : d.y > 1 ? 'flat' : d.at?.[1] < -40 ? 'school' : 'shop',
      a = new Actor(src, Z[zone].lamps, Z[zone].env, { shift: d.shift, winter: winter && d.y === undefined })
    if (/_w$/.test(d.who) && !/_c_w$/.test(d.who)) a.curl(0.2)
    Z[zone].group.add(a.root)
    out.push(new Npc(G, d, a))
  }
  return out
}
