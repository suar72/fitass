/* Brings clips in line with the written steps: node tools/form.js [clip ...]
   Arms that stop short of straight at the end of a press, a dip or an extension go on until they are as straight as a hanging arm (166 degrees). The bar, the dumbbells, or the handle,
   cable and stack of a machine go with the hands. Clips that travel too far are played over a shorter stretch of their own path. Mistakes keep their own movement.
   A clip that is done carries "form":1. node tools/form.js --check tests all of them, and that no joint jumps. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'public/moves'), CHECK = process.argv.includes('--check'), only = process.argv.slice(2).filter(a => a[0] !== '-');
global.window = {}; require('./player/bend.js'); for (const f of fs.readdirSync(DIR).filter(f => /^rig-/.test(f))) eval(fs.readFileSync(path.join(DIR, f), 'utf8'));
const deg = Math.PI / 180, STRAIGHT = 166, unpack = ([s, d]) => Float64Array.from(new Int16Array(Uint8Array.from(Buffer.from(d, 'base64')).buffer), v => v / 32767 * s);
const pack = a => { let s = 0; for (const v of a) s = Math.max(s, Math.abs(v)); s = s || 1; return [+s.toFixed(6), Buffer.from(Int16Array.from(a, v => Math.round(v / s * 32767)).buffer).toString('base64')] };
const end = (t, i) => { let d = 0, q = false; for (let k = i; ; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === '"') q = false } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return k + 1 } };
const ARMS = { 'barbell-overhead-press': 'up', 'dumbbell-seated-overhead-press': 'up', 'standing-dumbbell-overhead-press': 'up', 'arnold-press': 'up', 'dumbbell-bench-press': 'up', 'dumbbell-thruster': 'up', 'dumbbell-seated-overhead-tricep-extension': 'up', 'dumbbell-standing-overhead-tricep-extension': 'up',
  'parallel-bar-dips': 'body', 'machine-dips': 'machine', 'selectorized-overhead-press-machine': 'machine', 'machine-chest-press': 'machine', 'incline-machine-chest-press': 'machine' };
/* dumbbells that finish over the shoulders, not over the head: how far apart the hands are at the top, metres. Closer than this the upper arms stand upright beside the head */
const WIDE = { 'dumbbell-seated-overhead-press': .5, 'standing-dumbbell-overhead-press': .5, 'arnold-press': .5, 'dumbbell-thruster': .5 };
/* rows and pulls that start with arms that are not yet straight, and how far straight they should be */
const PULL = { 'wide-grip-lat-pulldown': 160, 'landmine-t-bar-rows': 163, 'kettlebell-row': 163, 'cable-rope-face-pulls': 163 };
const EVEN = ['dumbbell-row-bilateral'], SLOW = { 'zottman-curl': 2.2 };   // both arms alike; the turn of the hands takes this much longer
/* lying on the back with the arms by the sides: palms down on the mat (ACE, reverse crunch; UPMC, leg lifts), in the mistakes too */
const FLAT = ['lying-straight-leg-raise', 'reverse-crunch', 'glute-bridge'], PALM = { up: [0, .995, -.1], fingers: [0, .1, .995], y: .055, x: .28 };
const CALM = ['pull-ups', 'machine-assisted-pull-up'];
/* what is measured, and how far it may go */
const SHORT = { 'machine-leg-press': ['knee', 88, { knees: 88, half: 118 }], 'ez-bar-upright-row': ['elbow over shoulder, cm', -1] };
const angle = (B, a, b, c) => { const u = B.unit(B.sub(a, b)), v = B.unit(B.sub(c, b)); return Math.acos(Math.max(-1, Math.min(1, B.dot(u, v)))) / deg };
const elbow = B => (angle(B, B.S('L'), B.E('L'), B.W('L')) + angle(B, B.S('R'), B.E('R'), B.W('R'))) / 2, READ = { knee: B => -(angle(B, B.H('L'), B.K('L'), B.A('L')) + angle(B, B.H('R'), B.K('R'), B.A('R'))) / 2, 'elbow over shoulder, cm': B => (B.mid(B.E)[1] - B.mid(B.S)[1]) * 100 };
function load(M, p) {
  const J = (window.RIGS[M.rig + '-male'] || Object.values(window.RIGS)[0]).joints, N = J.length, r = unpack(M.m[p][0]), t = unpack(M.m[p][1]), n = M.m[p][2] / N, q = {}; for (const k of ['Bar', 'Rigid', 'Parts']) if (M.q[p + k]) q[k] = unpack(M.q[p + k]);
  const at = (r, t, i) => { const now = new Float64Array(12 * N); for (let j = 0; j < N; j++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) now[12 * j + 4 * a + c] = r[9 * (N * i + j) + 3 * a + c]; now[12 * j + 4 * a + 3] = t[3 * (N * i + j) + a] } const B = window.BEND.make({ joints: J.map(name => ({ name })), now, clip: { header: M }, bar: { x: 0, y: 0, z: 0, set() {} } }); B.now = now; return B };
  return { J, N, n, r, t, q, K: [...Array(n)].map((_, i) => at(r, t, i)), at };
}
const store = (c, K) => K.forEach((B, i) => { for (let j = 0; j < c.N; j++) for (let a = 0; a < 3; a++) { for (let k = 0; k < 3; k++) c.r[9 * (c.N * i + j) + 3 * a + k] = B.now[12 * j + 4 * a + k]; c.t[3 * (c.N * i + j) + a] = B.now[12 * j + 4 * a + 3] } });
const jerk = ({ r, n, N, J }) => { const W = []; for (let q = 1; q < n; q++) for (let j = 0; j < N; j++) { const a = 9 * (N * (q - 1) + j), b = 9 * (N * q + j), m = (i, k) => r[b + 3 * i] * r[a + 3 * k] + r[b + 3 * i + 1] * r[a + 3 * k + 1] + r[b + 3 * i + 2] * r[a + 3 * k + 2]; W.push([m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)].map(v => v / 2 / deg)) } let w = [0]; for (let i = N; i < W.length; i++) { const d = Math.hypot(...W[i].map((v, k) => v - W[i - N][k])); if (d > w[0]) w = [d, J[i % N], Math.floor(i / N)] } return w };
/* least squares: a polynomial through the points (x, y) */
const poly = (x, y, D = 4) => { const A = [...Array(D + 1)].map((_, i) => [...Array(D + 2)].map((_, j) => j <= D ? x.reduce((s, v) => s + v ** (i + j), i === j ? 1e-9 : 0) : x.reduce((s, v, k) => s + y[k] * v ** i, 0))); for (let i = 0; i <= D; i++) { let p = i; for (let k = i; k <= D; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = 0; k <= D; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j <= D + 1; j++) A[k][j] -= f * A[i][j] } } const c = A.map((v, i) => v[D + 1] / v[i]); return v => c.reduce((s, k, i) => s + k * v ** i, 0) };
const qrot = ([x, y, z, w]) => { const l = Math.hypot(x, y, z, w); x /= l; y /= l; z /= l; w /= l; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)] };
const mm = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[3 * r] * B[c] + A[3 * r + 1] * B[3 + c] + A[3 * r + 2] * B[6 + c])), tr = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]], SIDES = ['L', 'R'];

