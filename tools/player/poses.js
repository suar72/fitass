/* The positions tools/poses.py draws: row -> exercise, moment, where it is seen from, and what each choice does to the figure. */
window.FRAME = (s, how) => {   // the frame where a joint is lowest or highest, or half way there
  const was = window.EDIT, y = []; let v; window.EDIT = q => { v = window.BEND.make(q) }
  for (let i = 0; i < s.frames; i++) { s.pose(i); y.push(({ S: () => v.mid(v.S)[1], H: () => v.mid(v.H)[1], W: () => v.mid(v.W)[1], KH: () => v.waist()[1] })[how[1]]()) } window.EDIT = was
  const lo = Math.min(...y), hi = Math.max(...y), at = how[0] === 'low' ? lo : how[0] === 'high' ? hi : lo + how[0] * (hi - lo); let b = 0; y.forEach((q, i) => { if (Math.abs(q - at) < Math.abs(y[b] - at) - 1e-5) b = i }); return b
};
const mark = (k, p, t) => window.MARKS.push({ k, p, t }), box = (x, y, z, w, h, d) => { window.PROPS.push([1, w, d, 0, x, y - h / 2, z, x, y + h / 2, z]); mark('see', [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(c => [x + a * w / 2, y + b * h / 2, z + c * d / 2])))) };
const deg = Math.PI / 180;
/* the whole body tilted until the knees rest on the floor, shins folded up. Held at the shoulders */
const kneel = (B, fold = 62) => { const { l } = B.axes(), S = B.mid(B.S), K = B.mid(B.K), r = B.len(B.sub(K, S)), sg = B.app(B.spin(l, 1), B.sub(K, S))[1] < K[1] - S[1] ? 1 : -1; B.whole(B.spin(l, sg * (Math.asin((S[1] - .055) / r) - Math.asin((S[1] - K[1]) / r)) / deg), S); for (const s of ['L', 'R']) B.go(['shin' + s, 'foot' + s], B.spin(l, -sg * fold), B.K(s)) };
/* the upper arm at an angle to the trunk with the forearm upright, as at the bottom of a press */
const elbow = (a, down = 1) => B => {
  const { d, l } = B.axes(), fl = B.unit(B.flat(d, B.UP));
  for (const s of ['L', 'R']) { const S = B.S(s), W = B.W(s), LF = B.len(B.sub(W, B.E(s))), LU = B.len(B.sub(B.E(s), S)), out = B.add(B.mul(fl, -Math.cos(a * deg)), B.mul(l, (s === 'R' ? 1 : -1) * Math.sin(a * deg))), ey = down > 0 ? W[1] + LF : S[1] - .03, dy = Math.max(-.2, Math.min(.2, ey - S[1])), h = Math.sqrt(LU * LU - dy * dy), E = B.add(B.add(S, out, h), B.UP, dy);
    B.arm(s, E, B.add(E, B.UP, -LF * down)); if (down > 0) B.turnHand(s, 155) }
  const S = B.S('R'), E = B.E('R'); mark('angle', [S, B.add(S, fl, -.27), E], a + '°')
};
const toes = B => { const A = B.mid(B.A); return [A[0], .02, A[2]] };
/* tilt the whole body about a point until the shoulders are this high */
const tilt = (B, from, y) => { const { l } = B.axes(); for (let i = 0; i < 12; i++) { const S = B.mid(B.S), r = B.len(B.flat(B.sub(S, from), l)), a = Math.asin(Math.max(-1, Math.min(1, (y - S[1]) / r))) / deg, sg = B.sub(B.add(from, B.app(B.spin(l, 1), B.sub(S, from))), S)[1] > 0 ? 1 : -1; B.whole(B.spin(l, a * sg), from) } };
const wide = k => B => {
  const W0 = { L: B.W('L'), R: B.W('R') }, { l } = B.axes(), c = B.mid(B.S), half = .40 * k / 2, LA = .276 + .244, side = half - Math.abs(B.dot(B.sub(B.S('R'), c), l)), y = Math.sqrt((LA * .992) ** 2 - side * side); tilt(B, toes(B), W0.R[1] + y);
  const S = B.mid(B.S); for (const s of ['L', 'R']) { const W = B.add(S, l, (s === 'R' ? 1 : -1) * half); W[1] = W0[s][1]; W[2] = W0[s][2]; B.reach(s, W, B.mul(B.axes().d, -1)); B.settle(s) }
  const a = B.W('L'), b = B.W('R'); const fw = B.mul(B.unit(B.flat(B.axes().d, B.UP)), .2); a[1] = b[1] = 0; for (const p of [a, b]) { p[0] += fw[0]; p[2] += fw[2] } mark('span', [a, b], k === .5 ? '½×' : k + '×'); mark('see', [B.add(a, fw, .7)])
};
/* forearms further from the feet, the body lower to match */
const far = dz => B => { const { d } = B.axes(), fl = B.unit(B.flat(d, B.UP)), E = {}, W = {}; for (const s of ['L', 'R']) { E[s] = B.add(B.E(s), fl, dz); W[s] = B.add(B.W(s), fl, dz) } const S = B.mid(B.S), e = B.mul(B.add(E.L, E.R), .5), gap = B.dot(B.sub(e, S), fl); tilt(B, toes(B), e[1] + Math.sqrt(.276 ** 2 - gap * gap - .001)); for (const s of ['L', 'R']) B.arm(s, E[s], W[s]) };
const sideknees = B => { const S = B.S(B.S('L')[1] < B.S('R')[1] ? 'L' : 'R'), low = B.H('L')[1] < B.H('R')[1] ? 'L' : 'R', K = B.K(low), n = B.unit(B.cross(B.sub(K, S), B.UP)), r = B.len(B.flat(B.sub(K, S), n)), sg = B.app(B.spin(n, 1), B.sub(K, S))[1] < K[1] - S[1] ? 1 : -1, E = B.E(low), W = B.W(low); B.whole(B.spin(n, sg * (Math.asin((S[1] - .06) / r) - Math.asin((S[1] - K[1]) / r)) / deg), S); B.arm(low, E, W); for (const s of ['L', 'R']) B.go(['shin' + s, 'foot' + s], B.spin(B.sub(B.S(low === 'L' ? 'R' : 'L'), B.S(low)), 75), B.K(s)) };
/* feet moved until the knee bends this much; `more` puts them further away still */
const heels = (bend, flat, more = 0) => B => { const { d } = B.axes(), fl = B.unit(B.flat(d, B.UP)); for (const s of ['L', 'R']) { const H = B.H(s), A = B.A(s), LT = B.len(B.sub(B.K(s), H)), LS = B.len(B.sub(A, B.K(s))), D = Math.sqrt(LT * LT + LS * LS + 2 * LT * LS * Math.cos(bend * deg)), dy = H[1] - A[1], lat = B.dot(B.sub(A, H), B.axes().l), run = Math.sqrt(Math.max(.0004, D * D - dy * dy - lat * lat)) + more, T = B.add(B.add(B.add(H, fl, -run), B.axes().l, lat), B.UP, -dy); B.leg(s, T, B.UP) }
  const K = B.K('R'), m = (p, q) => B.add(p, B.unit(B.sub(q, p)), .22); mark('angle', [K, m(K, B.H('R')), m(K, B.A('R'))]) };
