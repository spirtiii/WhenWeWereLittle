let ctx,
  master,
  noise,
  wind,
  vol = 0.5,
  place,
  winter,
  phase = 0,
  count = 0
function tone(f, d, g, pan = 0, to = f) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    p = ctx.createStereoPanner(),
    t = ctx.currentTime
  o.connect(v).connect(p).connect(master)
  p.pan.value = pan
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(to, t + d)
  v.gain.setValueAtTime(0, t)
  v.gain.linearRampToValueAtTime(g, t + 0.018)
  v.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.start()
  o.stop(t + d)
}
function rustle(f, g, d) {
  const a = ctx.createBufferSource(),
    b = ctx.createBiquadFilter(),
    v = ctx.createGain()
  a.buffer = noise
  b.type = 'bandpass'
  b.frequency.value = f
  a.connect(b).connect(v).connect(master)
  a.loop = true
  a.start(0, Math.random() * 2)
  v.gain.value = g
  if (d) {
    v.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d)
    a.stop(ctx.currentTime + d)
  }
  return v.gain
}
export function audio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = vol
  master.connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  let a = noise.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  wind = rustle(388, 0.068)
  setInterval(() => {
    const i = count++ % 32
    let melody = [
      64, 71, 76, 78, 79, 0, 76, 71, 62, 69, 74, 76, 78, 0, 74, 69, 60, 67, 71, 74, 76, 0, 71, 67, 59, 66, 69,
      74, 71, 0, 0, 0,
    ]
    const n = melody[i]
    let f = 440 * 2 ** ((n - (winter ? 5 : 0) - 69) / 12)
    if (n) {
      tone(f, 2.38, 0.053, Math.sin(i) * 0.27)
      tone(f * 2, 1.3, 0.014)
      if (!(i % 8)) tone(f / 4, 4, 0.082)
    }
    if (!winter && i % 7 === 1 && place !== 'shop') {
      let pan = Math.random() * 1.7 - 0.85
      tone(2350, 0.21, 0.036, pan, 3460)
      setTimeout(() => tone(3200, 0.19, 0.027, pan, 1980), 229)
    }
    if (place === 'yard' && i % 13 === 7) rustle(132, 0.225, 3.8)
    wind.setTargetAtTime(
      (place === 'yard' ? 0.139 : 0.042) * (winter ? 1.67 : 1) * (0.87 + Math.sin(++phase * 0.26) * 0.36),
      ctx.currentTime,
      0.51,
    )
  }, 578)
}
export function volume(v) {
  vol = v
  if (master) master.gain.value = v
  if (!v) window.speechSynthesis?.cancel()
}
export function ambience(s) {
  place = s.zone
  winter = s.winter
}
export function voice(line) {
  if (!vol || !window.speechSynthesis) return
  const v = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ru'))
  if (!v) return
  speechSynthesis.cancel()
  const a = new SpeechSynthesisUtterance(line)
  a.lang = 'ru-RU'
  a.voice = v
  a.volume = vol
  a.rate = 1.04
  speechSynthesis.speak(a)
}
export function sound(kind) {
  if (!ctx || !vol) return
  if (kind === 'snow' || kind === 'ice') {
    rustle(kind === 'ice' ? 4120 : 2108, 0.48, 0.27)
    tone(166, 0.134, 0.078, 0, 78)
  } else if (kind === 'step' || kind === 'echo') {
    rustle(403, 0.156, 0.159)
    tone(125, 0.137, 0.103, 0, 57)
    if (kind === 'echo') setTimeout(() => tone(125, 0.229, 0.046, -0.39, 58), 118)
  } else if (kind === 'door') {
    tone(249, 0.341, 0.073, 0, 133)
    rustle(389, 0.382, 0.469)
  } else tone(688, 0.156, 0.062, 0, 781)
}
