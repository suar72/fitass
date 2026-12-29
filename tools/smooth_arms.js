/* Softens the grooves carved into the forearms of the figure: node tools/smooth_arms.js
   They are sculpted for a palm that faces forwards. When the hand turns, they wind round the arm and make it look wrung out.
   Volume and outline stay (Taubin smoothing). Run once on fresh rig files; a file that is done carries "arms":1. */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../public/moves'), bytes = s => Uint8Array.from(Buffer.from(s, 'base64'));
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
for (const f of fs.readdirSync(DIR).filter(f => /^rig-/.test(f))) {
  global.window = {}; const text = fs.readFileSync(path.join(DIR, f), 'utf8'); eval(text); const [name, R] = Object.entries(window.RIGS)[0]; if (R.arms) continue;
  const xyz = Float32Array.from(new Int16Array(bytes(R.xyz[1]).buffer), v => v / 32767 * R.xyz[0]), w = Float32Array.from(new Int16Array(bytes(R.w[1]).buffer), v => v / 32767 * R.w[0]), spans = bytes(R.spans), bones = bytes(R.bones), idx = new Uint16Array(bytes(R.indices).buffer), n = spans.length, arm = R.joints.map(j => /^(upper|fore)/.test(j)), fore = R.joints.map(j => /^fore/.test(j));
  // rest position (each entry of xyz is already times its weight), and how much each point belongs to a forearm
  const P = new Float64Array(3 * n), own = new Float64Array(n), first = new Uint32Array(n);
  for (let i = 0, c = 0; i < n; i++) { first[i] = c; let s = 0, a = 0; for (let j = 0; j < spans[i]; j++, c++) { s += w[c]; if (arm[bones[c]]) { for (let k = 0; k < 3; k++) P[3 * i + k] += xyz[3 * c + k]; a += w[c] } if (fore[bones[c]]) own[i] += w[c] } if (a) for (let k = 0; k < 3; k++) P[3 * i + k] /= a; own[i] /= s || 1 }
  // along the arm: 0 at the elbow, 1 at the wrist
  const E = [.295, 1.167, -.058], W = [.386, .946, -.007], d = W.map((v, k) => v - E[k]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, M = new Float64Array(n);
  for (let i = 0; i < n; i++) if (own[i] > .5) { const t = ((Math.abs(P[3 * i]) - E[0]) * d[0] + (P[3 * i + 1] - E[1]) * d[1] + (P[3 * i + 2] - E[2]) * d[2]) / L; M[i] = ss(.12, .38, t) * (1 - ss(.90, .99, t)) }
  const near = new Map(); for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = idx[i + a], q = idx[i + b]; if (M[p] || M[q]) { (near.get(p) || near.set(p, new Set()).get(p)).add(q); (near.get(q) || near.set(q, new Set()).get(q)).add(p) } }
  const Q = P.slice(), move = [...near.keys()].filter(i => M[i] > 0);
  for (let r = 0; r < +(process.env.N || 60); r++) for (const k of [.55, -.565]) { const D = move.map(i => { const N = near.get(i), s = [0, 0, 0]; for (const j of N) for (let c = 0; c < 3; c++) s[c] += Q[3 * j + c]; return s.map((v, c) => v / N.size - Q[3 * i + c]) }); move.forEach((i, m) => { for (let c = 0; c < 3; c++) Q[3 * i + c] += k * M[i] * D[m][c] }) }
  let most = 0; for (const i of move) { const v = [0, 1, 2].map(k => Q[3 * i + k] - P[3 * i + k]); most = Math.max(most, Math.hypot(...v)); for (let j = 0; j < spans[i]; j++) { const c = first[i] + j; if (arm[bones[c]]) for (let k = 0; k < 3; k++) xyz[3 * c + k] += v[k] * w[c] } }
  let s = 0; for (const v of xyz) s = Math.max(s, Math.abs(v)); R.xyz = [+s.toFixed(6), Buffer.from(Int16Array.from(xyz, v => Math.round(v / s * 32767)).buffer).toString('base64')]; R.arms = 1;
  const i = text.indexOf(']=') + 2; fs.writeFileSync(path.join(DIR, f), text.slice(0, i) + JSON.stringify(R) + ';\n'); console.log(name, move.length, 'points, at most', (most * 1000).toFixed(1), 'mm')
}
