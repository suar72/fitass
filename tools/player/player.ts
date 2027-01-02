import { Skin } from './skin'
import { paintMuscles, paintSpot } from './paint'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Quaternion } from 'three/src/math/Quaternion.js'
import { Vector3 } from 'three/src/math/Vector3.js'
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const f32 = ([s, d]: any) => Float32Array.from(new Int16Array(bytes(d).buffer), (v) => (v / 32767) * s)
const u16 = (d: string) => new Uint16Array(bytes(d).buffer)
const W = window as any
const rigs: any = {}
/* back exercises start turned round, so the working muscles face you */
const START: any = { 'machine-seated-cable-row': 1.7, 'barbell-bent-over-row': 1.5, 'landmine-t-bar-rows': 1.5, 'pull-ups': 2.4, 'kettlebell-row': 1.5, 'dumbbell-rear-delt-fly': 1.6, 'barbell-romanian-deadlift': 1.5, 'dumbbell-stiff-leg-deadlift': 1.5, 'sumo-deadlift': .4, 'seated-leg-curl': .7, 'machine-back-extension': 1.3, 'dumbbell-tricep-kickback': .6, 'machine-tricep-extension': .5, 'dumbbell-single-leg-calf-raise': 1.2, 'machine-hip-abduction': -.5, 'machine-hip-adduction': -.5, 'wide-grip-lat-pulldown': 2.2, 'machine-assisted-pull-up': 2.2, 'dumbbell-row-bilateral': 1.5, 'reverse-pec-deck': 2.1, 'barbell-deadlift': 1.25 , 'machine-dips': 1.0, 'dumbbell-seated-overhead-tricep-extension': .5 }
const FIT: any = { 'machine-leg-press': 1.2, 'machine-pec-fly': 1.08, 'reverse-pec-deck': 1.06, 'machine-dips': 1.08, 'landmine-t-bar-rows': .88 }
/* on the back the chest spreads and flattens a little. Standing it keeps its shape */
const SUPINE = new Set(['lying-straight-leg-raise', 'reverse-crunch', 'glute-bridge', 'dead-bug', 'crunches', 'bicycle-crunches'])
function settleChest(P: Float32Array) {
  const s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let i = 0; i < P.length; i += 3) { const x = Math.abs(P[i]), y = P[i + 1], z = P[i + 2]; if (z > .02 && x < .22 && y > 1.1 && y < 1.45) P[i + 2] -= .013 * s(.02, .08, z) * (.35 + .65 * s(.03, .12, x)) * (1 - s(.15, .22, x)) * Math.exp(-(((y - 1.325) / .05) ** 2)) }
}
function rig(name: string) {
  if (rigs[name]) return rigs[name]
  const R = W.RIGS[name], xyz = f32(R.xyz), w = f32(R.w), bind = new Float32Array(w.length * 4)
  for (let i = 0; i < w.length; i++) { bind[4 * i] = xyz[3 * i]; bind[4 * i + 1] = xyz[3 * i + 1]; bind[4 * i + 2] = xyz[3 * i + 2]; bind[4 * i + 3] = w[i] }
  const spans = bytes(R.spans)
  // rounding must not make the weights of a point drift from 1
  for (let i = 0, c = 0; i < spans.length; i++) { let s = 0; for (let j = 0; j < spans[i]; j++) s += bind[4 * (c + j) + 3]; for (let j = 0; j < spans[i]; j++, c++) for (let k = 0; k < 4; k++) bind[4 * c + k] /= s || 1 }
  const A: any = { spans, bones: bytes(R.bones), bind, weld: Uint16Array.from(spans, (_, i) => i), indices: u16(R.indices) }
  W.RIGS[name] = 1
  return (rigs[name] = { header: { joints: R.joints }, array: (k: string) => A[k], floats: (k: string) => A[k], has: (k: string) => k in A })
}
function clip(M: any) {
  const A: any = {}
  for (const k in M.q) A[k] = f32(M.q[k])
  for (const k in M.u) A[k] = u16(M.u[k])
  for (const k in M.m) {
    const r = f32(M.m[k][0]), t = f32(M.m[k][1]), n = M.m[k][2], P = new Float32Array(n * 12)
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) P[12 * i + 4 * a + b] = r[9 * i + 3 * a + b]; P[12 * i + 4 * a + 3] = t[3 * i + a] }
    A[k] = P
  }
  return { header: M, array: (k: string) => A[k], floats: (k: string) => A[k], has: (k: string) => k in A }
}
/* unit shapes for benches, pads and cables */
function unit(kind: number): [Float32Array, Uint16Array] {
  const p: number[] = [], i: number[] = []
  if (kind === 1) {
    for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) p.push(x, y, z)
    i.push(0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3)
  } else {
    const N = 24, R = kind === 0 ? [[0, -.5], [.5, -.5], [.5, .5], [0, .5]] : [...Array(13)].map((_, k) => [Math.sin((k / 12) * Math.PI) / 2, -Math.cos((k / 12) * Math.PI) / 2])
    for (const [r, y] of R) for (let k = 0; k < N; k++) p.push(r * Math.cos((k / N) * 2 * Math.PI), y, r * Math.sin((k / N) * 2 * Math.PI))
    for (let a = 0; a < R.length - 1; a++) for (let k = 0; k < N; k++) { const b = a * N + k, c = a * N + ((k + 1) % N); i.push(b, b + N, c, c, b + N, c + N) }
  }
  return [new Float32Array(p), new Uint16Array(i)]
}
const VS = `attribute vec3 p,n;attribute vec2 a;uniform mat3 view;uniform vec3 mid;uniform vec2 size;uniform float grow;varying vec3 N;varying vec2 A;varying float Y;
void main(){vec3 q=view*(p+n*grow-mid);N=view*n;A=a;Y=p.y;gl_Position=vec4(q.xy/size,-q.z*.22,1.);}`
const FS = `#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 N;varying vec2 A;varying float Y;uniform float halo;uniform vec3 rest,work;
void main(){vec3 n=normalize(N);float k=smoothstep(0.,1.,clamp(A.y,0.,1.));vec3 C=mix(rest,work,k);
if(halo>0.){float q=halo*(.6+2.6*k)*pow(clamp(n.z,.0001,1.),2.2);gl_FragColor=vec4(C*q,0.);return;}
float d=clamp((dot(n,normalize(vec3(-.45,.62,.64)))+.25)/1.25,0.,1.),b=clamp(dot(n,normalize(vec3(.75,.1,.35))),0.,1.),r=clamp(1.-n.z,0.,1.);
float h=pow(clamp(dot(n,normalize(vec3(-.25,.36,.9))),.0001,1.),26.);
vec3 c=mix(vec3(.030,.075,.088),C,clamp(.06+.86*pow(max(d,.0001),1.45)+.12*b,0.,1.));
c+=mix(C,vec3(1.),.35)*h*.14+mix(vec3(.36,.95,.80),C,.35+.65*k)*pow(max(r,.0001),2.2)*.58+C*k*.16;
gl_FragColor=vec4(c,1.);}`
/* machines and weights are dim glass, but where a hand holds them they are solid metal or rubber */
const VE = `attribute vec3 p;uniform mat4 at;uniform mat3 view;uniform vec3 mid;uniform vec2 size;varying vec3 Q,W,R;
void main(){vec4 w=at*vec4(p,1.);W=w.xyz;R=view*(mat3(at)*vec3(p.x,0.,p.z));vec3 q=view*(W-mid);Q=q;gl_Position=vec4(q.xy/size,-q.z*.22,1.);}`
const FE = `#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 Q,W,R;uniform vec3 handL,handR;uniform float held,tube,rubber,solid,glass;void main(){float s=held*(1.-smoothstep(.12,.24,min(distance(W,handL),distance(W,handR))));if(solid>.5?s<.95:s>=.95)discard;
vec3 n=normalize(cross(dFdx(Q),dFdy(Q)));if(n.z<0.)n=-n;
if(tube>.5){vec3 m=normalize(R);if(abs(dot(m,n))>.85)n=m.z<0.?-m:m;}
float d=clamp(dot(n,normalize(vec3(-.35,.58,.73))),0.,1.),r=pow(clamp(1.-n.z,.0001,1.),2.);
vec3 c=vec3(.30,.42,.46)*(.28+.80*d)+vec3(.30,.50,.52)*r*.5;
float g=pow(clamp(dot(n,normalize(vec3(-.25,.50,.82))),.0001,1.),22.);
vec3 m=mix(vec3(.42,.57,.61)*(.38+.72*d)+vec3(.85,1.,1.)*g*.45+vec3(.30,.50,.52)*(r*.4+.55*clamp(-n.y,0.,1.)),vec3(.13,.19,.21)*(.45+.95*d)+vec3(.4,.55,.58)*(g*.18+r*.35),rubber);
c=mix(c,m,s);float a=solid>.5?1.:mix(glass,1.,s);gl_FragColor=vec4(c*a,a);}`

