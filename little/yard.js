import { pi, random, pick, T, clamp, canvas } from './kit.js'
import { person } from './people.js'
const red = 0xb73520,
  blue = 0x187687,
  yellow = 0xf5b22b,
  wood = 0x8e5732,
  iron = 0x353942,
  white = 0xfff9dd
export function yard(k, s, quality) {
  const {
    scene,
    tex,
    texture,
    mat,
    flat,
    card,
    box,
    round,
    rod,
    egg,
    pole,
    ring,
    shade,
    hit,
    solid,
    sign,
    light,
    glow,
    group,
    moves,
  } = k
  const snow = s.winter,
    evening = !snow && s.stage >= 7,
    dark = snow || evening
  for (let i of [-1, 1]) {
    solid(i * 26.2, 0, 0.4, 42)
    solid(0, i * 19.2, 53, 0.4)
  }
  const concrete = tex('concrete_c', 4, 1),
    asphalt = tex('asphalt_c', 10, 1, 0xcac0b9)
  const roof = snow ? white : iron
  if (snow) winterGround(k, quality)
  else {
    box(0, -0.139, 0, 85, 0.26, 75, tex('grass_c', 18, 15, 0xc3ac76)).castShadow = false
    for (let z of [14, -15]) box(0, -0.045, z, 57, 0.1, 4.6, asphalt).castShadow = false
    for (let x of [-18, 0, 18])
      box(x, -0.034, 0, 2.52, 0.092, 39, tex('concrete_c', 1, 12)).castShadow = false
    box(0, -0.027, 3, 56, 0.09, 2.68, tex('concrete_c', 16, 1)).castShadow = false
    box(-9, -0.027, -3, 13, 0.09, 9, tex('ph_sand_c', 4, 3, 0xecc391)).castShadow = false
    box(7.62, -0.016, 6.51, 11, 0.083, 8, tex('ph_sand_c', 3, 2)).castShadow = false
  }
  // Apartment blocks with projecting slab balconies, railings and illuminated windows.
  function block(x, z, ang, w, style, floors = 5) {
    const g = group(x, 0, z, ang)
    box(0, floors * 1.5, -4, w, 3 * floors, 8, tex('facade' + style + '_c', w / 12, floors / 3), g)
    box(0, 0.29, 0, w, 0.58, 0.23, concrete, g)
    box(0, floors * 3, -4, w + 0.7, 0.35, 8.94, roof, g)
    for (let i = 0; i < w / 3; i++) {
      let u = i * 3 - w / 2 + 1.5
      if (i % 4 === 0) box(u, 3 * floors + 0.39, -1, 0.86, 0.776, 0.865, concrete, g)
      for (let j = 0; j < floors; j++) {
        const y = 1.48 + 3 * j
        if (dark && random() < 0.38) {
          box(u, y, 0.019, 1.51, 1.55, 0.064, flat(pick([0xffc073, 0xe8964e, 0xffdb9c])), g)
          box(u, y, 0.07, 0.07, 1.55, 0.04, iron, g)
          box(u, y + 0.317, 0.068, 1.56, 0.04, 0.055, iron, g)
        }
        if (i % 4 === 1 && j && style !== 5) {
          box(u, y - 1.11, 0.52, 2.93, 0.155, 1.17, concrete, g)
          box(u, y - 0.67, 1.026, 2.82, 0.82, 0.078, pick([0x827c6e, 0x7d4631, 0xc1bba2]), g)
          for (let v of [-1, 1]) box(u + 1.414 * v, y - 0.67, 0.51, 0.071, 0.82, 1, iron, g)
          if (random() < 0.44) {
            box(u, y + 0.264, 1.015, 2.81, 0.94, 0.06, 0x5d7482, g)
            for (let n = -1; n < 2; n++) box(u + n * 0.907, y + 0.264, 1.056, 0.059, 0.97, 0.061, white, g)
          }
          if (snow) box(u, y - 0.244, 1.045, 2.9, 0.096, 0.137, white, g)
        }
      }
    }
  }
  block(0, 19.5, pi, 60, 0)
  block(-27, 0, pi / 2, 48, 2)
  block(28, -14, -pi / 2, 21, 0)
  block(28, 16, -pi / 2, 15, 2)
  block(0, -19.35, 0, 27, 5, 3)
  block(-25, -26, 0, 24, 0)
  block(25, -27, 0, 27, 2)
  function entry(x, z, a, id, label, paint) {
    const g = group(x, 0, z, a)
    box(0, 1.44, 0.05, 2.93, 2.88, 0.21, concrete, g)
    box(0, 1.23, 0.186, 1.82, 2.46, 0.21, 0x2a403c, g)
    for (let i of [-1, 1]) {
      box(i * 0.42, 1.32, 0.306, 0.799, 2.22, 0.119, paint, g)
      box(i * 0.42, 1.64, 0.378, 0.632, 1.04, 0.034, 0x54737c, g)
      box(i * 0.129, 1.059, 0.432, 0.06, 0.36, 0.065, white, g)
    }
    box(0, 2.86, 0.712, 4.142, 0.22, 1.774, roof, g)
    box(0, 0.064, 0.544, 2.887, 0.128, 1.16, concrete, g)
    card(
      0,
      3.376,
      0.288,
      id === 'stairs' ? 2.15 : 4.7,
      0.896,
      sign(label, id === 'shop' ? '#ad251b' : '#23465c'),
      0,
      g,
    )
    hit(id, id === 'stairs' ? 'В подъезд' : label, x + Math.sin(a), 1.48, z + Math.cos(a), 2.6)
  }
  entry(0, 19.324, pi, 'stairs', 'Подъезд 2', blue)
  entry(0, -19.215, 0, 'school', 'Школа № 7', wood)
  box(30, 2, 3, 7, 4, 13, concrete)
  box(30, 4, 3, 7.36, 0.41, 13.2, red)
  for (let z of [-1, 7]) {
    box(26.42, 1.786, z, 0.143, 2.6, 3.8, 0x41586a)
    card(26.32, 1.856, z, 2.98, 1.344, sign('- 30 %', '#b6291e', '#fffdea'), -pi / 2)
  }
  entry(26.328, 3, -pi / 2, 'shop', 'Пятёрочка', red)
  for (let i = 0; i < 4; i++) {
    const z = -9.81 + i * 3.911,
      c = [0x9d4432, 0x3e7668, 0x356288, 0x80715a][i]
    box(-24, 1.44, z, 5.95, 2.87, 3.87, c)
    box(-24, 2.89, z, 6.31, 0.169, 3.924, roof)
    for (let a of [-1, 1]) {
      box(-21, 1.425, z + a * 0.864, 0.083, 2.67, 1.663, c)
      box(-20.936, 1.287, z + a * 0.147, 0.133, 0.262, 0.074, iron)
    }
    for (let j = 0; j < 10; j++) box(-20.937, 1.357, z - 1.61 + j * 0.359, 0.057, 2.42, 0.022, c)
  }
  solid(-24, -3.929, 6.27, 15.683)
  for (let j = 0; j < 7; j++)
    box(-20.33, 0.16 + j * 0.147, -9.6, 0.264, 0.141, 2.28, wood).rotation.y = 0.06 * j
  hit('fort', 'Доски у гаражей', -20.2, 1, -9.64, 2.5)
  if (s.fort) {
    for (let i of [-1, 1])
      box(-19.44 + i * 0.51, 0.811, -9.63, 0.133, 2.14, 2, 0x985732).rotation.z = i * 0.56
  }
  // birches and poplars, layered leaf sprays
  const leaves = [0x98b346, 0x75963d, 0xb6ba44, 0xd7d563].map((c) =>
    tex('leaves', 1, 1, c, { side: T.DoubleSide, alphaTest: 0.38 }),
  )
  const sway = { value: 0 }
  for (let m of leaves)
    m.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = sway
      shader.vertexShader =
        'uniform float windTime;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
  transformed.x += sin(windTime*1.6 + transformed.y * 1.7) * .028 * uv.y;
  #include <project_vertex>`,
        )
    }
  moves.push((t) => (sway.value = t))
  function tree(x, z, h, birch) {
    const c = birch ? 0xe5d6b3 : 0x5e4433
    const g = group(x, 0, z)
    pole(0, h * 0.379, 0, 0.373, h * 0.758, 0.386, c, g)
    solid(x, z, 0.408, 0.408)
    shade(0, 0, 0, 4.7, 4.7, g)
    if (birch)
      for (let j = 0; j < 19; j++)
        box(random() * 0.24 - 0.12, random() * h * 0.69, 0, 0.142, 0.058, 0.381, iron, g).rotation.y =
          random() * pi
    for (let j = 0; j < 10; j++) {
      let a = j * 2.39,
        y = h * (0.41 + j * 0.055),
        r = (0.71 + random() * 1.41) * (1 - j * 0.064)
      let u = Math.cos(a) * r,
        v = Math.sin(a) * r
      rod([0, y - h * 0.19, 0], [u, y, v], 0.092, c, g)
      for (let i = -1; i <= 1; i += 2) {
        rod([u, y, v], [u + i * 0.64, y + 1, v + 0.38], 0.044, c, g)
        if (snow) rod([u, y + 0.04, v], [u + i * 0.64, y + 1.034, v + 0.38], 0.043, white, g)
      }
      if (!snow)
        for (let i = 0; i < (quality < 2 ? 3 : 6); i++) {
          let o = card(
            u + random() - 0.5,
            y + random() * 1.8 - 0.5,
            v + random() - 0.5,
            3.22,
            3.18,
            pick(leaves),
            random() * pi,
            g,
          )
          o.rotation.x = random() * 2.9
          o.castShadow = i === 0
        }
    }
  }
  for (const [x, z] of [
    [7, -6],
    [-4, 10],
    [14, 9],
    [20, 12],
    [-14, 10],
    [4, 17],
    [-12, 17],
    [14, 17],
    [-19, 7],
    [-18, -14],
    [17, -10],
    [11, -12],
    [21, -8],
    [22, -4],
    [4, -12],
    [-7, -12],
    [-20, 17],
    [22, 17],
    [24, -15],
    [-23, -15],
    [12, -18],
    [-13, -18],
  ]) {
    tree(x, z, 7 + random() * 6, x === 7 || random() > 0.56)
  }
  for (let i = 0; i < 84; i++) {
    let x = random() * 49 - 24.5,
      z = pick([-11, 11.38, 16.98]) + random() * 0.88
    if (Math.abs(x) < 2 || Math.abs(x - 18) < 2 || Math.abs(x + 18) < 2) continue
    if (snow) egg(x, 0.088, z, 1.81, 0.58, 1.16, white)
    else
      for (let j = 0; j < 4; j++)
        card(x, 0.495, z, 1.863, 1.52, pick(leaves), random() * pi).castShadow = false
  }
  hit('tree', 'Берёза с зарубкой', 7, 1.15, -6, 2.37)
  box(7, 1.04, -5.796, 0.19, 0.085, 0.023, red)
  if (!snow && s.stage >= 7) round(7, 0.09, -5.55, 0.28, 0.14, 0.21, wood)
  // A little shelter on the path behind the garages.
  const stop = group(-23, 0, 6.88, pi / 2)
  for (let i of [-1, 1]) {
    pole(i * 2, 1.43, 0, 0.081, 2.86, 0.081, blue, stop)
    pole(i * 2, 1.43, 1.29, 0.081, 2.86, 0.081, blue, stop)
  }
  box(0, 2.89, 0.63, 4.59, 0.182, 1.95, snow ? white : blue, stop)
  box(0, 1.36, 0, 3.98, 2.54, 0.06, blue, stop)
  box(0, 0.728, 0.321, 3.798, 0.127, 0.481, wood, stop)
  card(0, 2.17, 0.055, 3.56, 0.54, sign('7   •   Улица Мира'), 0, stop)
  solid(-23, 6.88, 0.18, 4.13)
  hit('stop', 'Расписание автобусов', -22, 1.2, 6.88, 2.4)
  // lamps and street furniture
  for (let [x, z] of [
    [-2, 12],
    [2, -10],
    [15, 5],
    [-17, -7],
    [22, 1],
  ]) {
    pole(x, 2.59, z, 0.112, 5.18, 0.117, iron)
    solid(x, z, 0.154, 0.154)
    rod([x, 4.73, z], [x + 0.98, 5.21, z], 0.086, iron)
    egg(x + 1.06, 5.2, z, 0.86, 0.28, 0.54, iron)
    egg(x + 1.06, 5.09, z, 0.722, 0.168, 0.454, flat(dark ? 0xffdb87 : 0xe9e2c6))
    if (dark) {
      glow(x + 1, 4.99, z, 5, 0xffaf55, 1)
      if (quality > 0 || x === -2) light(x + 1, 4.82, z, 0xffad48, 36, 11)
    }
  }
  function bench(x, z) {
    for (let i of [-1, 1]) {
      box(x + i * 0.901, 0.267, z, 0.113, 0.527, 0.502, iron)
      box(x + i * 0.901, 0.621, z - 0.247, 0.07, 0.82, 0.072, iron).rotation.x = -0.11
    }
    for (let i = 0; i < 3; i++) {
      box(x, 0.532, z - 0.173 + i * 0.175, 2.3, 0.092, 0.158, snow ? white : blue)
      box(x, 0.694 + i * 0.144, z - 0.26 - i * 0.024, 2.3, 0.13, 0.06, blue)
    }
    solid(x, z, 2.26, 0.545)
    shade(x, 0, z, 3.51, 1.24)
    hit('bench', 'Посидеть', x, 0.841, z, 1.6)
  }
  bench(3.13, 6)
  bench(-8, 10)
  bench(12, -8)
  // swinging seats
  for (let i of [4.9, 10.6]) {
    for (let j of [-1, 1]) rod([i, 0, 8.26 + j * 1.34], [i, 3.24, 8.26], 0.099, red)
    solid(i, 8.26, 0.116, 2.68)
  }
  rod([4.86, 3.21, 8.26], [10.63, 3.21, 8.26], 0.119, yellow)
  for (let x of [6.36, 9.12]) {
    const g = group(x, 3.2, 8.26, 0, scene)
    for (let j of [-1, 1]) pole(j * 0.378, -1.318, 0, 0.036, 2.632, 0.036, iron, g)
    box(0, -2.631, 0, 0.992, 0.083, 0.46, blue, g)
    moves.push((t) => (g.rotation.x = 0.21 * Math.sin(t * 2 + x)))
  }
  for (let i of [-1, 1]) {
    box(12 + i * 1.43, 0.154, 5, 0.158, 0.3, 2.962, red)
    box(12, 0.154, 5 + i * 1.43, 2.963, 0.3, 0.144, yellow)
  }
  for (let j = 0; j < 9; j++) rod([14.92, 0.31 * j, 7.35], [14.92, 0.31 * j, 8.56], 0.061, yellow)
  for (let z of [7.35, 8.56]) pole(14.92, 1.345, z, 0.081, 2.7, 0.084, red)
  for (let x of [-15, -3]) {
    for (let z of [-4.864, -1.136]) pole(x, 1.125, z, 0.093, 2.25, 0.094, white)
    rod([x, 2.25, -4.88], [x, 2.25, -1.12], 0.086, white)
  }
  const ball = group(-9, 0.222, -3, 0, scene)
  egg(0, 0, 0, 0.418, 0.418, 0.418, white, ball)
  for (let i = 0; i < 12; i++)
    egg(
      0.178 * Math.cos(i * 2.4),
      0.156 - i * 0.029,
      0.178 * Math.sin(i * 2.4),
      0.119,
      0.114,
      0.119,
      iron,
      ball,
    )
  hit('ball', 'Ударить по мячу', -9, 0.462, -3, 2.5, { obj: ball })
  const bike = group(-3.13, 0, 8.11, 0, scene)
  for (let a of [-1, 1]) {
    ring(a * 0.59, 0.366, 0, 0.736, 0.736, 0.736, iron, bike)
    for (let j = 0; j < 7; j++)
      rod(
        [a * 0.59, 0.366, 0],
        [a * 0.59 + 0.33 * Math.cos(j * 0.898), 0.366 + 0.33 * Math.sin(j * 0.898), 0],
        0.014,
        white,
        bike,
      )
    rod([a * 0.59, 0.366, 0], [a * 0.33, 0.9, 0], 0.057, red, bike)
    rod([a * 0.59, 0.366, 0], [0, 0.33, 0], 0.062, red, bike)
    rod([a * 0.33, 0.9, 0], [0, 0.33, 0], 0.048, red, bike)
  }
  rod([-0.33, 0.9, 0], [0.33, 0.9, 0], 0.065, red, bike)
  rod([0.33, 0.88, 0], [0.24, 1.114, 0], 0.049, white, bike)
  rod([0.24, 1.114, -0.34], [0.24, 1.114, 0.34], 0.048, iron, bike)
  egg(-0.33, 0.957, 0, 0.39, 0.122, 0.21, iron, bike)
  if (!snow) hit('bike', 'Сесть на велосипед', -3.13, 0.97, 8.11, 2.12, { obj: bike })
  else bike.visible = false
  function car(x, z, c, drive = false) {
    const g = group(x, 0, z, 0, drive ? scene : k.still)
    round(0, 0.61, 0, 4.34, 0.687, 1.879, c, g)
    round(-0.209, 1.035, 0, 2.48, 0.875, 1.71, c, g)
    round(-0.21, 1.181, 0, 2.427, 0.483, 1.738, 0x354651, g)
    box(-0.23, 1.206, 0, 0.094, 0.56, 1.756, c, g)
    if (snow) {
      round(-0.17, 1.48, 0, 2.551, 0.145, 1.87, white, g)
      round(1.53, 0.968, 0, 1.17, 0.142, 1.804, white, g)
    }
    for (let i of [-1, 1]) {
      box(2.16 * i, 0.436, 0, 0.16, 0.154, 1.91, iron, g)
      box(2.169, 0.705, 0.592 * i, 0.06, 0.194, 0.448, flat(dark ? 0xffda88 : white), g)
      box(-2.16, 0.71, 0.617 * i, 0.07, 0.19, 0.429, red, g)
      for (let j of [-1, 1]) {
        pole(1.394 * i, 0.345, 0.9 * j, 0.669, 0.196, 0.669, iron, g).rotation.x = pi / 2
        pole(1.394 * i, 0.345, 0.91 * j, 0.434, 0.212, 0.434, 0xada593, g).rotation.x = pi / 2
      }
    }
    shade(0, 0.026, 0, 7.7, 3.56, g)
    if (drive) moves.push((t) => (g.position.x = ((t * 3.7) % 62) - 31))
    else solid(x, z, 4.41, 1.96)
  }
  car(-11, 14, 0xd3c696)
  car(10, 14, 0x40655c)
  car(19, -15, red)
  car(-21, 13, 0x425478)
  car(0, -15, 0x676863, true)
  person(k, 2.15, 7.128, 0xc94929, { coat: snow, angle: -0.27 })
  hit('misha', snow ? 'Парень у качелей' : 'Мишка', 2.15, 1.29, 7.128, 2.32)
  person(k, 4.127, 7.11, 0x3575aa, { girl: true, coat: snow, angle: -0.8 })
  hit('lena', 'Лена', 4.127, 1.29, 7.11, 2.26)
  person(k, -6.82, 9.49, 0x845278, { girl: true, adult: true, coat: snow, hair: 0xa8a497 })
  hit('aunt', 'Тётя Валя', -6.82, 1.56, 9.49)
  for (let [x, z, w, c] of [
    [8, -13, 6, blue],
    [-8, 4, 6, yellow],
    [-10, -7, 4, red],
    [11, 16, 5, 0x754a67],
  ]) {
    person(k, x, z, c, { coat: snow, walk: w, adult: w > 5 })
  }
  const dog = group(0, 0, 4.65, 0, scene)
  egg(0, 0.423, 0, 0.742, 0.373, 0.319, wood, dog)
  egg(0.361, 0.631, 0, 0.33, 0.328, 0.277, wood, dog)
  egg(0.509, 0.611, 0, 0.159, 0.094, 0.115, iron, dog)
  rod([-0.31, 0.42, 0], [-0.49, 0.72, 0], 0.081, wood, dog)
  for (let i of [-1, 1]) for (let j of [-1, 1]) pole(i * 0.225, 0.2, j * 0.11, 0.071, 0.405, 0.071, wood, dog)
  moves.push((t) => {
    dog.position.x = -8 + 7 * Math.sin(0.28 * t)
    dog.rotation.y = Math.cos(t * 0.28) < 0 ? pi : 0
  })
}
function winterGround(k, q) {
  const { scene, mat, texture, box, moves } = k
  const n = [120, 196, 280, 364, 440][q],
    geo = new T.PlaneGeometry(60, 44, n, n).rotateX(-pi / 2)
  const p = geo.attributes.position,
    rest = []
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      z = p.getZ(i)
    let a = Math.abs(z - 14),
      b = Math.abs(z + 15)
    rest[i] =
      0.041 * Math.sin(x * 1.6) * Math.sin(z * 1.3) +
      0.014 * random() -
      (Math.abs(Math.min(a, b) - 0.88) < 0.19 ? 0.08 : 0)
    p.setY(i, rest[i])
  }
  geo.computeVertexNormals()
  let ground = new T.Mesh(geo, mat(0xffffff, texture('ph_snow_c', 12, 9)))
  ground.receiveShadow = true
  scene.add(ground)
  box(8, 0.058, 1, 6, 0.037, 2, k.mat(0x9eb7cb, null, { transparent: true, opacity: 0.75 }))
  let marks = [],
    dirty = false
  const stamp = (x, z) => {
    let c = Math.round((x / 60 + 0.5) * n),
      r = Math.round((z / 44 + 0.5) * n)
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        let i = (r + b) * (n + 1) + a + c
        p.setY(i, rest[i] - 0.114 / (1 + 3 * a * a + b * b))
        marks.push(i)
      }
    dirty = true
  }
  const spray = []
  for (let i = 0; i < 20; i++) {
    const flake = k.egg(0, 0, 0, 0.021, 0.021, 0.021, k.flat(0xfafaff), scene)
    flake.visible = false
    spray.push({ flake, life: 0 })
  }
  k.step = (x, z) => {
    stamp(x, z)
    for (const s of spray) {
      if (s.life > 0) continue
      s.flake.position.set(x, 0.072, z)
      s.flake.visible = true
      s.life = 0.21 + random() * 0.158
      s.speed = new T.Vector3(random() - 0.5, 0.63 + random(), random() - 0.5)
    }
  }
  moves.push((t, d) => {
    for (let s of spray)
      if (s.life > 0) {
        s.life -= d
        s.speed.y -= d * 8
        s.flake.position.addScaledVector(s.speed, d)
        if (s.life <= 0) s.flake.visible = false
      }
  })
  let u = 0,
    v = 0
  moves.push((t, d) => {
    if ((u += d) > 0.34) {
      stamp(-8 + 6 * Math.sin(0.28 * t), 4)
      stamp(8 + 6 * Math.sin(0.28 * t), -13)
      u = 0
    }
    if ((v += d) > 0.12 && dirty) {
      while (marks.length > 1100) {
        let i = marks.shift()
        if (!marks.includes(i)) p.setY(i, rest[i])
      }
      geo.computeVertexNormals()
      p.needsUpdate = true
      v = 0
      dirty = false
    }
  })
}
