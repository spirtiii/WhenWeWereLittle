// Игра: связывает мир, людей, физику, свет и звук
import * as THREE from 'three'
import { pack } from './assets.js'
import { U, loadTextures } from './mat.js'
import { Renderer, sample } from './render.js'
import { World } from './world.js'
import { town, FL } from './town.js'
import { flat, stairs } from './flat.js'
import { shop, school } from './public.js'
import { props, movers, ICE, FORT, BIRCH } from './props.js'
import { cellar, kittens, roof, bus } from './places.js'
import { rides, wraps } from './yard.js'
import { N } from '../story.js'
import { Snow } from './snow.js'
import { Air, Puffs, halos, snowballMesh } from './fx.js'
import { setClips, person, Actor, hit } from './people.js'
import { Player } from './player.js'
import { crowd } from './crowd.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const M = THREE.MathUtils
export const hours = (t) => +t.slice(0, 2) + +t.slice(3) / 60
// насколько в квартире включён свет
const R1 = (G) => +['hero', 'kitchen', 'hall', 'living'].some((k) => G.world.L[k].on)
export class Game {
  constructor() {
    this.sound = { play() {}, loop() {}, listen() {}, say: async () => {}, zone() {} }
    this.npcs = []
    this.balls = []
    this.room = null
    this.n = 0
    this.kill = []
    this.lampOn = {}
  }
  sfx(n, p, v = 1, r = 1) {
    this.sound.play(n, { p, v, r })
  }
  async init(host, q, tick = () => {}) {
    this.R = new Renderer(host)
    tick(0.05)
    await loadTextures(this.R.gl, q)
    tick(0.3)
    this.packs = { town: await pack('town') }
    tick(0.4)
    ;[this.packs.home, this.packs.far] = await Promise.all([pack('home'), pack('far')])
    tick(0.5)
    this.packs.summer = await pack('summer')
    setClips(this.packs.summer)
    this.R.quality(q)
    this.q = q
  }
  // построить сезон; если он уже стоит — только переставить героя
  async build(winter, q, tick = () => {}) {
    if (this.world && this.winter === winter && this.q === q) return
    const R = this.R
    if (this.q !== q) R.quality(q)
    this.q = q
    this.dispose()
    this.winter = winter
    U.uSnow.value = winter ? 1 : 0
    const P = [this.packs.town, this.packs.home, this.packs.far]
    if (winter) this.packs.winter = await pack('winter')
    tick(0.6)
    this.hour = this.target = winter ? 6 : 8.2
    R.light(winter, this.hour, V(), false, 9)
    this.envH = this.hour
    const env = R.environment(),
      W = (this.world = new World(R.scene, { out: env })),
      o = { winter, q: R.q }
    await town(W, P, o)
    tick(0.68)
    stairs(W, o)
    flat(W, o)
    shop(W, o)
    school(W, o)
    props(W, o)
    cellar(W, o)
    roof(W, o)
    if (winter) bus(W, o)
    else wraps(W)
    for (const z of ['stairs', 'flat', 'shop', 'school', 'cellar', 'out']) await W.zones[z].finish(P)
    W.zones.out.group.add(W.wins.mesh())
    tick(0.8)
    await movers(W, P, o)
    if (!winter) await kittens(W, P)
    const O = W.zones.out
    this.air = new Air(O.lamps, winter, R.q.parts, [[-32, 20, 32, 32], [-58, -32, -46, 16], [-38, -52, 10, -40], [43.9, -6, 62, 14], [12, -66, 56, -50]])
    this.puffs = new Puffs()
    this.halo = halos([...W.street, ...W.porch], winter)
    O.group.add(this.air.mesh, this.puffs.mesh, this.halo)
    if (winter) {
      W.groundMesh.visible = false
      this.snow = new Snow(R.gl, W.map, O.lamps, env, R.q)
      O.group.add(this.snow.group)
      W.height = (x, z) => this.snow.height(x, z)
      this.tracks()
    } else this.snow = null
    const cast = winter ? [this.packs.winter, this.packs.summer] : [this.packs.summer]
    this.npcs = await crowd(this, cast, winter)
    tick(0.92)
    const suit = async (n) => {
      const a = new Actor(await person(cast.find((p) => p.head[n]), n), O.lamps, env)
      a.curl(0.45)
      a.root.visible = false
      R.scene.add(a.root)
      return a
    }
    // дома зимой герой в домашнем, на улице в куртке
    this.suits = { home: await suit(winter ? 'hero_h_w' : 'hero_s'), out: winter && (await suit('hero_w')) }
    const a = (this.body = this.suits.out || this.suits.home)
    const was = this.player
    this.player = new Player(this, a)
    if (was) this.player.place(was.p.x, was.p.y, was.p.z, was.yaw)
    this.ball = { p: V(19, 0.11, -21), v: V(), m: W.ballMesh, spin: V(1, 0, 0) }
    this.bike = W.bike
    this.ballItem = W.item('kick', 'Ударить по мячу', 0, 0, 0, 0.45, { on: !winter })
    this.snowGeo = snowballMesh(O.mat)
    this.balls = []
    this.lite = q === 0
    this.rooms(true)
    // прогреть шейдеры, чтобы первый шаг не дёргался
    R.camera.position.set(0, 2, 10)
    R.camera.lookAt(0, 1, 0)
    this.sync(0)
    await R.gl.compileAsync(R.scene, R.camera).catch(() => {})
    tick(1)
  }
  dispose() {
    if (!this.world) return
    for (const a of Object.values(this.suits)) if (a) this.R.scene.remove(a.root), a.skeleton?.dispose?.()
    for (const z of Object.values(this.world.zones)) {
      this.R.scene.remove(z.group)
      z.group.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        if (o.geometry && !o.isSkinnedMesh && !o.geometry.userData.keep) o.geometry.dispose()
        o.material?.dispose?.()
        if (o.isSkinnedMesh) o.skeleton.dispose()
      })
    }
    for (const r of this.world.rooms) r.rt?.dispose()
    this.snow?.dispose()
    this.world = null
    this.room = null
  }
  // кто сейчас во дворе и что где лежит — по состоянию сюжета
  stage(s, force) {
    const W = this.world,
      P = W.P
    this.s = s
    this.target = hours(s.time)
    if (force) this.hour = this.target
    for (const n of this.npcs) {
      const on = n.d.when(s) && !(s.away || []).includes(n.id)
      if (on === !n.hidden) continue
      if (!force && !n.hidden && n.dist < 14 && !this.dark) {
        n.leaving = true
        continue
      }
      n.hidden = !on
      n.leaving = false
      if (on) n.reset()
    }
    const w = s.winter,
      n = s.stage,
      is = (...k) => k.some((q) => n === N[q]),
      put = (id, on, label) => {
        const i = this.item(id)
        if (!i) return
        i.on = !!on
        if (label) i.label = label
      }
    // двор: штаб, клад, ключ, снеговик
    P.lid.visible = P.carve.visible = !w && !s.fort
    P.fort.visible = w || !!s.fort
    P.mound.visible = !w && n > N.tree
    P.hole.visible = w
    P.ribbon.visible = P.lace.visible = false
    P.tin.visible = false
    P.key.visible = !w && !s.keyfound && !s.key
    if (P.snowhead) P.snowhead.visible = !!s.nose
    put('key', P.key.visible && n >= N.map)
    put('fortsit', P.fort.visible)
    put('fort', !w && !s.fort)
    put('tree', true)
    put('coat', is('coat', 'wcoat'))
    put('bed', is('night'))
    put('bag', is('bag'))
    put('desk', is('desk'))
    put('table', false)
    put('volga', true)
    put('kvas', !w)
    W.bag.visible = w && n <= N.bag
    // подвал: пробки, свет, котята
    const cave = !w && n >= N.plugs
    for (const [k, q] of W.plugs.entries()) q.m.visible = q.it.on = !w && !s.plugs.includes(k)
    if (W.kittens) W.kittens.visible = cave && !!s.catfound
    put('kittens', cave && s.catfound)
    put('panel', !w)
    put('pipe', !w && n > N.plugs)
    if (force) for (const l of W.cellarLamps) l.set(n > N.plugs)
    if (W.wraps) for (const [k, q] of W.wraps.entries()) q.m.visible = q.it.on = !s.wraps.includes(k)
    // крыша
    W.roofLight(this.finale)
    W.cat.visible = W.catItem.on = !w && (s.cat || (n > 0 && n < N.volga))
    if (s.cat && !this.catGo) W.cat.position.set(-4.9, 0.0, 18.0), (W.cat.rotation.y = -1.2), W.catItem.p.set(-4.9, 0.25, 18.0)
    if (W.volga && (force || !this.moving)) {
      const x = s.pushed ? -25.6 : -19.4
      if (force) (W.volga.position.x = x), (W.volgaBox.x0 = x - 2.1), (W.volgaBox.x1 = x + 2.1)
    }
    this.bodyFor(s)
    const L = W.L
    if (force) {
      const eve = !w && n >= N.dinner,
        dark = w && n < N.kasha
      L.hero.set(eve)
      L.kitchen.set((w && !dark) || eve)
      L.hall.set((w && !dark) || eve)
      for (const k of ['living', 'bath', 'desk', 'floor']) L[k].set(false)
      for (const l of W.stairLamps) l.set(true)
      // занавески: летом закрыты, пока не проснулся как следует; зимой не задёрнуты до конца
      W.panes.forEach((p, i) => {
        p.draw(i ? 0.8 : w ? 0.82 : n > N.window ? 1 : 0.12, true)
        p.swing(!w && (i === 0 ? n > N.window : i === 1), true)
      })
      this.rooms(true)
    }
    this.ballItem.on = !w
  }
  item(id) {
    return this.world.items.find((i) => i.id === id)
  }
  npc(id) {
    return this.npcs.find((n) => n.id === id && !n.hidden) || this.npcs.find((n) => n.id === id)
  }
  bodyFor(s) {
    // куртку снимают дома и в классе
    const home = !s.winter || s.stage <= N.wcoat || (s.stage > N.desk && this.room?.zone === 'flat') || this.room?.name === 'class'
    if (this.body === (home ? this.suits.home : this.suits.out) && this.player.a === this.body) return
    this.body = home ? this.suits.home : this.suits.out
    this.player.wear(this.body)
    if (this.world && this.room !== undefined) this.lampsFor(this.room)
  }
  // --- комнаты и отражённый свет
  find(p) {
    return this.world.rooms.find((r) => p.x > r.x0 - 0.06 && p.x < r.x1 + 0.06 && p.z > r.z0 - 0.06 && p.z < r.z1 + 0.06 && p.y > r.y0 && p.y < r.y1) || null
  }
  rooms(all) {
    for (const r of this.world.rooms) r.dirty = 3
    if (all) this.room = undefined
  }
  amb(zone, probe) {
    if (zone === 'out') return this.R.amb
    if (probe) return 1
    const day = 1 - M.smoothstep(this.R.look.lamp, 0, 0.4)
    if (zone === 'flat' || zone === 'stairs') return this.winter ? (zone === 'flat' ? 0.75 + 0.5 * R1(this) : 1.25) + day * 2 : zone === 'stairs' ? 1.6 : 1.3 + 4.7 * day
    return 1.25
  }
  probe(r, n = 1) {
    const R = this.R,
      Z = this.world.zones[r.zone],
      vis = this.body.root.visible
    this.body.root.visible = false
    Z.lamps.u.uAmb.value = 1
    this.show(r.probe)
    R.light(this.winter, this.hour, r.probe, true, 0)
    for (const z of Object.values(this.world.zones)) z.lamps.sync(r.probe)
    for (let i = 0; i < n; i++) {
      r.rt = R.probe(r.probe, r.rt)
      Z.setEnv(r.rt.texture)
    }
    this.body.root.visible = vis
    this.show(R.camera.position)
    r.dirty = Math.max(0, r.dirty - n)
    r.h = this.hour
  }
  show(p) {
    const Z = this.world.zones,
      d = (x0, z0, x1, z1) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1))
    if ((this.lodT = (this.lodT ?? 0) - 1) < 0) {
      this.lodT = 14
      for (const k in Z) Z[k].lod(p, [0.6, 0.85, 1.1, 1.6, 2.4][this.q])
    }
    const cave = p.x > 150
    Z.cellar.group.visible = cave
    this.R.noShadow = cave
    Z.out.group.visible = !cave
    Z.flat.group.visible = d(-16, 20, -9.5, 32) < 34 && p.y < 12
    Z.stairs.group.visible = d(-9.6, 20, -6.4, 26) < 24 && p.y < 12
    Z.shop.group.visible = d(44, -6, 62, 14) < 34
    Z.school.group.visible = d(19, -57, 36, -50) < 34
  }
  // --- поверхность под ногами и следы
  surface(p, room) {
    if (room) return { kitchen: 'tile', bath: 'tile', hall: 'tile', stairs: 'stone', cellar: 'stone', shop: 'tile', schoolhall: 'tile' }[room.name] || 'wood'
    if (p.y > 10) return 'gravel'
    if (this.winter) return this.iceAt(p.x, p.z) ? 'ice' : 'snow'
    const m = this.world.map
    return m.at('a', 0, p.x, p.z) > 0.5 ? 'asphalt' : m.at('a', 1, p.x, p.z) > 0.45 || m.at('a', 2, p.x, p.z) > 0.4 ? 'gravel' : 'grass'
  }
  iceAt(x, z) {
    return x > ICE[0] && x < ICE[2] && z > ICE[1] && z < ICE[3]
  }
  step(p, yaw, left, v, me, inside) {
    const r = me ? this.room : inside ? { name: 'shop' } : null,
      s = this.surface(p, r)
    this.sound.play('step_' + s, { p: me ? null : p, v: v * (me ? (s === 'snow' || s === 'deep' ? 1.5 : 1.05) : 0.9), r: 0.92 + Math.random() * 0.16 })
    if (s === 'snow' && this.snow && p.y < 10) {
      this.snow.boot(p.x, p.z, yaw, left, me ? 0.92 : 1)
      if (v > 0.7 || me) {
        const d = this.snow.depth(p.x, p.z)
        if (d > 0.07) this.puffs.burst(p.clone().setY(p.y + 0.05), Math.round(2 + d * 14 * v), 0.9, { life: 0.5, size: 0.025, grow: 0.03, a: 0.55, g: 3.5, color: this.snowC() })
      }
    } else if (v > 0.8 && !this.winter && s !== 'asphalt' && !r) this.puffs.burst(p, 2, 0.5, { life: 0.7, size: 0.04, grow: 0.18, a: 0.09, g: 0, color: [0.75, 0.6, 0.4] })
  }
  snowC() {
    const l = this.R.look.hor
    return [l.r * 0.9 + 0.05, l.g * 0.9 + 0.05, l.b * 0.9 + 0.07]
  }
  breath(p, d) {
    const c = this.snowC().map((v) => v * 1.3)
    for (let i = 0; i < 4; i++) this.puffs.add(p.clone().addScaledVector(d, 0.12), [d.x * (0.4 + i * 0.12), 0.1 + i * 0.03, d.z * (0.4 + i * 0.12)], { life: 1.5, size: 0.03, grow: 0.17, a: 0.13, color: c })
  }
  // утренние следы: кто-то уже прошёл и проехал
  tracks() {
    const S = this.snow,
      walk = (pts, k = 0.95) => {
        let left = 0
        for (let i = 0; i < pts.length - 1; i++) {
          const [a, b] = pts[i],
            [c, d] = pts[i + 1],
            L = Math.hypot(c - a, d - b),
            ang = Math.atan2(c - a, d - b)
          for (let t = 0; t < L; t += 0.62) {
            left ^= 1
            const j = Math.sin(t * 0.7 + i) * 0.2
            S.boot(a + ((c - a) * t) / L + Math.cos(ang) * ((left ? -0.1 : 0.1) + j), b + ((d - b) * t) / L - Math.sin(ang) * ((left ? -0.1 : 0.1) + j), ang, left, k)
          }
          S.update(0)
        }
      }
    walk([[-8, 18], [-8, 13], [-6.5, 7], [-3, 9], [2, 7.6], [0, 9.8], [-4, 7]], 0.8)
    walk([[8, 17.5], [8.4, 11], [9, 2], [12, -8], [17, -14]])
    walk([[-24, 17], [-22, 9], [-26, 1], [-27, -3], [-27.4, -20], [-24, -25]])
    walk([[-26.7, -2.3], [-24, -18], [-20, -29], [-24, -31.8], [-34, -31.6]], 0.85)
    walk([[34, 21], [34.5, 8], [35, -8]])
    walk([[24, 12], [28, 1], [32, -10], [33.5, -30], [31, -45], [23, -47]])
    for (const [z0, z1, x] of [[-60, 40, 37.1], [-60, 40, 38.6], [-60, 40, 40.8], [-60, 40, 42.3]])
      for (let z = z0; z < z1; z += 0.3) {
        S.add(1, x, z, 0.2, 0.34, 0, 0.85)
        if (S.q.length > 380) S.update(0)
      }
    for (const z of [12.9, 14.3])
      for (let x = -40; x < 35; x += 0.3) {
        S.add(1, x, z + Math.sin(x * 0.1) * 0.15, 0.2, 0.34, Math.PI / 2, 0.85)
        if (S.q.length > 380) S.update(0)
      }
    S.update(0)
  }
  // --- тела: герой, прохожие, мяч
  bodies(p, r) {
    for (const n of this.npcs) {
      if (n.hidden || n.dist > 3 || Math.abs(n.p.y - p.y) > 1) continue
      const dx = p.x - n.p.x,
        dz = p.z - n.p.z,
        d = Math.hypot(dx, dz),
        R = r + (n.d.seat ? 0.3 : 0.2)
      if (d < R && d > 0.001) {
        p.x += (dx / d) * (R - d)
        p.z += (dz / d) * (R - d)
      }
    }
    if (this.ball && !this.winter && this.player.mode === 'walk') {
      const b = this.ball,
        dx = b.p.x - p.x,
        dz = b.p.z - p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.36 && b.p.y < p.y + 0.6) {
        const v = this.player.v,
          s = Math.max(1, v.length() * 1.35)
        b.v.x = (dx / d) * s * 0.6 + v.x * 0.7
        b.v.z = (dz / d) * s * 0.6 + v.z * 0.7
        b.v.y = Math.max(b.v.y, v.length() * 0.18)
        if (v.length() > 1.4 && !(b.t > this.time)) (b.t = this.time + 0.35), this.sfx('kick', b.p, 0.3, 1.1)
      }
    }
  }
  inBox(p) {
    return p.x > 8.4 && p.x < 29.8 && p.z > -27.8 && p.z < -14.7
  }
  kick(power = 1) {
    const b = this.ball,
      c = this.R.camera,
      d = V(0, 0, -1).applyQuaternion(c.quaternion)
    this.kickT = 0.45
    b.v.set(d.x, 0, d.z).normalize().multiplyScalar(12.5 * power)
    b.v.y = M.clamp(2.2 + d.y * 13, 1, 7) * power
    b.own = null
    this.sfx('kick', b.p, 0.9)
  }
  physBall(dt) {
    const b = this.ball
    if (!b || this.winter) return
    const n = Math.min(4, Math.ceil((b.v.length() * dt) / 0.1) || 1)
    for (let i = 0; i < n; i++) {
      const h = dt / n
      b.v.y -= 9.8 * h
      const o = b.p.clone()
      b.p.addScaledVector(b.v, h)
      const g = this.world.ground(b.p.x, b.p.z, b.p.y, 0.05) + 0.11
      if (b.p.y < g) {
        b.p.y = g
        if (b.v.y < -1.2) this.sfx('bounce', b.p, Math.min(0.6, -b.v.y * 0.08))
        b.v.y = b.v.y < -0.8 ? -b.v.y * 0.58 : 0
        const f = Math.exp(-h * (this.inBox(b.p) ? 0.55 : 1.0))
        b.v.x *= f
        b.v.z *= f
      }
      const q = b.p.clone()
      q.y -= 0.11
      const hitS = this.world.collide(q, 0.12, 0.2, true)
      if (hitS) {
        const nx = q.x - b.p.x,
          nz = q.z - b.p.z,
          l = Math.hypot(nx, nz) || 1,
          vn = (b.v.x * nx + b.v.z * nz) / l
        b.p.x = q.x
        b.p.z = q.z
        if (vn < 0) {
          b.v.x -= (1.55 * vn * nx) / l
          b.v.z -= (1.55 * vn * nz) / l
          if (vn < -1.5) this.sfx(hitS.car ? 'goalpost' : 'wood_hit', b.p, Math.min(0.8, -vn * 0.08))
          if (hitS.car && vn < -3.5) this.onCar?.(b.p)
        }
      }
      for (const gl of this.world.goals)
        if (gl.s * (b.p.x - gl.x) > 0.05 && gl.s * (o.x - gl.x) <= 0.05 && Math.abs(b.p.z + 21.25) < 1.42 && b.p.y < 1.98) this.goal(gl)
      if (b.net && b.net.s * (b.p.x - b.net.x) > 0.5) b.v.multiplyScalar(0.2), (b.net = null)
    }
    if (b.p.x < -57 || b.p.x > 49 || b.p.z < -58 || b.p.z > 31) b.p.set(19, 0.3, -21), b.v.set(0, 0, 0)
    b.m.position.copy(b.p).y -= 0.11
    const s = Math.hypot(b.v.x, b.v.z)
    if (s > 0.02) {
      b.q ??= new THREE.Quaternion()
      b.q.premultiply(new THREE.Quaternion().setFromAxisAngle(V(b.v.z, 0, -b.v.x).normalize(), (s * dt) / 0.11))
      b.m.quaternion.copy(b.q)
      b.m.position.copy(b.p).sub(V(0, 0.11, 0).applyQuaternion(b.q))
    }
    this.ballItem.p.copy(b.p)
    this.ballItem.on = s < 5
  }
  goal(g) {
    this.ball.net = g
    this.sfx('goalpost', this.ball.p, 0.5, 0.8)
    this.onGoal?.(g)
  }
  // --- снежки
  throwSnow() {
    if (!this.winter || this.room || this.frozen || this.player.mode !== 'walk' || this.cool > 0) return
    this.cool = 0.55
    const c = this.R.camera,
      d = V(0, 0, -1).applyQuaternion(c.quaternion),
      m = this.snowGeo.clone()
    m.position.copy(c.position).addScaledVector(d, 0.35).add(V(0.12, -0.12, 0).applyQuaternion(c.quaternion))
    this.player.reachTo(c.position.clone().addScaledVector(d, 0.7), 0.35)
    this.world.zones.out.group.add(m)
    this.balls.push({ m, v: d.multiplyScalar(13).add(V(0, 2.1, 0)), t: 0 })
    this.sfx('cloth', null, 0.35, 1.4)
  }
  physSnow(dt) {
    this.balls = this.balls.filter((b) => {
      b.v.y -= 9.8 * dt
      b.m.position.addScaledVector(b.v, dt)
      b.t += dt
      const p = b.m.position
      let who = null
      for (const n of this.npcs) if (!n.hidden && Math.hypot(n.p.x - p.x, n.p.z - p.z) < 0.32 && p.y > n.y && p.y < n.y + n.a.h) who = n
      const q = p.clone(),
        wall = this.world.collide(q, 0.03, 0.04, true)
      if (who || wall || p.y < this.world.ground(p.x, p.z, p.y + 0.2) || b.t > 4) {
        this.puffs.burst(p, 16, 2.4, { life: 0.6, size: 0.035, grow: 0.06, a: 0.7, g: 5, color: this.snowC() })
        this.sfx('snowhit', p, 0.8)
        this.snow.add(2, p.x, p.z, 0.3, 0.3, 0, 0.6)
        b.m.removeFromParent()
        if (who) this.onHit?.(who)
        return false
      }
      return true
    })
  }
  // --- велосипед и качели
  ride() {
    const pl = this.player,
      b = this.bike
    pl.p.set(b.position.x, this.world.ground(b.position.x, b.position.z, 1), b.position.z)
    pl.mode = 'bike'
    pl.sp = 0
    pl.yaw = b.rotation.y - Math.PI / 2
    this.world.bikeItem.on = false
  }
  dropBike() {
    const pl = this.player,
      b = this.bike,
      s = V(-pl.dir().z, 0, pl.dir().x)
    b.rotation.x = 0.14
    this.world.bikeItem.p.copy(b.position).y += 0.8
    this.world.bikeItem.on = true
    pl.p.addScaledVector(s, -0.6)
  }
  swings(dt, inp) {
    const pl = this.player
    for (const s of this.world.swings) {
      const mine = pl.mode === 'swing' && pl.sw === s
      let push = 0
      if (mine) {
        const k = Math.sign(Math.cos(pl.by)) // куда смотрит герой вдоль z
        push = -(inp.z || 0) * k * 1.5 * (Math.sign(s.w) === Math.sign(-(inp.z || 0) * k) || Math.abs(s.a) < 0.1 ? 1 : -0.2)
      } else if (s.push && Math.abs(s.a) < s.push * 0.4 && Math.abs(s.w) < s.push * 0.3) s.w += 0.25 * Math.sign(s.w || 1)
      const o = s.w
      s.w += (-(9.8 / 1.83) * Math.sin(s.a) + push - s.w * (mine ? 0.06 : 0.1)) * dt
      s.a = M.clamp(s.a + s.w * dt, -1.15, 1.15)
      s.m.rotation.x = -s.a
      if (Math.sign(o) !== Math.sign(s.w) && Math.abs(s.a) > 0.1) this.sfx('swing', V(s.x, 2.2, s.z), mine ? 0.5 : 0.28, 0.9 + Math.random() * 0.2)
    }
  }
  // --- живой двор
  life(dt) {
    const W = this.world,
      pl = this.player.p
    for (const b of W.flock) {
      b.t -= dt
      const m = b.m,
        d = Math.hypot(m.position.x - pl.x, m.position.z - pl.z)
      if (!b.fly && d < 2.6 && this.player.mode !== 'none') {
        b.fly = 5
        b.a = Math.atan2(m.position.x - pl.x, m.position.z - pl.z) + (Math.random() - 0.5)
        if (!(this.flT > this.time)) (this.flT = this.time + 3), this.sfx('wings', m.position, 0.7)
      }
      if (b.fly > 0) {
        b.fly -= dt
        const k = b.fly > 1.6 ? 1 : 0
        m.position.x += Math.sin(b.a) * 6 * dt * (k ? 1 : 0)
        m.position.z += Math.cos(b.a) * 6 * dt * (k ? 1 : 0)
        m.position.y += k ? 3.6 * dt : 0
        m.rotation.y = b.a
        m.rotation.x = -0.3
        m.scale.y = 1 + 0.35 * Math.sin(this.time * 38)
        m.visible = k > 0
        if (b.fly <= 0) {
          if (d < 9) b.fly = 1
          else {
            b.fly = 0
            m.visible = true
            m.scale.y = 1
            m.position.set(b.h[0], 0, b.h[1])
          }
        }
        continue
      }
      if (b.t < 0) {
        b.t = 0.5 + Math.random() * 2.4
        b.peck = Math.random() < 0.6 ? 0.55 : 0
        b.a += (Math.random() - 0.5) * 1.8
        b.go = Math.random() < 0.4 ? 0.25 : 0
      }
      m.rotation.y += Math.atan2(Math.sin(b.a - m.rotation.y), Math.cos(b.a - m.rotation.y)) * Math.min(1, dt * 5)
      m.rotation.x += ((b.peck ? Math.max(0, Math.sin(this.time * 9 + b.h[0] * 9)) * 0.85 : 0) - m.rotation.x) * Math.min(1, dt * 14)
      if (b.go && Math.hypot(m.position.x - b.h[0], m.position.z - b.h[1]) < 2.5) (m.position.x += Math.sin(m.rotation.y) * b.go * dt), (m.position.z += Math.cos(m.rotation.y) * b.go * dt)
      m.position.y = W.height(m.position.x, m.position.z)
    }
    for (const c of W.traffic) {
      if (!c.on) {
        c.t -= dt
        if (c.t < 0 && !W.traffic.some((q) => q !== c && q.on && q.x === c.x)) {
          c.on = true
          c.z = c.dir > 0 ? -94 : 64
          c.m.visible = true
          c.said = false
        }
        continue
      }
      let v = 9.5 * (this.winter ? 0.7 : 1)
      if (pl.x > 35.9 && pl.x < 43.5 && (pl.z - c.z) * c.dir > -1 && (pl.z - c.z) * c.dir < 12) {
        v = 0
        if (!(c.hon > this.time)) (c.hon = this.time + 4), this.sfx('horn', c.m.position, 0.8)
      }
      c.v = (c.v ?? v) + (v - (c.v ?? v)) * Math.min(1, dt * 3)
      c.z += c.v * dt * c.dir
      c.m.position.set(c.x, this.winter ? 0.03 : 0.01, c.z)
      c.l[0].p.set(c.x, 0.8, c.z + c.dir * 5.5)
      c.l[0].on = this.R.look.lamp > 0.3 ? 1 : 0
      if (!c.said && Math.abs(c.z - pl.z) < 30) (c.said = true), this.sfx('carpass', c.m, 0.9)
      if (this.snow && Math.abs(c.z) < 52) {
        c.odo += c.v * dt
        while (c.odo > 0.3) {
          c.odo -= 0.3
          for (const k of [-0.68, 0.68]) this.snow.add(1, c.x + k, c.z - c.dir * 1.4, 0.2, 0.34, 0, 0.9)
        }
        if (Math.random() < dt * 30) this.puffs.add(V(c.x + (Math.random() - 0.5) * 1.6, 0.15, c.z - c.dir * 2), [0, 0.5, -c.dir], { life: 1.1, size: 0.12, grow: 0.5, a: 0.18, color: this.snowC() })
      }
      if (c.z > 66 || c.z < -96) (c.on = false), (c.m.visible = false), (c.t = 9 + Math.random() * 26), (c.l[0].on = 0)
    }
    if (W.cat.visible) {
      W.cat.scale.y = 1 + Math.sin(this.time * 2.2) * 0.015
      if (this.catGo) {
        const t = this.catGo,
          dx = t.x - W.cat.position.x,
          dz = t.z - W.cat.position.z,
          d = Math.hypot(dx, dz)
        W.cat.rotation.y = Math.atan2(dx, dz) - Math.PI / 2
        W.cat.position.x += (dx / d) * 5 * dt
        W.cat.position.z += (dz / d) * 5 * dt
        W.cat.position.y = Math.abs(Math.sin(this.time * 13)) * 0.09
        if (d < 0.4) (this.catGo = null), (W.cat.visible = false)
      }
    }
  }
  // попадает ли точка в кадр
  sees(p) {
    const q = p.clone().project(this.R.camera)
    return q.z < 1 && Math.abs(q.x) < 1.15 && Math.abs(q.y) < 1.4
  }
  behind(n) {
    const p = this.player,
      d = p.dir()
    // ближайшее свободное место за спиной, откуда видно героя
    for (const [r, a] of [[9, 0], [7, 0.5], [7, -0.5], [5, 0], [4, 0.6], [4, -0.6], [2.6, 0], [1.6, 0.8], [1.6, -0.8]]) {
      const s = Math.sin(a),
        c = Math.cos(a),
        x = d.x * c + d.z * s,
        z = d.z * c - d.x * s
      n.p.set(p.p.x - x * r, 0, p.p.z - z * r)
      if (!this.find(n.p.clone().setY(1)) && !this.world.collide(n.p, 0.3, 1.2) && !this.blocked(V(n.p.x, 1.2, n.p.z), V(p.p.x, 1.2, p.p.z), { door: null })) break
    }
    n.y = undefined
    n.lx = undefined
  }
  // --- что под прицелом
  aim() {
    const c = this.R.camera,
      o = c.position,
      d = V(0, 0, -1).applyQuaternion(c.quaternion)
    let best = null,
      bs = 0.42
    for (const i of this.world.items) {
      if (!i.on || i.r <= 0) continue
      const v = i.p.clone().sub(o),
        l = v.length(),
        max = i.npc ? 2.7 : i.id === 'kick' ? 2.1 : 2.15
      if (l > max + i.r * 0.4) continue
      const a = l < 0.45 ? 0 : Math.acos(M.clamp(v.dot(d) / l, -1, 1)) - Math.atan(i.r / Math.max(0.5, l)) * 0.75,
        s = Math.max(0, a) + l * 0.045 + (i.door ? 0.07 : 0) - (i.npc ? 0.04 : 0)
      if (s < bs && !this.blocked(o, i.p, i)) (bs = s), (best = i)
    }
    return (this.active = best)
  }
  blocked(a, b, it) {
    const d = b.clone().sub(a),
      L = d.length()
    for (const s of this.world.solids) {
      if (!s.on || s === it.door?.solid || s.y1 - s.y0 < 1.6) continue
      let t0 = 0,
        t1 = 1 - Math.min(0.45, 0.35 / L)
      for (const k of ['x', 'y', 'z']) {
        const q = 1 / (d[k] || 1e-6),
          m = (s[k + '0'] - a[k]) * q,
          n = (s[k + '1'] - a[k]) * q
        t0 = Math.max(t0, Math.min(m, n))
        t1 = Math.min(t1, Math.max(m, n))
      }
      if (t0 < t1) return true
    }
    return false
  }
  zoneOf(p) {
    return this.find(p)?.zone || 'out'
  }
  // --- кадр
  sync(dt) {
    const W = this.world,
      R = this.R,
      c = R.camera.position
    U.uEye.value.copy(c)
    this.show(c)
    for (const k in W.zones) {
      const z = W.zones[k]
      z.lamps.u.uAmb.value = this.amb(k)
      if (z.group.visible) z.lamps.sync(c)
    }
    W.wins.uWin.value = R.look.win
    for (const l of W.street) l.on = R.look.lamp
    for (const l of W.porch) l.on = R.look.lamp
    if (this.winter) for (const p of W.panes) p.moon.on = R.look.lamp * p.d
    // темно ли в комнате: тогда глаз не вытягивает её в серый день
    const L = W.L,
      z = this.room?.zone,
      lit = z === 'cellar' ? W.cellarLamps.some((l) => l.on) : z === 'flat' ? ['hero', 'kitchen', 'hall', 'living', 'bath', 'desk', 'floor'].some((k) => L[k].on) || (!this.winter && R.look.lamp < 0.4) : true
    R.dimT = lit ? 1 : z === 'cellar' ? 0.42 : this.winter ? 0.36 + 0.5 * (1 - R.look.lamp) : 0.5
    this.halo.userData.k.value = R.look.lamp
    this.halo.visible = R.look.lamp > 0.01
    const a = this.air.u
    a.uPx.value = R.H / 2 / Math.tan((R.camera.fov * Math.PI) / 360)
    a.uAmb.value.copy(R.look.hor).multiplyScalar(this.winter ? 0.8 : 0.25)
    a.uSunC.value.copy(R.look.sun).multiplyScalar(R.look.si * (this.winter ? 0.4 : 0.3))
  }
  update(dt, inp = {}) {
    const W = this.world,
      R = this.R
    this.inp = inp
    this.time = (this.time || 0) + dt
    this.n++
    U.uTime.value = this.time
    U.uWind.value = 0.8 + 0.5 * Math.sin(this.time * 0.13) + 0.25 * Math.sin(this.time * 0.41)
    this.cool = Math.max(0, (this.cool || 0) - dt)
    // время суток перетекает плавно
    if (Math.abs(this.hour - this.target) > 0.004) {
      const d = this.target - this.hour
      this.hour += Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(0.12, Math.abs(d) * 0.35))
      if (Math.abs(this.hour - this.envH) > 0.35) {
        this.envH = this.hour
        R.environment()
        for (const r of W.rooms) r.dirty = Math.max(r.dirty, 1)
      }
    }
    if (this.kickT > 0) this.kickT -= dt
    this.body.root.visible = !this.menu
    if (!this.menu) this.player.update(dt, inp)
    this.swings(dt, inp)
    rides(W, dt, this.time, (n, p, v, r) => this.sfx(n, p, v, r))
    W.update(dt)
    for (const n of this.npcs) {
      n.update(dt, this.n)
      if (n.leaving && (n.dist > 18 || this.dark)) (n.leaving = false), (n.hidden = !n.d.when(this.s) || (this.s.away || []).includes(n.id)), !n.hidden && n.reset()
    }
    this.physBall(dt)
    this.physSnow(dt)
    this.life(dt)
    this.puffs.update(dt)
    this.onTick?.(dt)
    // комната
    const c = R.camera.position,
      r = this.find(c)
    if (r !== this.room) {
      const was = this.room
      this.room = r
      this.sound.zone(r?.name || 'out')
      if (r) {
        if (r.dirty || !r.rt) this.probe(r, r.rt ? 1 : 2)
        else W.zones[r.zone].setEnv(r.rt.texture)
        this.body.mesh.material.envMap = r.rt.texture
      } else this.body.mesh.material.envMap = R.outEnv
      if (this.s && !this.menu) this.bodyFor(this.s)
      this.lampsFor(r)
      if (was === undefined) R.indoor = r ? 1 : 0
    } else if (r && r.dirty && this.n % 6 === 0) this.probe(r)
    R.light(this.winter, this.hour, c, !!r, dt)
    if (this.winter && !r && (this.br = (this.br ?? 2) - dt) < 0 && !this.menu) {
      this.br = this.player.v.length() > 2 ? 1.1 : 2.8
      const d = V(0, 0, -1).applyQuaternion(R.camera.quaternion)
      this.breath(c.clone().add(V(0, -0.13, 0)), d)
    }
    this.sync(dt)
    this.snow?.update(dt)
    this.sound.listen(R.camera)
  }
  // герой освещён лампами той зоны, где стоит
  lampsFor(r) {
    const z = this.world.zones[r?.zone || 'out'],
      m = this.body.mat
    if (m.userData.zone === z.name) return
    m.userData.zone = z.name
    Object.assign(m.userData.shader?.uniforms || {}, z.lamps.u)
    m.userData.lamps = z.lamps.u
  }
  render(dt) {
    this.R.render(dt)
  }
}
export { FL, FORT, BIRCH, hit, sample }