/* the trunk leaning forward from the hips; the arms keep hanging */
const lean = a => B => { const l = B.axes().l, H = B.mid(B.H), up = B.sub(B.mid(B.S), H), now = Math.atan2(B.len(B.flat(up, B.UP)), up[1]) / deg, f = B.unit(B.flat(B.axes().f, B.UP)), sg = B.dot(B.app(B.spin(l, 5), B.UP), f) > 0 ? 1 : -1, fwd = B.dot(up, f) > 0 ? now : -now, t = sg * (a - fwd); B.go(['pelvis'], B.spin(l, t * .55), H); B.go(B.TOP, B.spin(l, t), H); B.go(['head'], B.spin(l, -t * .6), B.pt('chest', B.NECK)); for (const s of ['L', 'R']) B.go(B.ARM(s), B.spin(l, -t), B.S(s));
  const S = B.mid(B.S), r = B.len(B.sub(S, H)); if (a) mark('angle', [H, B.add(H, B.UP, r), S], a + '°'); else mark('line', [H, B.add(H, B.UP, r)]) };
/* a row: the trunk this many degrees above level, arms hanging with the weight, so that nothing hides the body. `ahead` is how far the weight hangs in front of the ankles */
const bow = (t, held) => B => { lean(90 - t)(B); const f = B.unit(B.flat(B.axes().f, B.UP)), A = { L: B.A('L'), R: B.A('R') }, l = B.axes().l, back = B.dot(B.sub(B.mid(B.S), B.mid(B.A)), f) - .16; B.shift(B.mul(f, -back)); const drop = Math.max(0, Math.abs(back) - .1) * .25; B.shift(B.mul(B.UP, -drop)); for (const s of ['L', 'R']) B.leg(s, A[s], f);
  for (const s of ['L', 'R']) { const S = B.S(s), sg = s === 'R' ? 1 : -1, w = held && held.hands ? held.hands : .22; const W = B.add(B.add(S, B.UP, -.5), l, sg * w - B.dot(B.sub(S, B.mid(B.S)), l)); W[1] = S[1] - Math.sqrt(Math.max(.01, .512 ** 2 - B.len(B.flat(B.sub(W, S), B.UP)) ** 2)); const g = B.grip(s), from = B.W(s); B.reach(s, W, B.add(B.mul(f, -1), l, sg * .4)); B.settle(s) }
  if (held) B.bar(B.mul(B.add(B.grip('L'), B.grip('R')), .5)); window.MARKS = []; const H = B.H('R'), S = B.S('R'), r = .46; mark('angle', [H, B.add(H, f, r), B.add(H, B.unit(B.flat(B.sub(S, H), l)), r)], t + '°') };
/* the bench press figure on a bench with this angle. The bench is drawn from boxes */
const recline = a => B => { const { l } = B.axes(), H = B.mid(B.H), A = { L: B.A('L'), R: B.A('R') }, d0 = B.axes().d, sg = B.app(B.spin(l, 5), d0)[1] > d0[1] ? 1 : -1, now = Math.asin(d0[1]) / deg, T = B.spin(l, sg * (a - now)), U = B.spin(l, -sg * (a - now));
  B.go(['pelvis', ...B.TOP], T, H); for (const s of ['L', 'R']) { B.leg(s, A[s], B.UP); B.go(B.ARM(s), U, B.S(s)) } B.bar(B.mul(B.add(B.grip('L'), B.grip('R')), .5));
  const { d, f } = B.axes(), h = B.mid(B.H), p = B.add(B.add(h, f, -.175), d, -.04), q = B.add(p, d, .88), fl = B.unit(B.flat(d, B.UP)), pad = (x, y, w, t) => window.PROPS.push([1, w, t, 0, ...x, ...y]), post = (x, y0) => pad([x[0], y0, x[2]], [x[0], .02, x[2]], .06, .06);
  pad(p, q, .28, .06); const s0 = [h[0], h[1] - .175, h[2]]; if (a > 8) pad(B.add(s0, fl, -.2), B.add(s0, fl, .05), .28, .06); const m = B.add(p, d, .62), n = B.add(s0, fl, a > 8 ? -.08 : .04); post(n, n[1] - .03); post(m, m[1] - .03); pad([h[0], .03, n[2]], [h[0], .03, m[2]], .06, .05); const o = .36; mark('angle', [B.add(h, f, -.02), B.add(B.add(h, f, -.02), fl, o), B.add(B.add(h, f, -.02), d, o)], a ? a + '°' : ''); if (!a) window.MARKS = [] };