function arms(id, how, c) {
  const { K, n, q } = c, e = K.map(elbow), lo = Math.min(...e), hi = Math.max(...e), // all of it comes near the end of the way, where the hands (or the body) are highest
    high = K.map(B => how === 'up' ? B.mid(B.W)[1] : how === 'body' ? B.mid(B.S)[1] : elbow(B)), h0 = Math.min(...high), h1 = Math.max(...high), want = e.map((v, i) => { const p = (high[i] - h0) / (h1 - h0); return v + (STRAIGHT - hi) * (how === 'up' ? p ** 4 : p * p) });
  const wrists = K.map(B => ({ L: B.W('L'), R: B.W('R') })), pole = K.map(B => ({ L: B.sub(B.E('L'), B.S('L')), R: B.sub(B.E('R'), B.S('R')) }));
  const out = WIDE[id] ? (WIDE[id] - Math.abs(K[high.indexOf(h1)].grip('L')[0] - K[high.indexOf(h1)].grip('R')[0])) / 2 : 0, side = (i, s) => { const from = .35, p = Math.max(0, ((high[i] - h0) / (h1 - h0) - from) / (1 - from)); return (s === 'L' ? -1 : 1) * out * p * p * (3 - 2 * p) };
  let move;   // key, amount -> where each wrist goes, how the hand turns, and what else to change
  if (how !== 'machine') move = (i, d) => ({ W: s => K[i].add(wrists[i][s], [side(i, s), how === 'body' ? -d : d, 0]) });
  else {
    // everything on a machine has one freedom: the place on its path, here the way the grips have gone. Each number is a smooth curve of it, which is followed a little further
    const half = Math.round(n / 2), g = K.map(B => ({ L: B.grip('L'), R: B.grip('R') })), s = [0], m = K.map(B => B.mid(B.grip)); for (let i = 1; i < n; i++) s.push(s[i - 1] + (i <= half ? 1 : -1) * Math.hypot(m[i][1] - m[i - 1][1], m[i][2] - m[i - 1][2]));
    const x = s.slice(0, half), fit = v => poly(x, v.slice(0, half)), R = q.Rigid, nr = R ? R.length / n : 0, P = q.Parts, np = P ? P.length / n : 0, fR = [...Array(nr)].map((_, k) => fit(s.map((_, i) => R[nr * i + k]))), fP = [...Array(np)].map((_, k) => k % 3 ? poly(x, x.map((_, i) => P[np * i + k]), 3) : () => 0), fG = {}; for (const o of SIDES) fG[o] = [0, 1, 2].map(a => a ? poly(x, x.map((_, i) => m[i][a]), 3) : () => 0);
    const local = (i, k, p) => { const a = R.subarray(nr * i + 7 * k, nr * i + 7 * k + 7); return K[i].app(tr(qrot([...a.slice(3)])), K[i].sub(p, [...a.slice(0, 3)])) };
    // the part that a hand holds is the one it does not move against
    const held = {}; for (const o of SIDES) { let b = [.012, -1]; for (let k = 0; k < nr / 7; k++) { const a = local(0, k, g[0][o]), d = Math.max(...K.map((B, i) => B.len(B.sub(local(i, k, g[i][o]), a)))); if (d < b[0]) b = [d, k] } held[o] = b[1] } 
    // handles that are drawn as bars go exactly where the hands go; what does not move stays
    if (held.L < 0) for (let k = 0; k < np; k++) if (k % 3) { const v = x.map((_, i) => P[np * i + k]); fP[k] = Math.max(...v) - Math.min(...v) > .01 ? fG.L[k % 3] : () => 0 }
    const at = (i, d) => ({ R: [...Array(nr)].map((_, k) => R[nr * i + k] + fR[k](s[i] + d) - fR[k](s[i])), P: [...Array(np)].map((_, k) => P[np * i + k] + fP[k](s[i] + d) - fP[k](s[i])) });
    move = (i, d) => { const a = at(i, d), T = {}; for (const o of SIDES) { const k = held[o]; if (k < 0) { T[o] = [null, [0, 1, 2].map(j => fG[o][j](s[i] + d) - fG[o][j](s[i]))]; continue } const p0 = [...R.subarray(nr * i + 7 * k, nr * i + 7 * k + 3)], p1 = a.R.slice(7 * k, 7 * k + 3), D = mm(qrot(a.R.slice(7 * k + 3, 7 * k + 7)), tr(qrot([...R.subarray(nr * i + 7 * k + 3, nr * i + 7 * k + 7)]))); T[o] = [D, p0, p1] }
      return { a, H: o => T[o][0], W: o => T[o][0] ? K[i].add(K[i].app(T[o][0], K[i].sub(wrists[i][o], T[o][1])), T[o][2]) : K[i].add(wrists[i][o], T[o][1]) } }
  }
  const D = K.map((B, i) => { const LU = B.len(pole[i].L), LF = B.len(B.sub(wrists[i].L, B.E('L'))), far = Math.sqrt(LU * LU + LF * LF - 2 * LU * LF * Math.cos(want[i] * deg)), now = d => { const m = move(i, d); return (B.len(B.sub(m.W('L'), B.S('L'))) + B.len(B.sub(m.W('R'), B.S('R')))) / 2 }; let a = 0, b = .2; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (now(m) < far) a = m; else b = m } return want[i] - e[i] < .01 && !out ? 0 : a });
  K.forEach((B, i) => { const m = move(i, D[i]); if (how === 'body') B.shift([0, D[i], 0]); for (const s of SIDES) { const W = how === 'body' ? wrists[i][s] : m.W(s); let P = pole[i][s];
      // the elbow keeps its side of the line from shoulder to hand when that line turns outwards
      if (out) { const S = B.S(s), a = B.unit(B.sub(wrists[i][s], S)), b = B.unit(B.sub(W, S)), x = B.cross(a, b); P = B.flat(P, a); if (B.len(x) > 1e-5) P = B.app(B.spin(x, Math.atan2(B.len(x), B.dot(a, b)) / deg), P) }
      B.reach(s, W, P, m.H && m.H(s) || undefined) }
    if (m.a) { m.a.R.forEach((v, k) => q.Rigid[q.Rigid.length / n * i + k] = v); m.a.P.forEach((v, k) => q.Parts[q.Parts.length / n * i + k] = v) } if (q.Bar && how === 'up') q.Bar[3 * i + 1] += D[i] });
  store(c, K); console.log(id, `elbow ${hi.toFixed(0)} -> ${Math.max(...K.map(elbow)).toFixed(0)}, ${(Math.max(...D) * 100).toFixed(1)} cm further`);
}
/* every frame of the clip taken from another place, between two frames of its own; `W` smooths the places */
function replay(c, where, W) {
  const { n, N, r, t, q } = c;
  // still ends stay where they are, and the way there is smoothed a little
  const w = where.map((_, i) => { if (i < W + 1 || i > n - W - 2) return where[i]; let s = 0, m = 0; for (let j = -W; j <= W; j++) { const g = Math.exp(-j * j / (W === 2 ? 3 : 4)), y = where[i + j]; if (Math.abs(y - where[i]) > n / 4) continue; s += g * y; m += g } return s / m });
  const old = { r: r.slice(), t: t.slice() }, qo = {}; for (const x in q) qo[x] = q[x].slice(); const mix = (A, size, i) => { const j = Math.min(n - 2, Math.floor(w[i])), u = w[i] - j; return [...Array(size)].map((_, x) => A[size * j + x] * (1 - u) + A[size * (j + 1) + x] * u) };
  for (let i = 0; i < n; i++) { const R = mix(old.r, 9 * N, i), T = mix(old.t, 3 * N, i); for (let j = 0; j < N; j++) { let x = R.slice(9 * j, 9 * j + 3), y = R.slice(9 * j + 3, 9 * j + 6); const l = Math.hypot(...x); x = x.map(z => z / l); const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; y = y.map((z, h) => z - d * x[h]); const m = Math.hypot(...y); y = y.map(z => z / m); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; r.set([...x, ...y, ...z], 9 * (N * i + j)) } t.set(T, 3 * N * i); for (const x in q) q[x].set(mix(qo[x], q[x].length / n, i), q[x].length / n * i) }
}
/* a pull-up that starts and lands with a jolt: the same path, played so that the body eases into the pull and out of it */
function calm(id, c) {
  const { K, n } = c, before = jerk(c)[0], y = K.map(B => B.mid(B.S)[1]), y0 = y[0], y1 = Math.max(...y), v = y.map(h => (h - y0) / (y1 - y0)), top = y.indexOf(y1), from = v.findIndex(x => x > .02) - 6, to = v.findIndex(x => x > .985) + 1, back = v.findLastIndex(x => x > .985) - 1, still = v.findLastIndex(x => x > .02) + 6;
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (10 + t * (6 * t - 15)) };
  replay(c, v.map((_, i) => { if (i <= from || i >= still || i >= to && i <= back) return i; const up = i < top, g = up ? ease((i - from) / (to - from)) : 1 - ease((i - back) / (still - back)); if (up) { let j = from; while (j < top - 1 && v[j + 1] < g) j++; return Math.max(i, j + Math.max(0, Math.min(1, (g - v[j]) / ((v[j + 1] - v[j]) || 1)))) > to ? to : j + Math.max(0, Math.min(1, (g - v[j]) / ((v[j + 1] - v[j]) || 1))) } let j = still; while (j > top + 1 && v[j - 1] < g) j--; return j - Math.max(0, Math.min(1, (g - v[j]) / ((v[j - 1] - v[j]) || 1))) }), 3);
  console.log(id, 'jump', before.toFixed(1), '->', jerk(c)[0].toFixed(1));
}
/* the same path, but only part of the way */
function shorter(id, [what, most], c) {
  const { K, n, N, r, t, q } = c, f = READ[what], lim = what === 'knee' ? -most : most, v = K.map(f), a = v[0], top = v.indexOf(Math.max(...v)), b = v[top], k = (lim - a) / (b - a); if (k >= .99) return false;
  const where = v.map((x, i) => { const g = a + (x - a) * k; if (i <= top) { for (let j = 0; j < top; j++) if (v[j + 1] >= g) return j + Math.max(0, Math.min(1, (g - v[j]) / ((v[j + 1] - v[j]) || 1))); return top } for (let j = n - 1; j > top; j--) if (v[j - 1] >= g) return j - Math.max(0, Math.min(1, (g - v[j]) / ((v[j - 1] - v[j]) || 1))); return top });
  for (let i = 1; i < n; i++) if (i <= top) where[i] = Math.max(where[i], where[i - 1]); replay(c, where, 2);
  const now = [...Array(n)].map((_, i) => f(c.at(r, t, i))); console.log(id, what, b.toFixed(0), '->', Math.max(...now).toFixed(0)); return true
}
/* the arms go on to nearly straight at the far end of a pull. The weight goes with the hands; for the rope the body stands a little further back instead */
function pull(id, to, c) {
  const { K, n, q } = c, e = K.map(elbow), lo = Math.min(...e), hi = Math.max(...e), W = K.map(B => ({ L: B.W('L'), R: B.W('R') })), pole = K.map(B => ({ L: B.sub(B.E('L'), B.S('L')), R: B.sub(B.E('R'), B.S('R')) })), I = [1, 0, 0, 0, 1, 0, 0, 0, 1], PV = [0, .06, -.871];
  const go = (i, s, d) => { const w = W[i][s]; if (id === 'wide-grip-lat-pulldown') return K[i].add(w, [0, d, 0]); if (id === 'landmine-t-bar-rows') return K[i].add(K[i].app(K[i].spin([1, 0, 0], d * 60), K[i].sub(w, PV)), PV); if (id === 'cable-rope-face-pulls') return K[i].add(w, [0, 0, d]); return K[i].add(w, [0, -d, 0]) };
  const bend = (i, d) => { const B = K[i], L = s => { const a = B.len(pole[i][s]), b = B.len(B.sub(W[i][s], B.E(s))), v = B.len(B.sub(go(i, s, d), B.S(s))); return Math.acos(Math.max(-1, (a * a + b * b - v * v) / (2 * a * b))) / deg }; return (L('L') + L('R')) / 2 };
  let D = K.map((_, i) => { const p = (e[i] - lo) / (hi - lo), want = e[i] + (to - hi) * p * p; let a = 0, b = .12; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (bend(i, m) < want) a = m; else b = m } return a });
  if (id === 'cable-rope-face-pulls') { const far = Math.max(...D); D = D.map(() => far) }
  K.forEach((B, i) => { const d = D[i], T = { L: go(i, 'L', d), R: go(i, 'R', d) };
    if (id === 'cable-rope-face-pulls') { B.whole(I, [0, 0, 0], [0, 0, -d]); for (const s of SIDES) B.reach(s, W[i][s], pole[i][s]); return }
    const H = id === 'landmine-t-bar-rows' ? B.spin([1, 0, 0], d * 60) : undefined; for (const s of SIDES) B.reach(s, T[s], pole[i][s], H);
    if (id === 'wide-grip-lat-pulldown') { const P = q.Parts, R = q.Rigid, np = P.length / n; P[np * i + 1] += d; P[np * i + np - 2] -= d; R[14 * i + 1] -= d; R[14 * i + 8] += d }
    if (id === 'landmine-t-bar-rows') { const np = q.Parts.length / n; for (let k = 0; k < np; k += 3) { const a = np * i + k, p = B.add(B.app(H, B.sub([...q.Parts.subarray(a, a + 3)], PV)), PV); q.Parts.set(p, a) } } });
  store(c, K); console.log(id, `elbow ${hi.toFixed(0)} -> ${Math.max(...K.map(elbow)).toFixed(0)}, ${(Math.max(...D) * 100).toFixed(1)} cm`);
}
/* the right arm as the mirror image of the left */
function even(id, c) { const { r, t, J, N, n } = c, f = [-1, 1, 1]; J.forEach((name, j) => { if (!/^(upper|fore\d|grip)L$/.test(name)) return; const k = J.indexOf(name.slice(0, -1) + 'R'); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) r[9 * (N * i + k) + 3 * a + b] = f[a] * f[b] * r[9 * (N * i + j) + 3 * a + b]; t[3 * (N * i + k) + a] = f[a] * t[3 * (N * i + j) + a] } }); console.log(id, 'both arms alike') }
/* the clip lingers while the hands turn */
function slow(id, times, c, M) {
  const { r, N, n, J } = c, j = J.indexOf('fore2L'), up = J.indexOf('fore0L'), v = [0]; for (let i = 1; i < n; i++) { const g = k => { let s = 0; for (let a = 0; a < 9; a++) s += r[9 * (N * i + k) + a] * r[9 * (N * (i - 1) + k) + a]; return Math.acos(Math.min(1, (s - 1) / 2)) / deg }; v.push(Math.max(0, g(j) - g(up))) }
  const d = unpack(M.q.depth), most = Math.max(...v), at = x => { const y = x * (n - 1), k = Math.min(n - 2, Math.floor(y)); return v[k] + (y - k) * (v[k + 1] - v[k]) }, cost = [0]; for (let i = 1; i < d.length; i++) cost.push(cost[i - 1] + 1 + (times - 1) * Math.min(1, at((d[i] + d[i - 1]) / 2) / (most * .5)));
  const L = Math.round(cost[cost.length - 1]) + 1, out = []; for (let f = 0, k = 0; f < L; f++) { const x = f / (L - 1) * cost[cost.length - 1]; while (k < d.length - 2 && cost[k + 1] < x) k++; out.push(d[k] + (x - cost[k]) / (cost[k + 1] - cost[k]) * (d[k + 1] - d[k])) } M.q.depth = pack(out); console.log(id, 'frames', d.length, '->', L);
}
/* how far the upper arm is rolled about its own length, seen from the chest. A hanging arm has about 15 to 30 degrees. At 80 it drags the outer chest down and the middle bulges */
const armRoll = (B, s) => { const R = n => { const k = 12 * B.all.indexOf(n), w = B.now; return [w[k], w[k + 1], w[k + 2], w[k + 4], w[k + 5], w[k + 6], w[k + 8], w[k + 9], w[k + 10]] }, M = mm(tr(R('chest')), R('upper' + s)), g = s === 'L' ? -1 : 1, ax = B.unit([g * .102, -.256, -.005]), W = Math.sqrt(Math.max(1e-9, 1 + M[0] + M[4] + M[8])) / 2, v = [M[7] - M[5], M[2] - M[6], M[3] - M[1]].map(x => x / (4 * W)), a = 2 * Math.atan2(B.dot(v, ax), W) / deg; return g * (a > 180 ? a - 360 : a < -180 ? a + 360 : a) };
/* the same arm with its upper part rolled to `to` degrees; the forearm takes up the turn between elbow and wrist, and the hand stays as it is. For arms that are nearly straight */
const unroll = (B, s, to) => { for (let i = 0; i < 6; i++) { const d = armRoll(B, s) - to; if (Math.abs(d) < .2) return; const S = B.S(s), E = B.E(s), W = B.W(s), a = B.sub(E, S), b = B.sub(W, E), was = B.now.slice(); B.go(['upper' + s], B.spin(a, 2), S); const k = Math.sign(armRoll(B, s) - to - d) || 1; B.now.set(was); B.go(['upper' + s], B.spin(a, -d * k), S); B.go(['fore0' + s], B.spin(b, -d * k), E); B.go(['fore1' + s], B.spin(b, -d * k * .5), E) } };
function flat(id, c) { for (const B of c.K) for (const s of SIDES) { const k = 12 * c.J.indexOf('grip' + s), g = s === 'L' ? -1 : 1, old = [0, 1, 2].flatMap(r => [0, 1, 2].map(q => B.now[k + 4 * r + q])), y = PALM.fingers, z = PALM.up, x = B.unit(B.cross(y, z)), R = [0, 1, 2].flatMap(r => [x[r], y[r], z[r]]);
    // the hand as far from the shoulder as it was, on the mat; the elbow points outwards
    const S = B.S(s), W0 = B.W(s), far = B.len(B.sub(W0, S)), dx = g * PALM.x - S[0], dy = PALM.y - S[1]; B.reach(s, [g * PALM.x, PALM.y, S[2] + Math.sqrt(Math.max(0, far * far - dx * dx - dy * dy))], [g, .25, 0], mm(R, tr(old))); unroll(B, s, 4) } store(c, c.K) }
