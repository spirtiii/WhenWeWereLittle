// Частицы: снегопад, пух и пыль в лучах, пар изо рта, снежная крошка, ореолы фонарей
import * as THREE from 'three'
import { U, NL } from './mat.js'
import { Geo } from './kit.js'
export class Air {
  constructor(lamps, winter, n, roofs) {
    const g = new THREE.BufferGeometry(),
      p = new Float32Array(n * 4)
    for (let i = 0; i < p.length; i++) p[i] = Math.random()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('s', new THREE.BufferAttribute(p, 4))
    this.u = { ...lamps.u, uTime: U.uTime, uEye: U.uEye, uSunDir: U.uSunDir, uWind: U.uWind, uAmb: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uPx: { value: 500 }, uK: { value: 1 }, uStorm: { value: 0 }, uR: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(roofs[i]?.slice(0, 4) || [9, 9, 8, 8]))) } }
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.u,
      vertexShader: `attribute vec4 s;uniform float uTime,uWind,uPx,uK,uStorm;uniform vec3 uEye,uSunDir,uAmb,uSunC;uniform vec4 uLp[${NL}];uniform vec4 uLc[${NL}];uniform vec4 uR[8];varying vec4 c;varying float so;
void main(){vec3 B=${winter ? 'vec3(26.,15.,26.)' : 'vec3(16.,8.,16.)'};vec3 v=${winter ? 'vec3(.35+uStorm*5.,-(.65+s.w*.55+uStorm*1.6),.18+uStorm*2.)' : 'vec3(.16,-.03+.05*(s.w-.5),.08)*(.6+s.w)'};
vec3 p=s.xyz*B+v*uTime;p.x+=sin(uTime*(.5+s.w)+s.x*40.)*${winter ? '.35' : '.5'};p.z+=cos(uTime*(.4+s.w)+s.z*40.)*.35;${winter ? '' : 'p.y+=sin(uTime*.35+s.x*30.)*.4;'}
vec3 o=uEye+vec3(0.,${winter ? '3.' : '1.'},0.);p=o+mod(p-o,B)-B*.5;float vis=step(s.w,uK);for(int i=0;i<8;i++){vec4 r=uR[i];if(p.x>r.x&&p.z>r.y&&p.x<r.z&&p.z<r.w)vis=0.;}if(p.y<0.05)vis=0.;
vec3 L=uAmb;for(int i=0;i<${NL};i++){vec3 d=uLp[i].xyz-p;float a=dot(d,d),r=uLp[i].w;if(a<r*r){float f=1.-a/(r*r);L+=uLc[i].rgb*f*f/(a+1.2)*.55;}}
vec3 V=normalize(p-uEye);L+=uSunC*(${winter ? '.25' : '.10+2.2*pow(max(dot(V,uSunDir),0.),7.)'});
vec4 q=viewMatrix*vec4(p,1.);float z=-q.z;float sz=${winter ? '(.010+.014*s.y*s.w)*(1.+uStorm*.4)' : 'mix(.004,.017,step(.86,s.y))'};gl_PointSize=clamp(sz*uPx/z,1.,26.)*vis;float mn=min(1.,sz*uPx/z);
c=vec4(L,mn*vis*smoothstep(.25,1.1,z)*(1.-smoothstep(B.x*.32,B.x*.5,z))*${winter ? '.92' : '.7'});so=${winter ? 'smoothstep(1.6,.5,z)' : '.6'};gl_Position=projectionMatrix*q;if(vis<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec4 c;varying float so;void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.55-so*.55,1.,d);if(a<.02)discard;gl_FragColor=vec4(c.rgb,a*c.a);}`,
    })
    this.mesh = new THREE.Points(g, m)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 20
  }
}
export class Puffs {
  constructor(n = 220) {
    this.n = n
    this.L = []
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)
    g.setAttribute('a', this.a)
    g.setAttribute('c', this.c)
    g.instanceCount = 0
    this.g = g
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: 'attribute vec4 a,c;varying vec4 k;varying vec2 q;void main(){k=c;q=position.xy;vec4 p=viewMatrix*vec4(a.xyz,1.);p.xy+=position.xy*a.w;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'varying vec4 k;varying vec2 q;void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(k.rgb,k.a*a*a);}',
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 21
  }
  add(p, v, { life = 1, size = 0.05, grow = 0.1, color = [0.8, 0.85, 1], a = 0.4, g = 0 } = {}) {
    if (this.L.length < this.n) this.L.push({ p: p.clone ? p.clone() : new THREE.Vector3(...p), v: new THREE.Vector3(...v), t: 0, life, size, grow, color, a, g })
  }
  burst(p, n, speed, o) {
    for (let i = 0; i < n; i++) this.add(p, [(Math.random() - 0.5) * speed, Math.random() * speed * 0.8, (Math.random() - 0.5) * speed], { ...o, size: o.size * (0.5 + Math.random()) })
  }
  update(dt) {
    this.L = this.L.filter((x) => (x.t += dt) < x.life)
    this.L.forEach((x, i) => {
      x.v.y -= x.g * dt
      if (!x.g) x.v.multiplyScalar(1 - Math.min(1, dt * 1.6))
      x.p.addScaledVector(x.v, dt)
      const k = x.t / x.life
      this.a.setXYZW(i, x.p.x, x.p.y, x.p.z, x.size + x.grow * x.t)
      this.c.setXYZW(i, ...x.color, x.a * (1 - k) * Math.min(1, k * 8))
    })
    this.g.instanceCount = this.L.length
    this.a.needsUpdate = this.c.needsUpdate = true
  }
}
// ореолы и конусы света у фонарей
export function halos(list, winter) {
  const g = new THREE.InstancedBufferGeometry(),
    n = list.length
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [l.p.x, l.p.y + 0.1, l.p.z, l.power > 10 ? 1.7 : 0.55])), 4))
  g.instanceCount = n
  const u = { uK: { value: 0 } },
    A = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u }
  const h = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...A, vertexShader: 'attribute vec4 a;varying vec2 q;void main(){q=position.xy;vec4 p=viewMatrix*vec4(a.xyz,1.);p.xyz*=1.-.5/max(1.,length(p.xyz));p.xy+=position.xy*a.w;gl_Position=projectionMatrix*p;}', fragmentShader: `uniform float uK;varying vec2 q;void main(){float r=length(q);if(r>1.)discard;float f=exp(-r*r*7.)*.35+exp(-r*r*160.)*9.;gl_FragColor=vec4(vec3(1.,.56,.2)*f*(1.-r)*uK,1.);}` }))
  h.frustumCulled = false
  h.renderOrder = 19
  const G = new THREE.Group()
  G.add(h)
  const c = new THREE.CylinderGeometry(0.12, 3.1, 1, 24, 1, true).translate(0, -0.5, 0),
    big = list.filter((l) => l.power > 10),
    m = new THREE.InstancedMesh(
      c,
      new THREE.ShaderMaterial({
        ...A,
        side: THREE.DoubleSide,
        vertexShader: 'varying float y,f;void main(){y=-position.y;vec4 w=instanceMatrix*vec4(position,1.);vec3 n=normalize(vec3(normal.x,0.,normal.z)),v=normalize(cameraPosition-w.xyz);f=abs(dot(n,normalize(vec3(v.x,0.,v.z))));gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform float uK;varying float y,f;void main(){gl_FragColor=vec4(vec3(1.,.55,.2)*pow(f,2.2)*pow(1.-y,1.6)*${winter ? '.16' : '.05'}*uK,1.);}`,
      }),
      big.length,
    )
  big.forEach((l, i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(1, l.p.y, 1).setPosition(l.p.x, l.p.y, l.p.z)))
  m.frustumCulled = false
  m.renderOrder = 18
  G.add(m)
  G.userData.k = u.uK
  return G
}
export function snowballMesh(mat) {
  const g = new Geo()
  g.cyl(0, -0.045, 0, 0.02, 0.045, 0.045, ['snow'], { seg: 9 })
  g.cyl(0, 0, 0, 0.045, 0.02, 0.045, ['snow'], { seg: 9 })
  return g.mesh(mat)
}