const dip = a => B => { const { l, d } = B.axes(), S = B.mid(B.S), W = { L: B.W('L'), R: B.W('R') }, f = B.unit(B.flat(B.axes().f, B.UP)), now = Math.atan2(B.dot(d, f), d[1]) / deg, sg = B.dot(B.app(B.spin(l, 5), B.UP), f) > 0 ? 1 : -1; B.whole(B.spin(l, sg * (a - now)), S); const h = B.mid(B.S); B.whole([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0], B.mul(f, Math.sin(a * deg) * .12)); for (const s of ['L', 'R']) B.reach(s, W[s], B.add(B.mul(f, -1), l, (s === 'R' ? 1 : -1) * .25)); for (const s of ['L', 'R']) { B.ease(s); B.roll(s) } const H = B.mid(B.H), T = B.mid(B.S); if (a > 10) mark('angle', [H, B.add(H, B.UP, .45), T], a + '°'); else mark('line', [H, B.add(H, B.UP, .5)]) };
/* the middle of the pulldown bar this far from the centre, and its direction, read from the model of the machine */
const lever = (B, x) => {
  const skin = B.skin, M = skin.clip.header, near = B.grip('R'), P = []; let ri = 0;
  for (const e of M.eq) { if (e.k !== 'rigid') continue; const o = 7 * ri++, E = window.EQ[e.n], d = Uint8Array.from(atob(E.p[1]), c => c.charCodeAt(0)), v = Float32Array.from(new Int16Array(d.buffer), q => q / 32767 * E.p[0]), t = skin.places, [a, b, c, w] = [t[o + 3], t[o + 4], t[o + 5], t[o + 6]];
    for (let k = 0; k < v.length; k += 3) { const p = [v[k], v[k + 1], v[k + 2]], u = B.cross([a, b, c], p), z = B.cross([a, b, c], u); P.push([0, 1, 2].map(m => p[m] + 2 * (w * u[m] + z[m]) + t[o + m])) } }
  const bar = P.filter(p => Math.abs(p[1] - near[1]) < .16 && Math.abs(p[2] - near[2]) < .06 && Math.abs(p[0]) > .05);   // rings of points along the bar
  const ring = {}; for (const p of bar) (ring[Math.round(Math.abs(p[0]) / .012)] ||= []).push(p); const R = Object.values(ring).filter(r => r.length > 5).map(r => { const m = c => { const q = r.map(p => c ? p[c] : Math.abs(p[0])); return (Math.min(...q) + Math.max(...q)) / 2 }; return [m(0), m(1), m(2)] }).sort((a, b) => a[0] - b[0]);
  let k = R.findIndex(r => r[0] > x); if (k < 1) k = k < 0 ? R.length - 1 : 1; const a = R[k - 1], b = R[k], t = (x - a[0]) / (b[0] - a[0]); return { at: B.mix(a, b, t), slope: Math.atan2(b[1] - a[1], b[0] - a[0]) / deg }
};
/* hands this many shoulder widths apart on a bar overhead, arms nearly straight */
const bar = (k, machine) => B => {
  const { l, f } = B.axes(), c = B.mid(B.S), ll = B.unit(B.flat(l, B.UP)), ff = B.unit(B.flat(f, B.UP)), half = .20 * k, ends = [];
  for (const s of ['L', 'R']) {
    const sg = s === 'R' ? 1 : -1, g = B.grip(s), h = B.handle(s), side = Math.sign(B.dot(h, ll)) * sg, now = Math.atan2(h[1] * side, Math.abs(B.dot(h, ll))) / deg;
    const T = B.add(g, ll, sg * half - B.dot(B.sub(g, c), ll)), to = machine ? lever(B, half) : { slope: 0 }; if (machine) { T[1] = to.at[1]; T[2] = to.at[2] }
    const H = B.spin(B.cross(ll, B.UP), sg * (to.slope * .45 - now));
    B.reach(s, B.add(T, B.app(H, B.sub(B.W(s), g))), B.add(B.add(B.mul(ll, sg), ff, .3), B.UP, -.4), H); B.settle(s); B.roll(s, 15); B.settle(s); ends.push(B.grip(s))
  }
  const y = Math.max(...ends.map(p => p[1])) + .11, P = ends.map(p => [p[0], y, p[2]]); mark('span', P, k + '×'); window.MARKS[window.MARKS.length - 1].over = 1; mark('see', [B.add(P[0], B.UP, .1)])
};
const row = (a, held) => B => { const { d, l, f } = B.axes(); for (const s of ['L', 'R']) { const S = B.S(s), LF = B.len(B.sub(B.W(s), B.E(s))), E = B.add(S, B.add(B.add(B.mul(d, -Math.cos(a * deg)), l, (s === 'R' ? 1 : -1) * Math.sin(a * deg)), f, -.12)); const e = B.add(S, B.unit(B.sub(E, S)), B.len(B.sub(B.E(s), S))); B.arm(s, e, B.add(e, B.UP, -LF), held ? undefined : B.spin(B.UP, (s === 'R' ? -1 : 1) * Math.max(0, a - 15) * .9)) } if (held) { const g = B.mul(B.add(B.grip('L'), B.grip('R')), .5); B.bar(g) } const S = B.S('R'); mark('angle', [S, B.add(S, d, -.27), B.E('R')], a + '°') };
/* hips moved until the thighs are this many degrees above level, feet where they are */
const sit = (a, bare) => B => { const A = { L: B.A('L'), R: B.A('R') }, need = Math.sin(a * deg); const b0 = B.barAt(); for (let i = 0; i < 30; i++) { const H = B.H('R'), K = B.K('R'), now = (H[1] - K[1]) / B.len(B.sub(K, H)), dy = (need - now) * .3; if (Math.abs(need - now) < .004) break; const f = B.unit(B.flat(B.axes().f, B.UP)); B.shift(B.add(B.mul(B.UP, dy), f, dy * (a > 10 ? .28 : .12))); for (const s of ['L', 'R']) B.leg(s, A[s]) }
  const H = B.H('R'), K = B.K('R'); if (!bare) mark('line', [H, K]) };
