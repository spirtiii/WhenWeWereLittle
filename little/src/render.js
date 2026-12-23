// Картинка: небо, солнце, тени, HDR-постобработка, киношная цветокоррекция, пресеты качества
import * as THREE from 'three'
import { U } from './mat.js'
export const PRESETS = [
  { name: 'Низкое', mpx: 0.8, scale: 0.7, msaa: 0, shadow: 1024, area: 34, ao: 0, bloom: 3, rays: 0, grass: 0, leaves: 0.35, npc: 26, snow: 512, detail: 0.6, parts: 500, far: 170, env: 64 },
  { name: 'Среднее', mpx: 1.6, scale: 0.85, msaa: 2, shadow: 2048, area: 40, ao: 0, bloom: 4, rays: 1, grass: 9000, leaves: 0.6, npc: 40, snow: 1024, detail: 1, parts: 1200, far: 230, env: 64 },
  { name: 'Высокое', mpx: 3, scale: 1, msaa: 4, shadow: 2048, area: 44, ao: 8, bloom: 5, rays: 1, grass: 26000, leaves: 0.85, npc: 60, snow: 2048, detail: 1, parts: 2500, far: 320, env: 128 },
  { name: 'Ультра', mpx: 4.6, scale: 1, msaa: 4, shadow: 4096, area: 60, ao: 12, bloom: 5, rays: 1, grass: 52000, leaves: 1, npc: 90, snow: 2048, detail: 1, parts: 4500, far: 420, env: 128 },
  { name: 'Кинематографическое', mpx: 7, scale: 1.25, msaa: 4, shadow: 4096, area: 70, ao: 18, bloom: 6, rays: 1, grass: 80000, leaves: 1, npc: 120, snow: 2048, detail: 1, parts: 7000, far: 520, env: 256 },
]
const FSQ = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const pass = (frag, uniforms, defines = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: FSQ, fragmentShader: 'varying vec2 v;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, ...o })
const u = (value) => ({ value })
const SKY = /* glsl */ `
varying vec3 d;uniform vec3 uZen,uHor,uSunC,uCloudA,uCloudB,uGround;uniform vec3 uSunDir;uniform float uTime,uCover,uStars,uDisc,uGain;uniform sampler2D uNoise;
float n(vec2 p){return texture2D(uNoise,p).r;}
float fbm(vec2 p){return n(p)*.5+n(p*2.13+.37)*.26+n(p*4.7+.11)*.15+n(p*11.3+.71)*.09;}
vec3 sky(vec3 r){
 float h=max(r.y,0.),s=max(dot(r,uSunDir),0.);
 vec3 c=mix(uHor,uZen,1.-exp(-h*3.6));c+=uSunC*(pow(s,6.)*.10+pow(s,60.)*.35)*(1.-.5*h);
 if(uStars>0.){vec2 q=r.xz/(r.y+.35)*9.;vec2 g=floor(q*7.);float k=fract(sin(dot(g,vec2(12.99,78.23)))*43758.5);vec2 f=fract(q*7.)-.5;c+=uStars*step(.985,k)*smoothstep(.16,.0,length(f))*vec3(.8,.85,1.)*(.6+.4*sin(uTime*2.+k*90.));}
 if(r.y>.015){vec2 p=r.xz/(r.y+.12)*.045+vec2(uTime*.00045,uTime*.0002);float f=fbm(p),e=smoothstep(1.-uCover,1.18-uCover*.75,f);vec2 t=uSunDir.xz*.012;float l=clamp((f-fbm(p+t))*7.+.55,0.,1.);
  vec3 cl=mix(uCloudB,uCloudA,l)+uSunC*pow(s,9.)*(1.-e)*.9;c=mix(c,cl,e*smoothstep(.015,.16,r.y));}
 c+=uSunC*uDisc*smoothstep(.99955,.9998,s)*30.;
 if(r.y<0.)c=mix(c,uGround,smoothstep(0.,-.12,r.y));return c;}
void main(){gl_FragColor=vec4(sky(normalize(d))*uGain,1.);}`
// Ключевые кадры света по часам. Лето — тёплый жёлтый, зима — синяя
const C = (h) => new THREE.Color(h)
const K = (h, az, el, sun, si, zen, hor, amb, exp, fog, fogC, cover, lamp, win, stars, cA, cB) => ({ h, az, el, sun: C(sun), si, zen: C(zen), hor: C(hor), amb, exp, fog, fogC: C(fogC), cover, lamp, win, stars, cA: C(cA), cB: C(cB) })
const DARK = new THREE.Color().setRGB(0.56, 0.82, 1.38)
const DAY = {
  s: [
    K(5, -75, 4, 0xffa860, 1.5, 0x5f86b8, 0xffcf96, 0.8, 1, 0.006, 0xffd9a8, 0.42, 0, 0.1, 0, 0xffe2b8, 0xc09a86),
    K(8.2, -58, 25, 0xffc56e, 6, 0x84a8b8, 0xffdc88, 1, 0.94, 0.0046, 0xffd484, 0.44, 0, 0, 0, 0xfff0cc, 0xccb48e),
    K(11.3, -28, 40, 0xffd07e, 6.3, 0x86a8b2, 0xffdb88, 1, 0.9, 0.0036, 0xffd98a, 0.48, 0, 0, 0, 0xfff4d8, 0xcdbd9c),
    K(14.5, 28, 38, 0xffc86e, 6.4, 0x8ca6a8, 0xffd67a, 1, 0.9, 0.004, 0xffd27a, 0.46, 0, 0, 0, 0xfff0cc, 0xcbb690),
    K(17.8, 58, 19, 0xffae48, 6.6, 0x93978a, 0xffc864, 0.98, 1, 0.0056, 0xffc05e, 0.46, 0, 0.06, 0, 0xffe0a0, 0xc4986c),
    K(19.7, 68, 11.5, 0xff9c38, 6, 0x94897a, 0xffb950, 0.92, 1.08, 0.006, 0xffb65c, 0.48, 0.15, 0.3, 0, 0xffcf8a, 0xb0806a),
    K(20.5, 75, 5.5, 0xff8e30, 4.2, 0x8c7c6c, 0xffae48, 0.86, 1.15, 0.007, 0xffa646, 0.48, 0.55, 0.45, 0, 0xffc070, 0xa07860),
    K(21.1, 80, 1.5, 0xff7c28, 1.6, 0x5c5254, 0xf09a42, 0.76, 1.4, 0.007, 0xde9246, 0.48, 1, 0.65, 0.1, 0xf2a660, 0x78594c),
    K(23.8, 40, 38, 0x8ea4d8, 0.35, 0x0e1730, 0x2c3450, 0.5, 1.75, 0.006, 0x2a3350, 0.42, 1, 0.3, 1, 0x3c4664, 0x161d34),
  ],
  w: [
    K(5, 30, 40, 0x7c98e0, 0.28, 0x0b1736, 0x24365f, 0.62, 1.55, 0.012, 0x22335e, 0.62, 1, 0.55, 0.35, 0x2c3d68, 0x141f40),
    K(7.1, -60, 30, 0x86a4f0, 0.4, 0x15295c, 0x3f5c98, 0.75, 1.45, 0.013, 0x37528e, 0.62, 1, 0.6, 0.15, 0x46609a, 0x1f3264),
    K(8, -62, 4, 0xb0bcf0, 0.7, 0x3a64b4, 0x8fabdc, 0.9, 1.08, 0.012, 0x84a4da, 0.66, 0.6, 0.35, 0, 0xc4d0ea, 0x7086b4),
    K(13.7, 25, 17, 0xe6ecff, 2.5, 0x5c8fd2, 0xb4cdf0, 1.2, 1.3, 0.011, 0x9cc0f0, 0.6, 0, 0.05, 0, 0xeef4ff, 0x9fb2d4),
    K(16.3, 60, 3, 0xb8c6ff, 1.0, 0x3461bc, 0x8ba6e0, 1.05, 1.6, 0.013, 0x7b93c8, 0.6, 0.9, 0.5, 0, 0xa9b4dc, 0x4b629c),
    K(17.2, 40, 30, 0x86a4f0, 0.42, 0x142a62, 0x42609e, 0.8, 1.7, 0.013, 0x34508e, 0.6, 1, 0.75, 0.2, 0x4a64a0, 0x1d3268),
    K(24, 30, 40, 0x7c98e0, 0.28, 0x0b1736, 0x24365f, 0.62, 1.55, 0.012, 0x22335e, 0.6, 1, 0.3, 0.4, 0x2c3d68, 0x141f40),
  ],
}
export function sample(winter, h) {
  const L = DAY[winter ? 'w' : 's']
  let i = 0
  while (i < L.length - 2 && L[i + 1].h < h) i++
  const a = L[i],
    b = L[i + 1],
    t = THREE.MathUtils.clamp((h - a.h) / (b.h - a.h), 0, 1),
    o = {}
  for (const k in a) o[k] = a[k].isColor ? a[k].clone().lerp(b[k], t) : a[k] + (b[k] - a[k]) * t
  return o
}
export class Renderer {
  constructor(host) {
    const gl = (this.gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }))
    if (!gl.capabilities.isWebGL2) throw new Error('Нужен WebGL 2')
    gl.toneMapping = THREE.NoToneMapping
    gl.outputColorSpace = THREE.LinearSRGBColorSpace
    gl.shadowMap.enabled = true
    gl.shadowMap.type = THREE.PCFShadowMap
    gl.info.autoReset = false
    host.append(gl.domElement)
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.045, 700)
    this.dim = 1
    this.sun = new THREE.DirectionalLight(0xffffff, 3)
    this.sun.castShadow = true
    this.scene.add(this.sun, this.sun.target)
    this.spot = new THREE.SpotLight(0xffa040, 0, 16, 1.05, 0.6, 1.4)
    this.scene.add(this.spot, this.spot.target)
    this.skyU = { uZen: u(C(0)), uHor: u(C(0)), uSunC: u(C(0)), uCloudA: u(C(0)), uCloudB: u(C(0)), uGround: u(C(0x6a5a3c)), uSunDir: U.uSunDir, uTime: U.uTime, uCover: u(0.4), uStars: u(0), uDisc: u(1), uGain: u(1), uNoise: U.uNoise }
    const sky = (this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: SKY }),
    ))
    sky.frustumCulled = false
    sky.renderOrder = -100
    this.scene.add(sky)
    this.envScene = new THREE.Scene()
    this.envScene.add(new THREE.Mesh(sky.geometry, sky.material))
    this.pm = new THREE.PMREMGenerator(gl)
    this.fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    this.fs.frustumCulled = false
    this.fsc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    // отскок света от пола и стен в комнатах: чтобы потолок не проваливался в темноту
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0)
    this.scene.add(this.hemi)
    this.outEnv = null
    this.indoor = 0
    this.look = sample(false, 8.2)
    this.grade = { warm: 1, fade: 0 }
    this.dyn = 1
    this.slow = 0
    this.cap = 1
    this.shadowEach = 2
    this.tickN = 0
    this.exp = 1
    this.shake = 0
  }
  quality(q) {
    this.q = PRESETS[q]
    const s = this.sun.shadow
    s.map?.dispose()
    s.map = null
    s.mapSize.setScalar(Math.min(this.q.shadow, this.gl.capabilities.maxTextureSize))
    s.bias = -0.00035
    s.normalBias = 0.028
    s.radius = this.q.shadow > 2048 ? 2.2 : 1.6
    U.uDetail.value = this.q.detail
    this.dyn = 1
    this.build()
  }
  build() {
    const q = this.q,
      half = THREE.HalfFloatType
    for (const t of this.rts || []) t.dispose()
    const w = innerWidth,
      h = innerHeight,
      pr = Math.min(devicePixelRatio || 1, q.scale > 1 ? 2.5 : 2) * q.scale * this.dyn
    this.gl.setPixelRatio(1)
    // предел по числу точек: большой экран планшета не должен считать лишнее
    const cap = Math.min(2600 / Math.max(w * pr, h * pr), Math.sqrt((q.mpx * 1e6) / (w * h * pr * pr)) * this.dyn),
      k = pr * Math.min(1, cap)
    const W = (this.W = Math.max(64, Math.round(w * k))),
      H = (this.H = Math.max(64, Math.round(h * k)))
    this.gl.setSize(W, H, false)
    const cv = this.gl.domElement
    cv.style.width = '100%'
    cv.style.height = '100%'
    const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: half, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o })
    const depth = new THREE.DepthTexture(W, H, THREE.UnsignedIntType)
    this.main = rt(W, H, { depthBuffer: true, samples: q.msaa, depthTexture: depth })
    this.ao = [rt(W / 2, H / 2, { type: THREE.UnsignedByteType }), rt(W / 2, H / 2, { type: THREE.UnsignedByteType })]
    this.bl = []
    for (let i = 0, a = W / 2, b = H / 2; i < q.bloom; i++, a /= 2, b /= 2) this.bl.push([rt(a, b), rt(a, b)])
    this.ray = [rt(W / 4, H / 4), rt(W / 4, H / 4)]
    this.lum ??= new THREE.WebGLRenderTarget(1, 1, { type: half, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.lumNew = true
    this.rts = [this.main, ...this.ao, ...this.bl.flat(), ...this.ray]
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const D = u(depth),
      IP = u(new THREE.Matrix4()),
      PX = u(new THREE.Vector2(1 / W, 1 / H))
    this.sh = { D, IP, PX }
    const POS = 'uniform sampler2D tD;uniform mat4 ip;vec3 vp(vec2 q){float z=texture2D(tD,q).r;vec4 p=ip*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}\n'
    this.mAO = pass(
      POS +
        `uniform vec2 px;uniform float uR;void main(){float z=texture2D(tD,v).r;if(z>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(v);vec2 e=px*1.5;
vec3 a=vp(v+vec2(e.x,0.))-p,b=p-vp(v-vec2(e.x,0.)),c=vp(v+vec2(0.,e.y))-p,d=p-vp(v-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float o=0.,R=uR*clamp(-p.z*.25,.35,1.6);float s=R/-p.z*.8;
for(int i=0;i<N;i++){float f=(float(i)+rn)/float(N);float an=f*6.2832*2.4+rn*6.2832;vec2 q=v+vec2(cos(an)*px.x/px.y,sin(an))*s*f;vec3 w=vp(q)-p;float l=dot(w,w);o+=max(0.,dot(w,n)-.015-(-p.z)*.0012)/(l+.02)*smoothstep(R*R*2.,0.,l);}
gl_FragColor=vec4(vec3(clamp(1.-o*R*1.7/float(N)*2.,0.,1.)),1.);}`,
      { tD: D, ip: IP, px: PX, uR: u(0.55) },
      { N: Math.max(4, q.ao) },
    )
    this.mAB = pass(
      `uniform sampler2D t,tD;uniform vec2 px;uniform vec2 nf;float ld(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}void main(){float c=ld(texture2D(tD,v).r),s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=v+(vec2(x,y)+.5)*px*2.;float d=ld(texture2D(tD,q).r),k=max(.001,1.-abs(d-c)/(c*.03+.03));s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,
      { t: u(null), tD: D, px: PX, nf: u(new THREE.Vector2(this.camera.near, this.camera.far)) },
    )
    this.mDown = pass(
      `uniform sampler2D t;uniform vec2 px;uniform float th;vec3 s(float x,float y){return min(max(vec3(0.),texture2D(t,v+vec2(x,y)*px).rgb),vec3(40.));}void main(){vec3 c=s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.))*.0625;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,
      { t: u(null), px: u(new THREE.Vector2()), th: u(0) },
    )
    // глаз привыкает к свету: средняя яркость кадра копится в одном пикселе
    this.mLum = pass(`uniform sampler2D t;uniform float k;void main(){float s=0.,w=0.;for(int y=0;y<9;y++)for(int x=0;x<13;x++){vec2 q=(vec2(x,y)+.5)/vec2(13.,9.);float c=1.-.6*length(q-.5);vec3 a=min(max(vec3(0.),texture2D(t,q).rgb),vec3(6.));s+=log(max(dot(a,vec3(.3,.59,.11)),.0015))*c;w+=c;}gl_FragColor=vec4(vec3(s/w),k);}`, { t: u(null), k: u(1) }, {}, { transparent: true })
    this.mUp = pass(
      `uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.85,1.);}`,
      { t: u(null), b: u(null), px: u(new THREE.Vector2()) },
    )
    this.mMask = pass(`uniform sampler2D t,tD;void main(){float z=texture2D(tD,v).r;vec3 c=min(max(vec3(0.),texture2D(t,v).rgb),vec3(2.6));gl_FragColor=vec4(z>=.99999?c:vec3(0.),1.);}`, { t: u(null), tD: D })
    this.mRay = pass(`uniform sampler2D t;uniform vec2 sp;uniform float len;void main(){vec2 d=(sp-v)*len/24.;vec3 c=vec3(0.);float w=1.,s=0.;vec2 q=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<24;i++){c+=texture2D(t,clamp(q,0.,1.)).rgb*w;s+=w;w*=.95;q+=d;}gl_FragColor=vec4(c/s,1.);}`, { t: u(null), sp: u(new THREE.Vector2()), len: u(0.8) })
    this.mOut = pass(
      POS +
        `uniform sampler2D t,tA,tB,tR,tL,uNoise;uniform vec2 eye;uniform vec2 px;uniform mat4 cw;uniform vec3 fogC,sunC,sunD,tint,shT,hiT;uniform float fogK,fogH,exp_,bl,ray,sat,vig,grain,time,aoK,cold,fade,blur,inside,heat;
vec3 aces(vec3 x){x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;x=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
void main(){vec3 c;float z=texture2D(tD,v).r;vec3 p=vp(v),wd=mat3(cw)*normalize(p);float D=length(p);vec2 q=v;
 if(heat>0.){float k=heat*smoothstep(16.,70.,D)*(1.-smoothstep(.0,.17,abs(wd.y)));q+=(texture2D(uNoise,vec2(v.x*2.2,v.y*5.-time*.11)).rg-.5)*k*vec2(.0045,.006);}
#ifdef FXAA
 vec3 m=texture2D(t,q).rgb;vec3 a=texture2D(t,q+px*vec2(-1.,-1.)).rgb,b=texture2D(t,q+px*vec2(1.,-1.)).rgb,d=texture2D(t,q+px*vec2(-1.,1.)).rgb,e=texture2D(t,q+px).rgb;vec3 L=vec3(.3,.59,.11);float la=dot(a,L)/(1.+dot(a,L)),lb=dot(b,L)/(1.+dot(b,L)),lc=dot(d,L)/(1.+dot(d,L)),ld=dot(e,L)/(1.+dot(e,L)),lm=dot(m,L)/(1.+dot(m,L));
 float mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float rm=1./(min(abs(dir.x),abs(dir.y))+max((la+lb+lc+ld)*.03,.008));dir=clamp(dir*rm,-8.,8.)*px;vec3 A=.5*(texture2D(t,q+dir*(1./3.-.5)).rgb+texture2D(t,q+dir*(2./3.-.5)).rgb);c=mx-mn<.02?m:A;
#else
 c=texture2D(t,q).rgb;
#endif
 c=min(max(vec3(0.),c),vec3(60.));
 c*=mix(1.,texture2D(tA,v).r,aoK*(1.-smoothstep(20.,60.,D)));
 if(z<.99999&&fogK>0.){float hy=cw[3].y+wd.y*D;float f=1.-exp(-D*fogK*(1.-exp(-(max(hy,0.)+8.)*.09))*fogH);float s=pow(max(dot(wd,sunD),0.),5.);vec3 fc=fogC+sunC*s*.35;c=mix(c,fc,clamp(f,0.,.93));}
 vec3 B=texture2D(tB,v).rgb;c+=B*bl;c+=texture2D(tR,v).rgb*ray;
 float av=exp(texture2D(tL,vec2(.5)).r)*exp_;c*=exp_*tint*clamp(pow(eye.x/max(av,.001),eye.y),.1,7.);
 float r=length((v-.5)*vec2(1.05,.95));c*=1.-vig*smoothstep(.28,.86,r);
 c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));
 float wm=clamp((c.r-c.b*.92)*6.,0.,1.)*cold;vec3 g=mix(vec3(l),c,sat);
 g=mix(g,g*mix(shT,hiT,smoothstep(.04,.75,l)),1.-wm*.85);g+=shT*.014*(1.-smoothstep(0.,.35,l));
 g=mix(g,vec3(dot(g,vec3(.33))),fade*.35);
 vec3 o=mix(g*12.92,1.055*pow(max(g,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,g));
 float gr=texture2D(uNoise,gl_FragCoord.xy/256.+fract(time*vec2(7.13,3.77))).g-.5;o+=gr*grain*(1.-l*.6);
 gl_FragColor=vec4(o,1.);}`,
      {
        t: u(null), tA: u(this.ao[1].texture), tB: u(this.bl[0][1].texture), tR: u(this.ray[1].texture), tL: u(this.lum.texture), eye: u(new THREE.Vector2(0.2, 0)), uNoise: U.uNoise, tD: D, ip: IP, px: PX, cw: u(new THREE.Matrix4()),
        fogC: u(C(0)), sunC: u(C(0)), sunD: U.uSunDir, tint: u(C(0xffffff)), shT: u(C(0xffffff)), hiT: u(C(0xffffff)), fogK: u(0), fogH: u(1), exp_: u(1), bl: u(0.09), ray: u(0), sat: u(1), vig: u(0.38), grain: u(0.035), time: U.uTime, aoK: u(q.ao ? 0.72 : 0), cold: u(0), fade: u(0), blur: u(0), inside: u(0), heat: u(0),
      },
      q.msaa ? {} : { FXAA: 1 },
    )
  }
  draw(mat, target) {
    this.fs.material = mat
    this.gl.setRenderTarget(target)
    this.gl.render(this.fs, this.fsc)
  }
  // свет по времени суток; k — насколько плавно догонять
  light(winter, hour, eye, indoor, dt = 1) {
    const L = (this.look = sample(winter, hour)),
      S = this.skyU,
      az = (L.az * Math.PI) / 180,
      el = (L.el * Math.PI) / 180
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    S.uZen.value.copy(L.zen).multiplyScalar(winter ? 1 : 1.18)
    S.uHor.value.copy(L.hor).multiplyScalar(winter ? 1 : 1.25)
    S.uSunC.value.copy(L.sun).multiplyScalar(Math.min(1.4, L.si * 0.32))
    S.uCloudA.value.copy(L.cA)
    S.uCloudB.value.copy(L.cB)
    S.uCover.value = L.cover
    S.uStars.value = L.stars
    S.uGain.value = winter ? 1 : 1 + 0.55 * THREE.MathUtils.smoothstep(L.si, 1, 4)
    S.uDisc.value = winter ? 0.05 : L.stars > 0.5 ? 0.02 : 1
    S.uGround.value.copy(winter ? C(0xa9b9d6) : C(0x7d6a42)).multiplyScalar(0.3 + 0.5 * Math.min(1, L.si / 4)).lerp(L.hor, 0.25)
    this.sun.color.copy(L.sun)
    // в тёмной комнате лунный свет из окна главный
    this.sun.intensity = this.noShadow ? 0 : L.si * (winter && indoor ? 1 + 2.4 * L.lamp : 1)
    const s = this.sun.shadow.camera,
      R = indoor ? 15 : this.q.area,
      px = (2 * R) / this.sun.shadow.mapSize.x
    if (s.right !== R) {
      s.left = s.bottom = -R
      s.right = s.top = R
      s.near = 1
      s.far = 190
      s.updateProjectionMatrix()
    }
    // привязка к сетке текселей, чтобы тени не дрожали
    const f = this._f || (this._f = new THREE.Object3D()),
      dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).setY(0).normalize(),
      c = eye.clone().addScaledVector(dir, indoor ? 2 : R * 0.55)
    c.y = indoor || eye.y > 8 ? eye.y : 1
    f.position.set(0, 0, 0)
    f.lookAt(U.uSunDir.value)
    f.updateMatrixWorld()
    c.applyMatrix4(f.matrixWorld.clone().invert())
    c.x = Math.round(c.x / px) * px
    c.y = Math.round(c.y / px) * px
    c.applyMatrix4(f.matrixWorld)
    this.sun.target.position.copy(c)
    this.sun.position.copy(c).addScaledVector(U.uSunDir.value, 90)
    this.sun.target.updateMatrixWorld()
    const o = this.mOut.uniforms,
      I = (this.indoor += ((indoor ? 1 : 0) - this.indoor) * Math.min(1, dt * 1.8)),
      w = winter ? 1 : 0
    o.fogC.value.copy(L.fogC).multiplyScalar(0.92)
    o.sunC.value.copy(S.uSunC.value)
    o.fogK.value = L.fog
    o.fogH.value = 1
    const day = 1 - THREE.MathUtils.smoothstep(L.lamp, 0, 0.5)
    this.hemi.intensity = I * (winter ? 0.05 + 0.2 * day : 0.06 + 0.3 * day)
    this.hemi.color.setRGB(...(winter ? [0.8, 0.9, 1.1] : [1.05, 0.96, 0.8]))
    this.hemi.groundColor.setRGB(...(winter ? [0.9, 0.95, 1.1] : [1.3, 1.08, 0.8]))
    this.amb = (winter ? 1.45 : 1.75) * L.amb
    o.exp_.value = THREE.MathUtils.lerp(L.exp * (winter ? 1 : 1.12), this.inExp ?? 1.6, I) * 0.92
    const E = (this.eyeK = winter ? THREE.MathUtils.lerp(0.055 + 0.17 * THREE.MathUtils.smoothstep(L.si, 0.5, 1.6), 0.16, I) : THREE.MathUtils.lerp(0.135 + 0.07 * THREE.MathUtils.smoothstep(L.si, 0.5, 4), 0.145, I))
    // глаза привыкают к темноте, но темнота остаётся темнотой
    const dim = (this.dim += ((this.dimT ?? 1) - this.dim) * Math.min(1, dt * 1.6))
    o.eye.value.set(E * dim, THREE.MathUtils.lerp(0.4, 0.8, I))
    o.tint.value.setRGB(...(w ? [0.86, 0.97, 1.15] : [1.09, 1.0, 0.79]))
    if (w) o.tint.value.lerp(DARK, 1 - dim)
    o.heat.value = w ? 0 : (1 - I) * THREE.MathUtils.smoothstep(L.si, 4, 6.3)
    o.shT.value.setRGB(...(w ? [0.74, 0.94, 1.26] : [1.18, 1.03, 0.72]))
    o.hiT.value.setRGB(...(w ? [0.9, 0.99, 1.1] : [1.06, 1.0, 0.8]))
    o.sat.value = w ? 0.98 : 1.12
    o.cold.value = w
    o.ray.value = this.q.rays && L.si > 0.9 && !winter ? 0.36 : 0
    this.gl.setClearColor(0)
  }
  // окружающий свет улицы (рассеянный от неба) для материалов
  environment() {
    const s = this.q.env
    if (!this.cube) {
      this.cube = new THREE.WebGLCubeRenderTarget(s, { type: THREE.HalfFloatType, generateMipmaps: false })
      this.cam6 = new THREE.CubeCamera(0.1, 10, this.cube)
    }
    const d = this.skyU.uDisc.value,
      gain = this.skyU.uGain.value
    this.skyU.uGain.value = 1
    this.skyU.uDisc.value = 0
    this.cam6.update(this.gl, this.envScene)
    this.skyU.uDisc.value = d
    this.skyU.uGain.value = gain
    const old = this.outRT
    this.outRT = this.pm.fromCubemap(this.cube.texture, this.outRT)
    if (old && old !== this.outRT) old.dispose()
    return (this.outEnv = this.outRT.texture)
  }
  // отражённый свет комнаты: снимок из её центра
  probe(pos, prev) {
    const c = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType, generateMipmaps: false }),
      k = new THREE.CubeCamera(0.05, 60, c)
    k.position.copy(pos)
    this.scene.add(k)
    const sm = this.gl.shadowMap
    k.updateMatrixWorld()
    sm.needsUpdate = true
    sm.autoUpdate = false
    k.update(this.gl, this.scene)
    sm.autoUpdate = true
    this.scene.remove(k)
    const rt = this.pm.fromCubemap(c.texture, prev)
    c.dispose()
    return rt
  }
  render(dt) {
    const g = this.gl,
      cam = this.camera,
      S = this.sh
    g.info.reset()
    cam.updateMatrixWorld()
    S.IP.value.copy(cam.projectionMatrixInverse)
    // карта теней через кадр: её матрица обновляется вместе с ней, поэтому тени не плывут
    const sm = g.shadowMap,
      at = (this.shadowAt ??= new THREE.Vector3(1e6, 0, 0))
    sm.autoUpdate = false
    sm.needsUpdate = !this.noShadow && (!dt || this.tickN++ % this.shadowEach === 0 || at.distanceToSquared(cam.position) > 1)
    if (sm.needsUpdate) at.copy(cam.position)
    g.setRenderTarget(this.main)
    g.clear()
    g.render(this.scene, cam)
    if (this.q.ao) {
      this.draw(this.mAO, this.ao[0])
      this.mAB.uniforms.t.value = this.ao[0].texture
      this.draw(this.mAB, this.ao[1])
    }
    const B = this.bl,
      d = this.mDown.uniforms
    let src = this.main.texture,
      w = this.W,
      h = this.H
    B.forEach(([a], i) => {
      d.t.value = src
      d.px.value.set(1 / w, 1 / h)
      d.th.value = i ? 0 : 1.15 / this.mOut.uniforms.exp_.value
      this.draw(this.mDown, a)
      src = a.texture
      w = a.width
      h = a.height
    })
    const up = this.mUp.uniforms
    for (let i = B.length - 2; i >= 0; i--) {
      const t = i === B.length - 2 ? B[i + 1][0] : B[i + 1][1]
      up.t.value = t.texture
      up.b.value = B[i][0].texture
      up.px.value.set(1 / t.width, 1 / t.height)
      this.draw(this.mUp, B[i][1])
    }
    const o = this.mOut.uniforms,
      p = U.uSunDir.value.clone().multiplyScalar(500).add(cam.position).project(cam),
      look = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).dot(U.uSunDir.value),
      ray = o.ray.value * THREE.MathUtils.smoothstep(look, 0.05, 0.6)
    o.ray.value = ray
    if (ray > 0.01) {
      this.mMask.uniforms.t.value = this.main.texture
      this.draw(this.mMask, this.ray[0])
      this.mRay.uniforms.sp.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5)
      this.mRay.uniforms.t.value = this.ray[0].texture
      this.mRay.uniforms.len.value = 0.85
      this.draw(this.mRay, this.ray[1])
      this.mRay.uniforms.t.value = this.ray[1].texture
      this.mRay.uniforms.len.value = 0.12
      this.draw(this.mRay, this.ray[0])
      o.tR.value = this.ray[0].texture
    }
    o.t.value = this.main.texture
    o.cw.value.copy(cam.matrixWorld)
    this.mLum.uniforms.t.value = this.main.texture
    this.mLum.uniforms.k.value = this.lumNew || !dt ? 1 : 1 - Math.exp(-dt * 1.7)
    this.lumNew = false
    const ac = g.autoClear
    g.autoClear = false
    this.draw(this.mLum, this.lum)
    g.autoClear = ac
    this.draw(this.mOut, null)
    // адаптивное разрешение: если кадры стабильно медленные — чуть меньше пикселей
    if (this.adaptive !== false && dt) {
      this.avg = (this.avg ?? 0.016) * 0.97 + dt * 0.03
      this.slow += dt
      if (this.slow > 3) {
        this.slow = 0
        const old = this.dyn
        // тени обновляются реже, если тяжело; разрешение не скачет туда-обратно
        this.shadowEach = this.avg > 1 / 42 ? 3 : 2
        if (this.avg > 1 / 36) {
          if (this.rose) this.cap = this.dyn - 0.05
          this.dyn = Math.max(0.5, this.dyn - 0.12)
          this.rose = false
        } else if (this.avg < 1 / 57 && this.dyn < this.cap) (this.dyn = Math.min(this.cap, this.dyn + 0.06)), (this.rose = true)
        if (Math.abs(old - this.dyn) > 0.01) this.build()
      }
    }
  }
}