const down = B => Math.min(...SIDES.map(s => B.now[12 * B.all.indexOf('grip' + s) + 6])), high = B => Math.max(...SIDES.map(s => B.W(s)[1]));
/* push-ups: the heel of the hand lies under the forearm. The bend moves from 3 cm up the forearm to the wrist itself; the body turns about the toes by as much as the arm gets longer */
const REST = s => { const g = s === 'L' ? -1 : 1, v = [g * .38, -1, .12], l = Math.hypot(...v), al = v.map(x => x / l), sd = [-al[1], al[0], 0], m = Math.hypot(...sd), x = sd.map(q => q / m), z = [x[1] * al[2] - x[2] * al[1], x[2] * al[0] - x[0] * al[2], x[0] * al[1] - x[1] * al[0]], o = [g * .212 * 1.82, .52 * 1.82, -.004 * 1.82]; return o.map((q, i) => q + .035 * al[i] - .010 * z[i]) };
function heel(id, c) { for (const B of c.K) { const R = s => { const k = 12 * c.J.indexOf('grip' + s); return [0, 1, 2].flatMap(r => [0, 1, 2].map(q => B.now[k + 4 * r + q])) }, T = {}, T0 = {}, H = {}, pole = {}, toes = [0, .03, B.mid(B.A)[2] - .1];
    for (const s of SIDES) { H[s] = R(s); T0[s] = B.add(B.W(s), [0, 0, -.035]); pole[s] = B.sub(B.E(s), B.S(s)); B.go(['grip' + s], [1, 0, 0, 0, 1, 0, 0, 0, 1], B.grip(s), B.add(B.grip(s), B.sub(B.pt('fore2' + s, REST(s)), B.W(s)))); T[s] = B.W(s); T[s][1] = .047 }
    // lying down or on the elbows only the hand comes down, flat
    if (id !== 'push-up') { for (const s of SIDES) { const E = B.E(s)[1]; if (T0[s][1] > E + .1) continue; if (id === 'elbow-side-plank') T[s][1] = E - .0175; const o = H[s], y = B.unit([o[1], 0, o[7]]), z = [0, 1, 0], x = B.cross(y, z); B.arm(s, B.E(s), T[s], mm([0, 1, 2].flatMap(r => [x[r], y[r], z[r]]), tr(R(s)))) } continue }
    B.whole(B.spin([1, 0, 0], -Math.atan2(.024, B.mid(B.S)[2] - toes[2]) / deg), toes); for (const s of SIDES) { B.reach(s, T0[s], pole[s], mm(H[s], tr(R(s)))) } } store(c, c.K) }