const feetAt = y => B => { const f = B.unit(B.flat(B.sub(B.mid(B.A), B.mid(B.H)), B.UP)); for (const s of ['L', 'R']) { const A = B.A(s); B.leg(s, B.add([A[0], y, A[2]], f, y < .2 ? -.06 : 0), B.UP) } };
const arms = way => B => { const { d, l, f } = B.axes(); for (const s of ['L', 'R']) { const S = B.S(s), out = B.mul(l, (s === 'R' ? 1 : -1) * .06), v = B.unit(way < 0 ? B.add(B.add(B.sub(B.K(s), S), B.UP, .12), out) : B.add(B.add(d, f, .12), out)), was = B.unit(B.sub(B.W(s), B.E(s))), ax = B.cross(was, v); const T = B.spin(ax, Math.atan2(B.len(ax), B.dot(was, v)) / deg); B.arm(s, B.add(S, v, .276), B.add(S, v, .52), T); B.straight(s); B.untwist(s, 65) } };
/* straight arms lifted this many degrees from level (`way` to the front or the side), or brought this far in front of the body */
const lift = (a, way, ahead = 0) => B => {
  const { l, f } = B.axes(), ll = B.unit(B.flat(l, B.UP)), ff = B.unit(B.flat(f, B.UP));
  for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1, S = B.S(s), v = B.unit(B.sub(B.W(s), S)), out = B.unit(way === 'front' ? B.add(ff, ll, sg * .06) : B.add(B.mul(ll, sg * Math.cos(ahead * deg)), ff, Math.sin(ahead * deg))), to = B.add(B.mul(out, Math.cos(a * deg)), B.UP, Math.sin(a * deg)), ax = B.cross(v, to); if (B.len(ax) > 1e-3) B.go(B.ARM(s), B.spin(ax, Math.atan2(B.len(ax), B.dot(v, to)) / deg), S) }
  const S = B.S('R'), W = B.W('R'), end = B.len(B.sub(W, S)), side = way === 'front' ? ff : ll;
  if (ahead) mark('angle', [S, B.add(S, ll, .4), B.mix(S, W, .8)], ahead + '°'); else if (a) mark('angle', [S, B.add(S, side, .4), B.mix(S, W, .8)], a + '°'); else mark('line', way === 'front' ? [S, B.add(S, ff, end)] : [B.W('L'), W])
};
/* elbows under the weights at the bottom of a press, this far in front of the body */
const under = a => B => {
  const { l, f } = B.axes(), ll = B.unit(B.flat(l, B.UP)), ff = B.unit(B.flat(f, B.UP));
  for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1, S = B.S(s), LU = B.len(B.sub(B.E(s), S)), LF = B.len(B.sub(B.W(s), B.E(s))), out = B.add(B.mul(ll, sg * Math.cos(a * deg)), ff, Math.sin(a * deg)), E = B.add(S, B.unit(B.add(out, B.UP, -.35)), LU); B.arm(s, E, B.add(E, B.UP, LF), B.spin(B.UP, sg * a)); if (B.twist(s) < -10 || B.twist(s) > 150) B.untwist(s, 80) }
  const S = B.S('R'), E = B.E('R'); if (a) mark('angle', [S, B.add(S, ll, .3), E], a + '°'); else mark('line', [B.E('L'), E])
};
/* a lift with the hands and feet where they are: the trunk this many degrees above level, the shoulders this far in front of the hands, the hands this much lower */
const hold = (t, ahead = 0, down = 0, show) => B => {
  const l = B.axes().l, f = B.unit(B.flat(B.axes().d, B.UP)), sides = ['L', 'R'], W = {}, A = {}, b0 = B.barAt(); for (const s of sides) { W[s] = B.add(B.W(s), B.UP, -down); A[s] = B.A(s) }
  const up = B.sub(B.mid(B.S), B.mid(B.H)), now = Math.atan2(up[1], B.dot(up, f)) / deg, sg = B.app(B.spin(l, 5), up)[1] > up[1] ? 1 : -1, a = t === null ? 0 : sg * (t - now), S0 = B.mid(B.S), w = B.mid(s => W[s]);
  const LA = .515, side = Math.abs(B.dot(B.sub(B.S('R'), B.S('L')), l)) / 2 - Math.abs(B.dot(B.sub(W.R, W.L), l)) / 2, z = ahead === null ? B.dot(B.sub(S0, w), f) : ahead, to = B.add(B.add(w, f, z), B.UP, Math.sqrt(LA * LA - side * side - z * z)); to[0] = S0[0];
  B.whole(B.spin(l, a), S0, to); B.bar(B.add(b0, B.UP, -down)); const back = B.spin(l, -a);
  for (const s of sides) { B.leg(s, A[s], null, back); const p = B.add(B.mul(f, -1), l, (s === 'R' ? 1 : -1) * .5); B.reach(s, W[s], p, back); B.settle(s) }
  const H = B.H('R'), S = B.S('R'), K = B.K('R'), An = B.A('R'), m = (p, q, k) => B.add(p, B.unit(B.sub(q, p)), k);
  if (show === 'knee') mark('angle', [K, m(K, H, .24), m(K, An, .24)]); else if (show === 'bar') mark('line', [B.add(K, f, -.35), B.add(K, f, .45)]); else mark('angle', [H, B.add(H, f, .4), m(H, S, .4)]);
};
/* both arms turned forwards or back at the shoulders in one piece, with what they hold */
const swing = (a, show) => B => { const { l, f, d } = B.axes(), S = B.mid(B.S), v = B.sub(B.mid(B.E), S), sg = B.dot(B.app(B.spin(l, 5), v), f) > B.dot(v, f) ? 1 : -1, T = B.spin(l, sg * a), b = B.barAt(); for (const s of ['L', 'R']) B.go(B.ARM(s), T, S); B.bar(B.add(S, B.app(T, B.sub(b, S)))); const P = B.S('R'), E = B.E('R'); if (a === 0 || a === 12) mark('line', [P, E]); else mark('angle', [P, B.add(P, B.unit(show === 'up' ? B.UP : B.mul(d, -1)), .3), E]) };
/* the upper arm along the trunk (0) or hanging this far below it, forearm straight down */
const upper = a => B => { const { d, l } = B.axes(), dn = B.mul(B.UP, -1); for (const s of ['L', 'R']) { const S = B.S(s), LU = B.len(B.sub(B.E(s), S)), LF = B.len(B.sub(B.W(s), B.E(s))), E = B.add(S, B.unit(B.add(B.add(B.mul(d, -Math.cos(a * deg)), dn, Math.sin(a * deg)), l, (s === 'R' ? 1 : -1) * .06)), LU); B.arm(s, E, B.add(E, dn, LF)); B.settle(s) } const S = B.S('R'), E = B.E('R'); if (a) mark('angle', [S, B.add(S, d, -.32), E]); else mark('line', [S, E]) };
/* the way the bar goes in the whole movement, with a dot where it is now */
const track = (mode, look) => B => { const b = B.skin.paths.get(mode).bar, P = [B.barAt()]; for (let i = 0; i < b.length; i += 3) P.push([b[i], b[i + 1], b[i + 2]]); mark('path', P, look) };
/* elbows of an overhead extension: close beside the head, or turned out. The hands stay */
const flare = a => B => { for (const s of ['L', 'R']) if (a) { const x = Math.abs(B.E(s)[0]), was = B.skin.now.slice(); B.swivel(s, a); if (Math.abs(B.E(s)[0]) < x) { B.skin.now.set(was); B.swivel(s, -a) } let best = 1e9, k = 0; const keep = B.skin.now.slice(); for (const t of [-32, -24, -16, 16, 24, 32]) { B.tilt(s, t); const w = Math.abs(B.wrist(s)[0]); if (w < best) { best = w; k = t } B.skin.now.set(keep) } B.tilt(s, k) } const top = s => [B.E(s)[0], B.E(s)[1], B.E(s)[2]]; mark('span', [top('L'), top('R')], '') };
/* dead bug: the leg that reaches away, back above the hip (0) or lowered with a bent knee until the heel is near the floor (1) */
const reachLeg = low => B => { const out = Math.abs(B.sub(B.A('L'), B.H('L'))[2]) > Math.abs(B.sub(B.A('R'), B.H('R'))[2]) ? 'L' : 'R', s = out, o = s === 'L' ? 'R' : 'L', m = p => [-p[0], p[1], p[2]]; B.leg(s, m(B.A(o)), B.sub(m(B.K(o)), B.H(s)));
  if (low) { const l = [1, 0, 0], H = B.H(s), A = B.A(s), sg = B.app(B.spin(l, 5), B.sub(A, H))[1] < A[1] - H[1] ? 1 : -1; let a = 0; for (; a < 110; a++) if (B.app(B.spin(l, sg * a), B.sub(A, H))[1] + H[1] < .1) break; B.go(B.LEG(s), B.spin(l, sg * a), H) } };
/* hands this many shoulder widths apart on a hanging bar */
const hands = k => B => { const S = B.mid(B.S), half = .2 * k, L = .512, dx = Math.abs(half - Math.abs(B.S('R')[0] - S[0])), y0 = B.mid(B.W)[1], z = B.mid(B.W)[2] - S[2], y = S[1] - Math.sqrt(L * L - dx * dx - z * z), up = y - y0, b = B.barAt();
  for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1; B.reach(s, [S[0] + sg * half, y, B.W(s)[2]], [sg * .6, 0, -1]); B.settle(s) } B.bar(B.add(b, B.UP, up)); const g = ['L', 'R'].map(s => B.add(B.grip(s), B.UP, -.14)); mark('span', g, k === .5 ? '½×' : k + '×') };
/* palms on the floor keep their direction, whatever the body does */
const planted = run => B => { const R = { L: B.hand('L'), R: B.hand('R') }; run(B); for (const s of ['L', 'R']) B.level(s, R[s]) };
/* dumbbells over a lying body, seen from above: the thumb ends turned this far towards the head. 0 is one straight line */
const slant = a => B => { elbow(a ? 60 : 75, -1)(B); window.MARKS = []; const { d, l } = B.axes(), u = B.unit(B.flat(d, B.UP)), ll = B.unit(B.flat(l, B.UP)); for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1, h = B.unit(B.flat(B.handle(s), B.UP)), t = B.add(B.mul(ll, -sg * Math.cos(a * deg)), u, Math.sin(a * deg)), k = B.dot(h, ll) * -sg < 0 ? B.mul(h, -1) : h; B.arm(s, B.E(s), B.W(s), B.spin(B.UP, Math.atan2(B.dot(B.cross(k, t), B.UP), B.dot(k, t)) / deg));
    const g = B.grip(s); mark('line', [B.add(g, t, -.2), B.add(g, t, .2)]) } };
