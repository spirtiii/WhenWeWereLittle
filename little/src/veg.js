// Земля, трава, деревья, кусты
import * as THREE from 'three'
import { Geo } from './kit.js'
import { lit, U, EXTRA, WFRAG, LAYER, mulberry } from './mat.js'
export const AREA = { x: -75, z: -95, s: 160 }
// рельеф: горка в парке и пара бугров. Та же формула в шейдере
const HILLS = [
  [-35, 5, 6.5, 1.9],
  [-29, -13, 5, 0.55],
  [24, -40, 7, 0.5],
]
export const gh = (x, z) => HILLS.reduce((h, [a, b, r, k]) => h + k * Math.exp((-((x - a) ** 2) - (z - b) ** 2) / (r * r * 0.5)), 0)
export const GH = `float gh(vec2 p){float h=0.;${HILLS.map(([a, b, r, k]) => `h+=${k.toFixed(2)}*exp(-dot(p-vec2(${a.toFixed(1)},${b.toFixed(1)}),p-vec2(${a.toFixed(1)},${b.toFixed(1)}))/${(r * r * 0.5).toFixed(2)});`).join('')}return h;}\n`
const MAPUV = `vec2 muv(vec2 p){return (p-vec2(${AREA.x.toFixed(1)},${AREA.z.toFixed(1)}))/${AREA.s.toFixed(1)};}\n`
export class GroundMap {
  constructor(size) {
    this.k = size / AREA.s
    const c = () => {
      const x = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })
      x.fillStyle = '#000'
      x.fillRect(0, 0, size, size)
      x.globalCompositeOperation = 'lighter'
      return x
    }
    this.a = c() // R асфальт, G тропа, B песок
    this.b = c() // R лужи, G утоптанный снег, B дорога
    this.size = size
  }
  // мягкое пятно, линия или прямоугольник в метрах
  draw(ctx, ch, blur, fn, k = 1) {
    const v = Math.round(255 * k)
    ctx.save()
    ctx.globalCompositeOperation = 'lighten'
    ctx.filter = blur ? `blur(${blur * this.k}px)` : 'none'
    ctx.setTransform(this.k, 0, 0, this.k, -AREA.x * this.k, -AREA.z * this.k)
    ctx.fillStyle = ctx.strokeStyle = `rgb(${ch === 0 ? v : 0},${ch === 1 ? v : 0},${ch === 2 ? v : 0})`
    ctx.lineCap = ctx.lineJoin = 'round'
    fn(ctx)
    ctx.restore()
  }
  rect(m, ch, x0, z0, x1, z1, blur = 0.15, k) {
    this.draw(this[m], ch, blur, (c) => c.fillRect(x0, z0, x1 - x0, z1 - z0), k)
  }
  blob(m, ch, x, z, r, r2 = r, blur = 0.3, k) {
    this.draw(this[m], ch, blur, (c) => (c.beginPath(), c.ellipse(x, z, r, r2, 0, 0, 7), c.fill()), k)
  }
  path(m, ch, pts, w, blur = 0.25, k) {
    this.draw(this[m], ch, blur, (c) => {
      c.lineWidth = w
      c.beginPath()
      c.moveTo(...pts[0])
      for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
      c.lineTo(...pts.at(-1))
      c.stroke()
    }, k)
  }
  done() {
    const t = (c) => {
      const d = c.getImageData(0, 0, this.size, this.size),
        x = new THREE.DataTexture(d.data, this.size, this.size)
      x.magFilter = THREE.LinearFilter
      x.minFilter = THREE.LinearMipmapLinearFilter
      x.generateMipmaps = true
      x.anisotropy = 4
      x.needsUpdate = true
      return x
    }
    this.ta = t(this.a)
    this.tb = t(this.b)
    this.da = this.ta.image.data
    this.db = this.tb.image.data
  }
  at(m, ch, x, z) {
    const i = Math.floor((x - AREA.x) * this.k),
      j = Math.floor((z - AREA.z) * this.k)
    return i < 0 || j < 0 || i >= this.size || j >= this.size ? 0 : (m === 'a' ? this.da : this.db)[(j * this.size + i) * 4 + ch] / 255
  }
}
export function ground(map, lamps, env) {
  const n = 128,
    g = new THREE.PlaneGeometry(AREA.s, AREA.s, n, n).rotateX(-Math.PI / 2).translate(AREA.x + AREA.s / 2, 0, AREA.z + AREA.s / 2),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, gh(p.getX(i), p.getZ(i)))
  g.computeVertexNormals()
  const m = lit(new THREE.MeshStandardMaterial({ envMap: env, metalness: 0 }), lamps, {
    key: 'ground',
    snow: false,
    uniforms: { uMa: { value: map.ta }, uMb: { value: map.tb } },
    frag:
      WFRAG.replace('varying vec4 vL;varying vec4 vT;varying vec2 vU;flat varying float vI;', '') +
      MAPUV +
      `uniform sampler2D uMa,uMb;float puddle;
vec3 pick(float i,vec2 uv,vec3 tint,float k,float w,inout vec3 N){vec3 n;vec3 c=layer(i,uv,n);c=mix(c,c/max(uMean[int(i)].rgb,vec3(.02))*tint,k);N+=vec3(n.xy*2.-1.,n.z)*w;return c*w;}`,
    color: `{vec2 q=vW.xz,mu=muv(q);vec2 wob=(vec2(ns(q*.21),ns(q.yx*.21+.4))-.5)*.0045+(vec2(ns(q*1.7),ns(q.yx*1.7+.4))-.5)*.0011;
vec3 a=texture2D(uMa,mu+wob).rgb,b=texture2D(uMb,mu+wob*2.).rgb;float gr=ns(q*.13)*.6+ns(q*.71)*.4;
float A=smoothstep(.42,.58,a.r+(gr-.5)*.2),D=(1.-A)*smoothstep(.3,.7,a.g+(gr-.5)*.7),S=(1.-A)*(1.-D)*smoothstep(.4,.6,a.b+(gr-.5)*.3);float G=max(0.,1.-A-D-S);
vec3 N=vec3(0.),c=vec3(0.);
if(A>.003){c+=pick(${LAYER.asphalt}.,q,vec3(.235,.215,.185),.75,A,N);float pt=smoothstep(.61,.66,ns(q*.055+.3));c*=1.-.32*pt*A;}
if(D>.003)c+=pick(${LAYER.dirt}.,q,vec3(.30,.225,.135),.7,D,N);
if(S>.003)c+=pick(${LAYER.sand}.,q,vec3(.50,.38,.2),.7,S,N);
if(G>.003)c+=pick(${LAYER.grass}.,q,mix(vec3(.15,.155,.035),vec3(.27,.215,.07),ns(q*.043+.2)),.8,G,N);
c*=.72+.56*(ns(q*.018)*.5+ns(q*.11)*.5);
puddle=smoothstep(.45,.75,b.r+(gr-.5)*.5)*(1.-uSnow);float damp=smoothstep(.1,.6,b.r+(gr-.5)*.3)*(1.-uSnow);c*=1.-.45*damp;
gN=vec3(N.xy,0.)*(1.-puddle);gN.z=sqrt(max(0.,1.-dot(gN.xy,gN.xy)));gR=mix(N.z,.35,damp*.5);gR=mix(gR,.03,puddle);
float ic=uSnow*smoothstep(.2,.8,b.b)*A;c=mix(c,vec3(.36,.42,.52)*(.7+.6*gr),ic*.75);gR=mix(gR,.22+.4*gr,ic);c=mix(c,vec3(.72,.79,.9),uSnow*(1.-ic));
diffuseColor.rgb=c;}`,
    rough: 'roughnessFactor=clamp(gR,.03,1.);',
    normal: `{vec3 T=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),B=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(T*gN.x*1.3+B*gN.y*1.3+normal*gN.z);}`,
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.receiveShadow = true
  return mesh
}
export function grass(map, lamps, env, count) {
  if (!count) return null
  const T = count > 40000 ? 46 : 36,
    r = mulberry(5),
    g = new THREE.InstancedBufferGeometry(),
    pos = [],
    idx = []
  // пучок из пяти травинок
  for (let b = 0; b < 5; b++) {
    const a = b * 1.31 + r(),
      ox = Math.cos(a * 2.3) * 0.07 * r(),
      oz = Math.sin(a * 2.3) * 0.07 * r(),
      h = 0.65 + r() * 0.5,
      w = 0.0065 + r() * 0.005,
      s = pos.length / 3
    for (const [t, k] of [
      [0, 1],
      [0.5, 0.8],
      [1, 0],
    ]) {
      const bend = t * t * (0.35 + 0.3 * r()),
        cx = ox + Math.cos(a) * bend * h * 0.5,
        cz = oz + Math.sin(a) * bend * h * 0.5
      pos.push(cx - Math.sin(a) * w * k, t * h, cz + Math.cos(a) * w * k)
      if (k) pos.push(cx + Math.sin(a) * w * k, t * h, cz - Math.cos(a) * w * k)
    }
    idx.push(s, s + 1, s + 3, s, s + 3, s + 2, s + 2, s + 3, s + 4)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  const io = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) io.set([r() * T, r() * T, r() * 6.28, r()], i * 4)
  g.setAttribute('io', new THREE.InstancedBufferAttribute(io, 4))
  g.instanceCount = count
  const m = lit(new THREE.MeshStandardMaterial({ envMap: env, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 }), lamps, {
    key: 'grass' + T,
    snow: false,
    uniforms: { uMa: { value: map.ta }, uNoise: U.uNoise },
    vert: `attribute vec4 io;varying float vH;varying float vK;uniform sampler2D uMa,uNoise;${GH}${MAPUV}`,
    vmain: `{vec2 q=io.xy;vec2 c=uEye.xz+vec2(0.);q=c+mod(q-c,${T}.)-${T / 2}.;vec3 a=texture2D(uMa,muv(q)).rgb;float cov=1.-smoothstep(.04,.34,max(a.r,max(a.g*1.05,a.b))+(io.w-.5)*.2);
float nn=texture2D(uNoise,q*.05).r,dd=distance(q,uEye.xz);float hh=(.055+.19*nn*nn+.05*io.w)*cov*(1.-smoothstep(${(T * 0.36).toFixed(1)},${(T * 0.49).toFixed(1)},dd));
float cs=cos(io.z),sn=sin(io.z);vec3 p=position;p.xz=mat2(cs,sn,-sn,cs)*p.xz*(1.+.8*nn);vH=position.y;vK=nn*.7+io.w*.5;
float w=sin(uTime*1.6+q.x*.5+q.y*.35)*.5+sin(uTime*3.7+q.x*1.9)*.22;p.xz+=vec2(.8,.35)*w*uWind*p.y*p.y*.22;
vec2 aw=q-uEye.xz;float ad=length(aw);p.xz+=aw/max(ad,.05)*p.y*.9*(1.-smoothstep(.15,.65,ad));p.y*=hh*(1.-.55*(1.-smoothstep(.1,.55,ad)));p.xz*=step(.012,hh);
transformed=vec3(q.x+p.x,gh(q)+p.y-.004,q.y+p.z);}`,
    frag: 'varying float vH;varying float vK;',
    color: `diffuseColor.rgb=mix(mix(vec3(.07,.078,.016),vec3(.24,.225,.05),vH),vec3(.48,.35,.13),clamp(vK*vH*1.05-.12,0.,1.));`,
    normal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz+normal*.15);',
    end: `{vec3 l=directionalLights[0].direction;float k=pow(max(dot(-geometryViewDir,l),0.),4.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*k*vH*.28;}`,
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  return mesh
}
function treeGeo(kind, seed) {
  const r = mulberry(seed),
    T = new Geo(),
    cards = [],
    R = (a, b) => a + (b - a) * r()
  const K = {
    birch: { h: 11, r: 0.13, bark: ['birch', undefined], n: 26, from: 0.26, len: 2.5, droop: 0.9, up: 0.5, card: 1.5, per: 5 },
    poplar: { h: 16, r: 0.27, bark: ['bark', 0x8a7f6c, { k: 0.8 }], n: 34, from: 0.14, len: 2.5, droop: -0.35, up: 1.35, card: 1.7, per: 5 },
    linden: { h: 9.5, r: 0.2, bark: ['bark', 0x7a6a55, { k: 0.8 }], n: 26, from: 0.24, len: 3.3, droop: 0.1, up: 0.55, card: 1.7, per: 5 },
    bush: { h: 1.7, r: 0.03, bark: ['bark', 0x6b5a48, { k: 0.8 }], n: 15, from: 0.02, len: 1.15, droop: 0.1, up: 0.95, card: 0.85, per: 3 },
  }[kind]
  const top = [],
    rad = []
  let x = 0,
    z = 0,
    lx = R(-0.05, 0.05),
    lz = R(-0.05, 0.05)
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    top.push([x, t * K.h, z])
    rad.push(K.r * (1 - t * 0.93) * (i ? 1 : 1.45))
    x += (lx + R(-0.03, 0.03)) * K.h * 0.1
    z += (lz + R(-0.03, 0.03)) * K.h * 0.1
  }
  if (kind !== 'bush') T.tube(top, rad, K.bark, { seg: 8 })
  const at = (t) => {
    const f = Math.min(9.999, t * 10),
      i = f | 0
    return new THREE.Vector3(...top[i]).lerp(new THREE.Vector3(...top[i + 1]), f - i)
  }
  for (let i = 0; i < K.n; i++) {
    const t = K.from + (1 - K.from) * ((i + r()) / K.n),
      a = i * 2.4 + R(-0.4, 0.4),
      shape = kind === 'poplar' ? Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.7 + 0.3 : kind === 'birch' ? 1.15 - t * 0.85 : Math.sin(Math.PI * (0.18 + t * 0.78)) + 0.12,
      L = K.len * shape * R(0.75, 1.15),
      p = at(kind === 'bush' ? 0 : t),
      d = new THREE.Vector3(Math.cos(a), K.up * R(0.7, 1.2), Math.sin(a)).normalize(),
      pts = []
    if (kind === 'bush') p.y = 0
    const q = p.clone(),
      br = Math.max(0.012, K.r * (1 - t * 0.85) * 0.42)
    for (let j = 0; j <= 5; j++) {
      pts.push(q.toArray())
      if (j >= 1) {
        const cnt = j === 5 ? 2 : 1
        for (let c = 0; c < cnt * (K.per / 5 > 0.9 ? 1 : 0.8); c++) {
          const out = d.clone().add(new THREE.Vector3(R(-0.8, 0.8), R(-0.5, 0.6) - K.droop * 0.4, R(-0.8, 0.8))).normalize()
          cards.push([q.clone(), out, K.card * R(0.75, 1.2), R(0, 6.28)])
        }
      }
      q.addScaledVector(d, L / 5)
      d.y -= K.droop * 0.22
      d.normalize()
    }
    T.tube(pts, [1, 0.8, 0.6, 0.45, 0.3, 0.16].map((k) => br * k), K.bark, { seg: 4 })
  }
  if (kind !== 'bush') for (let i = 0; i < 7; i++) cards.push([at(0.93 + i * 0.01), new THREE.Vector3(R(-0.6, 0.6), 1, R(-0.6, 0.6)).normalize(), K.card, r() * 6])
  // карточки с листвой: нормали — от центра кроны наружу, чтобы крона мягко освещалась
  const pos = [],
    nor = [],
    uv = [],
    ix = [],
    C = new THREE.Vector3(...top[5]).setY(kind === 'bush' ? 0.5 : K.h * 0.55)
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  for (const [p, d, s, a] of cards) {
    const side = new THREE.Vector3(0, 1, 0).cross(d)
    if (side.lengthSq() < 0.01) side.set(1, 0, 0)
    side.normalize().applyAxisAngle(d, a)
    const o = pos.length / 3,
      n = p.clone().addScaledVector(d, s * 0.5).sub(C)
    n.y *= 0.6
    n.normalize()
    for (const [u, v] of [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ]) {
      const e = p.clone().addScaledVector(side, (u - 0.5) * s).addScaledVector(d, (1 - v) * s)
      pos.push(e.x, e.y, e.z)
      nor.push(n.x, n.y, n.z)
      uv.push(u, v)
    }
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  return { wood: T.build(), leaf: g, cards: cards.length }
}
export function leafMaterial(lamps, env, winter, second) {
  const tex = winter ? EXTRA.twig : second ? EXTRA.leaf2 : EXTRA.leaf
  const m = lit(new THREE.MeshStandardMaterial({ map: tex, envMap: env, alphaTest: winter ? 0.3 : 0.38, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 }), lamps, {
    key: 'leaf' + !!winter,
    snow: false,
    wrap: 0.5,
    sway: `{float w=sin(uTime*1.1+wpos.x*.35+wpos.z*.27)*.6+sin(uTime*2.9+wpos.y*1.3+wpos.x)*.25;wpos.xz+=vec2(.7,.4)*w*uWind*.05*(1.-uv.y+.3)*min(wpos.y*.25,1.6);wpos.y+=sin(uTime*3.3+wpos.x*2.+wpos.z)*.012*uWind;}`,
    color: winter ? 'diffuseColor.rgb*=1.15;' : `diffuseColor.rgb*=mix(vec3(1.05,1.,.7),vec3(1.5,1.18,.62),ns(vW.xz*.045+vW.y*.02))*1.12;`,
    normal: 'normal=normalize(vNormal);',
    end: winter ? '' : `{vec3 l=directionalLights[0].direction;float k=pow(max(dot(-geometryViewDir,l),0.),3.);float t=max(dot(-normal,l),0.)*.35+k*.55;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.15,.5)*directionalLights[0].color*t*.32;}`,
  })
  m.shadowSide = THREE.DoubleSide
  return m
}
// список деревьев [вид, x, z, масштаб]
export function trees(list, mats, env, lamps, winter, dens) {
  const out = new THREE.Group(),
    by = {}
  list.forEach(([k, x, z, s = 1], i) => (by[k + (i % 2)] ??= []).push([x, z, s, i]))
  const leaf = [leafMaterial(lamps, env, winter), leafMaterial(lamps, env, winter, true)]
  for (const key in by) {
    const k = key.slice(0, -1),
      t = treeGeo(k, key.length * 7 + key.charCodeAt(0) + +key.at(-1) * 31),
      L = by[key],
      A = new THREE.InstancedMesh(t.wood, mats, L.length),
      B = new THREE.InstancedMesh(t.leaf, leaf[k === 'poplar' || k === 'linden' ? 1 : 0], L.length),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      Y = new THREE.Vector3(0, 1, 0)
    t.leaf.setDrawRange(0, Math.floor(t.cards * dens * (winter ? 0.6 : 1)) * 6)
    L.forEach(([x, z, s, i], j) => {
      m.compose(new THREE.Vector3(x, gh(x, z) - 0.05, z), q.setFromAxisAngle(Y, i * 1.7), new THREE.Vector3(s, s * (0.92 + ((i * 37) % 10) * 0.018), s))
      A.setMatrixAt(j, m)
      B.setMatrixAt(j, m)
    })
    for (const x of [A, B]) {
      x.castShadow = x.receiveShadow = true
      x.computeBoundingSphere()
      out.add(x)
    }
  }
  return out
}
