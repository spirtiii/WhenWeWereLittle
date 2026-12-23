// Постановка: реплики, сцены и мини-игры. Реализует api, которым пользуется сюжет.
import * as THREE from 'three'
import { T, who } from '../lines.js'
import { fresh, goal, goods, interact, endings, text, snowHit } from '../story.js'
import { S as snd } from './audio.js'
import { hit } from './people.js'
import { FL } from './town.js'
import { FORT, BIRCH } from './props.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const M = THREE.MathUtils
// ожидание, которое замирает вместе с паузой
export const clock = { paused: false, k: 1 }
const wait = (s) =>
  new Promise((ok) => {
    let left = s * 1000,
      last = performance.now()
    const t = setInterval(() => {
      const n = performance.now()
      if (!clock.paused) left -= (n - last) * clock.k
      last = n
      if (left <= 0) clearInterval(t), ok()
    }, 40)
  })
const Y = FL(1)
export const BED = { p: V(-15.32, Y + 0.93, 24.05), yaw: 0.0, pitch: 0.18 }
const WINDOW = () => V(-11, Y + 1.5, 19.6)
export class Film {
  constructor(G, ui) {
    this.G = G
    this.ui = ui
    this.jobs = []
    this.s = null
    this.busy = 0
    G.onTick = (dt) => this.tick(dt)
    G.onGoal = (g) => this.shoot?.(true, g) ?? (Math.random() < 0.6 && this.bark('misha', 'b_goal', G.ball.p.clone().setY(1.2)))
    G.onCar = (p) => this.carHit(p)
    G.onHit = (n) => this.snowball(n)
    G.bark = (n) => {
      const l = n.d.bark
      if (l && !this.busy) this.bark(n, l[(Math.random() * l.length) | 0])
    }
    const next = async () => {
      const s = this.s
      s.stage++
      s.time = goal(s).time
      G.stage(s)
      ui.task()
      ui.save()
      this.onStage()
    }
    this.api = {
      say: (...i) => this.say(...i),
      ask: (o) => this.ask(o),
      toast: (t) => ui.toast(t),
      memory: (k, v) => ui.memory(k, v),
      next,
      eat: async () => {
        snd.play('dishes', { v: 0.7 })
        G.player.reachTo(V(-11.7, Y + 0.85, 21.6), 0.9)
      },
      sitDown: async () => {
        G.player.sit(V(-11.82, Y, 22.42), 0, 0.46)
        snd.play('box', { v: 0.25, r: 1.3 })
        await this.wait(0.5)
      },
      dress: async () => {
        snd.play('cloth', { v: 0.8 })
        setTimeout(() => snd.play('zipper', { v: 0.7 }), 500)
        await ui.blink(0.35, () => G.bodyFor({ ...this.s, stage: this.s.stage }))
        if (!this.s.winter) setTimeout(() => this.shout('misha_yell', V(-8, 1.4, 14)), 1300)
      },
      follow: (id, on) => (G.npc(id).follow = on),
      leave: (id) => {
        const n = G.npc(id),
          s = this.s
        n.go(8, 13.5, { speed: 2.4 }).then(() => n.go(8, 17.6, { speed: 2.2 })).then(() => (s.away.push(id), (n.hidden = true)))
      },
      build: () => this.build(),
      show: () => G.stage(this.s),
      hide: () => G.stage(this.s),
      bury: () => this.bury(),
      shout: (id) => this.shout(id, WINDOW()),
      catHome: () => {
        G.catGo = V(-20, 0, -28)
        snd.play('meow', { p: G.world.cat.position.clone(), v: 1 })
        G.world.catItem.on = false
      },
      push: () => this.push(),
      carry: () => this.carry(),
      kidRide: () => this.kidRide(),
      classIn: () => this.classIn(),
      classOut: () => this.classOut(),
      bag: () => snd.play('paper', { v: 0.5 }),
      dialtone: async (t) => {
        snd.play('cupboard', { v: 0.3, r: 1.7 })
        G.player.reachTo(V(-9.95, Y + 0.8, 23.75), 1.2)
        const x = await snd.play(this.s.winter ? 'busy' : 'tone425', { v: 0.3 })
        ui.toast(t)
        setTimeout(() => x?.stop(), 2400)
      },
      call: (c, e) => this.call(c, e),
      penalty: () => this.penalty(),
      mini: () => ui.arcade(this.s.winter),
      sleep: () => this.sleep(),
      finish: (e) => this.finish(e),
    }
    Object.defineProperty(this.api, 's', { get: () => this.s })
  }
  // если игрок вышел в меню посреди сцены, её продолжение не должно ожить в новой игре
  guard(p) {
    const id = this.sid
    return p.then((v) => (this.sid === id ? v : new Promise(() => {})))
  }
  wait(t) {
    return this.guard(wait(t))
  }
  // --- реплики
  body(id) {
    const [w] = T[id]
    if (w === 'nar' || w === 'hero' || w === 'tv') return null
    const n = this.G.npc(w)
    return n && !n.hidden && n.dist < 14 ? n : null
  }
  async say(...ids) {
    const G = this.G,
      ui = this.ui
    this.busy++
    snd.preload(ids)
    snd.duck(true)
    const froze = G.frozen
    G.frozen = true
    for (const id of ids) {
      const [w, str] = T[id],
        n = this.phone ? null : this.body(id)
      if (this.talk && this.talk !== n) this.talk.talking = false
      this.talk = n
      if (n) {
        n.talking = true
        this.gaze = n
        if (!n.d.seat && !n.act && !n.goal) n.a.play(['talk', 'talk2'][(str.length + ids.length) % 2], { fade: 0.4 })
        n.a.mood = /!/.test(str) ? 0.7 : /уед|забуд|не звон|обид|парш/.test(str) ? -0.5 : 0.25
      }
      const v = await snd.speak(id, { at: n ? () => n.head : null, phone: this.phone && w !== 'nar' && w !== 'hero' && w !== 'mum', v: w === 'nar' ? 0.95 : 1 })
      if (n && v) n.voice = v.level
      ui.sub(who[w], str, w)
      await this.guard(Promise.race([v ? v.done.then(() => wait(0.32)) : wait(1.3 + str.length * 0.058), ui.skip()]))
      v?.stop()
      if (n) {
        n.voice = null
        if (!n.d.seat && !n.act && !n.goal) n.a.play(n.follow ? 'idle' : n.d.clip && n.d.clip !== 'run' ? n.d.clip : 'idle', { fade: 0.5 })
      }
    }
    ui.sub()
    if (this.talk) (this.talk.talking = false), (this.talk = null)
    this.gaze = null
    G.frozen = froze
    snd.duck(false)
    this.busy--
  }
  async ask(options) {
    this.busy++
    this.G.frozen = true
    const k = await this.guard(this.ui.choose(options.map(text)))
    this.G.frozen = false
    this.busy--
    return k
  }
  // крик издалека: не останавливает игру
  async shout(id, p) {
    const v = await snd.speak(id, { at: () => p, v: 2.2 })
    this.ui.sub(who[T[id][0]], T[id][1], 'far')
    await this.wait(v ? v.dur + 0.4 : 3.2)
    if (!this.busy) this.ui.sub()
  }
  async bark(n, id, p) {
    if (this.barkT > this.G.time) return
    this.barkT = this.G.time + 7 + Math.random() * 9
    if (typeof n === 'string') n = this.G.npc(n)
    const at = p || n?.head
    if (!at || at.distanceTo(snd.ear) > 26) return
    const v = await snd.speak(id, { at: () => at, v: 1.2 })
    if (v && n && !p) {
      n.voice = v.level
      v.done.then(() => (n.voice = null))
    }
  }
  // --- ход времени в сценах
  tick(dt) {
    const G = this.G,
      p = G.player
    this.camera?.(dt)
    this.jobs = this.jobs.filter((j) => j(dt) !== false)
    // взгляд мягко поворачивается к собеседнику
    const q = this.gaze && (this.gaze.head || this.gaze)
    if (q && !G.menu) {
      const d = q.clone().sub(G.R.camera.position),
        y = Math.atan2(-d.x, -d.z),
        a = Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)),
        b = Math.atan2(d.y, Math.hypot(d.x, d.z)) - p.pitch
      if (Math.abs(a) > 0.22) p.yaw += (a - Math.sign(a) * 0.2) * Math.min(1, dt * 3.2)
      if (Math.abs(b) > 0.12) p.pitch += (b - Math.sign(b) * 0.1) * Math.min(1, dt * 3)
    }
  }
  job(f) {
    return this.guard(
      new Promise((ok) =>
        this.jobs.push((dt) => {
          const r = f(dt)
          if (r === false) ok()
          return r
        }),
      ),
    )
  }
  // переход взгляда/тела героя между точками
  async onStage() {
    const s = this.s,
      G = this.G
    this.music()
    if (!s.winter && s.stage === 4) G.npc('misha').go(FORT[0] + 3.2, FORT[1] + 0.4, { speed: 2.3 }) && (G.npc('misha').follow = false), this.lead()
    if (s.stage === 6 && !s.winter) G.npc('misha').follow = true
    if (s.stage === 13) this.ui.toast('До школы двадцать минут. Можно срезать через двор или обойти по дороге')
  }
  // Мишка ведёт к гаражам, но ждёт, если отстал
  lead() {
    const G = this.G,
      n = G.npc('misha'),
      pts = [[-13, 2], [-13, -10], [-11, -26], [-12.2, -31], [-22, -31.6], [FORT[0] + 2.6, FORT[1] + 0.6]]
    let i = 0
    n.goal = null
    n.follow = false
    this.jobs = this.jobs.filter((j) => !j.lead)
    const j = () => {
      if (this.s.stage !== 4 || this.s.winter) return false
      if (n.talking) return
      if (n.dist > 9 && i) {
        if (n.goal) (n.goal = null), n.a.play('wave', { once: () => {} }), (n.act = { t: 2 })
        return
      }
      if (!n.goal && i < pts.length && !n.act) {
        const [x, z] = pts[i]
        n.go(x, z, { speed: n.dist < 3 ? 2.4 : 1.6, ry: i === pts.length - 1 ? 1.2 : undefined }).then(() => i++)
      }
    }
    j.lead = 1
    this.jobs.push(j)
  }
  music() {
    const s = this.s,
      n = s.stage,
      z = this.G.room?.zone
    if (this.end) return
    snd.music(!s.winter ? (n < 6 ? 'summer' : 'evening') : n === 13 && z === 'school' ? 'school' : n >= 16 ? 'search' : 'winter', !s.winter ? (z === 'flat' ? 0.55 : 0.8) : 0.85)
  }
  // --- начало игры и утро
  async begin(s, pos, keep) {
    const G = this.G
    if (!keep) this.sid = (this.sid || 0) + 1
    this.s = s
    this.jobs = []
    this.end = this.phone = this.gaze = this.talk = this.shoot = this.camera = this.scene = this.up = null
    this.busy = 0
    G.crouch = false
    this.ui.sub()
    if (G.ball) G.ball.own = null
    for (const n of G.npcs) {
      if (n.d0) n.d = n.d0
      n.d0 = n.act = n.goal = n.voice = null
      n.busy = false
      delete n.update
      n.reset()
    }
    G.catGo = null
    G.dark = true
    G.frozen = false
    G.menu = false
    G.tvOn = G.pcOn = false
    G.world.tv.visible = G.world.pc.visible = false
    G.stage(s, true)
    G.player.mode = 'walk'
    if ([0, 9].includes(s.stage)) this.inBed()
    else if (pos) G.player.place(pos.x, pos.y, pos.z, pos.yaw)
    else G.player.place(-13.6, Y, 23.6, Math.PI)
    for (const n of G.npcs) (n.follow = false), (n.talking = false)
    if (!s.winter && [5, 6].includes(s.stage)) (G.npc('misha').follow = true), G.behind(G.npc('misha'))
    if (!s.winter && s.stage === 4) this.lead()
    G.dark = false
  }
  inBed() {
    const p = this.G.player
    p.mode = 'bed'
    p.p.copy(BED.p)
    p.yaw = BED.yaw
    p.pitch = BED.pitch
    p.roll = 0.35
  }
  async getUp() {
    const p = this.G.player,
      a = p.p.clone(),
      b = V(-14.0, Y + 1.37, 23.2),
      y0 = p.yaw,
      p0 = p.pitch
    if (this.up) return
    this.up = true
    snd.play('cloth', { v: 0.9 })
    let t = 0
    await this.job((dt) => {
      t = Math.min(1, t + dt / 2.3)
      const k = t * t * (3 - 2 * t)
      p.p.lerpVectors(a, b, k)
      p.p.y = M.lerp(a.y, b.y, Math.min(1, k * 1.5)) - Math.sin(k * Math.PI) * 0.06
      p.roll = 0.35 * (1 - Math.min(1, k * 2)) + Math.sin(k * Math.PI) * 0.05
      p.yaw = y0 + (this.s.winter ? 0.1 : 0.4) * k
      p.pitch = p0 * (1 - k) - 0.1 * Math.sin(k * Math.PI)
      return t < 1 ? undefined : false
    })
    p.roll = 0
    p.place(b.x, Y, b.z, p.yaw, p.pitch)
    this.G.step(p.p, 0, true, 0.6, true)
    this.up = false
    this.api.next()
    if (this.s.winter) this.say('winter')
    this.ui.help()
  }
  // --- сцены
  async build() {
    const G = this.G,
      n = G.npc('misha')
    this.busy++
    G.frozen = true
    n.a.play('push')
    for (let i = 0; i < 3; i++) snd.play('box', { p: n.p.clone(), v: 0.8, r: 0.8 + i * 0.1 }), await this.wait(0.55)
    await this.ui.blink(1.5, async () => {
      this.s.fort = true
      G.stage(this.s)
      G.player.place(FORT[0] + 0.5, 0, FORT[1] + 2.35, 0, -0.08)
      n.p.set(FORT[0] - 0.9, 0, FORT[1] + 1.35)
      for (let i = 0; i < 6; i++) snd.play(i % 2 ? 'wood_hit' : 'box', { v: 0.6, r: 0.85 + Math.random() * 0.3 }), await this.wait(0.27)
    })
    n.a.play('stretch', { once: () => {}, fade: 0.3 })
    n.act = { t: 2.6 }
    G.frozen = false
    this.busy--
  }
  async bury() {
    const G = this.G,
      p = G.player,
      n = G.npc('misha'),
      [x, z] = BIRCH
    this.busy++
    G.frozen = true
    G.crouch = true
    n.follow = false
    n.go(x + 1.5, z + 0.3, { speed: 1.4, ry: -1.0 }).then(() => n.a.play('chin'))
    this.gaze = V(x + 0.55, 0.05, z + 0.75)
    const h = G.world.ground(x + 0.6, z + 0.8, 1)
    G.world.P.tin.position.set(x + 0.62, h + 0.02, z + 0.82)
    G.world.P.tin.visible = true
    snd.play('box', { v: 0.4, r: 1.6 })
    await this.wait(1.4)
    snd.play('dig', { v: 1 })
    for (let i = 0; i < 6; i++) {
      p.reachTo(V(x + 0.6, h + 0.05, z + 0.8), 0.55)
      G.puffs.burst(V(x + 0.6, h + 0.05, z + 0.8), 7, 1.3, { life: 0.6, size: 0.02, grow: 0.02, a: 0.8, g: 6, color: [0.16, 0.1, 0.05] })
      G.world.P.tin.position.y -= 0.05
      await this.wait(0.58)
    }
    G.world.P.tin.visible = false
    G.world.P.mound.visible = true
    await this.wait(0.6)
    this.gaze = null
    G.crouch = false
    G.frozen = false
    n.follow = true
    this.busy--
  }
  async push() {
    const G = this.G,
      n = G.npc('serega'),
      p = G.player,
      c = G.world.volga,
      b = G.world.volgaBox
    this.busy++
    G.frozen = true
    await this.ui.blink(0.4, () => {
      p.place(-16.72, G.world.ground(-16.72, 16.0, 1), 16.02, Math.PI / 2, -0.12)
      n.p.set(-16.75, 0, 15.1)
      n.ry = -Math.PI / 2
    })
    n.busy = true
    n.a.play('push')
    snd.play('carfail', { p: c.position.clone(), v: 0.9 })
    let t = 0,
      x = 0
    await this.job((dt) => {
      t += dt
      const v = t < 1.2 ? 0 : t < 5 ? 0.5 + 0.18 * Math.sin(t * 7) : 1.7
      x += v * dt
      c.position.x = -19.4 - x
      c.position.y = 0.03 + Math.abs(Math.sin(t * 9)) * 0.006
      b.x0 = -21.5 - x
      b.x1 = -17.3 - x
      if (t < 5.2) {
        p.p.x = -16.72 - x
        n.p.x = -16.75 - x
        p.handT = 0.3
        p.handL = 0.6
        p.handP.set(p.p.x - 0.55, 1.0, 15.8)
        if (Math.random() < dt * 5) G.step(n.p, n.ry, Math.random() < 0.5, 0.7)
        if (Math.random() < dt * 5) G.step(p.p, p.by, Math.random() < 0.5, 0.7, true)
      } else {
        if (!this.vrum) (this.vrum = true), snd.play('carstart', { p: c, v: 1 }), n.a.play('stretch', { once: () => {} })
        if (Math.random() < dt * 40) G.puffs.add(V(c.position.x + 2.4, 0.3, 15.9), [1.3, 0.35, 0.1], { life: 1.8, size: 0.08, grow: 0.55, a: 0.28, color: G.snowC() })
      }
      for (const k of [-0.68, 0.68]) if (Math.random() < 0.3) G.snow.add(1, c.position.x + 1.4, 15.55 + k, 0.2, 0.34, Math.PI / 2, 0.8)
      return t > 7.5 ? false : undefined
    })
    n.busy = false
    n.a.play('idle')
    n.d = { ...n.d, clip: 'idle' }
    G.frozen = false
    this.busy--
  }
  async carry() {
    const G = this.G,
      n = G.npc('aunt')
    this.busy++
    G.player.hold = true
    snd.play('paper', { v: 0.6 })
    this.ui.toast('Донеси сумку до подъезда')
    this.busy--
    this.scene = true
    n.go(-9.4, 14.6, { speed: 0.85 }).then(() => n.go(-8.6, 17.6, { speed: 0.85, ry: Math.PI }))
    let t = 0
    await this.job((dt) => {
      t += dt
      return (Math.hypot(n.p.x + 8.6, n.p.z - 17.6) < 0.5 && n.dist < 3.4) || t > 60 ? false : undefined
    })
    G.player.hold = false
    this.scene = false
    snd.play('paper', { v: 0.6 })
  }
  async kidRide() {
    const G = this.G,
      n = G.npc('dimka'),
      b = G.bike
    this.scene = true
    n.busy = true
    const a0 = { x: b.position.x, z: b.position.z, r: b.rotation.y, t: b.rotation.x }
    G.world.bikeItem.on = false
    await this.ui.blink(0.4, () => (n.act = { t: 99 }))
    n.a.play('sit2')
    const upd = n.update.bind(n)
    let a = 0,
      seen = 0
    n.update = (dt) => {
      const R = n.a.root,
        cx = -1,
        cz = 12.2
      a += dt * (a < 0.6 || a > 6 ? 0.45 : 0.85)
      n.p.set(cx + Math.cos(a) * 7.5, 0, cz + Math.sin(a) * 1.6)
      const h = Math.atan2(-Math.sin(a) * 7.5, Math.cos(a) * 1.6)
      n.ry = h
      n.y = G.world.ground(n.p.x, n.p.z, 1)
      b.position.set(n.p.x, n.y, n.p.z)
      b.rotation.set(-0.06, h + Math.PI / 2, 0, 'YXZ')
      n.dist = Math.hypot(n.p.x - G.player.p.x, n.p.z - G.player.p.z)
      R.position.set(n.p.x - Math.sin(h) * 0.16, n.y, n.p.z - Math.cos(h) * 0.16)
      R.rotation.y = h
      n.a.update(dt)
      R.position.y = n.y + 0.84 - n.a.pel.position.y * R.scale.x
      if (a > 2.2 && !seen) (seen = 1), snd.play('bikebell', { p: n.p.clone(), v: 0.9 })
    }
    await this.job(() => (a > 6.28 ? false : undefined))
    delete n.update
    n.act = null
    n.busy = false
    n.p.set(-3.6, 0, 11.6)
    n.a.play('idle')
    b.position.set(-4.2, 0, 13.4)
    b.rotation.set(a0.t, a0.r, 0, 'YXZ')
    G.world.bikeItem.p.set(-4.2, 0.8, 13.4)
    G.world.bikeItem.on = true
    this.scene = false
  }
  async classIn() {
    const G = this.G,
      [x, z] = G.world.seats?.find((q) => Math.hypot(q[0] - 29.6, q[1] + 53.3) < 1.3) || [29.6, -53.3]
    snd.play('schoolbell', { v: 0.8 })
    await this.ui.blink(0.5, () => {
      G.player.sit(V(x + 0.1, 0.2, z), -Math.PI / 2, 0.45)
      G.player.back = V(30.5, 0.2, -54.25)
      G.player.pitch = -0.05
    })
  }
  async classOut() {
    const G = this.G
    await this.ui.blink(1.6, async () => {
      snd.play('schoolbell', { v: 0.7 })
      this.s.time = '14:35'
      G.dark = true
      G.target = 14.58
      G.hour = 14.5
      G.player.stand()
      G.player.place(23, 0.2, -52.5, Math.PI, 0)
      await this.wait(1.2)
    })
    G.dark = false
  }
  async call(call, e) {
    const G = this.G
    this.busy++
    G.frozen = true
    G.player.reachTo(V(-9.95, Y + 0.8, 23.75), 1.4)
    if (!call) {
      snd.play('cupboard', { v: 0.5, r: 1.5 })
      await this.wait(1.6)
    } else {
      this.phone = true
      snd.music('')
      const d = await snd.play('dial', { v: 0.6 })
      await this.wait(d ? d.dur + 0.2 : 1)
      if ([1, 6].includes(e)) {
        const b = await snd.play('busy', { v: 0.4 })
        await this.wait(3.6)
        b?.stop()
      } else {
        const r = await snd.play('ringback', { v: 0.7 })
        await this.wait(r ? 6.2 : 1)
        r?.stop(0.05)
        snd.play('switch', { v: 0.5 })
        await this.wait(0.5)
      }
    }
    this.busy--
  }
  // --- ночь между летом и зимой: без меню, одним звуком
  async sleep() {
    const G = this.G,
      ui = this.ui,
      s = this.s
    this.busy++
    this.inBed()
    snd.music('')
    snd.play('cloth', { v: 0.8 })
    await this.wait(1.2)
    G.world.L.hero.set(false)
    snd.play('switch', { v: 0.6 })
    s.time = '23:47'
    G.target = 23.6
    ui.task()
    await this.wait(1.4)
    await this.say('sleep')
    await ui.fade(true, '15 июля 2014\n23:47', 2.6)
    await this.wait(2)
    // лето уходит, приходит ветер
    for (const k of ['summer', 'swifts', 'kids', 'crickets', 'nightcity']) snd.loop(k, 0, { t: 3 })
    snd.loop('winter', 0.9, { t: 4, lp: 1200 })
    const w = Object.assign(fresh(), s, { winter: true, stage: 9, time: '06:00', money: 0, cart: [], items: s.items.filter((i) => i === 'Звёздочка'), away: [], met: {} })
    ui.save('winter', w)
    ui.save('auto', w)
    await Promise.all([ui.build(true), wait(3)])
    await this.begin(w, null, true)
    ui.task()
    await ui.fade(true, '2 декабря 2014\n06:00', 0.6)
    snd.play('alarm', { p: V(-14.6, Y + 0.7, 24.7), v: 0.5 })
    await this.wait(1.9)
    this.say('mum_wake')
    await this.wait(0.8)
    await ui.fade(false, '', 3)
    this.busy = 0
    G.frozen = false
    this.music()
    ui.resume()
  }
  // --- финал: камера уходит из окна во двор
  async finish(e) {
    const G = this.G,
      ui = this.ui
    this.end = true
    this.busy++
    await ui.fade(true, '', 1.4)
    this.phone = false
    G.menu = true
    G.dark = true
    G.target = G.hour = e === 4 ? 9.2 : 16.75
    G.R.environment()
    const s = this.s
    s.stage = 18
    G.stage(s)
    for (const l of Object.values(G.world.L)) l.set?.(true)
    if (e === 0) {
      // Мишка вернулся: он во дворе вместе с Леной и Димкой
      s.nose = true
      G.stage(s)
    }
    if (e === 3) for (const n of G.npcs) if (['dimka', 'katya', 'lena'].includes(n.id)) n.hidden = true
    snd.music('final', 1)
    const A = [V(-14, 6.4, 12), V(-4, 4.6, -4), V(9, 5.6, -13), V(24, 10, -18), V(34, 21, -30)],
      B = [V(-14, 4.6, 20), V(-9, 4, 20), V(-9, 4.4, 20), V(-8, 4, 18), V(-9, 3, 6)],
      ca = new THREE.CatmullRomCurve3(A),
      cb = new THREE.CatmullRomCurve3(B)
    let t = 0
    this.camera = (dt) => {
      t = Math.min(1, t + dt / 46)
      const k = 1 - (1 - t) ** 1.6
      ca.getPoint(k, G.R.camera.position)
      G.R.camera.lookAt(cb.getPoint(k))
      G.player.p.copy(G.R.camera.position)
    }
    this.camera(0)
    await ui.fade(false, '', 2.4)
    await this.wait(0.8)
    ui.film(true)
    await this.say('e' + e)
    await this.wait(3.4)
    ui.title(endings[e])
    ui.memory(endings[e], T['e' + e][1], true)
    ui.done(e)
    await this.wait(6)
    ui.film(false)
    this.busy--
    ui.epilogue(e)
  }
  // --- серия пенальти со Славиком
  async penalty() {
    const G = this.G,
      p = G.player,
      n = G.npc('slava'),
      b = G.ball,
      ui = this.ui
    this.busy++
    let score = 0
    const home = (n.d0 = n.d)
    n.busy = true
    n.d = { ...home, clip: 'idle2' }
    await ui.blink(0.5, () => {
      G.dark = true
      for (const k of G.npcs) if (k.d.ball) (k.d0 = k.d), (k.d = { ...k.d, ball: null }), k.p.set(24 + (k.id === 'kid1' ? 0 : 1.4), 0, -16.2), (k.ry = Math.PI), k.a.play('idle')
      n.p.set(28.1, 0, -21.25)
      n.ry = -Math.PI / 2
    })
    for (let i = 0; i < 5; i++) {
      b.own = p
      b.v.set(0, 0, 0)
      b.p.set(20.6, 0.11, -21.25)
      p.place(19.1, 0, -21.25, -Math.PI / 2, -0.12)
      n.p.set(28.1, 0, -21.25)
      n.face = -Math.PI / 2
      n.act = null
      n.a.play('idle2')
      ui.score(score, i)
      G.frozen = true
      const power = await ui.charge()
      snd.play('cloth', { v: 0.3 })
      // разбег
      let t = 0
      p.v.set(3, 0, 0)
      await this.job((dt) => {
        t += dt
        p.p.x = Math.min(20.15, 19.1 + t * 3)
        p.v.set(p.p.x < 20.1 ? 3 : 0, 0, 0)
        return p.p.x >= 20.15 ? false : undefined
      })
      G.kick(0.62 + power * 0.62)
      p.kick = 0.5
      // вратарь угадывает угол, но не всегда
      const at = b.p.z + (b.v.z / Math.max(1, b.v.x)) * 7.6,
        high = 0.11 + b.v.y * (7.6 / Math.max(1, b.v.x)) - 4.9 * (7.6 / Math.max(1, b.v.x)) ** 2,
        guess = M.clamp(Math.random() < 0.62 ? at : -21.25 - Math.sign(at + 21.25) * 0.8, -22.55, -19.95),
        reachT = 0.24 + Math.random() * 0.2
      let done = null,
        T0 = 0
      n.act = { t: 2 }
      this.shoot = (ok) => (done ??= ok)
      await this.job((dt) => {
        T0 += dt
        if (T0 > reachT) {
          const d = guess - n.p.z
          n.p.z += Math.sign(d) * Math.min(Math.abs(d), 2.6 * dt)
          if (Math.abs(d) > 0.05) n.a.play('jog', { fade: 0.12 })
          else n.a.play('idle2', { fade: 0.2 })
        }
        if (done === null && b.p.x > 27.75 && b.p.x < 28.25 && Math.abs(b.p.z - n.p.z) < 0.52 && b.p.y < 1.95) {
          b.v.x *= -0.35
          b.v.z += (Math.random() - 0.5) * 3
          done = false
          snd.play('kick', { p: b.p.clone(), v: 0.8, r: 0.8 })
          n.do('stretch', { from: 0.6, len: 1.1 })
        }
        if (done !== null) this.lag = (this.lag || 0) + dt
        const end = (done !== null && this.lag > 1.1) || T0 > 3.4
        if (end) this.lag = 0
        return end ? false : undefined
      })
      this.shoot = null
      if (done) {
        score++
        snd.play('chime', { v: 0.35 })
        if (i % 2 === 0) snd.speak('b_goal', { at: () => V(25, 1.3, -16.2), v: 1.5 })
      }
      ui.toast(done ? ['Гол!', 'В девятку!', 'Есть!'][score % 3] : high > 2 ? 'Выше ворот' : done === false ? 'Славик взял' : 'Мимо')
      ui.score(score, i + 1)
      await this.wait(0.9)
    }
    ui.score()
    b.own = null
    for (const k of G.npcs) if (k.d0 && k !== n) (k.d = k.d0), (k.d0 = null)
    n.d = home
    n.d0 = null
    n.act = null
    n.busy = false
    n.a.play('idle')
    G.dark = false
    G.frozen = false
    p.place(26.2, 0, -21.25, -Math.PI / 2, 0)
    this.busy--
    return score
  }
  // --- мелкие происшествия
  carHit(p) {
    const s = this.s
    if (this.alarmT > this.G.time) return
    this.alarmT = this.G.time + 14
    snd.play('caralarm', { p: p.clone(), v: 0.9 })
    const n = this.G.npc('serega')
    if (n && n.dist < 30 && !s.winter && !this.busy) setTimeout(() => this.shout('serega_ball', n.head), 700)
  }
  snowball(n) {
    n.do(n.id === 'slava' ? 'angry' : 'laugh', { len: 1.7, from: 0.2 })
    snowHit({ id: n.id }, { s: this.s, say: async (id) => this.shout(id, n.head), memory: this.api.memory })
    // Димка кидает в ответ
    if (['dimka', 'lena', 'pupil'].includes(n.id) && !n.d.seat) {
      const G = this.G
      setTimeout(() => {
        if (n.hidden || G.room) return
        n.ry = Math.atan2(G.player.p.x - n.p.x, G.player.p.z - n.p.z)
        n.do('throw', { from: Math.max(0, hit.throw - 0.35), len: 0.9 })
        setTimeout(() => {
          const a = n.head,
            d = G.R.camera.position.clone().sub(a),
            m = G.snowGeo.clone(),
            v = d.clone().multiplyScalar(1 / 0.8)
          v.y += 9.8 * 0.4
          m.position.copy(a)
          G.world.zones.out.group.add(m)
          let t = 0
          this.jobs.push((dt) => {
            t += dt
            v.y -= 9.8 * dt
            m.position.addScaledVector(v, dt)
            const hitMe = m.position.distanceTo(G.R.camera.position) < 0.45
            if (hitMe || t > 2 || m.position.y < 0) {
              G.puffs.burst(m.position, 18, 2, { life: 0.6, size: 0.035, grow: 0.06, a: 0.7, g: 5, color: G.snowC() })
              snd.play('snowhit', { v: hitMe ? 0.9 : 0.4 })
              if (hitMe) this.ui.splat()
              m.removeFromParent()
              return false
            }
          })
        }, 330)
      }, 700)
    }
  }
  // --- что делает кнопка действия
  async use(o) {
    const G = this.G,
      s = this.s,
      p = G.player,
      W = G.world
    if (this.busy || this.up) return
    if (p.mode === 'bed') return s.stage === 8 ? 0 : this.getUp()
    if (['sit', 'swing', 'bike'].includes(p.mode)) return p.stand()
    if (!o) return
    if (this.scene && !o.door) return
    if (!o.npc && o.id !== 'kick') p.reachTo(o.p, 0.55)
    if (o.door) return this.door(o)
    if (o.lamp) {
      o.lamp.set(!o.lamp.on)
      snd.play('switch', { v: 0.7 })
      const r = G.room
      if (r) r.dirty = 3
      return
    }
    if (o.seat) {
      const [x, y, z, a, h] = o.seat
      if (o.id === 'fortsit' && !s.fort && !s.winter) return
      p.sit(V(x, y, z), a, h)
      if (o.id === 'bench' && s.winter && x < -20 && !s.met.bench) (s.met.bench = 1), await this.say('bench_w')
      return
    }
    if (o.swing) {
      p.mode = 'swing'
      p.sw = o.swing
      p.back = V(o.swing.x, 0, o.swing.z + 0.75)
      p.yaw = Math.abs(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw))) > 1.57 ? Math.PI : 0
      return this.ui.toast('Раскачивайся: вперёд и назад')
    }
    if (o.view) {
      this.gaze = V(...o.view.slice(3))
      G.frozen = true
      const a = p.p.clone()
      p.p.set(o.view[0], p.p.y, 20.95)
      await this.wait(2.6)
      p.p.copy(a)
      this.gaze = null
      G.frozen = false
      return this.ui.toast(s.winter ? 'Стекло в ледяных листьях. Если подышать, видно фонарь' : 'Во дворе уже весь мир')
    }
    switch (o.id) {
      case 'bike':
        snd.play('bikebell', { v: 0.6 })
        return G.ride()
      case 'kick':
        return G.kick()
      case 'fridge':
        snd.play('fridgedoor', { p: o.p, v: 0.8 })
        return this.ui.toast(s.winter ? 'Холодец. Банка огурцов. И кастрюля, в которой опять не суп' : 'Окрошка, сгущёнка и зелёнка. Всё как у людей')
      case 'kettle':
        snd.play('kettle', { p: o.p, v: 0.6 })
        this.jobs.push(((t = 0) => (dt) => {
          t += dt
          if (Math.random() < dt * 14) G.puffs.add(V(-10.0, Y + 1.12, 21.4), [0.05, 0.5, 0.05], { life: 1.2, size: 0.03, grow: 0.12, a: 0.16, color: [0.7, 0.7, 0.7] })
          return t > 6 ? false : undefined
        })())
        return
      case 'tap':
        return void snd.play('tap', { p: o.p, v: 0.6 })
      case 'tv':
        G.tvOn = !G.tvOn
        W.tv.visible = G.tvOn
        snd.play('switch', { p: o.p, v: 0.8, r: 0.7 })
        if (G.tvOn) setTimeout(() => G.tvOn && this.shout(s.winter ? 'tv_w' : 'tv_s', o.p), 1400)
        return
      case 'alarm':
        snd.play('alarm', { p: o.p, v: 0.35 })
        return this.ui.toast('На будильнике ' + s.time)
      case 'ball':
        snd.play('kick', { p: o.p, v: 0.4, r: 1.2 })
        return this.ui.toast(s.winter ? 'Мяч сдулся. Мишкин автограф не стёрся' : 'Наш мяч. На нём все три наших имени')
      case 'sofa':
        return p.sit(V(-12.55, Y, 29.4), Math.PI / 2, 0.44)
      case 'pc':
        G.pcOn = true
        W.pc.visible = true
        snd.play('beep', { v: 0.5 })
        await this.wait(0.5)
    }
    const busy = this.scene
    this.scene = true
    try {
      await interact({ id: o.id }, this.api)
    } finally {
      this.scene = busy
      if (o.id === 'pc') (G.pcOn = false), (W.pc.visible = false)
      if (p.mode === 'sit' && p.seat.h > 0.4 && !this.end && ['mum', 'desk'].includes(o.id)) p.stand()
      this.ui.task()
      if (!this.end) this.ui.save()
    }
  }
  door(o) {
    const D = o.door,
      s = this.s,
      open = Math.abs(D.t) > 0.1
    if (!open) {
      if (o.id === 'front' && s.stage < (s.winter ? 13 : 3)) return this.ui.toast(s.winter ? 'Сначала собраться: завтрак, рюкзак, куртка' : 'Сначала позавтракать и обуться')
      if (o.id === 'front' && s.stage === 8) return this.ui.toast('Поздно. Мама не выпустит')
      if (o.id === 'schooldoor' && !s.winter) return this.ui.toast('Каникулы. Дверь закрыта, и это прекрасно')
      if (o.id === 'schooldoor' && s.stage !== 13 && this.G.zoneOf(this.G.player.p.clone().setY(1.5)) !== 'school') return this.ui.toast('Уроки закончились')
      if (D.locked) return this.ui.toast('Заперто')
    }
    D.t = open ? 0 : D.swing
    const base = D.sound.replace(/\d+$/, '')
    snd.play(o.id === 'entry' ? 'door_steel' : base, { p: D.mid.clone(), v: open ? 0.6 : 0.8, r: open ? 1.1 : 1 })
    if (o.id === 'entry' && !open) snd.play('intercom', { p: D.mid.clone(), v: 0.5 })
    if (o.id === 'front' && !open) snd.play('lock', { p: D.mid.clone(), v: 0.7 })
    clearTimeout(D.timer)
    if (['front', 'entry', 'schooldoor'].includes(o.id) || D === this.G.world.shopDoor) {
      if (!open)
        D.timer = setTimeout(function shut(G) {
          if (Math.hypot(G.player.p.x - D.mid.x, G.player.p.z - D.mid.z) < 1.6) return (D.timer = setTimeout(shut, 1200, G))
          D.t = 0
          snd.play(base, { p: D.mid.clone(), v: 0.5, r: 1.12 })
        }, 4200, this.G)
    }
  }
  label(o) {
    const p = this.G.player,
      s = this.s
    if (p.mode === 'bed') return 'Встать с кровати'
    if (p.mode === 'bike') return 'Слезть'
    if (p.mode === 'sit' || p.mode === 'swing') return 'Встать'
    if (!o) return null
    if (o.npc) return who[o.id] || who[o.npc.d.talk] || ''
    if (o.door) return Math.abs(o.door.t) > 0.1 ? 'Закрыть' : 'Открыть'
    if (o.id === 'tv') return this.G.tvOn ? 'Выключить телевизор' : 'Включить телевизор'
    return o.label
  }
  // куда вести: цепочка дверей от комнаты героя до цели
  way() {
    const G = this.G,
      W = G.world,
      g = goal(this.s)
    const it = W.items.find((i) => i.id === g.id && (!i.npc || !i.npc.hidden) && (i.npc || i.on || ['tree', 'fort', 'phone', 'cash'].includes(i.id)))
    if (!it) return null
    const a = G.zoneOf(G.R.camera.position),
      p = it.p,
      b = it.npc ? (it.npc.d.y > 1 ? 'flat' : it.npc.d.y === 0.2 ? 'school' : it.npc.d.y === 0.16 ? 'shop' : 'out') : G.zoneOf(p.clone())
    if (a === b) return p
    const D = { flat: W.front, stairs: W.entry, shop: W.shopDoor, school: W.schoolDoor }
    if (a === 'flat') return D.flat.mid
    if (a === 'stairs') return b === 'flat' ? D.flat.mid : D.stairs.mid
    if (a === 'shop' || a === 'school') return D[a].mid
    return b === 'flat' || b === 'stairs' ? D.stairs.mid : D[b].mid
  }
}
export { fresh, goal, goods, endings, T, wait }