W.MovePlayer = function (host: HTMLElement) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.prepend(cv)
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true })!
  if (!gl || !gl.getExtension('OES_standard_derivatives')) { cv.remove(); throw new Error('no webgl') }
  const program = (v: string, f: string) => {
    const p = gl.createProgram()!
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as any) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(p, h) }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link')
    const u: any = {}, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < c; i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n) }
    return { p, u }
  }
  const PB = program(VS, FS), PE = program(VE, FE), aN = gl.getAttribLocation(PB.p, 'n'), aA = gl.getAttribLocation(PB.p, 'a')
  const buf = (data: any, t = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer()!; gl.bindBuffer(t, b); gl.bufferData(t, data, use); return b }
  const units: any = {}, mesh = (p: Float32Array, i: Uint16Array) => ({ v: buf(p), i: buf(i, gl.ELEMENT_ARRAY_BUFFER), n: i.length })
  const part = (k: number) => units[k] || (units[k] = mesh(...unit(k)))
  const vp = buf(new Float32Array(3), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), vn = buf(new Float32Array(3), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), va = buf(new Float32Array(2)), ib = buf(new Uint16Array(3), gl.ELEMENT_ARRAY_BUFFER)
  let form: any = { good: 1 }, change: any = null, cam: any = null, move: any = null, tint = [.36, .95, .80], cur: any = null, yaw = 0, clock = 0, playing = false, seen = true, raf = 0, last = 0, drag = false, near = 0, want = 0, side = '', swing = 0, tilt = 0, lx = 0, sweep = 9, shown = -1
  const m4 = new Matrix4(), q = new Quaternion(), v = new Vector3(), s1 = new Vector3(1, 1, 1), up = new Vector3(0, 1, 0), tail = new Vector3(), head = new Vector3()
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches
  const made: any = {}, gears: any = {}, gear = (n: string) => gears[n] || (gears[n] = mesh(f32(W.EQ[n].p), u16(W.EQ[n].i)))
  function get(id: string) {
    if (made[id]) return made[id]
    const M = W.MOVES[id], skin = new Skin(clip(M) as any, rig(M.rig)), n = skin.points.length / 3, rest = (skin as any).rest as Float32Array
    if (SUPINE.has(id.replace('~', ''))) settleChest(rest)
    const paint = paintMuscles(skin, M.share.map((x: number) => .8 * Math.max(0, x < .35 ? 0 : x * x * (x > .9 ? 1 : .8)))), a = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) { a[2 * i] = rest[3 * i + 1] + .62 * rest[3 * i + 2]; a[2 * i + 1] = paint[i] }
    const home = { c: M.camera.center, f: M.camera.from, h: M.camera.height * (FIT[id] || 1), w: M.camera.width * (FIT[id] || 1), y: START[id] || 0 }
    const eq = M.eq.map((e: any) => ({ k: e.k, at: e.at, g: gear(e.n) }))
    return (made[id] = { M, skin, a, eq, paint, home })
  }
  function stretch(w: number, d: number, e: ArrayLike<number>, k: number) {
    tail.set(e[k], e[k + 1], e[k + 2]); head.set(e[k + 3], e[k + 4], e[k + 5]); const l = tail.distanceTo(head); if (l < 1e-4) return null
    v.lerpVectors(tail, head, .5); return m4.compose(v, q.setFromUnitVectors(up, head.sub(tail).divideScalar(l)), new Vector3(w, l, d)).elements
  }
  const place = (a: ArrayLike<number>, k: number) => m4.compose(v.set(a[k], a[k + 1], a[k + 2]), q.set(a[k + 3], a[k + 4], a[k + 5], a[k + 6]).normalize(), s1).elements
  /** where the hands close, or null when they hold nothing */
  function hands(): any {
    if (!cur || !/grip|overhead/.test(cur.M.rig)) return null
    const n = cur.skin.now, g = (s: string) => { const k = 12 * cur.skin.joints.findIndex((j: any) => j.name === 'grip' + s); return k < 0 ? null : [n[k + 3], n[k + 7], n[k + 11]] }, L = g('L'), R = g('R')
    return L && R ? { L, R } : null
  }
  /** the direction from which the body hides the hands least, over the whole movement. A small turn is better than a big one */
  function look() {
    // a weight in one hand only: that hand
    const J = cur.skin.propJoints, only = J.length === 1 ? cur.skin.joints[J[0]].name.slice(-1) : ''
    let gap = 0; const N = cur.skin.frames, P = cur.skin.points, now = Math.atan2(cam.f[0], cam.f[2]) + yaw, all: any[] = []
    for (let k = -11; k <= 12; k++) for (const b of [.15, .4, .7]) { const y = k * Math.PI / 12, c = now + y; all.push({ y, b, f: [Math.sin(c) * Math.cos(b), Math.sin(b), Math.cos(c) * Math.cos(b)], L: 0, R: 0 }) }
    for (const q of [0, .17, .33, .5]) {
      cur.skin.pose(Math.round(q * (N - 1)), form); const h = hands(); gap = Math.max(gap, Math.hypot(h.L[0] - h.R[0], h.L[1] - h.R[1], h.L[2] - h.R[2]))
      for (const s of ['L', 'R']) { const c = h[s], B: number[] = []
        for (let i = 0; i < P.length; i += 6) { const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2]; if (x * x + y * y + z * z > .0196) B.push(x, y, z) }
        for (const o of all) { const [x, y, z] = o.f; let n = 0; for (let i = 0; i < B.length; i += 3) { const d = B[i] * x + B[i + 1] * y + B[i + 2] * z; if (d > .02 && B[i] * B[i] + B[i + 1] * B[i + 1] + B[i + 2] * B[i + 2] - d * d < .0081) n++ } o[s] += Math.min(n, 60) }
      }
    }
    let best: any = null
    for (const o of all) for (const s of only ? [only] : gap < .45 ? [''] : ['L', 'R']) { const c = (s ? o[s] * 2 : o.L + o.R) + 14 * Math.abs(o.y) + 12 * Math.abs(o.b - .25); if (!best || c < best.c) best = { c, o, s } }
    swing = best.o.y; tilt = best.o.b; side = best.s; shown = -1
  }
  function draw() {
    const w = cv.width, h = cv.height; if (!w || !h || !cur) return
    const { M, skin, eq } = cur, fr = Math.floor(clock) % skin.frames
    if (fr !== shown) { shown = fr; skin.pose(fr, form); gl.bindBuffer(gl.ARRAY_BUFFER, vp); gl.bufferData(gl.ARRAY_BUFFER, skin.points, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, vn); gl.bufferData(gl.ARRAY_BUFFER, skin.normals, gl.DYNAMIC_DRAW) }
    // close to the hands: the picture follows them through the movement
    const at = hands(), e = near * near * (3 - 2 * near), L = at && at.L, H = at && at.R, one = side === 'L' ? L : side === 'R' ? H : null, gap = L && H && !one ? Math.hypot(L[0] - H[0], L[1] - H[1], L[2] - H[2]) : 0
    const see = at && e ? { c: [0, 1, 2].map((i) => cam.c[i] + ((one ? one[i] : (L![i] + H![i]) / 2) - cam.c[i]) * e), h: cam.h + (Math.max(.40, gap * .9 + .1) - cam.h) * e, w: cam.w + (gap + .36 - cam.w) * e } : cam
    const f = v.set(cam.f[0], cam.f[1], cam.f[2]).normalize().clone()
    if (e) { const a = Math.atan2(f.x, f.z) + swing * e, b = Math.asin(f.y) * (1 - e) + tilt * e; f.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)) }
    f.applyAxisAngle(up, yaw); const r = new Vector3().crossVectors(up, f).normalize(), t = new Vector3().crossVectors(f, r)
    const view = [r.x, t.x, f.x, r.y, t.y, f.y, r.z, t.z, f.z], half = Math.max(see.h, see.w * h / w) / 2
    const common = (P: any) => { gl.useProgram(P.p); gl.uniformMatrix3fv(P.u.view, false, view); gl.uniform3fv(P.u.mid, see.c); gl.uniform2f(P.u.size, half * w / h, half) }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND)
    common(PB); gl.uniform3f(PB.u.rest, .36, .57, .62); gl.uniform3fv(PB.u.work, tint); 
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(aN); gl.enableVertexAttribArray(aA)
    gl.bindBuffer(gl.ARRAY_BUFFER, vp); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, vn); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, va); gl.vertexAttribPointer(aA, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
    const n = skin.triangles.length, tri = () => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0)
    gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST)
    for (const [g, a] of [[.012, .10], [.030, .062], [.055, .036]]) { gl.uniform1f(PB.u.grow, g); gl.uniform1f(PB.u.halo, a); tri() }
    gl.uniform1f(PB.u.grow, 0); gl.uniform1f(PB.u.halo, 0); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tri()
    // machines and weights: one layer of dim glass over the body
    gl.disableVertexAttribArray(aN); gl.disableVertexAttribArray(aA); common(PE); if (at) { gl.uniform3fv(PE.u.handL, at.L); gl.uniform3fv(PE.u.handR, at.R) }
    const list: any[] = []; let ri = 0, pi = 0
    const add = (g: any, m: any, t = 0, b = 0) => { if (m) list.push([g, new Float32Array(m), t, b]) }
    for (const e of eq) {
      if (e.k === 'still') add(e.g, e.at ? place(e.at, 0) : m4.identity().elements)
      else if (e.k === 'rigid') add(e.g, place(skin.places, 7 * ri++))
      else if (skin.propJoints.length) for (const j of skin.propJoints) { const p = new Vector3(), o = new Quaternion(); skin.hold(j, p, o); add(e.g, m4.compose(p, o, s1).elements) }
      else add(e.g, m4.makeTranslation(skin.bar.x, skin.bar.y, skin.bar.z).elements)
    }
    for (const p of M.parts || []) add(part(p[0]), p.length === 4 ? stretch(p[1], p[2], skin.ends, 6 * pi++) : stretch(p[1], p[2], p, 4), p[0] === 0 ? 1 : 0, p[3] === 1 || p[3] === 2 ? p[3] : 0)
    // what the hands hold comes first, so that it shows through a plate in front of it. Then the glass: depth, then colour
    gl.uniform1f(PE.u.glass, .62 - .34 * e)
    for (const pass of at ? [2, 0, 1] : [0, 1]) { gl.uniform1f(PE.u.solid, pass === 2 ? 1 : 0); gl.colorMask(!!pass, !!pass, !!pass, !!pass); for (const [g, m, t, b] of list) { gl.uniformMatrix4fv(PE.u.at, false, m); gl.uniform1f(PE.u.tube, t); gl.uniform1f(PE.u.rubber, b === 1 ? 1 : 0); gl.uniform1f(PE.u.held, at && b !== 2 ? 1 : 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0) } }
  }
  const tick = (t: number) => {
    raf = 0; const dt = Math.min(1 / 12, last ? (t - last) / 1000 : 0); last = t
    const ease = (k: number) => k * k * (3 - 2 * k)
    if (change) {
      change.t += dt; const k = Math.min(1, change.t / .6), e = ease(k); form = {}
      for (const m in change.from) form[m] = change.from[m] * (1 - e)
      form[change.to] = (form[change.to] || 0) + e; shown = -1
      if (k === 1) { form = { [change.to]: 1 }; change = null }
    }
    if (move) {
      move.t += dt; const k = Math.min(1, move.t / .6), e = ease(k), mix = (a: number, b: number) => a + (b - a) * e, A = move.a, B = move.b
      cam = { c: [0, 1, 2].map((i) => mix(A.c[i], B.c[i])), f: [0, 1, 2].map((i) => mix(A.f[i], B.f[i])), h: mix(A.h, B.h), w: mix(A.w, B.w) }; yaw = mix(move.y, B.y); if (k === 1) move = null
    }
    if (near !== want) near = want > near ? Math.min(want, near + dt / .6) : Math.max(want, near - dt / .6)
    if (cur && playing) clock = (clock + dt * cur.M.fps * (1 + (cur.skin.rushes ? form.tempo || 0 : 0))) % cur.skin.frames
    if (sweep < 8) { sweep -= dt * 1.7; if (sweep < -.2) sweep = 9 }
    draw(); if ((playing || sweep < 8 || change || move || near !== want) && seen && !document.hidden) wake(); else last = 0
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick) }
  cv.addEventListener('pointerdown', (e) => { drag = true; move = null; lx = e.clientX; try { cv.setPointerCapture(e.pointerId) } catch (_) {} })
  cv.addEventListener('pointermove', (e) => { if (!drag) return; yaw += (lx - e.clientX) * .011; lx = e.clientX; wake() })
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => (drag = false))
  cv.addEventListener('webglcontextlost', () => { cv.style.visibility = 'hidden' })
  const size = () => { const r = Math.min(2, devicePixelRatio || 1), w = Math.round(host.clientWidth * r), h = Math.round(host.clientHeight * r); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } wake() }
  new ResizeObserver(size).observe(host)
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) wake() }).observe(host)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  return {
    load(id: string) {
      cur = get(id); shown = -1; form = { good: 1 }; change = move = null; cam = cur.home; yaw = cam.y; near = want = 0; tint = [.36, .95, .80]; clock = 0; gl.bindBuffer(gl.ARRAY_BUFFER, va); gl.bufferData(gl.ARRAY_BUFFER, cur.a, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cur.skin.triangles, gl.STATIC_DRAW)
      if (calm()) clock = cur.skin.frames * .45
      size(); wake()
    },
    /** Show a mistake ("wrong"), the same spot done right, or the whole exercise again. */
    form(id: string | null, wrong: boolean) {
      if (!cur) return
      want = 0
      const M = cur.M, g = id && M.guides[id], to = id && wrong ? id : 'good', a = cur.a.slice(), spot = g && g.radius ? paintSpot(cur.skin, M.region[id!], g.radius) : null, p = spot || cur.paint
      for (let i = 0; i < p.length; i++) a[2 * i + 1] = p[i]
      tint = spot && wrong ? [1, .56, .40] : [.36, .95, .80]; gl.bindBuffer(gl.ARRAY_BUFFER, va); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW)
      const b = g ? { c: g.center, f: g.from, h: g.height * 1.25, w: g.width * 1.25, y: 0 } : cur.home
      if (calm()) { form = { [to]: 1 }; cam = b; yaw = b.y; shown = -1 } else { change = form[to] === 1 ? null : { from: { ...form }, to, t: 0 }; move = { a: cam, b, y: yaw, t: 0 } }
      wake()
    },
    /** One frame, zoomed to the body. Used to make the small pictures. */
    still(f: number, pad: number) {
      sweep = 9; clock = f; cur.skin.pose(f, form); const P = cur.skin.points, F = v.set(cam.f[0], cam.f[1], cam.f[2]).normalize().clone().applyAxisAngle(up, yaw), r = new Vector3().crossVectors(up, F).normalize(), t = new Vector3().crossVectors(F, r)
      let a = 9, b = -9, c = 9, d = -9
      for (let i = 0; i < P.length; i += 3) { const x = P[i] * r.x + P[i + 1] * r.y + P[i + 2] * r.z, y = P[i] * t.x + P[i + 1] * t.y + P[i + 2] * t.z; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) }
      const m = r.clone().multiplyScalar((a + b) / 2).addScaledVector(t, (c + d) / 2); cam = { ...cam, c: [m.x, m.y, m.z], h: (d - c) * pad, w: (b - a) * pad }; shown = -1; draw()
    },
    settle() { near = want; if (change) { form = { [change.to]: 1 }; change = null } if (move) { cam = move.b; yaw = cam.y; move = null } shown = -1; draw() },
    /** Close to the hands, or back to the whole body. Hands that are far apart: the one nearest to you. */
    grip(on: boolean) {
      const a = hands(); if (!a) return false
      if (on) look()
      want = on ? 1 : 0; if (calm()) near = want; wake(); return on
    },
    get close() { return want === 1 }, get holds() { return !!hands() },
    play(on: boolean) { playing = on; wake() },
    turn(a: number) { yaw += a; wake() },
    seek(f: number) { clock = f; sweep = 9; shown = -1; draw() },
    get playing() { return playing },
  }
}
