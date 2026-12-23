// Звук: объёмные источники, эхо подъезда и комнат, атмосфера по месту и погоде, голоса с субтитрами, музыка
import * as THREE from 'three'
import { pack, bytes } from './assets.js'
const PK = {}
let X, out, fx, wet, dry, mus, amb, voi
const buf = {},
  imp = {}
export const vol = { master: 0.8, music: 0.5, voice: 1 }
export function context() {
  if (X) {
    if (X.state === 'suspended') X.resume()
    return X
  }
  X = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
  const lim = X.createDynamicsCompressor()
  lim.threshold.value = -12
  lim.knee.value = 8
  lim.ratio.value = 8
  lim.attack.value = 0.002
  out = X.createGain()
  out.connect(lim).connect(X.destination)
  const bus = () => {
    const g = X.createGain()
    g.connect(out)
    return g
  }
  fx = X.createGain()
  dry = bus()
  fx.connect(dry)
  wet = X.createGain()
  mus = bus()
  amb = bus()
  voi = X.createGain()
  voi.connect(dry)
  // импульсы помещений: длина, глухость, раннее отражение
  for (const [n, t, lp, pre] of [
    ['out', 0.9, 1500, 0.06],
    ['flat', 0.38, 4200, 0.006],
    ['stairs', 2.3, 3800, 0.014],
    ['shop', 0.95, 3600, 0.02],
    ['school', 1.35, 3600, 0.016],
  ]) {
    const L = Math.floor((t + pre) * X.sampleRate),
      b = X.createBuffer(2, L, X.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      let y = 0
      const k = 1 - Math.exp((-2 * Math.PI * lp) / X.sampleRate)
      let e = 0
      for (let i = Math.floor(pre * X.sampleRate); i < L; i++) {
        const q = i / X.sampleRate - pre
        y += k * ((Math.random() * 2 - 1) * Math.exp((-6.9 * q) / t) - y)
        if (Math.random() < 0.0008 && q < 0.07) y += (Math.random() - 0.5) * 2
        d[i] = y
        e += y * y
      }
      for (let i = 0; i < L; i++) d[i] /= Math.sqrt(e)
    }
    const c = X.createConvolver(),
      g = X.createGain()
    c.normalize = false
    c.buffer = b
    g.gain.value = 0
    wet.connect(c)
    c.connect(g).connect(out)
    imp[n] = g
  }
  volume()
  return X
}
export function volume() {
  if (!X) return
  out.gain.setTargetAtTime(vol.master, X.currentTime, 0.05)
  mus.gain.setTargetAtTime(vol.music * 1.1, X.currentTime, 0.1)
  voi.gain.setTargetAtTime(vol.voice, X.currentTime, 0.05)
}
export async function loadAudio() {
  let ok
  // голоса нужны уже в первой сцене, музыка и атмосфера могут догнать
  S.ready = new Promise((r) => (ok = r))
  for (const n of ['sfx', 'voice', 'amb', 'music']) {
    try {
      PK[n] = await pack(n)
    } catch (e) {
      console.warn(e)
    }
    if (n === 'sfx') {
      S.groups = {}
      for (const k in PK.sfx?.head || {}) (S.groups[k.replace(/\.\d+$/, '')] ??= []).push(k)
      if (S.season !== undefined) S.warm(S.season)
    }
    if (n === 'voice') ok()
  }
}
function sample(p, n) {
  return (buf[p + n] ??= (async () => {
    if (!PK[p]?.head[n]) return null
    const b = bytes(PK[p], n)
    try {
      return await context().decodeAudioData(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
    } catch {
      return null
    }
  })())
}
const ZONE = { flat: ['flat', 0.5], stairs: ['stairs', 0.85], cellar: ['stairs', 0.6], shop: ['shop', 0.55], school: ['school', 0.7], out: ['out', 0.16] }
export const S = {
  groups: {},
  last: {},
  loops: {},
  ear: new THREE.Vector3(),
  pan(p) {
    const n = X.createPanner()
    n.panningModel = 'HRTF'
    n.distanceModel = 'inverse'
    n.refDistance = 2.2
    n.rolloffFactor = 1.25
    n.maxDistance = 120
    n.positionX.value = p.x
    n.positionY.value = p.y
    n.positionZ.value = p.z
    return n
  },
  // p: точка мира, объект (звук едет вместе с ним) или null — у самого уха
  async play(name, { p = null, v = 1, r = 1, bus, lp } = {}) {
    if (!X || X.state !== 'running') return
    const g = S.groups[name]
    if (!g) return
    let i = (Math.random() * g.length) | 0
    if (g.length > 1 && i === S.last[name]) i = (i + 1) % g.length
    S.last[name] = i
    const pos = p?.isObject3D ? p.position : p
    if (pos && pos.distanceTo(S.ear) > 75) return
    const b = await sample('sfx', g[i])
    if (!b) return
    const s = X.createBufferSource(),
      a = X.createGain()
    s.buffer = b
    s.playbackRate.value = r
    a.gain.value = v
    s.connect(a)
    let o = a
    if (lp) {
      const f = X.createBiquadFilter()
      f.frequency.value = lp
      o = o.connect(f)
    }
    if (pos) {
      const n = S.pan(pos)
      o = o.connect(n)
      if (p.isObject3D) {
        const t = setInterval(() => (n.positionX.setTargetAtTime(p.position.x, X.currentTime, 0.05), n.positionZ.setTargetAtTime(p.position.z, X.currentTime, 0.05)), 60)
        s.onended = () => clearInterval(t)
      }
    }
    o.connect(bus || fx)
    if (!bus) o.connect(wet)
    s.start()
    return { stop: (t = 0.2) => (a.gain.setTargetAtTime(0, X.currentTime, t / 3), s.stop(X.currentTime + t * 2)), dur: b.duration / r }
  },
  // петля атмосферы: громкость плавно едет к заданной
  async loop(name, v, { p, lp = 20000, kind = 'amb', t = 1.4 } = {}) {
    if (!X) return
    let l = S.loops[name]
    if (!l) {
      if (v <= 0.001) return
      l = S.loops[name] = { g: X.createGain(), f: X.createBiquadFilter(), v: 0 }
      l.g.gain.value = 0
      l.f.type = 'lowpass'
      const b = await sample(kind, name)
      if (!b) return
      const s = X.createBufferSource()
      s.buffer = b
      s.loop = true
      s.loopStart = 0.15
      s.loopEnd = b.duration - 0.15
      let o = s.connect(l.f).connect(l.g)
      if (p) {
        o = o.connect((l.n = S.pan(p)))
        o.connect(wet)
      }
      o.connect(kind === 'music' ? mus : amb)
      s.start(0, 0.15 + (kind === 'music' ? 0 : Math.random() * (b.duration - 1)))
      l.s = s
      v = l.want ?? v
      lp = l.lp ?? lp
    }
    l.want = v
    l.lp = lp
    l.g.gain.setTargetAtTime(v, X.currentTime, t / 2.5)
    l.f.frequency.setTargetAtTime(lp, X.currentTime, 0.3)
    clearTimeout(l.kill)
    if (v <= 0.001 && kind === 'music')
      l.kill = setTimeout(() => {
        l.s?.stop()
        delete S.loops[name]
      }, t * 3000 + 500)
  },
  listen(cam) {
    if (!X) return
    const L = X.listener,
      p = cam.position,
      e = cam.matrixWorld.elements,
      t = X.currentTime
    S.ear.copy(p)
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.02)
      L.positionY.setTargetAtTime(p.y, t, 0.02)
      L.positionZ.setTargetAtTime(p.z, t, 0.02)
      L.forwardX.setTargetAtTime(-e[8], t, 0.02)
      L.forwardY.setTargetAtTime(-e[9], t, 0.02)
      L.forwardZ.setTargetAtTime(-e[10], t, 0.02)
      L.upX.value = 0
      L.upY.value = 1
      L.upZ.value = 0
    } else {
      L.setPosition(p.x, p.y, p.z)
      L.setOrientation(-e[8], -e[9], -e[10], 0, 1, 0)
    }
    if (S.voicePan && S.voiceAt) {
      const q = S.voiceAt()
      S.voicePan.positionX.setTargetAtTime(q.x, t, 0.05)
      S.voicePan.positionY.setTargetAtTime(q.y, t, 0.05)
      S.voicePan.positionZ.setTargetAtTime(q.z, t, 0.05)
    }
  },
  zone(room) {
    if (!X) return
    const z = { hero: 'flat', kitchen: 'flat', hall: 'flat', living: 'flat', bath: 'flat', stairs: 'stairs', cellar: 'cellar', shop: 'shop', class: 'school', schoolhall: 'school' }[room] || 'out'
    S.where = z
    for (const k in imp) imp[k].gain.setTargetAtTime(k === ZONE[z][0] ? ZONE[z][1] : 0, X.currentTime, 0.12)
  },
  // реплика: возвращает { dur, done, level(), stop() }
  async speak(id, { at, phone, v = 1, lp, free } = {}) {
    if (!X || X.state !== 'running') return null
    const b = await sample('voice', id)
    if (!b) return null
    const s = X.createBufferSource(),
      g = X.createGain(),
      an = X.createAnalyser(),
      d = new Float32Array(512)
    s.buffer = b
    g.gain.value = v * (at ? 1.15 : 0.85)
    an.fftSize = 512
    let o = s.connect(g)
    o.connect(an)
    if (phone) {
      const h = X.createBiquadFilter(),
        l = X.createBiquadFilter(),
        w = X.createWaveShaper(),
        c = new Float32Array(257)
      h.type = 'highpass'
      h.frequency.value = 380
      l.frequency.value = 3000
      for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.6) * 0.8
      w.curve = c
      o = o.connect(h).connect(l).connect(w)
    }
    if (lp) {
      const f = X.createBiquadFilter()
      f.frequency.value = lp
      o = o.connect(f)
    }
    let pn = null
    if (at) {
      pn = S.pan(at())
      pn.refDistance = 2.6
      pn.rolloffFactor = 0.9
      o = o.connect(pn)
      o.connect(wet)
      if (!free) (S.voicePan = pn), (S.voiceAt = at)
    }
    o.connect(voi)
    let end
    const done = new Promise((ok) => (end = ok))
    s.onended = () => {
      if (S.voicePan === pn) S.voicePan = null
      end()
    }
    s.start()
    return {
      dur: b.duration,
      done,
      level() {
        an.getFloatTimeDomainData(d)
        let q = 0
        for (const x of d) q += x * x
        return Math.min(1, Math.sqrt(q / 512) * 5.2)
      },
      stop: () => s.stop(),
    }
  },
  async music(name, v = 1) {
    if (!X || S.song === name) return
    const old = S.song
    S.song = name
    if (old) S.loop(old, 0, { kind: 'music', t: 3 })
    if (name) S.loop(name, v, { kind: 'music', t: 3.5 })
  },
  duck(on) {
    if (X) mus.gain.setTargetAtTime(vol.music * (on ? 0.5 : 1.1), X.currentTime, 0.4)
  },
  async preload(ids) {
    for (const i of ids) await sample('voice', i)
  },
  // шаги, мяч и двери должны звучать с первого раза, поэтому распакованы заранее
  async warm(winter) {
    S.season = winter
    if (!X) return
    const L = winter ? ['step_snow', 'step_ice', 'snowhit'] : ['step_grass', 'step_gravel', 'step_asphalt', 'kick']
    await Promise.all([...L, 'step_wood', 'step_tile', 'step_stone', 'door_wood', 'door_steel', 'switch'].flatMap((n) => (S.groups[n] || []).map((i) => sample('sfx', i))))
  },
  tone(f, t = 0.08, v = 0.1, type = 'square') {
    if (!X) return
    const o = X.createOscillator(),
      g = X.createGain()
    o.type = type
    o.frequency.value = f
    g.gain.setValueAtTime(v, X.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0005, X.currentTime + t)
    o.connect(g).connect(out)
    o.start()
    o.stop(X.currentTime + t)
  },
}
// Атмосфера: что слышно именно здесь, именно сейчас
let next = 3,
  drip = 1
