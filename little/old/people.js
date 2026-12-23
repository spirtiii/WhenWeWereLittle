import { pi, T, clamp } from './kit.js'
export function person(k, x, z, shirt, options = {}) {
  const { scene, group, egg, round, rod, shade, moves, pole } = k
  const {
    adult = false,
    coat = false,
    me = false,
    walk = 0,
    angle = 0,
    hair = 0x523222,
    girl = false,
  } = options
  const root = group(x, 0, z, angle, scene),
    body = group(0, 0, 0, 0, root)
  root.scale.setScalar(adult ? 1.19 : 1)
  const skin = 0xf5b389,
    dark = 0x252632,
    pants = coat ? 0x303743 : 0x365679
  const torso = round(0, 0.866, 0, 0.385, 0.48, 0.235, shirt, body)
  if (!me) {
    egg(0, 1.076, 0, 0.247, 0.057, 0.237, 0xf5dfbd, body)
    if (adult && girl && !coat) {
      const skirt = new T.Mesh(new T.CylinderGeometry(0.171, 0.258, 0.44, 18), k.mat(0x443746))
      skirt.castShadow = true
      skirt.position.y = 0.534
      skirt.scale.z = 0.72
      body.add(skirt)
      for (let h of [0.809, 0.886, 0.963]) egg(0, h, 0.119, 0.022, 0.022, 0.012, 0xf8cd82, body)
    } else if (!coat) {
      k.box(0, 0.924, 0.117, 0.18, 0.065, 0.013, 0xffefd4, body)
      k.box(0, 0.859, 0.117, 0.184, 0.023, 0.013, 0xffefd4, body)
    }
  }
  egg(0, 1.1, 0, 0.16, 0.22, 0.15, skin, body)
  if (!me) {
    const head = group(0, 1.28, 0, 0, body)
    egg(0, 0, 0, 0.314, 0.371, 0.305, skin, head)
    egg(0, 0.06, -0.035, 0.345, 0.32, 0.32, hair, head)
    egg(-0.06, 0.099, 0.085, 0.245, 0.109, 0.147, hair, head).rotation.z = 0.34
    if (girl) {
      egg(0, -0.076, -0.131, 0.36, 0.48, 0.16, hair, head)
      for (let i of [-1, 1]) egg(i * 0.141, -0.051, 0, 0.086, 0.37, 0.15, hair, head)
    }
    for (let i of [-1, 1]) {
      egg(i * 0.145, 0, 0, 0.055, 0.086, 0.05, skin, head)
      egg(i * 0.061, 0.003, 0.138, 0.025, 0.037, 0.019, dark, head)
      egg(i * 0.061, 0.04, 0.131, 0.055, 0.01, 0.015, hair, head)
      egg(i * 0.083, -0.04, 0.119, 0.047, 0.021, 0.01, 0xec9375, head)
    }
    egg(0, -0.028, 0.149, 0.032, 0.03, 0.021, skin, head)
    for (let j = -2; j <= 2; j++)
      egg(j * 0.014, -0.073 + 0.0021 * j * j, 0.141, 0.018, 0.009, 0.009, 0x904537, head)
    if (coat) {
      const puff = k.glow(x, adult ? 1.46 : 1.246, z, 0.2, 0xd4e7ff, 0.27)
      moves.push((t) => {
        let u = (t * 0.44 + x + 20) % 1
        puff.position.x = root.position.x + Math.sin(root.rotation.y) * (0.24 + u * 0.36)
        puff.position.z = root.position.z + Math.cos(root.rotation.y) * (0.24 + u * 0.36)
        puff.position.y = (adult ? 1.46 : 1.214) + u * 0.21
        puff.scale.setScalar(0.09 + u * 0.55)
        puff.material.opacity = 0.31 * Math.sin(pi * u)
      })
    }
    if (coat) {
      egg(0, 0.135, -0.013, 0.387, 0.245, 0.39, shirt, head)
      pole(0, 0.097, 0, 0.378, 0.073, 0.37, shirt, head)
      egg(0, 0.25, 0, 0.08, 0.08, 0.08, 0xffcb56, head)
      egg(0, 1.1, 0, 0.393, 0.128, 0.33, 0xe6a13e, body)
    }
    moves.push((t) => {
      head.rotation.y = 0.23 * Math.sin(t * 1.2 + x)
      head.rotation.z = 0.04 * Math.cos(t + x)
    })
  } else {
    torso.position.z = -0.048
    root.rotation.y = pi
  }
  const legs = [],
    arms = [],
    feet = []
  for (let i of [-1, 1]) {
    const leg = group(0.098 * i, 0.68, 0, 0, body),
      arm = group(0.22 * i, 1.02, 0, 0, body)
    const calf = group(0, -0.315, 0, 0, leg),
      foot = group(0, -0.291, 0, 0, calf)
    feet.push({ calf, foot })
    round(0, -0.153, 0, 0.166, 0.36, 0.179, pants, leg)
    egg(0, -0.137, 0, 0.137, 0.346, 0.145, coat || adult ? pants : skin, calf)
    round(0, 0.044, 0, 0.145, 0.126, 0.17, coat || adult ? dark : 0xf9ead9, foot)
    round(0, 0, 0.045, 0.156, 0.118, 0.254, coat || adult ? dark : 0xad3422, foot)
    round(0, -0.051, 0.045, 0.16, 0.04, 0.277, coat || adult ? 0x201e1c : 0xedddbc, foot)
    egg(0, -0.081, 0, 0.162, 0.26, 0.185, shirt, arm)
    egg(0, -0.254, 0.012, 0.112, 0.317, 0.113, coat ? shirt : skin, arm)
    egg(0, -0.436, 0.04, 0.102, 0.164, 0.119, coat ? dark : skin, arm)
    arms.push(arm)
    legs.push(leg)
  }
  if (!me) shade(0, coat ? 0.082 : 0.028, 0, 1.65, 1.09, root)
  let phase = 0
  function pose(t, speed, dt, reach = 0, crouch = 0, air = 0, bike = false) {
    phase += speed * dt * 3.1
    const s = Math.sin(phase) * Math.min(speed, 0.95)
    body.position.y = 0.006 * Math.sin(3 * t + x) + Math.abs(s) * 0.042
    legs.forEach((leg, i) => {
      // Sagittal two-link inverse kinematics, solving for ankle targets.
      const { calf, foot } = feet[i],
        a = phase + i * pi
      const stride = Math.min(speed, 0.95),
        forward = bike ? 0.14 + 0.119 * Math.sin(a) : 0.213 * Math.sin(a) * stride
      let drop = bike
        ? 0.322 + 0.122 * Math.cos(a)
        : 0.601 - 0.079 * Math.max(0, Math.cos(a)) * stride - air * 0.11 - crouch * 0.18
      if (me && k.height) {
        const y = k.height(
          root.position.x + Math.sin(root.rotation.y) * forward,
          root.position.z + Math.cos(root.rotation.y) * forward,
        )
        drop -= clamp(y - root.position.y, 0, 0.15)
      }
      const bend = Math.acos(
        clamp((drop * drop + forward * forward - 0.315 ** 2 - 0.291 ** 2) / (2 * 0.315 * 0.291), -1, 1),
      )
      leg.rotation.x =
        -Math.atan2(forward, drop) - Math.atan2(0.291 * Math.sin(bend), 0.315 + 0.291 * Math.cos(bend))
      calf.rotation.x = bend
      foot.rotation.x = -leg.rotation.x - bend
      arms[i].rotation.x = bike ? -1.27 : (i ? 1 : -1) * s * 0.35 - (i ? reach * 1.58 : 0.057)
      arms[i].rotation.z = (i ? 1 : -1) * (0.08 + 0.06 * Math.cos(t * 2 + x))
    })
  }
  if (!me)
    moves.push((t, dt, pos) => {
      if (walk) {
        root.position.x = x + walk * Math.sin(0.28 * t)
        root.rotation.y = (Math.sign(Math.cos(0.28 * t)) * pi) / 2
      } else if (Math.hypot(pos.x - x, pos.z - z) < 4) root.rotation.y = Math.atan2(pos.x - x, pos.z - z)
      pose(t, walk ? 1.2 : 0, dt)
    })
  return { root, pose, arms }
}
