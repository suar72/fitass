/* Puts the bar of a squat or a deadlift on a straight line over the middle of the foot: node tools/barpath.js [clip ...]
   Squat: the trunk turns about the hips until the bar is on the line. Deadlift: the hands follow the line, the shoulders stay over the bar until it has passed the knees,
   and for every frame the hips go back far enough for the legs to stay behind the bar. Feet do not move. Mistakes keep their own path.
   A clip that is done carries "barpath":1. node tools/barpath.js --check measures how far each bar strays, in cm, and whether a joint jumps. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'public/moves'), CHECK = process.argv.includes('--check'), only = process.argv.slice(2).filter(a => a[0] !== '-');
global.window = {}; require('./player/bend.js'); eval(fs.readFileSync(path.join(DIR, 'rig-grip-male.js'), 'utf8'));
const RIG = Object.values(window.RIGS)[0], J = RIG.joints, N = J.length, deg = Math.PI / 180;
const unpack = ([s, d]) => Float64Array.from(new Int16Array(Uint8Array.from(Buffer.from(d, 'base64')).buffer), v => v / 32767 * s);
const pack = a => { let s = 0; for (const v of a) s = Math.max(s, Math.abs(v)); s = s || 1; return [+s.toFixed(6), Buffer.from(Int16Array.from(a, v => Math.round(v / s * 32767)).buffer).toString('base64')] };
const end = (t, i) => { let d = 0, q = false; for (let k = i; ; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === '"') q = false } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return k + 1 } };
// clip: which movements to change, how, and how far in front of the middle of the foot the line is (the shins need room in a deadlift)
const LIFTS = { 'barbell-squat': [['good', 'knees', 'half'], 'squat', 0], 'barbell-deadlift': [['good'], 'pull', .04], 'sumo-deadlift': [['good'], 'pull', .04] }, MOST = 1.5;
const load = (M, p) => { const r = unpack(M.m[p][0]), t = unpack(M.m[p][1]), b = unpack(M.q[p + 'Bar']), K = []; for (let q = 0; q < M.m[p][2] / N; q++) { const now = new Float64Array(12 * N); for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) now[12 * i + 4 * a + c] = r[9 * (N * q + i) + 3 * a + c]; now[12 * i + 4 * a + 3] = t[3 * (N * q + i) + a] }
  const bar = { x: b[3 * q], y: b[3 * q + 1], z: b[3 * q + 2], set(x, y, z) { this.x = x; this.y = y; this.z = z } }; K.push(window.BEND.make({ joints: J.map(name => ({ name })), now, clip: { header: M }, bar })); K[q].now = now } return { r, t, b, K } };
/* heel to toe, half way: every point of the skin that is close to the floor */
const middle = B => { const spans = Buffer.from(RIG.spans, 'base64'), bones = Buffer.from(RIG.bones, 'base64'), xyz = unpack(RIG.xyz), w = unpack(RIG.w), now = B.now; let lo = 9, hi = -9; for (let i = 0, c = 0; i < spans.length; i++) { let y = 0, z = 0, k = 0; for (let j = 0; j < spans[i]; j++, c++) { const o = 12 * bones[c], [a, b, d, g] = [xyz[3 * c], xyz[3 * c + 1], xyz[3 * c + 2], w[c]]; k += g; y += now[o + 4] * a + now[o + 5] * b + now[o + 6] * d + now[o + 7] * g; z += now[o + 8] * a + now[o + 9] * b + now[o + 10] * d + now[o + 11] * g } if (y / k < .035) { lo = Math.min(lo, z / k); hi = Math.max(hi, z / k) } } return (lo + hi) / 2 };
const soft = (v, w) => v.map((_, q) => { let a = 0, b = 0; for (let j = -w; j <= w; j++) { const k = Math.exp(-2 * (j / w) ** 2); a += k * v[Math.max(0, Math.min(v.length - 1, q + j))]; b += k } return a / b });
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
/* the largest sudden change in how a joint turns from one frame to the next, in degrees: a figure that glitches */
const jerk = r => { const n = r.length / 9 / N, W = []; for (let q = 1; q < n; q++) for (let j = 0; j < N; j++) { const a = 9 * (N * (q - 1) + j), b = 9 * (N * q + j), m = (i, k) => r[b + 3 * i] * r[a + 3 * k] + r[b + 3 * i + 1] * r[a + 3 * k + 1] + r[b + 3 * i + 2] * r[a + 3 * k + 2]; W.push([m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)].map(v => v / 2 / deg)) } let w = 0; for (let i = N; i < W.length; i++) w = Math.max(w, Math.hypot(...W[i].map((v, k) => v - W[i - N][k]))); return w };
const trunk = B => { const u = B.sub(B.mid(B.S), B.mid(B.H)); return Math.atan2(u[1], u[2]) / deg };
/* how deep the bar, 2.8 cm thick, is inside the skin of the legs, in metres */
const LEGS = (() => { const spans = Buffer.from(RIG.spans, 'base64'), bones = Buffer.from(RIG.bones, 'base64'), xyz = unpack(RIG.xyz), w = unpack(RIG.w), L = []; for (let i = 0, c = 0; i < spans.length; i++) { const P = []; let l = 0; for (let j = 0; j < spans[i]; j++, c++) { P.push([12 * bones[c], xyz[3 * c], xyz[3 * c + 1], xyz[3 * c + 2], w[c]]); if (/thigh|shin|pelvis/.test(J[bones[c]])) l += w[c] } if (l > .8) L.push(P) } return L })();
const inside = B => { const [, by, bz] = B.barAt(), now = B.now; let far = -9; for (const P of LEGS) { let y = 0, z = 0; for (const [o, a, b, c, g] of P) { y += now[o + 4] * a + now[o + 5] * b + now[o + 6] * c + now[o + 7] * g; z += now[o + 8] * a + now[o + 9] * b + now[o + 10] * c + now[o + 11] * g } if (Math.abs(y - by) < .014 && z > far) far = z } return far - (bz - .014) };
/* the bar at this height, the trunk at this angle above level, the shoulders this far in front of the bar, the bar on the line; legs and arms follow, the hands roll around the bar */
const pull = (B, line, angle, ahead, height) => {
  const sides = ['L', 'R'], A = {}, W0 = {}, b = B.barAt(), b1 = [b[0], height, line], l = [1, 0, 0]; for (const s of sides) { A[s] = B.A(s); W0[s] = B.W(s) }
  const S0 = B.mid(B.S), a = trunk(B) - angle, way = (p, q) => Math.atan2(p[2] - q[2], p[1] - q[1]) / deg, r0 = way(S0, B.mid(s => W0[s])), LA = (B.len(B.sub(W0.L, B.S('L'))) + B.len(B.sub(W0.R, B.S('R')))) / 2, x = (Math.abs(B.S('R')[0] - B.S('L')[0]) - Math.abs(W0.R[0] - W0.L[0])) / 2;
  let roll = 0, W = {}, to; for (let i = 0; i < 6; i++) { const T = B.spin(l, roll); for (const s of sides) W[s] = B.add(b1, B.app(T, B.sub(W0[s], b))); const w = B.mid(s => W[s]), z = b1[2] + ahead - w[2]; to = [S0[0], w[1] + Math.sqrt(LA * LA - x * x - z * z), w[2] + z]; roll = way(to, w) - r0 }
  B.whole(B.spin(l, a), S0, to); B.bar(b1); const back = B.spin(l, -a);
  B.go(['head'], B.spin(l, -a * .5), B.pt('chest', B.NECK));
  // the arm keeps its shape and swings from the shoulder in one piece, with the hand. Found anew for every frame, an almost straight elbow jumps from side to side
  for (const s of sides) { B.leg(s, A[s], null, back); B.go(B.ARM(s), B.spin(l, roll - a), B.S(s)) }
  return Math.max(...sides.map(s => B.len(B.sub(B.A(s), A[s]))))
};
for (const id in LIFTS) {
  if (only.length && !only.includes(id)) continue; const file = path.join(DIR, id + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[id], [paths, how, room] = LIFTS[id];
  if (CHECK) { for (const p of paths) { const { r, K } = load(M, p), jump = jerk(r), z = K.map(B => B.barAt()[2]), far = (Math.max(...z) - Math.min(...z)) * 100, off = (z[0] - middle(K[0])) * 100; console.log(id, p, `strays ${far.toFixed(1)} cm, ${off.toFixed(1)} cm in front of the middle of the foot, largest jump of a joint ${jump.toFixed(1)} deg`); if (far > MOST || Math.abs(off) > 5 || jump > 9) process.exitCode = 1 } continue }
  if (M.barpath && !process.env.AGAIN) continue;
  for (const p of paths) {
    const { r, t, b, K } = load(M, p), n = K.length, line = middle(K[0]) + room, rest = K.map(B => B.now.slice()), put = q => { K[q].now.set(rest[q]); K[q].bar([b[3 * q], b[3 * q + 1], b[3 * q + 2]]) };
    if (how === 'squat') for (const B of K) { let sum = 0; for (let i = 0; i < 8; i++) { const c = B.mid(B.H), [x, y, z] = B.barAt(), h = Math.hypot(y - c[1], z - c[2]), a = (Math.asin((line - c[2]) / h) - Math.asin((z - c[2]) / h)) / deg, T = B.spin([1, 0, 0], a); sum += a; B.go(['pelvis', ...B.TOP], T, c); B.bar(B.add(B.app(T, B.sub([x, y, z], c)), c)) } B.go(['head'], B.spin([1, 0, 0], -sum * .7), B.pt('chest', B.NECK)) }
    else {
      /* trunk and shoulders are smooth curves of the height of the bar, through seven and four points. The points are moved until the legs clear the bar and no joint starts or stops with a jerk */
      const h0 = K.map(B => B.barAt()[1]), y0 = Math.min(...h0), y1 = Math.max(...h0), top = h0.indexOf(y1), part = h0.map(v => (v - y0) / (y1 - y0));
      // one smooth way up and one smooth way down, in the time the clip takes: the clip itself slows and starts again at the knees
      const from1 = part.findIndex(v => v > .015) - 1, to1 = part.findIndex(v => v > .985), from2 = part.findLastIndex(v => v > .985), to2 = part.findLastIndex(v => v > .015) + 1, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (10 + t * (6 * t - 15)) };
      const u = part.map((_, q) => q < (to1 + from2) / 2 ? ease((q - from1) / (to1 - from1)) : 1 - ease((q - from2) / (to2 - from2))), y = u.map(v => y0 + v * (y1 - y0)), was = K.map(trunk), end1 = (K[top].mid(K[top].S)[2] - K[top].barAt()[2]) * 1000, AT = [0, .17, .34, .5, .66, .83, 1], AH = [0, .4, .7, 1];
      const curve = (X, Y) => { const n = X.length, d = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / (x - X[i])), m = Y.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return x => { let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = Math.max(0, Math.min(1, (x - X[i]) / h)), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1] } };
      const lines = P => { const g = curve(AT, P.slice(0, 7)), a = curve(AH, [...P.slice(7), end1]); return [g, x => a(x) / 1000] }, bend = B => { const H = B.H('R'), k = B.K('R'), A = B.A('R'); return [Math.atan2(k[2] - H[2], H[1] - k[1]) / deg, Math.atan2(k[2] - A[2], k[1] - A[1]) / deg] };
      const low = id.startsWith('sumo') ? 46 : 35;   // how upright the trunk starts; from there the hips and shoulders rise together
      const cost = P => { const [g, a] = lines(P), T = []; let c = 0; for (let q = 0; q < n; q++) { put(q); const miss = pull(K[q], line, g(u[q]), a(u[q]), y[q]), d = Math.max(0, inside(K[q]) + .001); c += (d * 1000) ** 2 * 3 + (miss * 1000) ** 2 * 5; T.push([...bend(K[q]), g(u[q])]) }
        for (let q = 1; q < n - 1; q++) for (let k = 0; k < 3; k++) c += 2.5 * (T[q + 1][k] - 2 * T[q][k] + T[q - 1][k]) ** 2;
        for (let i = 0; i < 6; i++) c += 4 * Math.max(0, P[i] - P[i + 1] - (i < 2 ? 1 : -2)) ** 2; return c + 1.5 * (P[0] - low) ** 2 + 2 * (P[6] - 92) ** 2 };
      let P = [low, low, low + 3, low + 8, low + 20, 75, 92, 10, 5, -40], best = cost(P);
      for (let h = 6; h > .3; h *= .6) for (let round = 0; round < 3; round++) for (let i = 0; i < P.length; i++) for (const d of [h, -h]) { const Q = P.slice(); Q[i] += i > 6 ? 2 * d : d; const c = cost(Q); if (c < best) { best = c; P = Q; break } }
      const [g, a] = lines(P), G = u.map(g); console.log(id, 'cost', best.toFixed(0), P.map(v => v.toFixed(0)).join(' ')); K.forEach((B, q) => { put(q); pull(B, line, G[q], a(u[q]), y[q]) });
      console.log(id, 'trunk', [0, .2, .3, .4, .5, .6, .7, .8, 1].map(k => { const q = y.findIndex(v => v >= y0 + k * (y1 - y0) - 1e-3); return `${Math.round(y[q] * 100)}cm:${Math.round(was[q])}>${Math.round(G[q])}` }).join(' '), 'deepest', (Math.max(...K.map(inside)) * 1000).toFixed(0) + ' mm', 'foot', (Math.max(...K.map((B, q) => { const f = 12 * J.indexOf('footL'); return Math.hypot(...[3, 7, 11].map(o => B.now[f + o] - rest[q][f + o])) })) * 1000).toFixed(1) + ' mm')
    }
    const w0 = Math.max(...K.map(B => Math.max(B.strain('L'), B.strain('R')))); console.log(id, p, 'line', line.toFixed(3), 'wrist past its limit', w0.toFixed(0));
    K.forEach((B, q) => { for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) r[9 * (N * q + i) + 3 * a + c] = B.now[12 * i + 4 * a + c]; t[3 * (N * q + i) + a] = B.now[12 * i + 4 * a + 3] } const v = B.barAt(); for (let a = 0; a < 3; a++) b[3 * q + a] = v[a] });
    M.m[p] = [pack(r), pack(t), M.m[p][2]]; M.q[p + 'Bar'] = pack(b)
  }
  M.barpath = 1; const i = text.indexOf(`["${id}"]=`) + id.length + 5; if (!process.env.DRY) fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i)))
}
