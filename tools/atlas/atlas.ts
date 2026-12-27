/* Renders the standing figure from the front and the back, and one layer per muscle, for the Progress map.
   Run with tools/atlas/make.py. Uses the same rig, skin and light as the exercise player. */
import { Skin } from '../player/skin'
import { Matrix4 } from 'three/src/math/Matrix4.js'
const W = window as any
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const f32 = ([s, d]: any) => Float32Array.from(new Int16Array(bytes(d).buffer), (v) => (v / 32767) * s)
const u16 = (d: string) => new Uint16Array(bytes(d).buffer)
let R: any = null
function rig(name: string) {
  if (R) return R
  const S = W.RIGS[name], xyz = f32(S.xyz), w = f32(S.w), bind = new Float32Array(w.length * 4)
  for (let i = 0; i < w.length; i++) { bind[4 * i] = xyz[3 * i]; bind[4 * i + 1] = xyz[3 * i + 1]; bind[4 * i + 2] = xyz[3 * i + 2]; bind[4 * i + 3] = w[i] }
  const spans = bytes(S.spans)
  for (let i = 0, c = 0; i < spans.length; i++) { let s = 0; for (let j = 0; j < spans[i]; j++) s += bind[4 * (c + j) + 3]; for (let j = 0; j < spans[i]; j++, c++) for (let k = 0; k < 4; k++) bind[4 * c + k] /= s || 1 }
  const A: any = { spans, bones: bytes(S.bones), bind, weld: Uint16Array.from(spans, (_, i) => i), indices: u16(S.indices) }
  return (R = { header: { joints: S.joints }, array: (k: string) => A[k], floats: (k: string) => A[k], has: (k: string) => k in A })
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
const key = (a: number, b: number, c: number) => [a, b, c].sort((x, y) => x - y).join()
W.atlas = function (base: string, frame: number, names: Record<string, [string, number]>, cw: number, ch: number, labels: Record<string, number[]> | null) {
  const skin = new Skin(clip(W.MOVES[base]) as any, rig(W.MOVES[base].rig)) as any
  skin.pose(frame, { good: 1 })
  const T = skin.triangles, n = skin.points.length / 3, faces: any = {}
  // names: muscle -> [exercise that carries it, its group number there]
  for (const m in names) {
    const [id, want] = names[m] as any, s = new Skin(clip(W.MOVES[id]) as any, rig('')) as any; let at = 0
    W.MOVES[id].counts.forEach((size: number, g: number) => { if (g === want) { const F = (faces[m] = new Set()); for (let i = at; i < at + size; i += 3) F.add(key(s.triangles[i], s.triangles[i + 1], s.triangles[i + 2])) } at += size })
  }
  if (!labels) return { points: [...skin.points], normals: [...skin.normals], tris: [...T], faces: Object.fromEntries(Object.entries(faces).map(([k, v]: any) => [k, [...v]])) }
  const cv = document.createElement('canvas'); cv.width = cw * 2; cv.height = ch * 2
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true })!
  const VS = `attribute vec3 p,n;attribute float a;uniform vec3 mid;uniform vec2 size;uniform float side;varying vec3 N;varying float A;void main(){vec3 q=p-mid;q.xz*=side;N=n;N.xz*=side;A=a;gl_Position=vec4(q.xy/size,-q.z*.3,1.);}`
  const FS = `precision highp float;varying vec3 N;varying float A;uniform float mode;void main(){vec3 n=normalize(N);
float d=clamp((dot(n,normalize(vec3(-.45,.62,.64)))+.25)/1.25,0.,1.),b=clamp(dot(n,normalize(vec3(.75,.1,.35))),0.,1.),r=clamp(1.-n.z,0.,1.),h=pow(clamp(dot(n,normalize(vec3(-.25,.36,.9))),.0001,1.),26.);
float s=clamp(.10+.84*pow(max(d,.0001),1.25)+.14*b,0.,1.);
if(mode>.5){gl_FragColor=vec4(vec3(clamp(s+.10*h+.30*pow(r,2.2),0.,1.)),smoothstep(.52,.74,A));return;}
vec3 C=vec3(.27,.42,.46),c=mix(vec3(.040,.085,.098),C,s)+C*h*.12+vec3(.30,.62,.58)*pow(max(r,.0001),2.4)*.42;gl_FragColor=vec4(c,1.);}`
  const pr = gl.createProgram()!
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as any) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)!); gl.attachShader(pr, h) }
  gl.linkProgram(pr); gl.useProgram(pr); gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.DEPTH_TEST)
  const put = (name: string, d: Float32Array, k: number) => { const b = gl.createBuffer(), l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 0, 0) }
  put('p', skin.points, 3); put('n', skin.normals, 3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, T, gl.STATIC_DRAW)
  let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < skin.points.length; i++) { lo[i % 3] = Math.min(lo[i % 3], skin.points[i]); hi[i % 3] = Math.max(hi[i % 3], skin.points[i]) }
  const u = (k: string) => gl.getUniformLocation(pr, k), half = Math.max((hi[1] - lo[1]) / 2, ((hi[0] - lo[0]) / 2) * ch / cw) * 1.02
  gl.uniform3f(u('mid'), (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); gl.uniform2f(u('size'), half * cw / ch, half)
  const out: any = { box: [lo, hi], img: {} }
  const shot = (name: string, w: Float32Array, mode: number) => { put('a', w, 1); gl.uniform1f(u('mode'), mode); for (const [side, s] of [['front', 1], ['back', -1]] as any) { gl.uniform1f(u('side'), s); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_SHORT, 0); out.img[name + '|' + side] = cv.toDataURL('image/png') } }
  shot('base', new Float32Array(n), 0); for (const m in labels) shot(m, Float32Array.from(labels[m]), 1)
  return out
}