export function ambience(G, dt) {
  if (!X || !G.world) return
  const w = G.winter,
    h = G.hour,
    r = G.room?.name,
    z = S.where || 'out',
    out = z === 'out',
    eve = w ? 1 : THREE.MathUtils.smoothstep(h, 19.6, 21),
    air = z === 'flat' ? G.world.panes.reduce((a, p, i) => Math.max(a, p.a * (r === ['hero', 'kitchen', 'living'][i] ? 1 : 0.45)), 0) : 0,
    cave = z === 'cellar',
    open = out ? 1 : cave ? 0.02 : z === 'flat' ? 0.1 + 0.8 * air : z === 'stairs' ? 0.22 : 0.08,
    lp = out ? 20000 : z === 'flat' ? 800 + 9000 * air * air : 900
  const o = { lp }
  if (!w) {
    S.loop('summer', open * (1 - eve * 0.85) * 1.1, o)
    S.loop('swifts', open * (1 - eve) * (h > 7 ? 0.7 : 0.2), o)
    S.loop('kids', open * (h > 8 && h < 20.7 ? 0.85 : 0), o)
    S.loop('crickets', open * eve * 1.1, o)
    S.loop('nightcity', open * eve * 0.7, o)
  } else {
    S.loop('winter', open * (0.5 + 0.25 * Math.sin((G.time || 0) * 0.12)), o)
    S.loop('nightcity', open * 0.35, o)
    S.loop('blizzard', open * (G.storm || 0), o)
  }
  S.loop('clock', z === 'flat' ? 0.8 : 0)
  S.loop('radiator', cave ? 1.1 : z === 'flat' && w ? 0.7 : 0)
  S.loop('fridge', r === 'kitchen' ? 0.8 : z === 'flat' ? 0.2 : 0)
  S.loop('stairs', z === 'stairs' ? 1 : cave ? 0.7 : 0)
  S.loop('market', z === 'shop' ? 1 : 0)
  S.loop('school', z === 'school' ? (r === 'class' ? 0.35 : 1) : 0)
  S.loop('pcfan', G.pcOn && r === 'hero' ? 0.8 : 0)
  S.loop('tv', G.tvOn && z === 'flat' ? (r === 'living' ? 0.9 : 0.25) : 0, { lp: r === 'living' ? 7000 : 900 })
  S.loop('wheels', G.player?.mode === 'bike' ? Math.min(0.7, Math.abs(G.player.sp || 0) * 0.13) : 0, { t: 0.4 })
  // редкие далёкие звуки
  // в подвале капает
  if (cave && (drip -= dt) < 0) (drip = 0.7 + Math.random() * 1.5), S.play('tap_drop', { p: new THREE.Vector3(206.8, 1.2, 6.3), v: 0.6, r: 0.9 + Math.random() * 0.25 })
  next -= dt
  if (next < 0 && !cave) {
    next = 9 + Math.random() * 17
    const a = Math.random() * 6.28,
      p = S.ear.clone().add(new THREE.Vector3(Math.cos(a) * 26, 3, Math.sin(a) * 26)),
      L = w ? ['crow', 'dogs1', 'train'] : ['dogs', 'pigeon', 'train', 'bikebell', 'carstart']
    const n = L[(Math.random() * L.length) | 0]
    S.play(n, { p, v: (n === 'train' ? 1.6 : 1.1) * (out ? 1 : 0.35), lp: out ? 6000 : 800 })
  }
}