const ONFLOOR = [...FLAT, 'front-plank-on-elbows', 'elbow-side-plank'], HEEL = ['push-up', ...ONFLOOR], MORE = [...Object.keys(PULL), ...EVEN, ...Object.keys(SLOW)];
for (const id of FLAT) { if (only.length && !only.includes(id)) continue; const file = path.join(DIR, id + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[id];
  for (const p of Object.keys(M.m)) { const c = load(M, p); if (!CHECK && !M.form) { flat(id, c); M.m[p] = [pack(c.r), pack(c.t), M.m[p][2]] }
    const d = Math.min(...c.K.map(down)), y = Math.max(...c.K.map(high)), tw = Math.max(...c.K.flatMap(B => SIDES.map(s => Math.abs(B.twist(s))))), ro = Math.max(...c.K.flatMap(B => SIDES.map(s => Math.abs(armRoll(B, s))))), ok = ro < 45 && d > .95 && y < .08 && tw < 145 && jerk(c)[0] < 20; console.log(id, p, `back of the hand up ${d.toFixed(2)}, wrist at ${(y * 100).toFixed(0)} cm, twist ${tw}, upper arm rolled ${ro.toFixed(0)}, jump ${jerk(c)[0].toFixed(1)}`, ok ? '' : 'CHECK'); if (CHECK && !ok) process.exitCode = 1 }
  if (CHECK || M.form) continue; M.form = 1; if (id === 'lying-straight-leg-raise') M.eq[0].at = [0, 0, .62, 0, 0, 0, 1];   // the mat lay too far towards the head
  const i = text.indexOf(`["${id}"]=`) + id.length + 5; if (!process.env.DRY) fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i))) }
