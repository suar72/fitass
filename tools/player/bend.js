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
    const J = skin.joints.map(j => j.name), now = skin.now, all = J.slice(), open = !skin.clip.header.rig.includes('grip') && !skin.clip.header.rig.includes('overhead'), heel = skin.clip.header.rig.includes('palm-flat');   // heel: a hand that carries weight bends right behind its heel (tools/wrist.py)
    const at = n => 12 * J.indexOf(n), side = (p, s) => s === 'L' ? [-p[0], p[1], p[2]] : p, rot = n => { const k = at(n); return [now[k], now[k + 1], now[k + 2], now[k + 4], now[k + 5], now[k + 6], now[k + 8], now[k + 9], now[k + 10]] };
    const pt = (n, p) => { const k = at(n); return [0, 1, 2].map(r => now[k + 4 * r] * p[0] + now[k + 4 * r + 1] * p[1] + now[k + 4 * r + 2] * p[2] + now[k + 4 * r + 3]) };
    // x -> R (x - from) + to
    const go = (names, R, from, to = from) => { for (const n of names) { const k = at(n), M = mm(R, rot(n)), t = add(app(R, sub([now[k + 3], now[k + 7], now[k + 11]], from)), to); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) now[k + 4 * r + c] = M[3 * r + c]; now[k + 4 * r + 3] = t[r] } } };
    const ARM = s => ['upper', 'fore0', 'fore1', 'fore2', 'grip'].map(n => n + s), LEG = s => ['thigh', 'shin', 'foot'].map(n => n + s), TOP = ['chest', 'head', ...ARM('L'), ...ARM('R')];
    const B = {
      skin, UP, add, sub, mul, dot, cross, unit, mix, flat, len, spin, app, all, TOP, ARM, LEG, go, pt, NECK, AT,
      S: s => pt('upper' + s, side(AT.S, s)), E: s => pt('upper' + s, side(AT.E, s)), W: s => pt('grip' + s, heel ? [0, -.055, -.010] : [0, -.09, open ? 0 : -.015]), H: s => pt('pelvis', side(AT.H, s)), K: s => pt('thigh' + s, side(AT.K, s)), A: s => pt('shin' + s, side(AT.A, s)), waist: () => pt('pelvis', WAIST),
      /** where the toes point, and how far the foot is stretched: 0 is at right angles to the shin, 50 is on tiptoe, below 0 the toes come up */
      toe: s => { const R = rot('foot' + s); return [R[2], R[5], R[8]] }, point: s => Math.round(Math.asin(Math.max(-1, Math.min(1, dot(B.toe(s), unit(sub(B.A(s), B.K(s))))))) * 180 / Math.PI),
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
      /** how the wrist is bent, in degrees: to the side, and forwards or back. 0 is in line with the forearm */
      wrist(s) { const R = rot('grip' + s), b = unit(sub(B.W(s), B.E(s))), c = k => dot(b, [R[k], R[3 + k], R[6 + k]]); return [Math.asin(c(0)), Math.atan2(c(2), c(1))].map(v => Math.round(v * 180 / Math.PI)) },
      /** how far the forearm is twisted between elbow and wrist, in degrees. The clips stay between about -10 and 140 */
      twist(s) { const A = rot('fore0' + s), M = mm(tr(A), rot('fore2' + s)), g = s === 'L' ? -1 : 1, ax = unit([g * .091, -.221, .051]), w = Math.sqrt(Math.max(1e-9, 1 + M[0] + M[4] + M[8])) / 2, v = [M[7] - M[5], M[2] - M[6], M[3] - M[1]].map(x => x / (4 * w)), a = 2 * Math.atan2(dot(v, ax), w) * 180 / Math.PI; return Math.round(g * (a > 180 ? a - 360 : a < -180 ? a + 360 : a)) },
      /** the elbow placed where the forearm twists as little as in the clip (`want`) and the wrist is at ease */
      settle(s, want = B.first[s]) { const keep = now.slice(); let m = 1e9, k = 0; for (let a = -110; a <= 110; a += 5) { B.swivel(s, a); const v = B.strain(s) ** 2 * 2 + Math.max(0, Math.abs(B.twist(s) - want) - 8) ** 2 + .02 * a * a; if (v < m) { m = v; k = a } now.set(keep) } if (k) B.swivel(s, k) },
      /** a flat hand turned on the floor until the forearm twists no more than this */
      turnHand(s, most) { for (let i = 0; i < 4; i++) { const t = B.twist(s), u = unit(sub(B.W(s), B.E(s))), v = ((t % 360) + 360) % 360; if (v <= most) return; const W = B.W(s), E = B.E(s), T = spin(u, (s === 'L' ? -1 : 1) * (v - most) * -1); B.arm(s, E, W, T) } },
      /** the direction of a hand, and the hand turned back to it: a palm on the floor stays flat when the body tilts */
      hand: s => rot('grip' + s), level(s, R) { B.arm(s, B.E(s), B.W(s), mm(R, tr(rot('grip' + s)))) },
      /** a free hand turned until the forearm has this twist */
      untwist(s, to) { for (let i = 0; i < 4; i++) { const E = B.E(s), W = B.W(s), d = ((to - B.twist(s) + 540) % 360) - 180; if (Math.abs(d) < 2) return; B.arm(s, E, W, spin(sub(W, E), (s === 'L' ? -1 : 1) * d)) } },
      /** the forearm twist shared out again: how much of it each third of the forearm has, from elbow to wrist */
      share(s, a0, a1, a2 = 1) { const t = B.twist(s) * (s === 'L' ? -1 : 1), E = B.E(s), u = unit(sub(B.W(s), E)), A = rot('fore0' + s), t1 = B.part('fore1' + s, s); go(['fore0' + s], spin(u, t * a0), E); go(['fore1' + s], spin(u, t * a1 - t1), E); go(['fore2' + s], spin(u, t * a2 - t), E) },
      part(n, s) { const A = rot('fore0' + s), M = mm(tr(A), rot(n)), g = s === 'L' ? -1 : 1, ax = unit([g * .091, -.221, .051]), w = Math.sqrt(Math.max(1e-9, 1 + M[0] + M[4] + M[8])) / 2, v = [M[7] - M[5], M[2] - M[6], M[3] - M[1]].map(x => x / (4 * w)), a = 2 * Math.atan2(dot(v, ax), w) * 180 / Math.PI; return a > 180 ? a - 360 : a < -180 ? a + 360 : a },
      /** the elbow turned by `deg` about the line from shoulder to wrist; the hand stays where it is */
      swivel(s, a) { const S = B.S(s), W = B.W(s); B.arm(s, add(S, app(spin(sub(W, S), a), sub(B.E(s), S))), W) },
      /** the hand turned to the side about the middle of its grip, with the arm following */
      tilt(s, a) { const k = at('grip' + s), R = rot('grip' + s), n = [R[2], R[5], R[8]], g = [now[k + 3], now[k + 7], now[k + 11]], T = spin(n, a), S = B.S(s), E = B.E(s), W = add(app(T, sub(B.W(s), g)), g); const pole = sub(E, S); B.reach(s, W, pole, T) },
      /** how far a wrist is past what is comfortable: 27 degrees to the little finger, 17 to the thumb, 35 back, 25 forwards */
      strain(s) { const R = rot('grip' + s), b = unit(sub(B.W(s), B.E(s))), c = k => dot(b, [R[k], R[3 + k], R[6 + k]]); return B.over(c(0), c(1), c(2), s) },
      over(x, y, z, s) { const d = Math.asin(Math.max(-1, Math.min(1, x))) * 180 / Math.PI * (s === 'L' ? -1 : 1), f = Math.atan2(z, y) * 180 / Math.PI, o = (v, lo, hi) => Math.max(0, lo - v, v - hi); return Math.hypot(o(d, -27, 17), o(f, -35, 25)) },
      side(s) { const R = rot('grip' + s), b = unit(sub(B.W(s), B.E(s))); return Math.asin(Math.max(-1, Math.min(1, dot(b, [R[0], R[3], R[6]])))) * 180 / Math.PI * (s === 'L' ? -1 : 1) },
      /** strain if the elbow were turned by a */
      try(s, a) { const S = B.S(s), W = B.W(s), E = add(S, app(spin(sub(W, S), a), sub(B.E(s), S))), R = rot('grip' + s), b = unit(sub(W, E)), c = k => dot(b, [R[k], R[3 + k], R[6 + k]]); return [B.over(c(0), c(1), c(2), s), E] },
      /** the middle of the grip, and the direction of the handle */
      grip: s => { const k = at('grip' + s); return [now[k + 3], now[k + 7], now[k + 11]] }, handle: s => { const R = rot('grip' + s); return [R[0], R[3], R[6]] },
      /** elbow, then hand, turned until the wrist is comfortable */
      ease(s, most = 14) { let m = 1e9, k = 0; for (let a = -60; a <= 60; a += 2) { const v = B.try(s, a)[0] ** 2 + .2 * a * a; if (v < m) { m = v; k = a } } if (k) B.swivel(s, k); const d = B.side(s), t = Math.max(-most, Math.min(most, d < -24 ? d + 24 : d > 14 ? d - 14 : 0)); if (t) B.tilt(s, t * (s === 'L' ? 1 : -1)) },
      /** the hand rolled around the handle until the wrist bends back no more than this */
      roll(s, most = 15) { for (let i = 0; i < 6; i++) { const f = B.wrist(s)[1]; if (Math.abs(f) <= most) return; const h = B.handle(s), g = B.grip(s), pole = sub(B.E(s), B.S(s)), a = (Math.abs(f) - most) * Math.sign(f) * .8, T = spin(h, a), W = add(app(T, sub(B.W(s), g)), g); B.reach(s, W, pole, T); if (Math.abs(B.wrist(s)[1]) > Math.abs(f)) { const U = spin(h, -2 * a), V = add(app(U, sub(B.W(s), g)), g); B.reach(s, V, pole, U) } } },
      /** the hand in line with the forearm */
      straight(s) { const R = rot('grip' + s), y = [-R[1], -R[4], -R[7]], b = unit(sub(B.W(s), B.E(s))), v = dot(y, b) > 0 ? y : mul(y, -1), ax = cross(v, b), W = B.W(s); if (len(ax) > 1e-4) go(['grip' + s], spin(ax, Math.atan2(len(ax), dot(v, b)) * 180 / Math.PI), W) },
      bar(v) { skin.bar.set(...v) }, barAt: () => [skin.bar.x, skin.bar.y, skin.bar.z],
    };
    B.first = { L: B.twist('L'), R: B.twist('R') }; return B
  }
  return { make }
})();
