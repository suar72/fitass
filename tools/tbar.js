/* T-bar row with a close handle: the fists hang under the forearms and stay as they are on the handles, and the elbows travel back beside the body.
   The clip came with the hands scooped round the handles from the side.  node tools/tbar.js [--check]   Run once after tools/convert.py, before tools/form.js; a clip that is done carries "fists":1. */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../public/moves'), ID = 'landmine-t-bar-rows', CHECK = process.argv.includes('--check');
global.window = {}; require('./player/bend.js'); eval(fs.readFileSync(path.join(DIR, 'rig-grip-male.js'), 'utf8'));
const J = Object.values(window.RIGS)[0].joints, N = J.length, file = path.join(DIR, ID + '.js'), text = fs.readFileSync(file, 'utf8'); eval(text); const M = window.MOVES[ID];
const unpack = ([s, d]) => Float64Array.from(new Int16Array(Uint8Array.from(Buffer.from(d, 'base64')).buffer), v => v / 32767 * s);
const pack = a => { let s = 0; for (const v of a) s = Math.max(s, Math.abs(v)); s = s || 1; return [+s.toFixed(6), Buffer.from(Int16Array.from(a, v => Math.round(v / s * 32767)).buffer).toString('base64')] };
const end = (t, i) => { let d = 0, q = false; for (let k = i; ; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === '"') q = false } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return k + 1 } };
if (process.argv.includes('--handle')) { handle(); process.exit() }
const deg = Math.PI / 180, OUT = 14; // the wrist is this far outside the point right above the handle
if (M.fists && !CHECK) process.exit();
for (const p in M.m) {
  const r = unpack(M.m[p][0]), t = unpack(M.m[p][1]), n = M.m[p][2] / N, P = unpack(M.q[p + 'Parts']), np = P.length / 36, stat = { wrist: 0, twist: [999, -999], spin: [999, -999], bend: [] };
  for (let q = 0; q < n; q++) {
    const now = new Float64Array(12 * N); for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) now[12 * i + 4 * a + c] = r[9 * (N * q + i) + 3 * a + c]; now[12 * i + 4 * a + 3] = t[3 * (N * q + i) + a] }
    const B = window.BEND.make({ joints: J.map(name => ({ name })), now, clip: { header: M }, bar: { x: 0, y: 0, z: 0, set() {} } }), k = Math.min(np - 1, Math.round(q / (n - 1) * (np - 1))), bar = [...P.subarray(36 * k, 36 * k + 6)], h = B.unit(B.sub(bar.slice(3), bar.slice(0, 3))), u = B.unit(B.flat(B.UP, h)), l = B.axes().l;
    for (const s of ['L', 'R']) {
      const g = B.grip(s), sg = s === 'R' ? 1 : -1, out = B.mul(B.unit(B.flat(l, h)), sg), o = B.unit(B.flat(B.sub(B.W(s), g), h)), at = Math.atan2(B.dot(o, out), B.dot(o, u)) / deg;
      if (!CHECK) { const a = at - OUT, T1 = B.spin(h, a), T2 = B.spin(h, -a), good = T => { const v = B.app(T, o); return Math.atan2(B.dot(v, out), B.dot(v, u)) / deg }, T = Math.abs(good(T1) - OUT) < Math.abs(good(T2) - OUT) ? T1 : T2, W = B.add(g, B.app(T, B.sub(B.W(s), g))); B.reach(s, W, B.add(B.add(B.mul(h, -1), out, .22), B.UP, .35), T);
        // what is left is taken by the handle, which pivots on the bar like a real one
        const side = B.wrist(s)[0] * (s === 'L' ? 1 : -1), x = B.unit(B.cross(h, B.UP)), from = now.slice(); let best = null;
        for (const k of [-1, 1]) { now.set(from); const a = k * Math.max(0, Math.abs(side) - 20), V = B.spin(x, a); B.reach(s, B.add(g, B.app(V, B.sub(B.W(s), g))), B.sub(B.E(s), B.S(s)), V); const b = Math.abs(B.wrist(s)[0]); if (!best || b < best.b) best = { b, V, now: now.slice() } }
        now.set(best.now); const o6 = 36 * k + (s === 'L' ? 18 : 24); if (k === q || np !== n) for (const e of [0, 3]) P.set(B.add(g, B.app(best.V, B.sub([...P.subarray(o6 + e, o6 + e + 3)], g))), o6 + e) }
      const w = B.wrist(s), tw = B.twist(s); stat.wrist = Math.max(stat.wrist, ...w.map(Math.abs)); stat.twist = [Math.min(stat.twist[0], tw), Math.max(stat.twist[1], tw)]; const now2 = CHECK ? at : OUT; stat.spin = [Math.min(stat.spin[0], now2), Math.max(stat.spin[1], now2)];
      if (s === 'R') { const e = B.E(s); stat.bend.push(Math.acos(B.dot(B.unit(B.sub(B.S(s), e)), B.unit(B.sub(B.W(s), e)))) / deg) }
    }
    for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) r[9 * (N * q + i) + 3 * a + c] = now[12 * i + 4 * a + c]; t[3 * (N * q + i) + a] = now[12 * i + 4 * a + 3] }
  }
  console.log(p.padEnd(6), `wrist bent up to ${stat.wrist}, forearm twist ${stat.twist}, hand round the handle ${stat.spin.map(v => v.toFixed(0))}, elbow ${Math.max(...stat.bend).toFixed(0)} to ${Math.min(...stat.bend).toFixed(0)}`);
  if (!CHECK) { M.m[p] = [pack(r), pack(t), M.m[p][2]]; const was = M.q[p + 'Parts']; M.q[p + 'Parts'] = [...pack(P), ...was.slice(2)] }
}
if (!CHECK) { M.fists = 1; delete M.form; save() }