for (const id of HEEL) { if (only.length && !only.includes(id)) continue; const file = path.join(DIR, id + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[id]; if (!CHECK && !M.heel) M.rig = 'body-palm-flat-male';
  for (const p of Object.keys(M.m)) { const c = load(M, p); if (!CHECK && !M.heel) { heel(id, c); M.m[p] = [pack(c.r), pack(c.t), M.m[p][2]] }
    const all = c.K.flatMap(B => SIDES.map(s => [B.len(B.sub(B.W(s), B.pt('fore2' + s, REST(s)))) * 100, B.twist(s), B.wrist(s)[1], B.W(s)[2] - B.W('L')[2]])), gap = Math.max(...all.map(a => a[0])), e = Math.max(...c.K.map(elbow)), ok = gap < .5 && (id !== 'push-up' || p !== 'good' || e > 160) && jerk(c)[0] < 20; console.log(id, p, `hand and forearm meet within ${gap.toFixed(2)} cm, elbow up to ${e.toFixed(0)}, wrist back ${Math.max(...all.map(a => -a[2]))}, jump ${jerk(c)[0].toFixed(1)}`, ok ? '' : 'CHECK'); if (CHECK && !ok) process.exitCode = 1 }
  if (CHECK || M.heel) continue; M.heel = 1; M.rig = 'body-palm-flat-male'; const i = text.indexOf(`["${id}"]=`) + id.length + 5; if (!process.env.DRY) fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i))) }
