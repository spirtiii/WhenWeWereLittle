import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }
export const pi = Math.PI,
  clamp = T.MathUtils.clamp
let seed = 78
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const pick = (a) => a[Math.floor(random() * a.length)]
const shapes = {
  box: new T.BoxGeometry(),
  round: new RoundedBoxGeometry(1, 1, 1, 2, 0.14),
  egg: new T.SphereGeometry(0.5, 16, 12),
  pole: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  card: new T.PlaneGeometry(),
  ring: new T.TorusGeometry(0.45, 0.05, 8, 32),
}
export const images = {}
export async function preload() {
  await Promise.all(
    Object.entries(ART).map(async ([name, url]) => {
      const img = new Image()
      img.src = url
      await img.decode()
      images[name] = img
    }),
  )
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export function kit(scene) {
  seed = 78
  const still = new T.Group()
  scene.add(still)
  const materials = new Map(),
    textures = new Map(),
    solids = [],
    items = [],
    moves = []
  function texture(key, u = 1, v = 1) {
    const k = [key, u, v].join()
    if (!textures.has(k)) {
      const t = new T.Texture(images[key])
      t.needsUpdate = true
      t.colorSpace = T.SRGBColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.repeat.set(u, v)
      t.anisotropy = 4
      textures.set(k, t)
    }
    return textures.get(k)
  }
  function mat(color, map = null, opts = {}) {
    if (color?.isMaterial) return color
    const k = color + '|' + map?.uuid + JSON.stringify(opts)
    if (!materials.has(k)) {
      const { lit = true, ...other } = opts
      const C = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial
      materials.set(k, new C({ map, color, ...other }))
    }
    return materials.get(k)
  }
  const tex = (key, u = 1, v = 1, color = 0xffffff, opts) => mat(color, texture(key, u, v), opts)
  const flat = (color, map) => mat(color, map, { lit: false })
  const glowMap = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [x, a] of [
      [0, 1],
      [0.18, 0.64],
      [0.47, 0.21],
      [1, 0],
    ])
      g.addColorStop(x, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function group(x = 0, y = 0, z = 0, angle = 0, parent = still) {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.rotation.y = angle
    parent.add(g)
    return g
  }
  function shape(geo) {
    return (x, y, z, w, h, d, m, parent = still) => {
      const obj = new T.Mesh(geo, mat(m))
      obj.scale.set(w, h, d)
      obj.position.set(x, y, z)
      obj.castShadow = !obj.material.transparent && !obj.material.isMeshBasicMaterial
      obj.receiveShadow = true
      parent.add(obj)
      return obj
    }
  }
  const box = shape(shapes.box),
    round = shape(shapes.round),
    egg = shape(shapes.egg),
    pole = shape(shapes.pole),
    ring = shape(shapes.ring)
  const card = (x, y, z, w, h, m, angle = 0, g) => {
    const o = shape(shapes.card)(x, y, z, w, h, 1, m, g)
    o.rotation.y = angle
    return o
  }
  function rod(a, b, d, c, g) {
    let A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      o = pole(...A.clone().lerp(B, 0.5).toArray(), d, A.distanceTo(B), d, c, g)
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
    return o
  }
  function sign(str, bg = '#284939', fg = '#fff4c9', ratio = 4) {
    const t = canvas(Math.round(180 * ratio), 180, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = fg
      c.font = 'bold 110px Arial'
      c.textAlign = 'center'
      c.fillText(str, w / 2, 126, w * 0.9)
    })
    return flat(0xffffff, t)
  }
  const solid = (x, z, w, d) => solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
  const hit = (id, label, x, y, z, range = 2, extra = {}) =>
    items.push({ id, label, x, y, z, range, ...extra })
  function shade(x, y, z, w, d, g) {
    const o = card(
      x,
      y + 0.005,
      z,
      w,
      d,
      mat(0x26130e, glowMap, { transparent: true, opacity: 0.65, depthWrite: false, lit: false }),
      0,
      g,
    )
    o.rotation.x = -pi / 2
    return o
  }
  function glow(x, y, z, r, color = 0xffb34c, strength = 0.48) {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: strength,
      }),
    )
    o.position.set(x, y, z)
    o.scale.setScalar(r)
    scene.add(o)
    return o
  }
  function light(x, y, z, c, p, d) {
    const l = new T.PointLight(c, p, d, 1.65)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  // Combine repeated static geometry, including colour variations, into GPU instances.
  function bake() {
    still.updateMatrixWorld(true)
    const map = new Map()
    still.traverse((o) => {
      if (!o.isMesh) return
      const m = o.material
      const plain = !m.map && !m.transparent && m.isMeshLambertMaterial && !m.emissive.getHex()
      const key = o.geometry.id + ':' + (plain ? 'color' : m.id) + ':' + o.castShadow
      if (!map.has(key)) map.set(key, { plain, list: [] })
      map.get(key).list.push(o)
    })
    for (const { list, plain } of map.values()) {
      if (list.length < 2) continue
      const a = list[0],
        batch = new T.InstancedMesh(a.geometry, plain ? mat(0xffffff) : a.material, list.length)
      list.forEach((o, i) => {
        batch.setMatrixAt(i, o.matrixWorld)
        if (plain) batch.setColorAt(i, o.material.color)
        o.removeFromParent()
      })
      batch.castShadow = a.castShadow
      batch.receiveShadow = true
      scene.add(batch)
    }
  }
  function cleanup() {
    const freed = new Set(Object.values(shapes))
    function drop(a) {
      if (a && !freed.has(a)) {
        freed.add(a)
        a.dispose()
      }
    }
    scene.traverse((o) => {
      if (o.isInstancedMesh) drop(o)
      if (!o.isSprite) drop(o.geometry)
      drop(o.material?.map)
      drop(o.material)
      drop(o.shadow)
    })
    for (const m of materials.values()) {
      drop(m.map)
      drop(m)
    }
  }
  return {
    scene,
    still,
    box,
    round,
    egg,
    pole,
    ring,
    card,
    rod,
    group,
    tex,
    texture,
    mat,
    flat,
    light,
    glow,
    sign,
    shade,
    hit,
    solid,
    solids,
    items,
    moves,
    bake,
    cleanup,
  }
}
