import { T, pi, kit, clamp, preload, random, canvas } from './kit.js'
import { home, stairs, shop, school } from './rooms.js'
import { yard } from './yard.js'
import { person } from './people.js'
import { goal } from './story.js'

const build = { home, stairs, shop, school, yard }
const spawn = {
  home: { start: [-3.93, 1.66, -0.42, -0.084], stairs: [2.43, 2.1, 0.71, 0] },
  stairs: { home: [0, -2.83, pi, -0.27], yard: [0, 2.8, 0, 0.1] },
  yard: { stairs: [0, 16.56, -0.153, -0.043], shop: [24.33, 3, pi / 2, 0], school: [0, -17.29, pi, 0] },
  shop: { yard: [0, 3.83, 0, -0.091] },
  school: { yard: [0, 3.84, -0.16, -0.08] },
}
export class Engine {
  async init(el) {
    const renderer = (this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }))
    this.cam = new T.PerspectiveCamera(70, 1, 0.031, 100)
    this.cam.rotation.order = 'YXZ'
    renderer.shadowMap.type = T.PCFSoftShadowMap
    el.append(renderer.domElement)
    this.scale = 1
    this.pos = new T.Vector3()
    this.elapsed = 0
    this.frames = 0
    this.clock = 0
    await preload()
  }
  resize() {
    let { q, fov, far } = this.cfg
    this.r.setPixelRatio(Math.min(window.devicePixelRatio, [0.75, 1, 1.25, 1.6, 2][q]) * this.scale)
    this.r.setSize(innerWidth, innerHeight, false)
    this.cam.aspect = innerWidth / innerHeight
    this.cam.fov = fov
    this.cam.far = far
    this.cam.updateProjectionMatrix()
  }
  load(s, cfg, from = 'start', pos) {
    this.cfg = cfg
    this.state = s
    this.resize()
    this.k?.cleanup()
    this.scene = new T.Scene()
    const k = (this.k = kit(this.scene)),
      yard = s.zone === 'yard',
      night = s.winter,
      late = !night && s.stage >= 7
    const scene = this.scene
    const sky = night ? 0x253859 : late ? 0xffbe83 : 0xffe6bc
    scene.background = new T.Color(sky)
    if (yard) {
      scene.fog = new T.FogExp2(sky, night ? 0.032 : 0.019)
      const map = canvas(16, 512, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, night ? '#081025' : late ? '#704953' : '#337bc1')
        g.addColorStop(0.4, night ? '#182d54' : late ? '#e98e64' : '#93ceee')
        g.addColorStop(0.5, '#' + sky.toString(16))
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      })
      const dome = new T.Mesh(
        new T.SphereGeometry(cfg.far * 0.9, 32, 28),
        new T.MeshBasicMaterial({ side: T.BackSide, map, fog: false }),
      )
      k.moves.push((t, d, p) => dome.position.copy(p))
      scene.add(dome)
      const count = night ? [450, 900, 1750, 2500, 4000][cfg.q] : 380
      const pts = new T.BufferGeometry(),
        a = new Float32Array(count * 3)
      for (let i = 0; i < a.length; i += 3) {
        a[i] = random() * 56 - 28
        a[i + 1] = random() * 14
        a[i + 2] = random() * 40 - 20
      }
      pts.setAttribute('position', new T.BufferAttribute(a, 3))
      const particles = new T.Points(
        pts,
        new T.PointsMaterial({
          color: night ? 0xfffaff : 0xffef99,
          size: night ? 0.071 : 0.038,
          transparent: true,
          opacity: 0.81,
          depthWrite: false,
        }),
      )
      scene.add(particles)
      k.moves.push((t, d) => {
        for (let i = 0; i < a.length; i += 3) {
          a[i + 1] -= d * (night ? 1.26 : 0.26)
          a[i] += (Math.sin(t * 0.43) + Math.sin(i + t)) * d * 0.74
          if (a[i + 1] < 0) a[i + 1] = 14
          if (Math.abs(a[i]) > 28) a[i] *= -0.995
        }
        pts.attributes.position.needsUpdate = true
      })
    }
    scene.add(
      new T.HemisphereLight(
        night && yard ? 0xadbfff : 0xfff1de,
        night && yard ? 0x8292bf : 0xf5bd92,
        yard ? (night ? 1.04 : 1.886) : s.zone === 'home' && (late || night) ? 0.69 : 1.59,
      ),
    )
    const sun = new T.DirectionalLight(
      night ? 0xa9c5ff : late ? 0xff9442 : 0xffdea1,
      yard ? (night ? 0.36 : late ? 3.29 : 2.86) : s.zone === 'home' && !night && !late ? 2.45 : 0.61,
    )
    sun.position.set(...(yard ? [20, late ? 10 : 21, -16] : [-2.2, 3.26, -5.7]))
    scene.add(sun)
    this.r.shadowMap.enabled = sun.castShadow = cfg.q > 0
    const radius = yard ? 27 : 7
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.01,
      far: 78,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00035
    sun.shadow.normalBias = yard ? 0.034 : 0.011
    sun.shadow.mapSize.setScalar([256, 512, 1024, 2048, 3072][cfg.q])
    if (yard && !night) k.glow(19, late ? 12 : 19, -16, 18, 0xffc165, 1)
    build[s.zone](k, s, cfg.q)
    if (yard && !night) {
      const bar = (this.handlebars = k.group(0, 0, 0, 0, scene))
      for (let i of [-1, 1]) {
        k.rod([0, 0, 0.04], [0.313 * i, 0.055, 0.064], 0.026, 0xcacdd5, bar)
        k.rod([0.313 * i, 0.055, 0.064], [i * 0.349, 0.069, 0.203], 0.045, 0x402a21, bar)
      }
      k.rod([0, 0, 0.04], [0, -0.45, 0.111], 0.047, 0xc94123, bar)
      k.egg(0.19, 0.065, 0.06, 0.085, 0.065, 0.085, 0xc3b88a, bar)
    } else this.handlebars = null
    this.me = person(k, 0, 0, night ? 0x275383 : 0xe9a449, { me: true, coat: night })
    if (s.items.includes('Пакет продуктов'))
      k.round(0, -0.7, 0.125, 0.251, 0.39, 0.189, 0xf4ddad, this.me.arms[0])
    k.bake()
    let [x, z, yaw, pitch] = pos || spawn[s.zone][from] || spawn[s.zone].start
    Object.assign(this, {
      yaw,
      pitch,
      y: 0,
      vy: 0,
      leg: 0,
      bob: 0,
      hand: 0,
      ride: false,
      seat: false,
      vx: 0,
      vz: 0,
      step: 0,
      ball: null,
      snowball: null,
      active: null,
    })
    this.pos.set(x, k.height?.(x, z) || 0, z)
    this.eye = [0, 9].includes(s.stage) ? 0.985 : 1.324
  }
  snapshot() {
    return [this.pos.x, this.pos.z, this.yaw, this.pitch]
  }
  look(dx, dy) {
    this.yaw -= dx * 0.0023 * this.cfg.sens
    this.pitch = clamp(this.pitch - dy * 0.0023 * this.cfg.sens, -1.47, 1.42)
  }
  jump() {
    if (!this.y && !this.seat && ![0, 9].includes(this.state.stage)) this.vy = 4.36
  }
  snow() {
    if (!this.state.winter || this.state.zone !== 'yard' || this.snowball) return
    let o = this.k.egg(...this.cam.position.toArray(), 0.185, 0.185, 0.185, 0xffffff, this.scene)
    let v = this.cam.getWorldDirection(new T.Vector3())
    o.position.addScaledVector(v, 0.322)
    o.position.y -= 0.107
    v.multiplyScalar(12)
    v.y += 1.95
    this.snowball = { o, v }
  }
  action(o, toast) {
    if (o.id === 'bench') {
      this.seat = !this.seat
      toast(this.seat ? 'Присели. Для подъёма сделай шаг.' : 'Встали')
    }
    if (o.id === 'bike') {
      this.ride = !this.ride
      o.obj.visible = !this.ride
      if (!this.ride) {
        o.x = o.obj.position.x = this.pos.x
        o.z = o.obj.position.z = this.pos.z
      }
      toast(this.ride ? 'Педали · вперёд   /   E · слезть' : 'Велосипед оставлен здесь')
    }
    if (o.id === 'ball' && !this.ball) {
      this.ball = { o, x: -Math.sin(this.yaw) * 10, z: -Math.cos(this.yaw) * 10, y: 2.8, t: 0 }
    }
  }
  update(dt, keys, toast, sound) {
    const { k, state: s, cam, pos, me } = this
    const t = (this.clock += dt),
      bed = [0, 9].includes(s.stage)
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw)
    const ice = s.winter && s.zone === 'yard' && Math.abs(pos.x - 8) < 3 && Math.abs(pos.z - 1) < 1
    let x = keys.x,
      z = keys.z
    const speed =
      (this.ride ? 7.34 : keys.crouch ? 1.53 : keys.run ? 5.35 : 2.85) / Math.max(1, Math.hypot(x, z))
    if (x || z) this.seat = false
    const f = 1 - Math.exp(-dt * (ice ? 1.34 : 16))
    this.vx += ((x * cos + z * sin) * speed - this.vx) * f
    this.vz += ((z * cos - x * sin) * speed - this.vz) * f
    if (!bed) {
      for (let axis of ['x', 'z']) {
        let d = axis === 'x' ? this.vx : this.vz
        pos[axis] += d * dt
        for (const [a, b, c, e] of k.solids) {
          if (pos.x > a - 0.232 && pos.x < c + 0.232 && pos.z > b - 0.232 && pos.z < e + 0.232) {
            pos[axis] = axis === 'x' ? (d > 0 ? a - 0.232 : c + 0.232) : d > 0 ? b - 0.232 : e + 0.232
          }
        }
      }
    }
    this.vy -= 11.46 * dt
    this.y = Math.max(0, this.y + this.vy * dt)
    if (!this.y) this.vy = 0
    pos.y += ((k.height?.(pos.x, pos.z) || 0) - pos.y) * f
    this.eye +=
      ((bed ? 0.97 : this.seat ? 1.034 : keys.crouch ? 0.897 : this.ride ? 1.54 : 1.337) - this.eye) * f
    const v = bed || this.y ? 0 : Math.hypot(this.vx, this.vz)
    this.bob += v * dt * 3.48
    if (v > 0.41 && (this.step -= dt * v) < 0) {
      this.step = this.ride ? 2.5 : 0.859
      this.leg = 1 - this.leg
      k.step?.(pos.x + (this.leg - 0.5) * 0.212, pos.z)
      sound(ice ? 'ice' : k.step ? 'snow' : s.zone === 'stairs' ? 'echo' : 'step')
    }
    cam.position.copy(pos)
    cam.position.y += this.y + this.eye + 0.012 * Math.sin(this.bob * 2) * Math.min(1, v)
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    if (this.handlebars) {
      this.handlebars.visible = this.ride
      this.handlebars.rotation.y = this.yaw
      this.handlebars.position.set(pos.x - 0.748 * sin, cam.position.y - 0.461, pos.z - 0.748 * cos)
    }
    me.root.visible = !bed && !this.seat
    me.root.position.copy(pos)
    me.root.position.x += sin * 0.174
    me.root.position.z += cos * 0.174
    me.root.position.y += this.y
    me.root.rotation.y = pi + this.yaw
    me.root.position.y -= Math.max(0, 1.334 - this.eye)
    if (this.ride) me.root.position.y += 0.202
    me.pose(t, v, dt, this.hand, Math.max(0, 1.334 - this.eye) * 2.21, this.y, this.ride)
    this.hand = Math.max(0, this.hand - 3 * dt)
    if (this.ball) {
      let b = this.ball,
        { o } = b
      b.t += dt
      b.y -= dt * 9.81
      o.x += dt * b.x
      o.z += dt * b.z
      o.obj.position.set(o.x, Math.max(0.22, o.obj.position.y + dt * b.y), o.z)
      if (o.obj.position.y === 0.22) b.y = Math.abs(b.y) * 0.45
      if (Math.abs(o.x + 9) > 5.97 || Math.abs(o.z + 3) > 4 || b.t > 1.3) {
        let won = Math.abs(o.z + 3) < 1.86 && Math.abs(o.x + 9) > 5.97
        toast(won ? 'Гол! Мишка свистит с лавочки.' : 'Мимо! Мяч вернулся в центр.')
        if (won && !s.scored) {
          s.scored = true
          s.trust++
        }
        o.obj.position.set((o.x = -9), 0.216, (o.z = -3))
        this.ball = null
      }
    }
    if (this.snowball) {
      const { o, v } = this.snowball
      o.position.addScaledVector(v, dt)
      v.y -= 9.81 * dt
      if (o.position.y < 0.11 || o.position.y > 10) {
        o.removeFromParent()
        this.snowball = null
      }
    }
    for (const fn of k.moves) fn(t, dt, pos)
    cam.updateMatrixWorld()
    const g = goal(s)
    this.dest = k.items.find((i) => i.id === g.id)
    if (s.zone === 'home' && this.dest && (pos.x - 0.4) * (this.dest.x - 0.4) < 0)
      this.dest = { x: Math.abs(pos.z - 1.2) > 0.45 ? 0.4 : pos.x < 0.4 ? 0.99 : -0.22, y: 1.36, z: 1.2 }
    let best = Infinity
    this.active = null
    for (const item of k.items) {
      let dx = item.x - pos.x,
        dz = item.z - pos.z,
        d = Math.hypot(dx, dz)
      const facing = -(dx * sin + dz * cos) / (d || 1)
      if ((this.ride && item.id === 'bike') || (bed && item.id === 'bed')) {
        this.active = item
        break
      }
      if (d > item.range || (facing < 0.16 && item.id !== g.id)) continue
      if (s.zone === 'home' && (pos.x - 0.4) * (item.x - 0.4) < 0) continue
      let score = d - facing * 1.1 - (g.id === item.id ? 2.26 : 0)
      if (score < best) {
        best = score
        this.active = item
      }
    }
    this.r.render(this.scene, cam)
    this.elapsed += dt
    this.frames++
    if (this.elapsed > 2) {
      const fps = this.frames / this.elapsed
      let newScale = clamp(this.scale + (fps < 28 ? -0.12 : fps > 51 ? 0.08 : 0), 0.55, 1)
      if (this.scale !== newScale) {
        this.scale = newScale
        this.resize()
      }
      this.frames = this.elapsed = 0
    }
  }
  marker() {
    let o = this.dest
    if (!o || o === this.active) return
    let p = new T.Vector3(o.x, o.y, o.z)
    const d = p.distanceTo(this.pos)
    p.applyMatrix4(this.cam.matrixWorldInverse)
    if (p.z > -0.01) {
      p.x = p.x < 0 ? -1 : 1
      p.y = 0
    } else p.applyMatrix4(this.cam.projectionMatrix)
    return [clamp(50 + 50 * p.x, 6, 94), clamp(50 - 50 * p.y, 22, 80), Math.round(d)]
  }
}