/* the bar touching the chest this much further towards the head */
const touch = z => B => { const d = B.axes().d, b = B.add(B.barAt(), d, z), W = { L: B.W('L'), R: B.W('R') }; if (z) { for (const s of ['L', 'R']) { B.reach(s, B.add(W[s], d, z), B.sub(B.E(s), B.S(s))); B.roll(s, 15) } B.bar(b) } mark('ring', [b]) };
/* the elbow angle of the nearer arm, or a line through a straight one */
const armline = B => { const S = B.S('R'), E = B.E('R'), W = B.W('R'), u = B.unit(B.sub(S, E)), v = B.unit(B.sub(W, E)); if (B.dot(u, v) < -.93) mark('line', [S, W]); else mark('angle', [E, B.add(E, u, .24), B.add(E, v, .24)]) };
/* the elbows of a dip turned out to the sides by this much, or in towards the body below 0 */
const winged = a => B => { if (a) for (const s of ['L', 'R']) { const keep = B.skin.now.slice(), S = B.S(s), l = B.axes().l, out = () => Math.abs(B.dot(B.sub(B.E(s), S), l)), was = out(); B.swivel(s, a); if ((out() < was) === (a > 0)) { B.skin.now.set(keep); B.swivel(s, -a) } } for (const s of ['L', 'R']) mark('line', [B.S(s), B.E(s), B.W(s)]) };
/* arms hanging straight with a bar in front of the thighs */
const hang = B => { const f = B.unit(B.flat(B.axes().f, B.UP)); for (const s of ['L', 'R']) { const S = B.S(s), v = B.sub(B.W(s), S), u = B.unit(v); B.reach(s, B.add(S, u, .516), B.add(B.mul(f, -1), B.UP, -.1)); B.roll(s, 20) } B.bar(B.mul(B.add(B.grip('L'), B.grip('R')), .5)); armline(B) };
/* the upper arm at this angle to the trunk of a figure on an incline, forearm upright. `slope` turns the dumbbells in */
const tuck = (a, bar, slope) => B => { const { d, l, f } = B.axes(); for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1, S = B.S(s), LU = B.len(B.sub(B.E(s), S)), LF = B.len(B.sub(B.W(s), B.E(s))), E = B.add(S, B.unit(B.add(B.add(B.mul(d, -Math.cos(a * deg)), l, sg * Math.sin(a * deg)), f, -.12)), LU); B.arm(s, E, B.add(E, B.UP, LF));
    if (slope !== undefined) { const ll = B.unit(B.flat(l, B.UP)), u = B.unit(B.flat(d, B.UP)), h = B.unit(B.flat(B.handle(s), B.UP)), t = B.add(B.mul(ll, -sg * Math.cos(slope * deg)), u, Math.sin(slope * deg)), k = B.dot(h, ll) * -sg < 0 ? B.mul(h, -1) : h; B.arm(s, B.E(s), B.W(s), B.spin(B.UP, Math.atan2(B.dot(B.cross(k, t), B.UP), B.dot(k, t)) / deg)); const g = B.grip(s); mark('line', [B.add(g, t, -.2), B.add(g, t, .2)]) } }
  if (bar) B.bar(B.mul(B.add(B.grip('L'), B.grip('R')), .5)); if (slope === undefined) { const S = B.S('R'); mark('angle', [S, B.add(S, d, -.27), B.E('R')], a + '°') } };
/* a seated pull or press: the upper arm this far from the trunk, forearm level and forwards. `handle` draws what the hands hold */
const level = (a, back, handle) => B => { const { d, l, f } = B.axes(), ff = B.unit(B.flat(f, B.UP)); for (const s of ['L', 'R']) { const sg = s === 'R' ? 1 : -1, S = B.S(s), LU = B.len(B.sub(B.E(s), S)), LF = B.len(B.sub(B.W(s), B.E(s))), E = B.add(S, B.unit(B.add(B.add(B.mul(d, -Math.cos(a * deg)), l, sg * Math.sin(a * deg)), ff, -back)), LU); B.arm(s, E, B.add(E, ff, LF)); B.untwist(s, a > 30 ? 110 : 60); B.straight(s) }
  if (handle === 2) for (const s of ['L', 'R']) { const g = B.grip(s), h = B.unit(B.handle(s)); window.PROPS.push([1, .032, .032, 0, ...B.add(g, h, -.075), ...B.add(g, h, .075)]) } else if (handle) { const g = s => B.add(B.grip(s), l, (s === 'R' ? 1 : -1) * .07); window.PROPS.push([1, .03, .03, 0, ...g('L'), ...g('R')]) } const S = B.S('R'); mark('angle', [S, B.add(S, d, -.27), B.E('R')], '') };
/* a T-bar held with the elbows close or wide: the handle, and the bar that leads back between the legs */
const tpath = a => B => { row(a, 1)(B); for (const s of ['L', 'R']) { B.untwist(s, a > 30 ? 110 : 60); B.straight(s) } const l = B.axes().l, g = B.mul(B.add(B.grip('L'), B.grip('R')), .5), e = s => B.add(B.grip(s), l, (s === 'R' ? 1 : -1) * .07), f = B.unit(B.flat(B.axes().f, B.UP)), P = B.add(B.add(g, f, -1.2), B.UP, .06 - g[1]), d = B.unit(B.sub(g, P)); window.PROPS.push([0, .03, .03, 0, ...e('L'), ...e('R')], [0, .035, .035, 0, ...P, ...B.add(g, d, .3)], [0, .2, .2, 0, ...B.add(g, d, .17), ...B.add(g, d, .21)]) };
/* a lunge at the bottom: the front foot this many leg lengths ahead of the back one, the back knee just above the floor */
const stride = k => B => { const f = B.unit(B.flat(B.axes().f, B.UP)), front = B.dot(B.sub(B.A('L'), B.A('R')), f) > 0 ? 'L' : 'R', back = front === 'L' ? 'R' : 'L', A = B.A(front), T = B.A(back), L = .87 * k, to = B.add(T, f, B.dot(B.sub(A, T), f) - L), place = H => { B.leg(front, A, f); B.leg(back, B.add(to, B.UP, .03), B.add(f, B.UP, -1), H) };
  const h = B.mid(B.H); B.shift(B.mul(f, B.dot(B.sub(A, h), f) - L * .5)); for (let i = 0; i < 40; i++) { place(); const e = B.K(back)[1] - .1; if (Math.abs(e) < .004) break; B.shift(B.mul(B.UP, -e * .5)) } place(B.spin(B.cross(B.UP, f), 22)); const a = [...A], b = [...to]; a[1] = b[1] = .01; mark('span', [b, a], k === .5 ? '½' : '' + k) };
