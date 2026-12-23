// Снег: рельеф с настоящими следами. Карта продавленности живёт на всём дворе и постепенно заносится
import * as THREE from 'three'
import { lit, U, WFRAG, LAYER } from './mat.js'
import { AREA, GH, gh } from './veg.js'
const SA = { x: -52, z: -61, s: 104 }
const f1 = (n) => n.toFixed(2)
const SD = `uniform sampler2D uMa,uMb,uDef;
vec2 muv(vec2 p){return (p-vec2(${f1(AREA.x)},${f1(AREA.z)}))/${f1(AREA.s)};}
float base(vec2 p){vec3 b=texture2D(uMb,muv(p)).rgb;float n=texture2D(uNoise,p*.09).r*.6+texture2D(uNoise,p*.31).r*.4;float d=.13+.16*n;d=mix(d,.055+.04*n,smoothstep(.1,.8,b.g));d=mix(d,.022+.018*n,smoothstep(.2,.85,b.b));float k=4.*b.b*(1.-b.b);return d+k*k*(.1+.2*n);}
vec2 def(vec2 p){vec2 u=(p-vec2(${f1(SA.x)},${f1(SA.z)}))/${f1(SA.s)};if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec2(0.);return texture2D(uDef,u).rg;}
float surf(vec2 p){float b=base(p);vec2 d=def(p);return b*(1.-d.r*.8)+d.g*(1.-d.r)*.07*smoothstep(.03,.12,b);}
`
export class Snow {
  constructor(gl, map, lamps, env, q) {
    this.gl = gl
    this.map = map
    const S = Math.min(q.snow >= 2048 ? 4096 : 2048, gl.capabilities.maxTextureSize)
    this.rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, format: THREE.RGFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
    gl.setRenderTarget(this.rt)
    gl.setClearColor(0, 0)
    gl.clear()
    gl.setRenderTarget(null)
    const N = (this.N = 96),
      g = (this.sg = new THREE.BufferGeometry())
    this.sp = new Float32Array(N * 4 * 2)
    this.su = new Float32Array(N * 4 * 4)
    const ix = [],
      uv = []
    for (let i = 0; i < N; i++) {
      ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
      uv.push(-1, -1, 1, -1, 1, 1, -1, 1)
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.sp, 2))
    g.setAttribute('k', new THREE.BufferAttribute(this.su, 4))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    const M = (o) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, ...o })
    this.stamp = new THREE.Mesh(
      g,
      M({
        blendEquation: THREE.MaxEquation,
        vertexShader: `attribute vec4 k;varying vec2 q;varying vec4 K;void main(){q=uv;K=k;vec2 u=(position.xy-vec2(${f1(SA.x)},${f1(SA.z)}))/${f1(SA.s)};gl_Position=vec4(u*2.-1.,0.,1.);}`,
        // k: вид (0 ботинок, 1 колесо, 2 ямка, 3 борозда), глубина, зеркало, случайность
        fragmentShader: `varying vec2 q;varying vec4 K;void main(){float d,t=1.;
if(K.x<.5){vec2 p=vec2(q.x*K.z*1.5,q.y*1.35);p.x+=.12*sin(p.y*2.2);float a=length(vec2(p.x/(.62+.12*p.y),(p.y-.35)/.72)),b=length(vec2(p.x/.5,(p.y+.72)/.36));d=min(a,b);t=.78+.22*step(.5,fract(q.y*7.+.2));}
else if(K.x<1.5){d=abs(q.x)*1.45;t=.72+.28*step(.45,fract(q.y*3.+abs(q.x)*1.2));}
else if(K.x<2.5){d=length(q)*1.35;t=1.-.4*length(q);}
else d=abs(q.x)*1.4;
float e=1.-smoothstep(.82,1.04,d),r=smoothstep(.85,1.05,d)*(1.-smoothstep(1.05,1.5,d));gl_FragColor=vec4(e*t*K.y,r*K.y*(.6+.4*K.w),0.,1.);}`,
      }),
    )
    this.stamp.frustumCulled = false
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 999)
    this.fill = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M({ blendEquation: THREE.ReverseSubtractEquation, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(a,a,0.,0.);}' }))
    this.fill.frustumCulled = false
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.q = []
    this.acc = 0
    this.storm = 0
    const u = { uMa: { value: map.ta }, uMb: { value: map.tb }, uDef: { value: this.rt.texture }, uGrid: { value: new THREE.Vector3() } }
    const mat = lit(new THREE.MeshStandardMaterial({ envMap: env, metalness: 0, roughness: 0.8 }), lamps, {
      key: 'snow',
      snow: false,
      wrap: 0.25,
      uniforms: u,
      vert: `uniform sampler2D uNoise;attribute float lv;varying float vD;${GH}${SD}`,
      vmain: `{float c=position.y;vec2 e=floor(uEye.xz/(c*4.))*c*4.;vec2 p=e+position.xz*c;float s=surf(p);float ed=max(abs(position.x),abs(position.z));transformed=vec3(p.x,gh(p)+s-lv,p.y);vD=s;}`,
      frag: WFRAG.replace('varying vec4 vL;varying vec4 vT;varying vec2 vU;flat varying float vI;', '') + SD + 'varying float vD;',
      color: `{vec2 q=vW.xz;float dist=distance(q,uEye.xz);float e=mix(.022,.12,smoothstep(3.,25.,dist));float h=surf(q),hx=surf(q+vec2(e,0.)),hz=surf(q+vec2(0.,e));vec3 b=texture2D(uMb,muv(q)).rgb;float a=texture2D(uMa,muv(q)).r;
vec3 n1,n2;vec3 c=layer(${LAYER.snow}.,q*.8,n1);vec3 c2=layer(${LAYER.trample}.,q,n2);float tr=clamp(max(smoothstep(.3,.9,b.g)*.75,smoothstep(.4,.9,b.b)),0.,1.);vec2 df=def(q);
vec3 al=vec3(.86,.905,.97)*(.94+.12*ns(q*.4));vec3 tc=c2/max(uMean[${LAYER.trample}].rgb,vec3(.05))*vec3(.6,.655,.74);al=mix(al,tc,tr*.85);
float road=smoothstep(.5,.95,b.b)*a;float wear=smoothstep(.45,.75,ns(q*.16)+ns(q*.9)*.25-.1);al=mix(al,mix(vec3(.34,.38,.46),vec3(.13,.14,.17),wear*.6),road*(.35+.5*wear));al*=1.-df.r*.22;
gN=vec3(n1.xy*2.-1.,1.)*.55*(1.-tr)+vec3(n2.xy*2.-1.,1.)*tr;vec2 sl=vec2(h-hx,h-hz)/e;sl*=1.-smoothstep(30.,55.,dist)*.6;gN=normalize(vec3(sl.x+gN.x*.5,1.,sl.y-gN.y*.5));gR=mix(.82,.42,road*wear);
diffuseColor.rgb=al;}`,
      rough: 'roughnessFactor=gR;',
      normal: 'normal=normalize((viewMatrix*vec4(normalize(gN),0.)).xyz);',
      // искры на свету фонарей и солнца
      end: `{vec2 g=floor(vW.xz*210.);float r=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);vec3 rd=normalize(vec3(fract(r*17.3)-.5,.55,fract(r*71.7)-.5));float sp=step(.982,r)*pow(max(dot(normalize(cameraPosition-vW+vec3(0.,1.5,0.)),rd),0.),24.);float ds=distance(vW,cameraPosition);reflectedLight.directSpecular+=sp*(reflectedLight.directDiffuse*5.+vec3(.02,.03,.06))*(1.-smoothstep(5.,13.,ds));reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.006,.016,.05);}`,
    })
    this.group = new THREE.Group()
    const grid = (n, cell, hole, low) => {
      const p = [],
        l = [],
        ix = [],
        id = (x, z) => (z + n) * (2 * n + 1) + x + n
      for (let z = -n; z <= n; z++)
        for (let x = -n; x <= n; x++) {
          p.push(x, cell, z)
          l.push(low * (1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), hole + 1, hole + 4)))
        }
      for (let z = -n; z < n; z++)
        for (let x = -n; x < n; x++) {
          if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < hole) continue
          ix.push(id(x, z), id(x, z + 1), id(x + 1, z), id(x + 1, z), id(x, z + 1), id(x + 1, z + 1))
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(p.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
      g.setAttribute('lv', new THREE.Float32BufferAttribute(l, 1))
      g.setIndex(ix)
      const m = new THREE.Mesh(g, mat)
      m.frustumCulled = false
      m.receiveShadow = true
      this.group.add(m)
    }
    const fine = q.snow >= 2048 ? 1 : q.snow >= 1024 ? 2 : 3
    const n0 = Math.round(132 / fine)
    grid(n0, 0.04 * fine, 0, 0)
    grid(100, 0.18, Math.floor((n0 * 0.04 * fine) / 0.18) - 3, 0.05)
    grid(66, 1.5, Math.floor(18 / 1.5) - 2, 0.12)
  }
  ns(x, z) {
    const N = U.uNoise.value.image,
      s = N.width,
      a = (((x % 1) + 1) % 1) * s,
      b = (((z % 1) + 1) % 1) * s
    return N.data[((b | 0) * s + (a | 0)) * 4] / 255
  }
  // толщина снега в точке
  depth(x, z) {
    const g = this.map.at('b', 1, x, z),
      b = this.map.at('b', 2, x, z),
      n = this.ns(x * 0.09, z * 0.09) * 0.6 + this.ns(x * 0.31, z * 0.31) * 0.4,
      S = THREE.MathUtils.smoothstep,
      L = THREE.MathUtils.lerp
    let d = 0.13 + 0.16 * n
    d = L(d, 0.055 + 0.04 * n, S(g, 0.1, 0.8))
    d = L(d, 0.022 + 0.018 * n, S(b, 0.2, 0.85))
    const k = 4 * b * (1 - b)
    return d + k * k * (0.1 + 0.2 * n)
  }
  // где стоит нога
  height(x, z) {
    return gh(x, z) + this.depth(x, z) * 0.32
  }
  add(kind, x, z, w, l, a, depth = 1, mirror = 1) {
    if (this.q.length < 400) this.q.push([kind, x, z, w / 2, l / 2, a, depth, mirror])
  }
  boot(x, z, a, left, k = 1) {
    this.add(0, x, z, 0.2 * k, 0.36 * k, a, 1, left ? -1 : 1)
  }
  clear() {
    this.gl.setRenderTarget(this.rt)
    this.gl.clear()
    this.gl.setRenderTarget(null)
  }
  update(dt) {
    const gl = this.gl
    this.acc += dt * (1 + this.storm * 6)
    if (this.acc > 5) {
      this.acc = 0
      this.fill.material.uniforms.a.value = 1.01 / 255
      this.run(this.fill)
    }
    while (this.q.length) {
      const L = this.q.splice(0, this.N)
      L.forEach(([k, x, z, w, l, a, d, m], i) => {
        const c = Math.cos(a),
          s = Math.sin(a)
        ;[
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].forEach(([u, v], j) => {
          this.sp[(i * 4 + j) * 2] = x + u * w * c + v * l * s
          this.sp[(i * 4 + j) * 2 + 1] = z - u * w * s + v * l * c
          this.su.set([k, d, m, Math.random()], (i * 4 + j) * 4)
        })
      })
      this.sg.attributes.position.needsUpdate = this.sg.attributes.k.needsUpdate = true
      this.sg.setDrawRange(0, L.length * 6)
      this.run(this.stamp)
    }
  }
  run(m) {
    const ac = this.gl.autoClear
    this.gl.autoClear = false
    this.gl.setRenderTarget(this.rt)
    this.gl.render(m, this.cam)
    this.gl.setRenderTarget(null)
    this.gl.autoClear = ac
  }
  dispose() {
    this.rt.dispose()
  }
}
