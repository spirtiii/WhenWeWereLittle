// Загрузка пакетов ресурсов data/*.js. Работает и по HTTP, и при открытии index.html с диска.
import * as THREE from 'three'
const waiting = {},
  packs = {}
globalThis.LITTLE = (name, b64) => {
  const raw = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  const dv = new DataView(raw.buffer),
    n = dv.getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)))
  waiting[name]?.({ head, raw, base: 4 + n })
}
export const base = document.currentScript?.dataset.base || 'data/'
export function pack(name) {
  return (packs[name] ??= new Promise((ok, fail) => {
    waiting[name] = ok
    const s = document.createElement('script')
    s.src = base + name + '.js'
    s.onerror = () => {
      delete packs[name]
      fail(new Error('Не загрузился файл ' + s.src))
    }
    document.head.append(s)
  }))
}
export const bytes = (p, key) => {
  const h = p.head[key]
  return p.raw.subarray(p.base + h.o, p.base + h.o + h.z)
}
export const bitmap = (data, opt) =>
  createImageBitmap(new Blob([data], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...opt })
export async function texture(data, { srgb = true, repeat = false, aniso = 4, flip = false } = {}) {
  const t = new THREE.Texture(await bitmap(data, flip ? { imageOrientation: 'flipY' } : {}))
  t.flipY = false
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = aniso
  t.needsUpdate = true
  return t
}
// Модель: квантованная геометрия + список частей с материалами
const models = {}
export function model(p, name) {
  return (models[name] ??= (async () => {
    const h = p.head[name],
      b = bytes(p, name),
      buf = b.buffer,
      pad = (n) => (n + 3) & ~3
    let o = b.byteOffset
    const take = (T, n) => {
      const a = new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT))
      o += pad(n * T.BYTES_PER_ELEMENT)
      return a
    }
    const P = take(Uint16Array, h.v * 4),
      N = take(Int8Array, h.v * 4),
      U = take(Uint16Array, h.v * 2),
      C = take(Uint8Array, h.v * 4),
      I = take(h.w === 4 ? Uint32Array : Uint16Array, h.i)
    const pos = new Float32Array(h.v * 3)
    for (let i = 0; i < h.v; i++) for (let d = 0; d < 3; d++) pos[i * 3 + d] = h.lo[d] + (P[i * 4 + d] / 65535) * (h.hi[d] - h.lo[d])
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true))
    g.setAttribute('uv', new THREE.Float16BufferAttribute(U, 2))
    g.setAttribute('color', new THREE.BufferAttribute(C, 4, true))
    g.setIndex(new THREE.BufferAttribute(I, 1))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    const tex = []
    o = b.byteOffset + h.g
    for (const z of h.tex) {
      tex.push(await texture(new Uint8Array(buf, o, z), { repeat: true }))
      o += z
    }
    return { name, g, tex, parts: h.parts, size: h.hi.map((v, i) => v - h.lo[i]) }
  })())
}
