// Постановка: реплики, сцены и мини-игры. Реализует api, которым пользуется сюжет.
import * as THREE from 'three'
import { T, who } from '../lines.js'
import { fresh, goal, goods, interact, endings, text, snowHit, reunion, N, WINTER } from '../story.js'
import { S as snd } from './audio.js'
import { hit } from './people.js'
import { FL } from './town.js'
import { FORT, BIRCH } from './props.js'
import { CELL, ROOF, HERWIN } from './places.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const M = THREE.MathUtils
const H = Math.PI / 2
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
// кого слышно, но не видно: голос идёт из-за двери
const DOOR = V(CELL.door[0] - 1.4, CELL.y + 1.4, CELL.door[2]),
  OUTSIDE = { sl_lock: DOOR, s_save: DOOR, lena_save: DOOR }
// крики двора: где и что
const YARD = [
  [V(19, 1.3, -21), ['b_pass', 'b_goal', 'b_hand', 'b_kick', 'b_keeper', 'b_out']],
  [V(-7, 1.2, -7), ['b_again', 'b_found', 'b_wait', 'b_fair', 'b_catch']],
  [V(4, 8, 19.5), ['b_dinner']],
  [V(-3, 1.4, 14), ['b_water', 'b_come']],
]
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
      },
      follow: (id, on) => (G.npc(id).follow = on),
      near: (id) => !G.npc(id).hidden && G.npc(id).dist < 9,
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
      penalty: () => this.penalty(),
      mini: () => ui.arcade(this.s.winter),
      sleep: () => this.sleep(),
      openWindow: () => this.openWindow(),
      toggleWindow: () => this.toggleWindow(G.world.panes[0]),
      signal: () => this.signal(),
      travel: (to) => this.travel(to),
      slam: (open) => this.slam(open),
      light: () => this.panel(),
      rummage: () => (snd.play('box', { v: 0.5, r: 1.3 }), G.player.reachTo(V(-18.2, 0.4, 14.9), 1.2)),
      duel: () => this.duel(),
      bus: () => this.bus(),
      reunion: () => reunion(this.api),
      finish: (e) => this.finish(e),
    }
    Object.defineProperty(this.api, 's', { get: () => this.s })
  }
  // если игрок вышел в меню посреди сцены, её продолжение не должно ожить в новой игре
  guard(p) {
    const id = this.sid
    return p.then((v) => (this.sid === id ? v : new Promise(() => {})))
  }
  // занятость и заморозка считаются, а не переключаются: сцены могут перекрываться
  hold(k) {
    this.fz = Math.max(0, (this.fz || 0) + k)
    this.G.frozen = this.fz > 0
  }
  free() {
    this.busy = Math.max(0, this.busy - 1)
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
    this.hold(1)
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
      const far = !n && OUTSIDE[id],
        v = await snd.speak(id, { at: n ? () => n.head : far ? () => far : null, lp: far && 1500, phone: this.phone && w !== 'nar' && w !== 'hero' && w !== 'mum', v: w === 'nar' ? 0.95 : 1 })
      if (n && v) n.voice = v.level
      ui.sub(who[w], str, w)
      await this.guard(Promise.race([v ? v.done.then(() => wait(0.14)) : wait(0.9 + str.length * 0.048), ui.skip()]))
      v?.stop()
      if (n) {
        n.voice = null
        if (!n.d.seat && !n.act && !n.goal) n.a.play(n.follow ? 'idle' : n.d.clip && n.d.clip !== 'run' ? n.d.clip : 'idle', { fade: 0.5 })
      }
    }
    ui.sub()
    if (this.talk) (this.talk.talking = false), (this.talk = null)
    this.gaze = null
    this.hold(-1)
    snd.duck(false)
    this.free()
  }
  async ask(options) {
    this.busy++
    this.hold(1)
    const k = await this.guard(this.ui.choose(options.map(text)))
    this.hold(-1)
    this.free()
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
    this.torch(dt)
    this.yard(dt)
    this.closers(dt)
    // работа может завести новую работу, поэтому список собирается заново
    const now = this.jobs
    this.jobs = []
    this.jobs = now.filter((j) => j(dt) !== false).concat(this.jobs)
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
  // луч фонарика: в подвале, пока нет света, и когда мигаем в окно
  torch(dt) {
    const G = this.G,
      l = G.R.spot,
      c = G.R.camera,
      s = this.s,
      cave = s && !G.menu && G.room?.zone === 'cellar' && !G.world.cellarLamps[0].on,
      want = this.beam ? 90 : cave ? (s.help ? 46 : 20) * (0.94 + 0.06 * Math.sin(G.time * 23) * Math.sin(G.time * 7)) : 0
    l.intensity += (want - l.intensity) * Math.min(1, dt * 22)
    if (l.intensity < 0.05) return void (l.intensity = 0)
    const d = V(0, 0, -1).applyQuaternion(c.quaternion)
    l.angle = s.help ? 0.62 : 0.46
    l.position.copy(c.position).add(V(0.16, -0.2, 0.1).applyQuaternion(c.quaternion))
    this.aimT = (this.aimT || d.clone()).lerp(d, Math.min(1, dt * 9))
    l.target.position.copy(c.position).addScaledVector(this.aimT, 6)
    l.target.updateMatrixWorld()
  }
  // двор живёт сам: футбол, прятки, мамы в окнах
  yard(dt) {
    const G = this.G,
      s = this.s
    if (!s || G.menu || this.end || s.stage < 1 || s.stage === WINTER) return
    this.cry = (this.cry ?? 4) - dt
    if (this.cry > 0) return
    const z = G.room?.zone,
      open = z === 'flat' && G.world.panes.some((q) => q.t)
    this.cry = (s.winter ? 9 : 2.6) + Math.random() * (s.winter ? 12 : 3.6)
    if (this.busy || G.hour > 20.7 || z === 'cellar' || (s.winter && s.stage < N.shop)) return
    let k = (Math.random() * YARD.length * 1.6) | 0
    if (k >= YARD.length) k = Math.random() < 0.6 ? 0 : 1
    if (s.winter) k = 1
    const [p, L] = YARD[k],
      id = L.filter((q) => q !== this.cried && (!s.winter || ['b_wait', 'b_fair', 'b_catch'].includes(q)))[(Math.random() * 9) % (L.length - 1) | 0]
    if (!id) return
    this.cried = id
    snd.speak(id, { at: () => p, v: z ? (open ? 3.2 : 1.5) : 3, lp: z ? (open ? 6500 : 800) : 9000, free: true })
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
      G = this.G,
      L = G.world.L,
      at = (k) => s.stage === N[k],
      still = (k) => () => this.s === s && at(k)
    this.music()
    if (at('window')) this.nag('m_psst', still('window'), 1.2, 13, () => V(-13.4, 1.4, 14.6))
    if (at('volga')) this.nag('hint1', still('volga'), 42)
    if (at('letter')) this.ui.toast('Письмо в кармане. Тётя Валя на лавочке, дядя Серёжа у «Волги». А можно просто пойти домой')
    if (at('flash')) {
      await this.say('winter')
      if (!still('flash')()) return
      this.gaze = HERWIN.clone()
      this.busy++
      G.world.panes[0].draw(1)
      snd.play('cloth', { v: 0.4 })
      await this.wait(0.9)
      this.blinks(3)
      await this.wait(1.2)
      this.free()
      await this.say('flash')
      return this.nagBlink(still('flash'))
    }
    if (at('kasha')) for (const k of ['kitchen', 'hall']) L[k].set(true), snd.play('switch', { p: V(-11, Y + 1.2, 23.3), v: 0.4 }), G.rooms()
    if (at('desk')) this.outside(() => still('desk')() && this.mutter('tracks'))
    if (at('shop')) this.ui.toast('Записка про «Галю». Где так кричат? Заодно и продукты купить')
    if (at('chase')) this.outside(() => still('chase')() && this.chase())
    if (at('key') && s.duel && !s.roofkey) this.duel()
    if (at('bus')) this.bus()
  }
  // напоминание, пока шаг не пройден
  async nag(id, ok, first, every, p) {
    await this.wait(first)
    while (ok()) {
      if (!this.busy) p ? await this.shout(id, p()) : await this.say(id)
      if (!every) return
      await this.wait(every)
    }
  }
  async nagBlink(ok) {
    while (ok()) await this.wait(6), ok() && !this.busy && this.blinks(3)
  }
  // дождаться, пока герой выйдет на улицу
  outside(fn) {
    let t = 0
    this.jobs.push((dt) => {
      t = this.G.room === null && !this.busy ? t + dt : 0
      if (t < 1.4) return
      fn()
      return false
    })
  }
  // мысль вслух на ходу
  async mutter(id) {
    const v = await snd.speak(id, { v: 0.95 })
    this.ui.sub(who[T[id][0]], T[id][1], T[id][0])
    await this.wait(v ? v.dur + 0.3 : 1 + T[id][1].length * 0.05)
    if (!this.busy) this.ui.sub()
  }
  music() {
    const s = this.s,
      n = s.stage,
      z = this.G.room?.zone
    if (this.end || this.caught || this.riding) return
    const cave = n >= N.plugs && n <= N.pipe
    snd.music(!s.winter ? (cave ? 'search' : n < N.tree ? 'summer' : 'evening') : n === N.desk && z === 'school' ? 'school' : n >= N.hole ? 'search' : 'winter', !s.winter ? (cave ? 0.5 : z === 'flat' ? 0.55 : 0.8) : 0.85)
  }
  // --- начало игры и утро
  async begin(s, pos, keep) {
    const G = this.G
    if (!keep) this.sid = (this.sid || 0) + 1
    this.s = s
    this.jobs = []
    this.end = this.phone = this.gaze = this.talk = this.shoot = this.camera = this.scene = this.up = this.beam = this.caught = this.riding = this.dueling = null
    G.finale = false
    this.cry = 5
    G.world.signal.visible = false
    this.ui.timer?.()
    this.busy = this.fz = 0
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
    const n = s.stage
    if ([N.bed, N.wbed].includes(n)) this.inBed()
    else if (pos) G.player.place(pos.x, pos.y, pos.z, pos.yaw)
    else if (n > N.cellar && n <= N.pipe) G.player.place(...CELL.door)
    else if (n === N.loft || n === N.top) G.player.place(...ROOF.hatch)
    else if (n > (s.winter ? N.wcoat : N.coat) && n < (s.winter ? 99 : N.dinner)) G.player.place(-8, 0, 13.6, 0)
    else G.player.place(-13.6, Y, 23.6, Math.PI)
    for (const n of G.npcs) (n.follow = false), (n.talking = false)
    if (!s.winter && n > N.map && n <= N.letter)
      for (const id of s.trio ? ['misha', 'lena'] : ['misha']) G.npc(id).follow = true
    if (n) this.gather()
    G.dark = false
    G.time ??= 0
    if (n && !keep) setTimeout(() => this.s === s && !this.end && this.onStage(), 400)
  }
  // друзья рядом с героем, где бы он ни был
  gather() {
    const G = this.G,
      p = G.player.p,
      zone = p.x > 150 ? 'cellar' : 'out'
    for (const n of G.npcs) {
      if (!n.follow) continue
      if (n.zone !== zone) n.toZone(zone)
      const e = n.d.side || 1
      if (zone === 'cellar' || p.y > 10) n.p.set(p.x - 0.5 + (p.y > 10 ? e * 1.1 : 0), p.y, p.z + (p.y > 10 ? 0.4 : e * 1.0))
      else if (G.find(p.clone().setY(p.y + 1))) n.p.set(-8 + e * 0.9, 0, 16.6)
      else G.behind(n)
      n.y = undefined
      n.v = 0
    }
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
    if (!this.s.winter) this.ui.help()
  }
  // --- сцены
  async build() {
    const G = this.G,
      n = G.npc('misha')
    this.busy++
    this.hold(1)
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
    this.hold(-1)
    this.free()
  }
  async bury() {
    const G = this.G,
      p = G.player,
      n = G.npc('misha'),
      [x, z] = BIRCH
    this.busy++
    this.hold(1)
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
    this.hold(-1)
    n.follow = true
    this.free()
  }
  async push() {
    const G = this.G,
      n = G.npc('serega'),
      p = G.player,
      c = G.world.volga,
      b = G.world.volgaBox
    this.busy++
    this.hold(1)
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
    this.hold(-1)
    this.free()
  }
  async carry() {
    const G = this.G,
      n = G.npc('aunt')
    this.busy++
    G.player.hold = true
    snd.play('paper', { v: 0.6 })
    this.ui.toast('Донеси сумку до подъезда')
    this.free()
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
    const w = Object.assign(fresh(), s, { winter: true, stage: WINTER, time: '06:00', money: 0, cart: [], items: s.items.filter((i) => i === 'Звёздочка'), away: [], met: {}, duel: 0, roofkey: false })
    ui.save('winter', w)
    ui.save('auto', w)
    await Promise.all([ui.build(true), wait(3)])
    await this.begin(w, null, true)
    this.busy = 1
    this.hold(1)
    ui.task()
    await ui.fade(true, '2 декабря 2014\n06:00', 0.6)
    snd.play('alarm', { p: V(-14.6, Y + 0.7, 24.7), v: 0.5 })
    await this.wait(1.6)
    await ui.fade(false, '', 3)
    this.free()
    this.hold(-1)
    this.music()
    ui.resume()
  }
  // --- финал: вечер на крыше или у автобуса, камера уходит над двором
  async finish(e) {
    const G = this.G,
      W = G.world,
      ui = this.ui,
      s = this.s,
      T0 = ROOF.y,
      road = e === 1 || e === 3
    this.end = true
    this.busy++
    this.duelEnd = this.riding = null
    ui.timer()
    ui.film(true)
    await ui.fade(true, '', 1.4)
    G.menu = true
    G.dark = true
    G.target = G.hour = 16.62
    G.R.environment()
    G.finale = !road
    if (e === 6) s.nose = true
    G.stage(s)
    for (const k of ['hero', 'kitchen', 'hall', 'living']) W.L[k].set(true)
    // расставить людей: кто пришёл проститься
    const cast = { 0: ['misha', 'serega'], 1: [], 2: ['misha'], 3: ['misha'], 4: ['misha'], 5: ['misha'], 6: ['misha', 'lena', 'aunt', 'serega', 'dimka', 'katya', 'slava'], 7: ['misha', 'lena', 'slava'] }[e],
      slot = [1.35, 2.25, -0.75, 3.15, 0.35 - 2.0, 4.0, -2.55]
    for (const n of G.npcs) n.hidden = road ? n.id !== 'stopman' : n.zone === 'out'
    cast.forEach((id, i) => {
      const n = G.npcs.find((k) => k.id === id && (/_w$/.test(k.d.who) && !/_c_w$/.test(k.d.who)) && !k.d.hat) || G.npc(id)
      n.d0 ??= n.d
      n.d = { ...n.d, zone: 'out', y: road ? 0 : T0, at: road ? [36.2, 21.4, -H] : [slot[i], 20.75 + (i % 2) * 0.16, Math.PI + (0.35 - slot[i]) * 0.07], clip: ['idle2', 'idle', 'cold', 'idle3'][i % 4], seat: null, path: null, when: () => true }
      n.hidden = false
      n.reset()
    })
    // сам герой виден со стороны
    const me = G.suits.out || G.suits.home,
      hide = me.mat.userData.u.uHide,
      h0 = hide.value,
      [hx, hy, hz, hr] = road ? (e === 3 ? [34.95, 0, 21.4, H] : [35.3, 0, 24.6, 2.6]) : [0.35, T0, 20.75, Math.PI]
    me.play(e === 1 ? 'wave' : 'idle')
    if (road) W.bus.visible = true
    if (road) W.bus.position.z = e === 3 ? 24 : 6
    W.busLamp.on = +road
    snd.music('final', 1)
    const A = road
        ? [V(34.7, 1.45, 17.2), V(34.3, 1.6, 16.6), V(33.4, 4.5, 17.5), V(31, 13, 27)]
        : [V(-3.2, T0 + 1.5, 16.6), V(-6.4, T0 + 1.9, 18.6), V(-6.6, T0 + 2.6, 24.5), V(-3, T0 + 4.6, 32), V(4, T0 + 11, 45)],
      B = road ? [V(35.8, 1.2, 21.5), V(36.2, 1.3, 20), V(39.5, 1.5, 4), V(38, 3, -40)] : [V(1.0, T0 + 1.15, 20.8), V(0.8, T0 + 1.1, 20.8), V(1.2, T0 + 0.6, 17), V(0, 6, -8), V(2, 0, -22)],
      ca = new THREE.CatmullRomCurve3(A),
      cb = new THREE.CatmullRomCurve3(B)
    let t = 0,
      sec = 0,
      v = e === 1 ? 5 : 0
    this.camera = (dt) => {
      sec += dt
      t = Math.min(1, t + dt / 44)
      const k = t * t * (3 - 2 * t)
      ca.getPoint(k, G.R.camera.position)
      G.R.camera.lookAt(cb.getPoint(k))
      G.player.p.copy(G.R.camera.position)
      me.root.visible = me.mesh.visible = true
      hide.value = 0
      me.root.position.set(hx, hy, hz)
      me.root.rotation.set(0, hr, 0)
      me.update(dt)
      if (road && (e === 1 || sec > 14)) {
        v = Math.min(11, v + dt * 1.1)
        W.bus.position.z -= v * dt
        W.busLamp.p.z = W.bus.position.z + 3
        if (e === 3 && cast.length) G.npc('misha').hidden = true
        if (!this.gone) (this.gone = true), snd.play('bus', { p: W.bus.position.clone(), v: 0.9 })
      }
    }
    this.gone = false
    this.camera(0)
    await ui.fade(false, '', 2.4)
    await this.wait(0.8)
    await this.say('e' + e)
    await this.wait(3.4)
    ui.title(endings[e])
    ui.memory(endings[e], T['e' + e][1], true)
    ui.done(e)
    await this.wait(6)
    ui.film(false)
    hide.value = h0
    this.free()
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
      for (const k of G.npcs) if (k.d.ball) (k.d0 = k.d), (k.d = { ...k.d, ball: null }), k.p.set(22.6 + +k.id[3] * 1.2, 0, -15.9), (k.ry = Math.PI), k.a.play('idle')
      n.p.set(28.1, 0, -21.25)
      n.ry = -Math.PI / 2
    })
    this.hold(1)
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
    this.hold(-1)
    p.place(26.2, 0, -21.25, -Math.PI / 2, 0)
    this.free()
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
    snowHit({ id: n.id }, { s: this.s, say: async (id) => this.shout(id, n.head), memory: this.api.memory, show: this.api.show }).then(() => this.ui.task())
    if (['dimka', 'lena', 'pupil', 'tag1', 'tag2'].includes(n.id) && !n.d.seat) setTimeout(() => this.fling(n), 700)
  }
  // бросок снежка в героя
  fling(n) {
    const G = this.G
    if (n.hidden || G.room || this.end) return
    n.ry = Math.atan2(G.player.p.x - n.p.x, G.player.p.z - n.p.z)
    n.do('throw', { from: Math.max(0, hit.throw - 0.35), len: 0.9 })
    setTimeout(() => {
      const a = n.head,
        d = G.R.camera.position.clone().sub(a),
        m = G.snowGeo.clone(),
        T1 = Math.max(0.55, d.length() / 13),
        v = d.clone().multiplyScalar(1 / T1)
      v.y += 9.8 * T1 * 0.5
      m.position.copy(a)
      G.world.zones.out.group.add(m)
      let t = 0
      this.jobs.push((dt) => {
        t += dt
        v.y -= 9.8 * dt
        m.position.addScaledVector(v, dt)
        const hitMe = m.position.distanceTo(G.R.camera.position) < 0.45
        if (hitMe || t > 2.4 || m.position.y < 0) {
          G.puffs.burst(m.position, 18, 2, { life: 0.6, size: 0.035, grow: 0.06, a: 0.7, g: 5, color: G.snowC() })
          snd.play('snowhit', { v: hitMe ? 0.9 : 0.4 })
          if (hitMe) this.ui.splat()
          m.removeFromParent()
          return false
        }
      })
    }, 330)
  }
  // --- окна, занавески и сигнал фонариком
  toggleWindow(p) {
    const on = !p.t,
      G = this.G
    if (on) p.draw(1)
    p.swing(on)
    snd.play('door_wood', { p: V(p.x, p.y + 0.8, p.z), v: 0.55, r: on ? 1.25 : 1.4 })
    setTimeout(() => G.rooms(), 1200)
    if (on && G.winter) {
      this.ui.toast('Бр-р! Воздух колючий, как варежка изнутри')
      this.jobs.push((dt) => {
        if (Math.random() < dt * 26) G.puffs.add(V(p.x + (Math.random() - 0.5) * p.w * 0.9, p.y + Math.random() * p.h, p.z - p.c * 0.1), [(Math.random() - 0.5) * 0.3, -0.25, p.c * (0.5 + Math.random() * 0.6)], { life: 1.7, size: 0.012, grow: Math.random() < 0.3 ? 0.14 : 0, a: 0.5, color: G.snowC() })
        return p.t ? undefined : false
      })
    }
  }
  toggleCurtain(p) {
    const on = p.dt < 0.5
    if (!on && p.t) p.swing(false), snd.play('door_wood', { p: V(p.x, p.y + 0.8, p.z), v: 0.4, r: 1.4 })
    p.draw(on ? 1 : 0)
    snd.play('cloth', { p: V(p.x, p.y + 1, p.z), v: 0.8, r: 0.8 })
    setTimeout(() => this.G.rooms(), 1300)
  }
  async openWindow() {
    const G = this.G,
      p = G.world.panes[0]
    this.busy++
    this.hold(1)
    this.gaze = V(-14.2, Y + 1.3, 19)
    p.draw(1)
    snd.play('cloth', { v: 0.9, r: 0.8 })
    await this.wait(1.0)
    p.swing(true)
    snd.play('door_wood', { p: V(-14.2, Y + 1.4, 20.3), v: 0.6, r: 1.25 })
    G.npc('misha').do('wave', { len: 3.2 })
    await this.wait(0.7)
    G.rooms()
    this.hold(-1)
    this.free()
  }
  // три вспышки отсюда и ответ из окна напротив
  async signal() {
    const G = this.G,
      p = G.world.panes[0]
    this.busy++
    this.hold(1)
    this.gaze = HERWIN.clone()
    p.draw(1)
    await this.wait(0.9)
    G.player.reachTo(V(-14.0, Y + 1.25, 20.4), 2.2)
    for (let i = 0; i < 3; i++) {
      this.beam = 1
      snd.play('switch', { v: 0.6, r: 1.5 })
      await this.wait(0.3)
      this.beam = 0
      snd.play('switch', { v: 0.4, r: 1.7 })
      await this.wait(0.26)
    }
    await this.wait(0.8)
    this.blinks(3)
    await this.wait(2.4)
    this.gaze = null
    this.hold(-1)
    this.free()
  }
  async blinks(n) {
    const w = this.G.world.signal
    for (let i = 0; i < n; i++) {
      w.visible = true
      await this.wait(0.38)
      w.visible = false
      await this.wait(0.34)
    }
  }
  // --- переходы в подвал и на крышу
  async travel(to) {
    const G = this.G,
      at = { cellar: CELL.door, roof: ROOF.hatch, stairs: [-8.75, 0.15, 21.35, 0], stairs2: [-7.2, FL(1) + 1.4, 20.95, 2.36] }[to]
    this.busy++
    this.hold(1)
    snd.play(to === 'cellar' || to === 'stairs' ? 'door_steel' : 'lock', { v: 0.8 })
    await this.ui.blink(0.9, async () => {
      if (to === 'roof' || to === 'stairs2') for (let i = 0; i < 4; i++) snd.play('step_stone', { v: 0.8, r: 0.8 + i * 0.04 }), await this.wait(0.24)
      G.player.place(...at)
      this.gather()
      G.R.camera.position.copy(G.player.p).y += 1.37
      if (to === 'roof') snd.play('wings', { p: V(5, ROOF.y + 1, 27), v: 0.8 })
    })
    this.hold(-1)
    this.free()
  }
  async slam(open) {
    snd.play('door_steel', { p: DOOR, v: 1.1, r: open ? 1 : 0.85 })
    if (!open) snd.play('lock', { p: DOOR, v: 1 })
    this.G.R.shake = 0.4
    await this.wait(open ? 0.9 : 0.4)
  }
  async panel() {
    const G = this.G,
      L = G.world.cellarLamps
    this.busy++
    this.hold(1)
    G.player.reachTo(V(CELL.door[0] - 0.9, CELL.y + 1.45, 7.4), 1.6)
    for (let i = 0; i < 3; i++) snd.play('lock', { v: 0.4, r: 1.4 + i * 0.1 }), await this.wait(0.42)
    snd.play('switch', { v: 1, r: 0.6 })
    for (const l of L) {
      for (const on of [1, 0, 1]) l.set(on), await this.wait(0.07)
      snd.play('switch', { p: V(l.p.x, l.p.y, l.p.z), v: 0.5, r: 0.7 })
      await this.wait(0.3)
    }
    G.rooms()
    this.hold(-1)
    this.free()
  }
  // --- погоня за красной шапкой: дразнится, если отстать, и выдыхается, если бежать
  async chase() {
    const G = this.G,
      s = this.s,
      n = G.npcs.find((k) => k.d.hat),
      P = [[43.62, -9.9], [36, -11], [30, -9.4], [19, -2], [10.4, -8.9], [3, -8.3], [-4.4, -8.3], [-6.4, -13], [-7.8, -18], [-8.4, -24], [-13, -30.8], [-22, -31.6], [-31.4, -31.2]]
    if (!n || n.hidden || this.caught) return
    let i = 0,
      t = 0,
      done = null,
      wait = 0
    // первые секунды он рвёт с места: погоня не кончается у дверей магазина
    this.caught = () => t > 7 && n.dist < 2.8 && (done ??= 'fast')
    this.mutter('h_stop').then(() => !done && this.shout('dimka_run', n.head))
    snd.music('search', 1)
    const go = () => i < P.length && !done && n.go(P[i][0], P[i][1], { speed: 3 }).then(() => (i++, go()))
    go()
    await this.job((dt) => {
      t += dt
      const far = n.dist > 12.5 && t > 3,
        base = t < 7 ? (n.dist < 8 ? 5.4 : 3.6) : t < 26 ? 3.05 : t < 48 ? 2.6 : 2
      if (n.goal) n.goal.speed = far ? 0.01 : n.dist < 3.2 ? base + 0.35 : base
      if (far && n.v < 0.15) {
        n.turnTo(Math.atan2(G.player.p.x - n.p.x, G.player.p.z - n.p.z), dt * 2)
        n.a.play('laugh')
        if ((wait -= dt) < 0) (wait = 7), snd.speak('b_catch', { at: () => n.head, v: 2.4 })
      }
      if (t > 7 && n.dist < 1.6 && !this.busy) done ??= 'fast'
      if (i >= P.length && n.dist < 3.4) done ??= 'slow'
      return done ? false : undefined
    })
    n.goal = null
    n.v = 0
    n.a.play('idle')
    this.caught = null
    if (this.s === s) await this.act({ id: 'caught', slow: done === 'slow' })
    this.music()
  }
  // --- снежная дуэль со Славиком: он бегает вдоль подъезда и кидает в ответ
  async duel() {
    const G = this.G,
      s = this.s,
      n = G.npc('slava')
    if (this.dueling) return
    this.dueling = true
    this.ui.toast('Снежок: кнопка с прицелом, F или Y на геймпаде. Три попадания', 4200)
    let a = 0,
      b = 1.8
    this.job((dt) => {
      if (s.roofkey || this.s !== s || this.end) return false
      if (this.busy) return
      if ((a -= dt) < 0) {
        a = 1.1 + Math.random() * 1.2
        n.goal = { x: -14.6 + Math.random() * 5.4, z: 11.8 + Math.random() * 1.6, speed: 2.3, ok() {} }
      }
      if ((b -= dt) < 0 && n.dist < 15) (b = 2.4 + Math.random() * 1.6), this.fling(n)
    }).then(() => {
      this.dueling = false
      n.goal = null
      n.face = undefined
      n.a.play('idle')
    })
  }
  // --- последний автобус: восемьдесят секунд от крыши до остановки
  async bus() {
    const G = this.G,
      W = G.world,
      s = this.s
    if (this.riding) return
    this.riding = true
    W.bus.visible = W.busBox.on = true
    W.bus.position.z = 24
    W.busLamp.on = 1
    W.busLamp.p.z = 27
    snd.music('search', 1)
    let t = 80,
      hum = 0
    const ok = await this.job((dt) => {
      if (this.s !== s || this.end) return false
      t -= dt
      if ((hum -= dt) < 0) (hum = 5.5), snd.play('horn', { p: W.bus.position.clone(), v: t < 25 ? 1 : 0.5, r: 0.8 })
      this.ui.timer(Math.max(0, t))
      const p = G.player.p
      if (p.y < 2 && Math.hypot(p.x - 36, p.z - 21.4) < 2.9) return (this.made = true), false
      return t <= 0 ? ((this.made = false), false) : undefined
    }).then(() => this.made)
    if (this.s !== s) return
    this.ui.timer()
    if (ok) {
      await this.say('m_bus_ok')
      return this.finish(3)
    }
    this.busy++
    snd.play('bus', { p: W.bus, v: 1 })
    let v = 0
    this.gaze = W.bus.position
    await this.job((dt) => {
      v = Math.min(9, v + dt * 2)
      W.bus.position.z -= v * dt
      W.busLamp.p.z = W.bus.position.z + 3
      return W.bus.position.z < -12 ? false : undefined
    })
    this.free()
    return this.finish(1)
  }
  // --- карусель, пружинка, ракета
  toy(o) {
    const G = this.G,
      W = G.world,
      p = G.player
    if (o.toy === 'climb') {
      p.sit(V(...o.top), p.yaw, 0.5)
      snd.play('goalpost', { p: o.p, v: 0.4, r: 1.3 })
      return this.ui.toast('Десять, девять, восемь… Пуск!')
    }
    if (o.toy === 'spring') {
      const q = o.s
      p.sit(V(q.x, 0, q.z), q.ry, 0.78)
      q.w += 2.4
      let k = 0
      this.jobs.push((dt) => {
        if (p.mode !== 'sit') return false
        const f = G.inp?.z || 0
        q.w += -f * dt * 7
        if ((k += dt) > 1.6 && Math.abs(q.a) < 0.08) (k = 0), (q.w += 1.3), snd.play('swing', { p: V(q.x, 0.5, q.z), v: 0.3, r: 1.5 })
        p.seat.p.set(q.x - Math.sin(q.ry) * q.a * -0.7, 0, q.z - Math.cos(q.ry) * q.a * -0.7)
        p.roll = 0
        p.pitch += (-q.a * 0.5 - p.pitch) * Math.min(1, dt * 2)
      })
      return
    }
    const w = W.spin,
      seat = () => 0.52 + (W.spinKids ? 2 : 0) * 1.0472 + w.a
    p.sit(V(), 0, 0.46)
    const f0 = seat()
    p.yaw = Math.atan2(Math.cos(f0), Math.sin(f0))
    w.w += 1.4
    snd.play('swing', { p: V(w.x, 0.8, w.z), v: 0.5 })
    this.ui.toast('Раскручивай: вперёд. Встать: кнопка действия')
    let was = w.a
    this.jobs.push((dt) => {
      if (p.mode !== 'sit') return false
      const f = seat()
      w.w = Math.min(3.6, w.w + Math.max(0, -(G.inp?.z || 0)) * dt * 1.6)
      p.seat.p.set(w.x + Math.cos(f) * 1.0, 0, w.z + Math.sin(f) * 1.0)
      p.yaw -= w.a - was
      p.seat.yaw = Math.atan2(Math.cos(f), Math.sin(f))
      was = w.a
    })
  }
  // --- что делает кнопка действия
  async use(o) {
    const G = this.G,
      s = this.s,
      p = G.player,
      W = G.world
    if (this.busy || this.up) return
    if (p.mode === 'bed') return s.stage === N.night ? 0 : this.getUp()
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
    if (o.pane && (o.curtain || o.pane !== W.panes[0] || !['window', 'signal', 'flash'].includes(goal(s).key))) return o.curtain ? this.toggleCurtain(o.pane) : this.toggleWindow(o.pane)
    if (o.toy) return this.toy(o)
    if (o.id === 'dimka' && s.stage === N.chase) return this.caught?.()
    switch (o.id) {
      case 'bike':
        snd.play('bikebell', { v: 0.6 })
        if (s.stage === N.volga && !s.met.nb) (s.met.nb = 1), await this.say('not_bike')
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
      case 'guitar':
        for (const [i, f] of [110, 164.8, 220, 261.6, 329.6].entries()) setTimeout(() => snd.tone(f, 1.8, 0.07, 'triangle'), i * 65)
        p.reachTo(o.p, 0.8)
        break
      case 'globe':
        p.reachTo(o.p, 0.8)
        break
      case 'pc':
        G.pcOn = true
        W.pc.visible = true
        snd.play('beep', { v: 0.5 })
        await this.wait(0.5)
    }
    return this.act(o)
  }
  async act(o) {
    const G = this.G,
      W = G.world,
      p = G.player,
      busy = this.scene
    this.scene = true
    try {
      await interact({ id: o.id, k: o.k, slow: o.slow }, this.api)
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
      open = Math.abs(D.t) > 0.1,
      // запреты входной двери действуют только на выход: домой пускают всегда
      leave = o.id === 'front' && this.G.player.p.x < D.mid.x
    if (!open) {
      if (leave && s.stage < (s.winter ? N.desk : N.map)) return this.ui.toast(s.winter ? 'Сначала собраться: завтрак, рюкзак, куртка' : 'Сначала позавтракать и обуться')
      if (leave && s.stage >= N.dinner && !s.winter) return this.ui.toast('Поздно. Мама не выпустит')
      if (o.id === 'schooldoor' && !s.winter) return this.ui.toast('Каникулы. Дверь закрыта, и это прекрасно')
      if (o.id === 'schooldoor' && s.stage !== N.desk && this.G.zoneOf(this.G.player.p.clone().setY(1.5)) !== 'school') return this.ui.toast('Уроки закончились')
      if (D.locked) return this.ui.toast('Заперто')
    }
    D.t = open ? 0 : D.swing
    const base = D.sound.replace(/\d+$/, '')
    snd.play(o.id === 'entry' ? 'door_steel' : base, { p: D.mid.clone(), v: open ? 0.6 : 0.8, r: open ? 1.1 : 1 })
    if (o.id === 'entry' && !open) snd.play('intercom', { p: D.mid.clone(), v: 0.5 })
    if (o.id === 'front' && !open) snd.play('lock', { p: D.mid.clone(), v: 0.7 })
    D.shut = !open && (['front', 'entry', 'schooldoor'].includes(o.id) || D === this.G.world.shopDoor) ? 4.2 : 0
  }
  // тяжёлые двери закрываются сами, когда герой отошёл; время игровое, на паузе стоит
  closers(dt) {
    const p = this.G.player.p
    for (const D of this.G.world.doors) {
      if (!D.shut || (D.shut -= dt) > 0) continue
      if (Math.hypot(p.x - D.mid.x, p.z - D.mid.z) < 1.6 && Math.abs(p.y + 1 - D.mid.y) < 2) D.shut = 1.2
      else (D.shut = 0), (D.t = 0), snd.play(D.sound.replace(/\d+$/, ''), { p: D.mid.clone(), v: 0.5, r: 1.12 })
    }
  }
  label(o) {
    const p = this.G.player,
      s = this.s
    if (p.mode === 'bed') return 'Встать с кровати'
    if (p.mode === 'bike') return 'Слезть'
    if (p.mode === 'sit' || p.mode === 'swing') return 'Встать'
    if (o?.pane) {
      if (o.curtain) return o.pane.dt < 0.5 ? 'Отдёрнуть занавеску' : 'Задёрнуть занавеску'
      const k = o.id === 'window' && goal(s).key
      return k === 'signal' || k === 'flash' ? 'Посигналить фонариком' : o.pane.t ? 'Закрыть окно' : 'Открыть окно'
    }
    if (!o) return null
    if (o.id === 'dimka' && s.stage === N.chase) return 'Схватить за шапку'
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
    const me = G.R.camera.position,
      all = W.items.filter((i) => i.id === g.id && (!i.npc || !i.npc.hidden) && (i.npc || i.on || ['tree', 'phone', 'cash'].includes(i.id)))
    if (!all.length) return null
    const it = all.length > 1 && all[0].k !== undefined ? all.reduce((a, b) => (a.p.distanceTo(me) < b.p.distanceTo(me) ? a : b)) : all[0],
      place = (p) => (p.x > 150 ? 'cellar' : p.y > 12 ? 'roof' : G.zoneOf(p)),
      a = place(me),
      p = it.p,
      b = it.npc ? (p.y > 12 ? 'roof' : it.npc.zone) : place(p.clone()),
      D = { flat: W.front.mid, stairs: W.entry.mid, shop: W.shopDoor.mid, school: W.schoolDoor.mid, roof: W.hatch.p, cellar: W.cellar.p }
    if (a === b || (a === 'out' && b === 'out')) return p
    if (a === 'cellar') return p
    if (a === 'roof') return W.hatch2.p
    if (a === 'flat') return D.flat
    if (a === 'stairs') return ['flat', 'roof', 'cellar'].includes(b) ? D[b] : D.stairs
    if (a === 'shop' || a === 'school') return D[a]
    return ['flat', 'stairs', 'roof', 'cellar'].includes(b) ? D.stairs : D[b]
  }
}
export { fresh, goal, goods, endings, T, wait }
