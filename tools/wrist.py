"""The wrists of the figure with open hands: python3 tools/wrist.py
palm-flat, hands on the floor: the hand bent at one sharp line 3 cm up the forearm. Here the bend lies where the wrist is, just behind the heel of the hand, is shared out over the width of the wrist,
and the whole palm touches the floor. palm, hands in the air: the ring around the wrist is smoothed away.
Run once on fresh rig files; a file that is done carries "wrist":1. Then node tools/form.js puts the forearm over the heel of the hand in the clips named in HEEL."""
import base64, json, pathlib
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent; H = 1.82
raw = lambda s, t: np.frombuffer(base64.b64decode(s), t)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def pack(a):
    a = np.asarray(a, float).ravel(); s = np.abs(a).max() or 1
    return [round(float(s), 6), base64.b64encode(np.round(a / s * 32767).astype('<i2').tobytes()).decode()]


for name in ['rig-palm-flat-male', 'rig-palm-male']:
    file = ROOT / f'public/moves/{name}.js'; text = file.read_text(); at = text.index('={"joints"') + 1
    R, n = json.JSONDecoder().raw_decode(text, at)
    if R.get('wrist'): print(name, 'already done'); continue
    floor = 'flat' in name
    f = lambda q: raw(q[1], '<i2').astype(float) / 32767 * q[0]
    J, spans, bones, xyz, w, T = R['joints'], raw(R['spans'], 'u1').astype(int), raw(R['bones'], 'u1').astype(int), f(R['xyz']).reshape(-1, 3), f(R['w']), raw(R['indices'], '<u2').astype(int).reshape(-1, 3)
    rot, org = [np.eye(3)] * len(J), np.zeros((len(J), 3))
    for i, j in enumerate(J):   # as makeJoint in tools/player/skin.ts
        if j.startswith('grip'):
            s = -1 if j.endswith('L') else 1; al = np.array([s * .38, -1, .12]); al /= np.linalg.norm(al); sd = np.cross(al, [0, 0, -1]); sd /= np.linalg.norm(sd)
            rot[i] = np.stack([sd, al, np.cross(sd, al)], 1); org[i] = np.array([s * .212, .52, -.004]) * H + rot[i] @ np.array([0, .09, 0])
    own = np.repeat(np.arange(len(spans)), spans); P = np.zeros((len(spans), 3)); W = np.zeros((len(spans), len(J)))
    np.add.at(P, own, np.einsum('kij,kj->ki', np.stack(rot)[bones], xyz) + org[bones] * w[:, None]); np.add.at(W, (own, bones), w)
    near = [set() for _ in P]
    for a, b, c in T[T[:, 0] != T[:, 1]]: near[a] |= {b, c}; near[b] |= {a, c}; near[c] |= {a, b}
    for side in 'LR':
        g, fo, f1 = (J.index(k + side) for k in ('grip', 'fore2', 'fore1')); L = (P - org[g]) @ rot[g]
        mine = W[:, [g, fo, f1]].sum(1) > .5; y, z = L[:, 1].copy(), L[:, 2]
        # the hand was cupped, with the little finger's side 2 to 4 cm up in the air: palm and fingers come down to the floor, the back of the hand about half as far
        own_ = mine & (L[:, 1] > -.07) & (L[:, 0] < .05); cell = {}
        for i in np.nonzero(own_ & (L[:, 1] > -.045))[0]: c = (round(L[i, 0] / .01), round(L[i, 1] / .0125)); cell.setdefault(c, []).append(L[i])
        rows = {}
        for c in cell: rows.setdefault(c[1], []).append(c[0])
        low = np.array([min(cell[c], key=lambda p: p[2]) for c in cell if c[0] > min(rows[c[1]]) and c[0] < 4]); high = np.array([max(cell[c], key=lambda p: p[2]) for c in cell if c[0] > min(rows[c[1]]) and c[0] < 4])
        form = lambda q: np.stack([np.ones(len(q)), q[:, 0], q[:, 1], q[:, 0] * q[:, 1], q[:, 0] ** 2, q[:, 1] ** 2, q[:, 1] ** 3, q[:, 0] * q[:, 1] ** 2], 1) * np.array([1, 10, 10, 100, 100, 100, 1000, 1000])
        lo, hi = np.linalg.lstsq(form(low), low[:, 2], rcond=None)[0], np.linalg.lstsq(form(high), high[:, 2], rcond=None)[0]
        at_ = L.copy(); at_[:, 0] = np.clip(at_[:, 0], -.05, .04); at_[:, 1] = np.clip(at_[:, 1], -.045, .15); a, b = form(at_) @ lo, form(at_) @ hi
        t = np.clip((L[:, 2] - a) / np.maximum(.01, b - a), 0, 1) * (1 - smooth(.03, .08, L[:, 1])); down = np.clip(a + .054, 0, .04) * (1 - .5 * t) * smooth(-.125, -.03, L[:, 1]) * (1 - smooth(.03, .055, L[:, 0])) * mine
        if floor: print(side, 'the palm comes down by up to', round(down.max() * 100, 1), 'cm'); L[:, 2] -= down; P[mine] = (L @ rot[g].T + org[g])[mine]; z = L[:, 2]
        # the old seam is a dent of tiny, folded triangles: they are spread out evenly, and the band takes the smooth shape of the wrist (its radius by angle and height)
        band = [i for i in np.nonzero(mine & (y > -.16) & (y < .02))[0] if near[i]]; ring = np.nonzero(mine & (y > -.14) & (y < -.022))[0]
        def form(q): ang, v = np.arctan2(q[:, 2], q[:, 0]), (q[:, 1] + .08) / .06; four = np.stack([np.ones(len(q))] + [f(k * ang) for k in range(1, 6) for f in (np.cos, np.sin)], 1); return np.concatenate([four * v[:, None] ** k for k in range(5)], 1)
        q = L[ring]; cells = np.unique(np.stack([np.round(np.arctan2(q[:, 2], q[:, 0]) / .35), np.round(q[:, 1] / .006)], 1), axis=0, return_inverse=True, return_counts=True); even = np.sqrt(1 / cells[2][cells[1].ravel()]) * np.where(abs(q[:, 1] + .064) < .008, .15, 1)
        G = form(q); shape = np.linalg.lstsq(np.concatenate([G * even[:, None], np.eye(G.shape[1]) * .05]), np.concatenate([np.hypot(q[:, 0], q[:, 2]) * even, np.zeros(G.shape[1])]), rcond=None)[0]
        mix = smooth(-.125, -.09, y) * (1 - smooth(-.05, -.028, y))
        for step in range(60):
            to = {i: L[list(near[i])].mean(0) for i in band}
            for i in band: L[i] += .5 * mix[i] * (to[i] - L[i])
            q = L[ring]; L[ring[:, None], [0, 2]] *= (1 + mix[ring] * (form(q) @ shape / np.hypot(q[:, 0], q[:, 2]) - 1))[:, None]
        P[mine] = (L @ rot[g].T + org[g])[mine]; y, z = L[:, 1], L[:, 2]
        # a hand that carries weight lies low: its back slopes evenly from the wrist down to the fingers, without the hump of a cupped hand
        if floor:
            h = L[:, 2] + .057; top = {}; cells_ = [(round(p[0] / .012), round(p[1] / .012)) for p in L]
            for i in np.nonzero(mine & (y > -.07))[0]:
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1): c = (cells_[i][0] + dx, cells_[i][1] + dy); top[c] = max(top.get(c, 0), h[i])
            want = np.interp(y, [-.07, -.045, -.02, .01, .04, .07, .10, .15], [.082, .060, .045, .036, .030, .024, .020, .016]); less = np.ones(len(L))
            for i in np.nonzero(mine & (y > -.07))[0]: less[i] = min(1, want[i] / max(.005, top[cells_[i]]))
            pal = [i for i in np.nonzero(mine & (y > -.08))[0] if near[i]]
            for _ in range(12):
                to = {i: less[list(near[i])].mean() for i in pal}
                for i in pal: less[i] += .6 * (to[i] - less[i])
            print(side, 'the back of the hand from', round(max(top.values()) * 100, 1), 'cm, pressed to', round(less.min(), 2)); q = mine & (h > 0); L[q, 2] = (h * less - .057)[q]; P[mine] = (L @ rot[g].T + org[g])[mine]; z = L[:, 2]
        # bent back, the skin on the palm side runs round the corner: it lies closer to the bone there, so that the forearm goes straight down into the heel of the hand
        if floor:
            tight = 1 - .1 * smooth(-.12, -.075, y) * (1 - smooth(-.06, -.03, y)); q = mine & (L[:, 2] < 0); L[q, 2] *= tight[q]; P[mine] = (L @ rot[g].T + org[g])[mine]; z = L[:, 2]
        # the palm side stays flat on the floor up to its heel, the back of the hand gives way a little further towards the knuckles
        k = np.clip((z + .035) / .06, 0, 1); part = smooth(-.088 + .008 * k, -.04 + .016 * k, y) if floor else smooth(-.125, -.045, y)
        for i in np.nonzero(mine & (y > -.16))[0]:
            up = W[i, f1] / max(1e-9, W[i, f1] + W[i, fo]) * (1 - smooth(-.16, -.11, y[i])); W[i] = 0; W[i, g] = part[i]; W[i, f1] = (1 - part[i]) * up; W[i, fo] = (1 - part[i]) * (1 - up)
        for _ in range(4):
            to = {i: W[list(near[i])].mean(0) for i in band}
            for i in band: W[i] += .5 * (to[i] - W[i])
    W[W < .004] = 0; W /= W.sum(1)[:, None]; own, bones = np.nonzero(W); w = W[own, bones]; o = np.lexsort((-w, own)); own, bones, w = own[o], bones[o], w[o]
    loc = np.einsum('kji,kj->ki', np.stack(rot)[bones], P[own] - org[bones]) * w[:, None]
    R.update(spans=base64.b64encode(np.bincount(own, minlength=len(P)).astype('u1').tobytes()).decode(), bones=base64.b64encode(bones.astype('u1').tobytes()).decode(), xyz=pack(loc), w=pack(w), wrist=1)
    file.write_text(text[:at] + json.dumps(R, separators=(',', ':')) + text[n:]); print(name, 'points', len(P))
