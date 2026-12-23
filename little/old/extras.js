import { pi, canvas, T } from './kit.js'

export function television(k) {
  const { round, box, card, hit, solid, pole, rod, light, moves } = k
  const casing = 0x3c3934
  box(1.178, 0.58, 2.526, 1.128, 1.16, 0.621, 0x875433)
  solid(1.178, 2.526, 1.128, 0.621)
  for (let z of [0.3, 0.816]) box(1.18, z, 2.204, 1.014, 0.441, 0.047, 0x643829)
  round(1.178, 1.527, 2.526, 1.045, 0.728, 0.55, casing)
  for (let j of [-1, 1]) rod([1.178, 1.84, 2.477], [1.178 + j * 0.299, 2.36, 2.477], 0.012, 0x5d5c51)
  let on = false
  const tex = canvas(256, 192, (c) => {
    c.fillStyle = '#192124'
    c.fillRect(0, 0, 256, 192)
  })
  card(1.239, 1.536, 2.235, 0.779, 0.53, k.flat(0xffffff, tex), pi)
  for (let y of [1.694, 1.545, 1.396]) pole(0.762, y, 2.23, 0.068, 0.037, 0.068, 0x847968).rotation.x = pi / 2
  const lit = light(1.18, 1.53, 2.01, 0x81baff, 0, 1.8)
  hit('tv', 'Телевизор', 1.198, 1.5, 2.204, 1.41, {
    toggle() {
      on = !on
      lit.intensity = on ? 0.78 : 0
      if (!on) {
        let c = tex.image.getContext('2d')
        c.fillStyle = '#192124'
        c.fillRect(0, 0, 256, 192)
        tex.needsUpdate = true
      }
    },
  })
  let elapsed = 0
  moves.push((t, d) => {
    if (!on || (elapsed += d) < 0.076) return
    elapsed = 0
    const c = tex.image.getContext('2d')
    c.fillStyle = '#468b45'
    c.fillRect(0, 0, 256, 192)
    c.strokeStyle = '#c1e39a'
    c.strokeRect(7, 14, 242, 160)
    c.strokeRect(127, 14, 1, 160)
    c.beginPath()
    c.arc(128, 94, 32, 0, 2 * pi)
    c.stroke()
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? '#d34426' : '#ecca35'
      c.fillRect(23 + i * 14 + 25 * Math.sin(t + i), 85 + 59 * Math.cos(t * 0.58 + i * 4), 8, 13)
    }
    c.fillStyle = '#eee'
    c.fillRect(121 + 87 * Math.sin(t), 94 + 54 * Math.cos(t * 2), 6, 6)
    c.font = 'bold 14px Arial'
    c.fillText('ПОВТОР    1 : 0', 14, 16)
    c.fillStyle = '#11263333'
    for (let i = 0; i < 192; i += 3) c.fillRect(0, i, 256, 1)
    tex.needsUpdate = true
  })
}
export function fridge(k) {
  const { group, box, round, card, sign, solid, hit, scene, moves, pole } = k
  const x = 4.34,
    z = 2.14,
    white = 0xf6efda
  const g = group(x, 0, z, pi)
  round(0, 1, 0, 1.07, 2.04, 1.03, white, g)
  box(0, 1.25, 0.515, 0.913, 1.34, 0.04, 0xcacfc2, g)
  for (let j = 0; j < 3; j++) {
    box(0, 0.633 + j * 0.41, 0.603, 0.938, 0.041, 0.199, white, g)
    for (let i = -1; i <= 1; i++)
      pole(i * 0.264, 0.798 + j * 0.41, 0.592, 0.161, 0.283, 0.166, [0x658130, 0xb44119, 0xf6d682][i + 1], g)
  }
  box(0, 0.302, 0.645, 1.04, 0.544, 0.139, white, g)
  const hinge = group(x + 0.526, 0, z - 0.726, pi, scene)
  round(0.526, 1.297, 0, 1.064, 1.428, 0.119, white, hinge)
  box(0.887, 1.234, 0.09, 0.055, 0.381, 0.084, 0x55544b, hinge)
  card(0.328, 1.587, 0.067, 0.4, 0.233, sign('СОЧИ', '#5098b1', 'white'), 0, hinge)
  solid(x, z - 0.105, 1.08, 1.34)
  let open = false
  const l = k.light(x, 1.15, 1.21, 0xffffba, 0, 1.7)
  hit('fridge', 'Холодильник', x, 1.25, 1.4, 1.485, {
    toggle() {
      open = !open
      l.intensity = open ? 0.92 : 0
    },
  })
  moves.push((t, d) => (hinge.rotation.y += ((open ? 1.616 : pi) - hinge.rotation.y) * Math.min(d * 7, 1)))
}
