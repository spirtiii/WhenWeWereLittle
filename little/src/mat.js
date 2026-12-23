// Материалы мира: один массив текстур на всё, общий свет фонарей, снег, мокрый асфальт, тени облаков.
import * as THREE from 'three'
import { pack, bytes, bitmap, texture } from './assets.js'
export const NL = 10
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uSnow: { value: 0 },
  uCloud: { value: 0.35 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uNoise: { value: null },
  uCol: { value: null },
  uNrm: { value: null },
  uMean: { value: [] },
  uScale: { value: [] },
  uDetail: { value: 1 },
  uEye: { value: new THREE.Vector3() },
}
// Фонари и лампы: у каждой зоны свой набор (позиция+радиус, цвет+конус, границы комнаты)
export class Lamps {
  constructor() {
    const v = (f) => Array.from({ length: NL }, f)
    this.u = {
      uLp: { value: v(() => new THREE.Vector4(0, -99, 0, 1)) },
      uLc: { value: v(() => new THREE.Vector4()) },
      uLa: { value: v(() => new THREE.Vector3(-1e4, -1e4, -1e4)) },
      uLb: { value: v(() => new THREE.Vector3(1e4, 1e4, 1e4)) },
      uAmb: { value: 1 },
    }
    this.list = []
  }
  add(x, y, z, color, power, { range = 14, cone = 0, box } = {}) {
    const l = { p: new THREE.Vector3(x, y, z), c: new THREE.Color(color), power, range, cone, box, on: 1 }
    this.list.push(l)
    return l
  }
  // ближайшие к глазам лампы попадают в шейдер
  sync(eye) {
    const L = this.list.filter((l) => l.on * l.power > 0.001)
    if (L.length > NL) L.sort((a, b) => a.p.distanceToSquared(eye) - b.p.distanceToSquared(eye))
    for (let i = 0; i < NL; i++) {
      const l = L[i],
        u = this.u
      if (!l) {
        u.uLc.value[i].set(0, 0, 0, 0)
        continue
      }
      let k = l.on * l.power
      if (L.length > NL && i > NL - 4) k *= THREE.MathUtils.clamp((L[NL].p.distanceTo(eye) - l.p.distanceTo(eye)) / 6, 0, 1)
      u.uLp.value[i].set(l.p.x, l.p.y, l.p.z, l.range)
      u.uLc.value[i].set(l.c.r * k, l.c.g * k, l.c.b * k, l.cone)
      if (l.box) {
        u.uLa.value[i].fromArray(l.box, 0)
        u.uLb.value[i].fromArray(l.box, 3)
      } else {
        u.uLa.value[i].setScalar(-1e4)
        u.uLb.value[i].setScalar(1e4)
      }
    }
  }
}
const NOISE = /* glsl */ `
uniform sampler2D uNoise;uniform float uTime,uSnow,uCloud,uWind,uDetail;uniform vec3 uSunDir,uEye;varying vec3 vW;
float ns(vec2 p){return texture2D(uNoise,p).r;}
`
const LIGHT = /* glsl */ `
uniform vec4 uLp[${NL}];uniform vec4 uLc[${NL}];uniform vec3 uLa[${NL}];uniform vec3 uLb[${NL}];uniform float uAmb;
void lamps(vec3 wn,vec3 wv,vec3 dif,float ro,float wrap,inout vec3 D,inout vec3 S){
 for(int i=0;i<${NL};i++){vec4 c=uLc[i];if(c.r+c.g+c.b<=0.)continue;vec3 L=uLp[i].xyz-vW;float r=uLp[i].w,d2=dot(L,L);if(d2>r*r)continue;
  vec3 q=step(uLa[i],vW)*step(vW,uLb[i]);if(q.x*q.y*q.z<.5)continue;
  float d=sqrt(d2);L/=d;float f=1.-d2/(r*r);f*=f/(d2+.6);if(c.a>0.)f*=smoothstep(c.a-.45,c.a+.25,L.y);
  float nl=(dot(wn,L)+wrap)/(1.+wrap);if(nl<=0.)continue;vec3 e=c.rgb*f*nl;D+=e*dif;
  vec3 h=normalize(L+wv);float a=max(ro*ro,.02),nh=max(dot(wn,h),0.),t=nh*nh*(a*a-1.)+1.;S+=e*min(a*a/(t*t),60.)*.02;}}
`
// Подмешивает общий свет в любой стандартный материал three.js
export function lit(m, lamps, { vert = '', vmain = '', frag = '', color = '', normal = '', rough = '', emissive = '', end = '', wrap = 0, sway = '', uniforms = {}, key = '', snow = true } = {}) {
  m.onBeforeCompile = (s) => {
    m.userData.shader = s
    Object.assign(s.uniforms, U, m.userData.lamps || lamps.u, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime,uWind,uSnow;uniform vec3 uEye;' + vert)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vmain)
      .replace(
        '#include <project_vertex>',
        `vec4 wpos=vec4(transformed,1.);
#ifdef USE_INSTANCING
wpos=instanceMatrix*wpos;
#endif
wpos=modelMatrix*wpos;${sway}
vW=wpos.xyz;vec4 mvPosition=viewMatrix*wpos;gl_Position=projectionMatrix*mvPosition;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0
vec4 worldPosition=wpos;
#endif`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE + LIGHT + frag)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + normal + (snow
          ? `
#ifdef SNOWY
{vec3 sn=inverseTransformDirection(normal,viewMatrix);float k=uSnow*smoothstep(.35,.75,sn.y+ns(vW.xz*.35)*.3-.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.95),k);roughnessFactor=mix(roughnessFactor,.85,k);}
#endif`
          : ''),
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive)
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
{vec3 wn=inverseTransformDirection(normal,viewMatrix),wv=normalize(cameraPosition-vW);lamps(wn,wv,material.diffuseColor*RECIPROCAL_PI*3.,material.roughness,${wrap.toFixed(2)},reflectedLight.directDiffuse,reflectedLight.directSpecular);reflectedLight.indirectDiffuse*=uAmb;}
${end}`,
      )
      // ни один пиксель не должен стать «не числом» или бесконечностью: на мобильных чипах он светится
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=min(max(vec3(0.),gl_FragColor.rgb),vec3(60.));')
  }
  m.customProgramCacheKey = () => key + (m.defines?.SNOWY ? 's' : '')
  return m
}
const WVERT = `attribute vec4 aL;attribute vec4 tint;varying vec4 vL;varying vec4 vT;varying vec2 vU;flat varying float vI;`
const WMAIN = `vL=aL;vT=tint;vU=uv;vI=aL.x*255.;`
const WFRAG = /* glsl */ `
uniform mediump sampler2DArray uCol;uniform mediump sampler2DArray uNrm;uniform vec4 uMean[48];
varying vec4 vL;varying vec4 vT;varying vec2 vU;flat varying float vI;vec3 gN;float gR;
vec3 toLin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
mat3 cot(vec3 N,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,N),f=cross(N,a);vec3 T=e*c.x+f*d.x,B=e*c.y+f*d.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return mat3(T*m,B*m,N);}
vec3 layer(float i,vec2 uv,out vec3 n){vec4 m=uMean[int(i+.5)];uv/=m.w;n=texture(uNrm,vec3(uv,i)).rgb;return texture(uCol,vec3(uv,i)).rgb;}
`
const WCOLOR = /* glsl */ `
float li=floor(vI+.5);vec3 nt;vec3 tc=layer(li,vU,nt);
{vec3 mean=uMean[int(li)].rgb;vec3 tt=toLin(vT.rgb);tc=mix(tc,tc/max(mean,vec3(.02))*tt,vT.a);
float big=ns(vW.xz*.021+vW.y*.013)*.5+ns(vW.zy*.09+vW.x*.07)*.5;tc*=mix(1.,.78+big*.44,uDetail);
diffuseColor.rgb=tc;gN=vec3(nt.xy*2.-1.,0.);gN.z=sqrt(max(0.,1.-dot(gN.xy,gN.xy)));gR=nt.z;}
`
const WNORMAL = `{vec3 vp=-vViewPosition;normal=normalize(cot(normal,vp,vU)*vec3(gN.xy*1.15*faceDirection,gN.z));}`
export async function loadTextures(gl, q) {
  const p = await pack('core'),
    list = p.head.tex.list,
    n = list.length,
    s = q >= 2 ? 1024 : 512,
    sn = q >= 2 ? 512 : 256
  const g = gl.getContext()
  const make = (size, fmt) => {
    const t = g.createTexture()
    g.bindTexture(g.TEXTURE_2D_ARRAY, t)
    g.texStorage3D(g.TEXTURE_2D_ARRAY, Math.log2(size) + 1, fmt, size, size, n)
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.REPEAT)
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.REPEAT)
    const x = g.getExtension('EXT_texture_filter_anisotropic')
    if (x) g.texParameterf(g.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, q >= 2 ? 8 : 2)
    return t
  }
  const A = make(s, g.SRGB8_ALPHA8),
    B = make(sn, g.RGBA8)
  const put = (t, size, i, src) => {
    g.bindTexture(g.TEXTURE_2D_ARRAY, t)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false)
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4)
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE)
    g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, g.RGBA, g.UNSIGNED_BYTE, src)
  }
  const c = new OffscreenCanvas(sn * 3, sn).getContext('2d', { willReadFrequently: true })
  await Promise.all(
    list.map(async (l, i) => {
      const [a, b] = await Promise.all([
        bitmap(bytes(p, 'c_' + l.n), s !== 1024 ? { resizeWidth: s, resizeHeight: s } : {}),
        bitmap(bytes(p, 'n_' + l.n), sn !== 512 ? { resizeWidth: sn * 3, resizeHeight: sn } : {}),
      ])
      put(A, s, i, a)
      c.drawImage(b, 0, 0)
      const d = c.getImageData(0, 0, sn * 3, sn).data,
        o = new Uint8Array(sn * sn * 4)
      for (let y = 0, k = 0; y < sn; y++)
        for (let x = 0; x < sn; x++, k += 4) {
          const j = (y * sn * 3 + x) * 4
          o[k] = d[j]
          o[k + 1] = d[j + sn * 4]
          o[k + 2] = d[j + sn * 8]
          o[k + 3] = 255
        }
      put(B, sn, i, o)
    }),
  )
  const wrap = (t, size) => {
    g.bindTexture(g.TEXTURE_2D_ARRAY, t)
    g.generateMipmap(g.TEXTURE_2D_ARRAY)
    const x = new THREE.DataArrayTexture(null, size, size, n)
    Object.assign(gl.properties.get(x), { __webglTexture: t, __webglInit: true })
    return x
  }
  U.uCol.value = wrap(A, s)
  U.uNrm.value = wrap(B, sn)
  gl.resetState()
  U.uMean.value = Array.from({ length: 48 }, (_, i) => (list[i] ? new THREE.Vector4(...list[i].c, list[i].m) : new THREE.Vector4(1, 1, 1, 1)))
  list.forEach((l, i) => (LAYER[l.n] = i))
  // бесшовный шум
  const N = 256,
    r = mulberry(7),
    f = new Float32Array(N * N)
  for (let o = 4, a = 0.5; o <= 64; o *= 2, a *= 0.55) {
    const v = Array.from({ length: o * o }, r)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const X = (x / N) * o,
          Y = (y / N) * o,
          i = X | 0,
          j = Y | 0,
          e = (t) => t * t * (3 - 2 * t),
          u = e(X - i),
          w = e(Y - j),
          at = (a, b) => v[(b % o) * o + (a % o)]
        f[y * N + x] += a * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w)
      }
  }
  let lo = 9,
    hi = -9
  for (const v of f) (lo = Math.min(lo, v)), (hi = Math.max(hi, v))
  const d = new Uint8Array(N * N * 4)
  f.forEach((v, i) => {
    d[i * 4] = ((v - lo) / (hi - lo)) * 255
    d[i * 4 + 1] = r() * 255
    d[i * 4 + 2] = r() * 255
    d[i * 4 + 3] = 255
  })
  const t = new THREE.DataTexture(d, N, N)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  U.uNoise.value = t
  const dh = p.head.decor
  DECOR.map = await texture(bytes(p, 'decor'), { aniso: 8 })
  DECOR.r = dh.r
  DECOR.size = dh.size
  for (const k in p.head) if (k.startsWith('x_')) EXTRA[k.slice(2)] = await texture(bytes(p, k), { repeat: true })
}
export const LAYER = {},
  DECOR = {},
  EXTRA = {}
export function mulberry(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// Главный материал зданий, мебели, заборов. out=true — улица: снег, лужи, грязь у земли
export function worldMaterial(lamps, env, out = false) {
  const m = new THREE.MeshStandardMaterial({ envMap: env, metalness: 0 })
  m.defines = { ...(out ? { SNOWY: 1 } : {}) }
  return lit(m, lamps, {
    key: 'world' + out,
    snow: false,
    vert: WVERT,
    vmain: WMAIN,
    frag: WFRAG,
    color:
      WCOLOR +
      (out
        ? `{float g=smoothstep(1.3,0.,vW.y+ns(vW.xz*.15+vW.y*.2)*.9-.4);diffuseColor.rgb*=1.-.32*g*(1.-uSnow*.5);float st=ns(vec2((vW.x+vW.z)*.33,vW.y*.02));diffuseColor.rgb*=1.-.2*smoothstep(.55,.9,st)*step(.4,vW.y);}`
        : ''),
    rough: 'roughnessFactor=clamp(gR*1.02,.05,1.);if(vL.w>.004)roughnessFactor=mix(roughnessFactor,.12,vL.w);diffuseColor.rgb*=vL.z;',
    normal:
      WNORMAL +
      (out
        ? `if(vL.y>.1){vec3 sn=inverseTransformDirection(normal,viewMatrix);float k=uSnow*smoothstep(.4,.72,sn.y+ns(vW.xz*.4)*.24-.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.95),k);roughnessFactor=mix(roughnessFactor,.85,k);}`
        : ''),
    end: 'reflectedLight.indirectDiffuse*=mix(.55,1.,vL.z);reflectedLight.indirectSpecular*=vL.z*vL.z;',
  })
}
export { WVERT, WMAIN, WFRAG, WCOLOR, WNORMAL }
