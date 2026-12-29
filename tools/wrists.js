/* Straightens wrists that a clip bends further than a real one goes: node tools/wrists.js [clip ...]
   The elbow turns about the line from shoulder to hand, so hands stay on their handles. What is left is taken by a small turn of the hand,
   larger for dumbbells, which are free to turn. Run once after tools/convert.py; a clip that is done carries "wrists":1.
   node tools/wrists.js --check names the clips that still bend a wrist too far. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'public/moves');
global.window = {}; require('./player/bend.js');
for (const r of fs.readdirSync(DIR).filter(f => /^rig-grip/.test(f))) eval(fs.readFileSync(path.join(DIR, r), 'utf8'));
const J = Object.values(window.RIGS)[0].joints, N = J.length, G = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/guide.json'))).ex, CHECK = process.argv.includes('--check'), only = process.argv.slice(2).filter(a => a[0] !== '-');
const unpack = ([s, d]) => Float64Array.from(new Int16Array(Uint8Array.from(Buffer.from(d, 'base64')).buffer), v => v / 32767 * s);
const pack = a => { let s = 0; for (const v of a) s = Math.max(s, Math.abs(v)); s = s || 1; return [+s.toFixed(6), Buffer.from(Int16Array.from(a, v => Math.round(v / s * 32767)).buffer).toString('base64')] };
// where the object that starts here ends; benches and stands may follow it in the file
const end = (t, i) => { let d = 0, q = false; for (let k = i; ; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === '"') q = false } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return k + 1 } };
const GRID = [...Array(41)].map((_, i) => (i - 20) * 1.2), LOOSE = new Set(['seated-leg-curl', 'cable-rope-face-pulls', 'glute-kickback', 'dumbbell-single-leg-calf-raise']), SKIP = new Set(['push-up', 'crunches', 'sit-up', 'bicycle-crunches', 'front-squat']);
for (const id of new Set(Object.values(G).map(e => e.id))) {
  if (only.length && !only.includes(id) || SKIP.has(id)) continue;
  const file = path.join(DIR, id + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[id]; if (M.wrists && !CHECK) continue;
  let before = 0, after = 0, turned = 0, hand = 0; const free = !!M.propJoints, new_ = {};
  if (CHECK) { const r = unpack(M.m.good[0]), t = unpack(M.m.good[1]), n = M.m.good[2] / N; let w = 0; for (let q = 0; q < n; q++) { const now = new Float64Array(12 * N); for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) now[12 * i + 4 * a + c] = r[9 * (N * q + i) + 3 * a + c]; now[12 * i + 4 * a + 3] = t[3 * (N * q + i) + a] } const B = window.BEND.make({ joints: J.map(name => ({ name })), now, clip: { header: M } }); w = Math.max(w, B.strain('L'), B.strain('R')) } if (w > 10) console.log(id, w.toFixed(0)); continue }
  // mistakes that are about the wrist or the elbow keep their look
  const ON_PURPOSE = new Set(['wrists', 'flare', 'wide', 'drop', 'drift', 'bent', 'arms']);
  for (const p of ['good', ...Object.keys(M.m).filter(k => k !== 'good')]) {
    if (p !== 'good' && !new_.good) break; if (p === 'wrists') continue;
    const r = unpack(M.m[p][0]), t = unpack(M.m[p][1]), n = M.m[p][2] / N, key = [];
    for (let q = 0; q < n; q++) { const now = new Float64Array(12 * N); for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) now[12 * i + 4 * a + c] = r[9 * (N * q + i) + 3 * a + c]; now[12 * i + 4 * a + 3] = t[3 * (N * q + i) + a] }
      key.push(window.BEND.make({ joints: J.map(name => ({ name })), now, clip: { header: M }, bar: { x: 0, y: 0, z: 0, set() {} } })); key[q].now = now }
    let changed = false;
    for (const s of ['L', 'R']) {
      const was = key.map(B => B.strain(s)); before = Math.max(before, ...was); if (Math.max(...was) < 3) { after = Math.max(after, ...was); continue } changed = true;
      // the best turn for every key frame, smooth from one to the next, never bringing the elbow into the trunk
      const step = Math.max(1, Math.floor(n / 45)), cost = key.map(B => { const ax = B.axes(), c = B.mid(B.S), x0 = Math.abs(B.dot(B.sub(B.E(s), c), ax.l)); return GRID.map(a => { const [o, E] = B.try(s, a), x = Math.abs(B.dot(B.sub(E, c), ax.l)), deep = B.dot(B.sub(E, c), ax.f); return o * o + (ON_PURPOSE.has(p) ? .8 : id === 'cable-rope-face-pulls' ? 3 : .25) * a * a + (x < .24 && x < x0 ? ((.24 - x) * 400) ** 2 : 0) }) });
      const best = [cost[0].slice()], from = []; for (let q = 1; q < n; q++) { const b = [], f = []; for (let i = 0; i < GRID.length; i++) { let m = 1e18, k = 0; for (let j = Math.max(0, i - 4); j <= Math.min(GRID.length - 1, i + 4); j++) { const v = best[q - 1][j] + 1.2 * ((i - j) * 1.2) ** 2; if (v < m) { m = v; k = j } } b.push(m + cost[q][i]); f.push(k) } best.push(b); from.push(f) }
      const turn = Array(n); let i = best[n - 1].indexOf(Math.min(...best[n - 1])); for (let q = n - 1; q >= 0; q--) { turn[q] = GRID[i]; if (q) i = from[q - 1][i] }
      const soft = (v, w) => v.map((_, q) => { let a = 0, b = 0; for (let j = -w; j <= w; j++) { const k = Math.exp(-2 * (j / w) ** 2), u = v[Math.max(0, Math.min(n - 1, q + j))]; a += k * u; b += k } return a / b }), T = soft(turn, Math.max(2, Math.round(n / 12)));
      key.forEach((B, q) => { if (Math.abs(T[q]) > .2) B.swivel(s, T[q]) });
      const lim = free || LOOSE.has(id) ? 32 : 14, need = key.map(B => { const d = B.side(s); return Math.max(-lim, Math.min(lim, d < -26 ? d + 26 : d > 16 ? d - 16 : 0)) }), H = soft(need, Math.max(2, Math.round(n / 12)));
      // which way round lowers the bend
      key.forEach((B, q) => { if (Math.abs(H[q]) < .3) return; B.tilt(s, H[q] * (s === 'L' ? 1 : -1)) });
      after = Math.max(after, ...key.map(B => B.strain(s))); turned = Math.max(turned, ...T.map(Math.abs)); hand = Math.max(hand, ...H.map(Math.abs))
    }
    if (!changed) continue;
    key.forEach((B, q) => { for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) r[9 * (N * q + i) + 3 * a + c] = B.now[12 * i + 4 * a + c]; t[3 * (N * q + i) + a] = B.now[12 * i + 4 * a + 3] } }); new_[p] = [pack(r), pack(t), M.m[p][2]]
  }
  if (!Object.keys(new_).length) continue;
  Object.assign(M.m, new_); M.wrists = 1; console.log(id.padEnd(44), `past the limit ${before.toFixed(0)} -> ${after.toFixed(0)} deg, elbow turned ${turned.toFixed(0)}, hand ${hand.toFixed(0)}`);
  const i = text.indexOf(`["${id}"]=`) + id.length + 5; if (!process.env.DRY) fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i)))
}