function save() { const i = text.indexOf(`["${ID}"]=`) + ID.length + 5; fs.writeFileSync(file, text.slice(0, i) + JSON.stringify(M) + text.slice(end(text, i))) }
/* the close handle that is on the grip picture: two rubber grips, and a steel crosspiece over the bar at both ends.  node tools/tbar.js --handle, after tools/form.js */
function handle() {
  if (M.handle) return;
  const B = window.BEND.make({ joints: [], now: [], clip: { header: M }, bar: {} }), n0 = M.parts.length, EDGE = .066, DROP = .06, UNDER = .016;
  for (const p in M.m) {
    const P = unpack(M.q[p + 'Parts']), out = [], was = M.q[p + 'Parts'];
    for (let i = 0; i < P.length; i += 6 * n0) {
      const at = (k, e) => [...P.subarray(i + 6 * k + 3 * e, i + 6 * k + 3 * e + 3)], bar = [at(0, 0), at(0, 1)], old = B.unit(B.sub(bar[1], bar[0])), low = B.spin([1, 0, 0], DROP / 1.4 * 180 / Math.PI), turn = p => B.add(B.app(low, B.sub(p, bar[0])), bar[0]), u = B.app(low, old); // the bar hangs under the grips
      const ends = [3, 4].map(k => { const a = at(k, 0), b = at(k, 1), [f, r] = B.dot(a, u) > B.dot(b, u) ? [a, b] : [b, a], m = B.mul(B.add(a, b), .5), d = B.unit(B.sub(f, r)); return [B.add(m, d, EDGE), B.add(m, d, -EDGE), d] });
      const joint = []; for (const k of [0, 1, 2]) out.push(...turn(at(k, 0)), ...turn(at(k, 1)));
      for (const [f, r] of ends) out.push(...r, ...f);
      for (const e of [0, 1]) { const m = B.mul(B.add(ends[0][e], ends[1][e]), .5), q = B.add(B.add(bar[0], u, B.dot(B.sub(m, bar[0]), u)), B.UP, -UNDER); for (const g of ends) out.push(...B.add(g[e], g[2], e ? -.012 : .012), ...q); joint.push(...B.add(q, B.UP, -.0125), ...B.add(q, B.UP, .0125)) }
      for (const g of ends) for (const e of [0, 1]) { const c = B.add(g[e], g[2], e ? -.012 : .012); out.push(...B.add(c, B.UP, -.012), ...B.add(c, B.UP, .012)) }
      for (const g of ends) for (const e of [0, 1]) { const s = e ? -1 : 1; out.push(...B.add(g[e], g[2], -.003 * s), ...B.add(g[e], g[2], .004 * s)) }
      out.push(...joint);
    }
    M.q[p + 'Parts'] = [...pack(out), ...was.slice(2)];
  }
  M.parts = [[0, .028, .028, 3], [0, .05, .05, 3], [0, .4, .4, 2], [0, .033, .033, 1], [0, .033, .033, 1], ...Array(4).fill([0, .021, .021, 0]), ...Array(4).fill([2, .024, .024, 0]), ...Array(4).fill([0, .045, .045, 1]), ...Array(2).fill([2, .027, .027, 0])]; M.handle = 1; save();
}