for (const id of [...MORE, ...Object.keys(ARMS), ...Object.keys(SHORT), ...CALM]) {
  if (only.length && !only.includes(id)) continue; const file = path.join(DIR, id + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[id], c = load(M, 'good');
  if (CHECK && MORE.includes(id)) { const j = jerk(c), v = PULL[id] ? Math.max(...c.K.map(elbow)) : EVEN.includes(id) ? Math.max(...c.K.map(B => Math.abs(angle(B, B.S('L'), B.E('L'), B.W('L')) - angle(B, B.S('R'), B.E('R'), B.W('R'))))) : 0, w = Math.max(...c.K.map(B => Math.max(B.strain('L'), B.strain('R')))), ok = M.form && j[0] < 12 && (PULL[id] ? v > PULL[id] - 2 : v < 2); console.log(ok ? 'ok ' : 'BAD', id, v.toFixed(0), 'jump', j[0].toFixed(1), j[1], j[2], 'wrist', w.toFixed(0)); if (!ok) process.exitCode = 1; continue }
  if (CHECK) { const j = jerk(c), v = ARMS[id] || CALM.includes(id) ? Math.max(...c.K.map(elbow)) : Math.max(...c.K.map(READ[SHORT[id][0]])), w = Math.max(...c.K.map(B => Math.max(B.strain('L'), B.strain('R')))), apart = K => Math.abs(K.grip('L')[0] - K.grip('R')[0]), high = c.K.reduce((a, B) => B.mid(B.W)[1] > a.mid(a.W)[1] ? B : a), ok = !(WIDE[id] && apart(high) < WIDE[id] - .02) && (CALM.includes(id) ? j[0] < 10 : ARMS[id] ? v > STRAIGHT - 4 : v <= (SHORT[id][0] === 'knee' ? -SHORT[id][1] : SHORT[id][1]) + 2) && j[0] < 12; console.log(ok ? 'ok ' : 'BAD', id, v.toFixed(0), 'jump', j[0].toFixed(1), j[1], j[2], 'wrist', w.toFixed(0)); if (!ok) process.exitCode = 1; continue }
  if (M.form) continue;
  if (PULL[id]) pull(id, PULL[id], c); else if (EVEN.includes(id)) even(id, c); else if (SLOW[id]) slow(id, SLOW[id], c, M);
  else if (ARMS[id]) arms(id, ARMS[id], c); else if (CALM.includes(id)) calm(id, c); else shorter(id, SHORT[id], c);
  // mistakes that must keep their distance from the right way
  for (const [p, most] of Object.entries(SHORT[id] && SHORT[id][2] || {})) { const o = load(M, p); shorter(id, [SHORT[id][0], most], o); M.m[p] = [pack(o.r), pack(o.t), M.m[p][2]]; for (const k in o.q) M.q[p + k] = pack(o.q[k]) }
  M.m.good = [pack(c.r), pack(c.t), M.m.good[2]]; for (const k in c.q) M.q['good' + k] = pack(c.q[k]); M.form = 1;
  const i = text.indexOf(`["${id}"]=`) + id.length + 5; if (!process.env.DRY) fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i)))
}