window.POSES = {
  barcurl_elbow: { ex: 'barbell-curl', f: [.8, 'W'], from: [1, .08, .35], low: .7, small: 1, S: { side: swing(0), fwd: swing(40) } },
  barcurl_bottom: { ex: 'barbell-curl', f: ['low', 'W'], F: { full: ['low', 'W'], half: [.22, 'W'] }, from: [1, .08, .35], low: .7, small: 1, S: { full: hang, half: armline } },
  widecurl_elbow: { ex: 'wide-grip-barbell-curl', f: [.8, 'W'], from: [1, .08, .35], low: .7, small: 1, S: { side: swing(0), fwd: swing(40) } },
  widecurl_bottom: { ex: 'wide-grip-barbell-curl', f: ['low', 'W'], F: { full: ['low', 'W'], half: [.22, 'W'] }, from: [1, .08, .35], low: .7, small: 1, S: { full: hang, half: armline } },
  ezcurl_bottom: { ex: 'ezcurl', f: ['low', 'W'], F: { full: ['low', 'W'], half: [.22, 'W'] }, from: [1, .08, .35], low: .7, small: 1, S: { full: hang, half: armline } },
  standpress_elbow: { ex: 'standpress', f: ['low', 'W'], from: [0, 1, -.02], low: .9, pad: 1.22, S: { fwd: under(30), side: under(0) } },
  military_elbow: { ex: 'military', f: ['low', 'W'], from: [.55, .25, 1], low: .8, small: 1, S: { fwd: B => { for (const s of ['L', 'R']) mark('line', [B.E(s), B.W(s)]) } } },
  mpress_elbow: { ex: 'mpress', f: ['low', 'W'], from: [0, 1, .25], low: .7, pad: 1.2, S: { fwd: B => mark('line', [B.S('R'), B.E('R')]) } },
  tbar_path: { ex: 'tbar', f: ['high', 'W'], from: [0, .75, -.7], low: .7, bare: 1, S: { close: tpath(15), half: tpath(45), wide: tpath(80) } },
  row_path: { ex: 'row', f: ['high', 'W'], from: [0, .28, -1], low: .8, bare: 1, S: { close: level(12, .75, 1), half: level(45, .6, 1), wide: level(80, .5, 1) } },
  incline_elbow: { ex: 'incline', f: ['low', 'W'], from: [0, .8, .6], low: .85, S: { in: tuck(45, 1), mid: tuck(70, 1), out: tuck(88, 1) } },
  dbinc_elbow: { ex: 'dumbbell-incline-bench-press', f: ['low', 'W'], from: [0, .8, .6], low: .85, S: { in: tuck(45), mid: tuck(70), out: tuck(88) } },
  dbinc_slant: { ex: 'dumbbell-incline-bench-press', f: ['low', 'W'], from: [0, .9, .45], low: .85, S: { a: tuck(60, 0, 40), line: tuck(75, 0, 0) } },
  dbinc_angle: { ex: 'dbbench', f: ['high', 'W'], from: [1, .12, .22], bare: 1, S: { a0: recline(0), a30: recline(30), a45: recline(45), a60: recline(60) } },
  chestpress_elbow: { ex: 'chestpress', f: ['low', 'W'], from: [0, .55, 1], low: .85, bare: 1, S: { in: level(45, .25, 2), mid: level(70, .25, 2), out: level(88, .25, 2) } },
  mdip_elbow: { ex: 'mdip', f: [.1, 'S'], from: [0, .15, 1], low: .6, S: { in: winged(0), out: winged(30) } },
  lunge_step: { ex: 'lunge', f: ['low', 'H'], from: [1, .06, .1], S: { short: stride(.5), leg: stride(1), long: stride(1.3) } },
  dbcalf_knee: { ex: 'dbcalf', f: ['high', 'H'], from: [1, .06, .15], S: { straight: B => mark('line', [B.H('R'), B.A('R')]) } },
  dbbench_slant: { ex: 'dbbench', f: ['low', 'W'], from: [0, 1, .12], low: .8, S: { a: slant(40), line: slant(0) } },
  bench_touch: { ex: 'bench', f: ['low', 'W'], from: [1, .14, .25], low: .7, small: 1, S: { low: touch(0), high: touch(.15) } },
  pullup_hang: { ex: 'pullup', f: ['low', 'S'], F: { full: ['low', 'S'], half: [.3, 'S'] }, from: [1, .08, .5], low: .6, S: { full: armline, half: armline } },
  apull_hang: { ex: 'apull', f: ['low', 'S'], F: { full: ['low', 'S'], half: [.3, 'S'] }, from: [1, .08, .5], low: .6, S: { full: armline, half: armline } },
  hammer_bottom: { ex: 'hammer', f: ['low', 'W'], F: { full: ['low', 'W'], half: [.22, 'W'] }, from: [1, .08, .35], low: .7, S: { full: armline, half: armline } },
  curl_bottom: { ex: 'curl', f: ['low', 'W'], F: { full: ['low', 'W'], half: [.22, 'W'] }, from: [1, .08, .35], low: .7, S: { full: armline, half: armline } },
  cdip_elbow: { ex: 'cdip', f: [.2, 'S'], from: [0, .1, -1], low: .5, S: { in: winged(-9), out: winged(30) } },
  ezup_width: { ex: 'ezup', f: ['low', 'W'], from: [0, .04, 1], low: .5, S: { narrow: hands(.5), shoulder: hands(1), wide: hands(2) } },
  ohext_elbow: { ex: 'ohext', f: ['low', 'W'], from: [0, .12, 1], low: .8, S: { in: flare(0), out: flare(45) } },
  ohstand_elbow: { ex: 'ohstand', f: ['low', 'W'], from: [0, .12, 1], low: .8, S: { in: flare(0), out: flare(45) } },
  deadbug_level: { ex: 'deadbug', f: 42, from: [1, .16, .2], S: { arm: reachLeg(0), bent: reachLeg(1), full: () => {} } },
  revcrunch_knees: { ex: 'revcrunch', f: ['high', 'KH'], from: [1, .16, .2], S: { bent: () => {}, straight: B => { for (const s of ['L', 'R']) { const K = B.K(s), v = B.sub(B.A(s), K), t = B.unit(B.sub(K, B.H(s))), ax = B.cross(v, t); B.go(['shin' + s, 'foot' + s], B.spin(ax, Math.atan2(B.len(ax), B.dot(v, t)) / deg - 8), K) } } } },
  cossack_depth: { ex: 'cossack', f: ['low', 'H'], F: { half: [.45, 'H'], deep: ['low', 'H'] }, from: [.15, .08, 1], S: { half: () => {}, deep: () => {} } },
  mcalf_knee: { ex: 'mcalf', f: ['high', 'KH'], from: [1, .08, .2], S: { bent: B => { const K = B.K('R'), m = q => B.add(K, B.unit(B.sub(q, K)), .24); mark('angle', [K, m(B.H('R')), m(B.A('R'))]) } } },
  barcalf_knee: { ex: 'barcalf', f: ['high', 'H'], from: [1, .06, .15], S: { straight: B => mark('line', [B.H('R'), B.A('R')]) } },
  inner_set: { ex: 'inner', f: 0, from: [.1, .3, 1], S: { ok: B => mark('span', [B.K('L'), B.K('R')], '') } },
  outer_set: { ex: 'outer', f: 40, from: [1, .1, .35], S: { ok: B => mark('line', [B.H('R'), B.S('R')]) } },
  mcrunch_set: { ex: 'mcrunch', f: 0, from: [1, .04, .02], S: { ok: B => { mark('ring', [[.12, .665, -.315]]) } } },
  backext_set: { ex: 'backext', f: 0, from: [1, .06, .1], S: { ok: B => { mark('ring', [B.H('R')]); mark('line', [B.H('R'), B.S('R')]) } } },
  squat_path: { ex: 'squat', f: ['low', 'H'], from: [1, .03, .06], small: 1, form: { swing: { lean: 1 } }, S: { line: track('good', 'good'), swing: track('lean', 'bad') } },
  deadlift_path: { ex: 'deadlift', f: ['high', 'W'], from: [1, .03, .06], form: { swing: { over: 1 } }, S: { line: track('good', 'good'), swing: track('over', 'bad') } },
  sumodl_path: { ex: 'sumodl', f: ['high', 'W'], from: [1, .03, .06], form: { swing: { over: 1 } }, S: { line: track('good', 'good'), swing: track('over', 'bad') } },
  deadlift_hips: { ex: 'deadlift', f: ['low', 'W'], from: [1, .06, .12], S: { mid: hold(20, .06), low: hold(52, -.08), high: hold(0, .16) } },
  sumodl_hips: { ex: 'sumodl', f: ['low', 'W'], from: [1, .06, .3], S: { mid: hold(38, .04), low: hold(66, -.08), high: hold(12, .13) } },
  rdl_knees: { ex: 'rdl', f: ['low', 'W'], from: [1, .06, .12], small: 1, S: { soft: hold(17, .05, .04, 'knee'), straight: hold(2, .1, .04, 'knee'), bent: hold(48, 0, .04, 'knee') } },
  rdl_low: { ex: 'rdl', f: ['low', 'W'], from: [1, .06, .12], small: 1, S: { knee: hold(15, .05, .06, 'bar'), floor: hold(-6, .1, .24, 'bar') } },
  dbrdl_knees: { ex: 'dbrdl', f: ['low', 'W'], from: [1, .06, .12], S: { soft: hold(17, .05, 0, 'knee'), straight: hold(2, .1, 0, 'knee'), bent: hold(48, 0, 0, 'knee') } },
  dbrow_torso: { ex: 'dbrow', f: ['low', 'W'], from: [1, .1, .3], S: { flat: bow(15), mid: bow(45), up: bow(65) } },
  kbrow_torso: { ex: 'kbrow', f: ['low', 'W'], from: [1, .1, .3], S: { flat: bow(15), mid: bow(45), up: bow(65) } },
  bbrow_torso: { ex: 'bbrow', f: ['low', 'W'], from: [1, .1, .3], small: 1, S: { flat: bow(15, { hands: .27 }), mid: bow(45, { hands: .27 }), up: bow(65, { hands: .27 }) } },
  tbar_torso: { ex: 'tbar', f: ['low', 'W'], from: [1, .1, .3], bare: 1, S: Object.fromEntries([['flat', 15], ['mid', 45], ['up', 65]].map(([k, a]) => [k, B => { bow(a, { hands: .1 })(B); const g = B.mul(B.add(B.grip('L'), B.grip('R')), .5), P = [0, .05, g[2] - Math.sign(B.axes().f[2] || 1) * 1.35], d = B.unit(B.sub(g, P)), at = k => B.add(g, d, k); window.PROPS.push([0, .03, .03, 0, ...P, ...at(.3)], [0, .2, .2, 0, ...at(.17), ...at(.21)], [0, .03, .03, 0, ...B.add(g, B.axes().l, -.16), ...B.add(g, B.axes().l, .16)]) }])) },
  squat_depth: { ex: 'squat', f: ['low', 'H'], from: [1, .1, .3], small: 1, S: { half: sit(38), par: sit(0), deep: sit(-22) } },
  bench_angle: { ex: 'bench', f: ['high', 'W'], from: [1, .12, .22], small: 1, bare: 1, S: { a0: recline(0), a30: recline(30), a45: recline(45), a60: recline(60) } },
  rear_torso: { ex: 'rear', f: ['low', 'W'], from: [1, .1, .3], S: { level: lean(80), half: lean(45) } },
  kick_arm: { ex: 'kick', f: ['low', 'W'], from: [1, .08, .2], S: { level: upper(0), drop: upper(45) } },
  ezskull_arm: { ex: 'ezskull', f: ['low', 'W'], from: [1, .1, .2], pad: 1.25, S: { up: swing(12, 'up'), back: swing(-18, 'up') } },
  curl_elbow: { ex: 'curl', f: [.8, 'W'], from: [1, .08, .35], low: .7, S: { side: swing(0), fwd: swing(40) } },
  hammer_elbow: { ex: 'hammer', f: [.8, 'W'], from: [1, .08, .35], low: .7, S: { side: swing(0), fwd: swing(40) } },
  ezcurl_elbow: { ex: 'ezcurl', f: [.8, 'W'], from: [1, .08, .35], low: .7, S: { side: swing(0), fwd: swing(40) } },
  ezrev_elbow: { ex: 'ezrev', f: [.8, 'W'], from: [1, .08, .35], low: .7, S: { side: swing(0), fwd: swing(40) } },
  split_torso: { ex: 'split', f: ['low', 'H'], from: [1, .08, .18], S: { up: lean(0), fwd: lean(30) } },
  thruster_depth: { ex: 'thruster', f: ['low', 'H'], from: [1, .1, .3], S: { half: sit(38), par: sit(0), deep: sit(-22) } },
  front_high: { ex: 'front', f: ['high', 'W'], from: [1, .06, .1], low: .7, S: { level: lift(0, 'front'), above: lift(35, 'front') } },
  lateral_high: { ex: 'lateral', f: ['high', 'W'], from: [0, .05, 1], low: .7, S: { level: lift(0, 'side'), above: lift(35, 'side') } },
  lateral_plane: { ex: 'lateral', f: ['high', 'W'], from: [0, 1, -.02], low: .9, pad: 1.22, S: { fwd: lift(0, 'side', 30), side: lift(0, 'side') } },
  dbpress_elbow: { ex: 'dbpress', f: ['low', 'W'], from: [0, 1, -.02], low: .9, bare: 1, pad: 1.22, S: { fwd: under(30), side: under(0) } },
  bbrow_path: { ex: 'bbrow', f: ['high', 'W'], from: [0, .75, -.7], low: .7, S: { close: row(15, 1), half: row(45, 1), wide: row(80, 1) } },
  pushup_width: { ex: 'pushup', f: ['high', 'S'], from: [.0, .42, 1], S: { narrow: planted(wide(.5)), shoulder: planted(wide(1)), wide: planted(wide(1.5)) } },
  pushup_elbow: { ex: 'pushup', f: ['low', 'S'], from: [.0, 1, .12], low: .85, S: { in: elbow(35), mid: elbow(55), out: elbow(75) } },
  pushup_level: { ex: 'pushup', f: ['high', 'S'], from: [1, .16, .22], S: {
    knees: planted(B => { const W = { L: B.W('L'), R: B.W('R') }; kneel(B); for (const s of ['L', 'R']) { B.reach(s, W[s], B.mul(B.axes().d, -1)); B.settle(s) } }),
    hands: planted(B => { const W = { L: B.W('L'), R: B.W('R') }, S = B.mid(B.S); tilt(B, toes(B), S[1] + .3); const dz = B.mid(B.S)[2] - S[2]; for (const s of ['L', 'R']) { B.reach(s, B.add(W[s], [0, .3, dz]), B.mul(B.axes().d, -1)); B.settle(s) } box(0, .15 - .012, B.mid(B.W)[2] + .06, .95, .29, .34) }),
    floor: () => {},
    feet: planted(B => { const { l, d } = B.axes(), S = B.mid(B.S), A = B.mid(B.A), r = B.len(B.sub(A, S)), a = (Math.asin((S[1] - A[1]) / r) - Math.asin((S[1] - A[1] - .3) / r)) / deg, W = { L: B.W('L'), R: B.W('R') }, sg = B.app(B.spin(l, 1), B.sub(A, S))[1] > A[1] - S[1] ? 1 : -1; B.whole(B.spin(l, sg * a), S); for (const s of ['L', 'R']) { B.reach(s, W[s], B.mul(d, -1)); B.settle(s) } const t = B.mid(B.A); box(0, .15 - .03, t[2] - .06, .7, .3, .34) }) } },
  plank_lever: { ex: 'plank', f: 0, from: [1, .14, .3], S: { knees: planted(B => { const E = { L: B.E('L'), R: B.E('R') }, W = { L: B.W('L'), R: B.W('R') }; kneel(B); for (const s of ['L', 'R']) B.arm(s, E[s], W[s]) }), under: () => {}, long: planted(far(.17)) } },
  sideplank_legs: { ex: 'sideplank', f: 0, from: [.18, .2, 1], S: { knees: B => { const s = B.S('L')[1] < B.S('R')[1] ? 'L' : 'R', R = B.hand(s); sideknees(B); B.level(s, R); const K = B.K(s), v = B.sub(B.A(s), K), need = Math.asin((.055 - K[1]) / B.len(v)) / deg - Math.asin(v[1] / B.len(v)) / deg, ax = B.cross(v, B.UP); if (need > 0) for (const q of ['L', 'R']) B.go(['shin' + q, 'foot' + q], B.spin(ax, need), B.K(q)) }, feet: () => {}, lift: B => { const s = B.H('L')[1] > B.H('R')[1] ? 'L' : 'R', H = B.H(s), a = B.sub(B.A(s), H), n = B.unit(B.cross(a, B.UP)); B.go(B.LEG(s), B.spin(n, 24), H) } } },
  bridge_feet: { ex: 'bridge', f: ['high', 'H'], from: [1, .16, .2], S: { far: heels(90), near: heels(135), single: B => { heels(90)(B); const s = 'R', H = B.H(s), K = B.K(s), d = B.sub(K, H), A = B.add(H, B.unit(d), .87); const v0 = B.sub(B.A(s), B.K(s)); B.leg(s, A); const v1 = B.sub(B.A(s), B.K(s)), ax = B.cross(v0, v1); B.go(['foot' + s], B.spin(ax, Math.atan2(B.len(ax), B.dot(v0, v1)) / deg), B.A(s)); { const l = B.axes().l, p0 = B.point(s), keep = B.skin.now.slice(); B.go(['foot' + s], B.spin(l, 2), B.A(s)); const sg = B.point(s) < p0 ? 1 : -1; B.skin.now.set(keep); B.go(['foot' + s], B.spin(l, sg * Math.max(0, p0 - 8)), B.A(s)) } window.MARKS = [] } } },
  hipthrust_feet: { ex: 'hipthrust', f: ['high', 'H'], from: [1, .16, .2], small: 1, S: { under: heels(90, 1), away: heels(90, 1, .22) } },
  lunge_torso: { ex: 'lunge', f: ['low', 'H'], from: [1, .08, .18], S: { up: lean(0), fwd: lean(30) } },
  revlunge_torso: { ex: 'revlunge', f: ['low', 'H'], from: [1, .08, .18], S: { up: lean(0), fwd: lean(30) } },
  cdip_torso: { ex: 'cdip', f: [.5, 'S'], from: [1, .1, .25], S: { up: dip(5), fwd: dip(30) } },
  pullup_width: { ex: 'pullup', f: [.1, 'S'], from: [0, .12, -1], low: .5, S: { w1: bar(1), w15: bar(1.5), w2: bar(2) } },
  apull_width: { ex: 'apull', f: [.1, 'S'], from: [0, .12, -1], low: .5, S: { w1: bar(1), w15: bar(1.5), w2: bar(2) } },
  pulldown_width: { ex: 'pulldown', f: [.9, 'W'], from: [0, .12, -1], low: .8, S: { w1: bar(1, 1), w15: bar(1.5, 1), w2: bar(2, 1) } },
  dbrow_path: { ex: 'dbrow', f: ['high', 'W'], from: [0, .75, -.7], low: .7, S: { close: row(15), half: row(45), wide: row(80) } },
  kbrow_path: { ex: 'kbrow', f: ['high', 'W'], from: [0, .75, -.7], low: .7, S: { close: row(15), half: row(45), wide: row(80) } },
  dbbench_elbow: { ex: 'dbbench', f: ['low', 'W'], from: [0, 1, .12], low: .8, S: { in: elbow(45, -1), mid: elbow(70, -1), out: elbow(90, -1) } },
  goblet_depth: { ex: 'goblet', f: ['low', 'H'], from: [1, .1, .3], S: { half: sit(38), par: sit(0), deep: sit(-22) } },
  sumosq_depth: { ex: 'sumosq', f: ['low', 'H'], from: [.6, .12, 1], S: { half: sit(38, 1), par: sit(4, 1), deep: sit(-14, 1) } },
  frontsq_depth: { ex: 'frontsq', f: ['low', 'H'], from: [1, .1, .3], small: 1, S: { half: sit(38), par: sit(0), deep: sit(-22) } },
  crunch_arms: { ex: 'crunch', f: ['high', 'S'], from: [1, .16, .25], S: { front: arms(-1), ears: () => {}, over: arms(1) } },
  situp_arms: { ex: 'situp', f: [.45, 'S'], from: [1, .16, .25], S: { front: arms(-1), ears: () => {}, over: arms(1) } },
  legraise_knees: { ex: 'legraise', f: [.55, 'KH'], from: [1, .16, .2], S: { straight: () => {}, bent: B => { for (const s of ['L', 'R']) B.go(['shin' + s, 'foot' + s], B.spin(B.axes().l, 75), B.K(s)) } } },
  russian_feet: { ex: 'russian', f: 0, from: [1, .16, .3], S: { down: feetAt(.10), up: feetAt(.27) } },
};
