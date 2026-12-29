/* Bends the posed figure of an exercise clip into another position. Used by tools/poses.py only, never by the app.
   Every edit is a rigid move of some joints, made after the clip is posed and before the skin follows. */
window.BEND = (() => {
  const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), sub = (a, b) => add(a, b, -1), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v)),
    flat = (a, n) => sub(a, mul(n, dot(a, n)));                                  // the part of a at right angles to n
  const app = (R, p) => [0, 1, 2].map(r => R[3 * r] * p[0] + R[3 * r + 1] * p[1] + R[3 * r + 2] * p[2]), mm = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[3 * r] * B[c] + A[3 * r + 1] * B[3 + c] + A[3 * r + 2] * B[6 + c])), tr = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const spin = (n, deg) => { const [x, y, z] = unit(n), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k] };
  const basis = (d, n) => { const u = unit(d), v = unit(flat(n, u)), w = cross(u, v); return [u[0], v[0], w[0], u[1], v[1], w[1], u[2], v[2], w[2]] };
  // turning points in the rest pose, metres. Found from the clips: the point two joints share in every frame
  const AT = { S: [.193, 1.423, -.053], E: [.295, 1.167, -.058], H: [.092, .955, -.015], K: [.126, .53, -.045], A: [.145, .085, -.066] }, WAIST = [0, 1.1, -.02], NECK = [0, 1.54, -.04];
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], UP = [0, 1, 0];
  function make(skin) {
    const J = skin.joints.map(j => j.name), now = skin.now, all = J.slice(), open = !skin.clip.header.rig.includes('grip') && !skin.clip.header.rig.includes('overhead');
    const at = n => 12 * J.indexOf(n), side = (p, s) => s === 'L' ? [-p[0], p[1], p[2]] : p, rot = n => { const k = at(n); return [now[k], now[k + 1], now[k + 2], now[k + 4], now[k + 5], now[k + 6], now[k + 8], now[k + 9], now[k + 10]] };
    const pt = (n, p) => { const k = at(n); return [0, 1, 2].map(r => now[k + 4 * r] * p[0] + now[k + 4 * r + 1] * p[1] + now[k + 4 * r + 2] * p[2] + now[k + 4 * r + 3]) };
    // x -> R (x - from) + to
    const go = (names, R, from, to = from) => { for (const n of names) { const k = at(n), M = mm(R, rot(n)), t = add(app(R, sub([now[k + 3], now[k + 7], now[k + 11]], from)), to); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) now[k + 4 * r + c] = M[3 * r + c]; now[k + 4 * r + 3] = t[r] } } };
    const ARM = s => ['upper', 'fore0', 'fore1', 'fore2', 'grip'].map(n => n + s), LEG = s => ['thigh', 'shin', 'foot'].map(n => n + s), TOP = ['chest', 'head', ...ARM('L'), ...ARM('R')];
    const B = {
      UP, add, sub, mul, dot, cross, unit, mix, flat, len, spin, app, all, TOP, ARM, LEG, go, pt, NECK, AT,
      S: s => pt('upper' + s, side(AT.S, s)), E: s => pt('upper' + s, side(AT.E, s)), W: s => pt('grip' + s, [0, -.09, open ? 0 : -.015]), H: s => pt('pelvis', side(AT.H, s)), K: s => pt('thigh' + s, side(AT.K, s)), A: s => pt('shin' + s, side(AT.A, s)), waist: () => pt('pelvis', WAIST),
      both: f => ['L', 'R'].map(f), mid: f => mul(add(f('L'), f('R')), .5),
      /** towards the head, to the figure's right, and out of the chest */
      axes() { const d = unit(sub(B.mid(B.S), B.waist())), l = unit(flat(sub(B.S('R'), B.S('L')), d)); return { d, l, f: unit(app(rot('chest'), [0, 0, 1])) } },
      whole(R, from, to) { go(all, R, from, to); const b = skin.bar, p = add(app(R, sub([b.x, b.y, b.z], from)), to || from); b.set(...p) },
      shift(v) { B.whole(I, [0, 0, 0], v) },
      /** the arm with its elbow and wrist here. The hand keeps its direction unless it is turned by H */
      arm(s, E1, W1, H = I) {
        const S = B.S(s), E0 = B.E(s), W0 = B.W(s), a0 = sub(E0, S), b0 = sub(W0, E0), LU = len(a0), LF = len(b0); let a1 = sub(E1, S); a1 = mul(unit(a1), LU); E1 = add(S, a1); let b1 = mul(unit(sub(W1, E1)), LF); W1 = add(E1, b1);
        const bent = (a, b) => len(cross(unit(a), unit(b))), n0 = bent(a0, b0) > .2 ? cross(a0, b0) : app(rot('upper' + s), cross(sub(AT.E, AT.S), sub([.386, .946, -.007], AT.E)).map((v, i) => s === 'L' && i ? -v : v));
        // nearly straight: carry the hinge along with the shortest turn
        const ax = cross(unit(a0), unit(a1)), T = len(ax) < 1e-5 ? I : spin(ax, Math.atan2(len(ax), dot(unit(a0), unit(a1))) * 180 / Math.PI), n1 = bent(a1, b1) > .2 ? cross(a1, b1) : app(T, n0);
        const RU = mm(basis(a1, n1), tr(basis(a0, n0))), RF = mm(basis(b1, n1), tr(basis(b0, n0)));
        go(['upper' + s], RU, S); go(['fore0' + s, 'fore1' + s, 'fore2' + s], RF, E0, E1); go(['grip' + s], H, W0, W1);
        // the hand's turn about the forearm is shared out along it, as in a real forearm
        const u = unit(b1), v = unit(flat(Math.abs(u[1]) < .9 ? UP : [1, 0, 0], u)), Q = mm(H, tr(RF)), w = unit(flat(app(Q, v), u)), tw = Math.atan2(dot(cross(v, w), u), dot(v, w)) * 180 / Math.PI;
        go(['fore1' + s], spin(u, tw * .5), E1); go(['fore2' + s], spin(u, tw), E1); B.miss = Math.max(B.miss || 0, len(sub(B.W(s), W1)))
      },
      /** the same with the elbow found: the wrist here, the elbow towards `pole` */
      reach(s, W1, pole, H) {
        const S = B.S(s), LU = len(sub(B.E(s), S)), LF = len(sub(B.W(s), B.E(s))), v = sub(W1, S), D = Math.min(len(v), (LU + LF) * .998), u = unit(v), x = (LU * LU - LF * LF + D * D) / (2 * D), h = Math.sqrt(Math.max(0, LU * LU - x * x));
        B.arm(s, add(add(S, u, x), unit(flat(pole, u)), h), add(S, u, D), H)
      },
      /** the leg with its ankle here; the knee keeps its direction unless `pole` gives another */
      leg(s, A1, pole, H = I) {
        const P = B.H(s), K0 = B.K(s), A0 = B.A(s), a0 = sub(K0, P), b0 = sub(A0, K0), LT = len(a0), LS = len(b0), v = sub(A1, P), D = Math.min(len(v), (LT + LS) * .9995), u = unit(v), x = (LT * LT - LS * LS + D * D) / (2 * D), h = Math.sqrt(Math.max(0, LT * LT - x * x)), old = unit(sub(A0, P));
        const p0 = flat(a0, old), pl = pole || (len(p0) > .02 ? p0 : app(rot('thigh' + s), [0, 0, 1])), K1 = add(add(P, u, x), unit(flat(pl, u)), h), E = add(P, u, D), n0 = app(rot('thigh' + s), [1, 0, 0]), a1 = sub(K1, P), b1 = sub(E, K1), n = cross(a1, b1);
        const n1 = len(n) > .01 ? mul(n, Math.sign(dot(n, cross(a1, cross(app(spin([0, 1, 0], 0), n0), a1))) || 1)) : n0;
        go(['thigh' + s], mm(basis(a1, n1), tr(basis(a0, n0))), P); go(['shin' + s], mm(basis(b1, n1), tr(basis(b0, n0))), K0, K1); go(['foot' + s], H, A0, E)
      },
      bar(v) { skin.bar.set(...v) }, barAt: () => [skin.bar.x, skin.bar.y, skin.bar.z],
    };
    return B
  }
  return { make }
})();
