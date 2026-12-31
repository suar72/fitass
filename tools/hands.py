"""Gives the figure hands that really close around a bar: python3 tools/hands.py
The hand is the posed one behind the grip pictures (Anny, MakeHuman shape), in tools/hand/posed.npz. The old hand is cut off above the wrist and this one is sewn on.
Triangles keep their numbers, because every clip names the muscles it lights up by triangle. Run once on fresh rig files; a file that is done carries "hands":1."""
import base64, json, pathlib
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = np.load(ROOT / 'tools/hand/posed.npz'); H = 1.82; SIZE = 1.07
raw = lambda s, t: np.frombuffer(base64.b64decode(s), t)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def pack(a):
    a = np.asarray(a, float).ravel(); s = np.abs(a).max() or 1
    return [round(float(s), 6), base64.b64encode(np.round(a / s * 32767).astype('<i2').tobytes()).decode()]


def loops(t):
    """the open edges of a piece of skin, as rings of points"""
    e = {}; s = {(a, b) for a, b in np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]).tolist()}
    for a, b in s:
        if (b, a) not in s: e[a] = b
    out = []
    while e:
        a, b = e.popitem(); r = [a]
        while b != a and b in e: r.append(b); b = e.pop(b)
        out.append(r)
    return sorted(out, key=len, reverse=True)


for name in ['rig-grip-male', 'rig-overhead-male']:
    file = ROOT / f'public/moves/{name}.js'; text = file.read_text(); at = text.index('={"joints"') + 1
    R, n = json.JSONDecoder().raw_decode(text, at)
    if R.get('hands'): continue
    f = lambda q: raw(q[1], '<i2').astype(float) / 32767 * q[0]
    J, spans, bones, xyz, w, T = R['joints'], raw(R['spans'], 'u1').astype(int), raw(R['bones'], 'u1').astype(int), f(R['xyz']).reshape(-1, 3), f(R['w']), raw(R['indices'], '<u2').astype(int).reshape(-1, 3).copy()
    rot, org = [np.eye(3)] * len(J), np.zeros((len(J), 3))
    for i, j in enumerate(J):
        if j.startswith('grip'):
            s = -1 if j.endswith('L') else 1; al = np.array([s * .35, -1, .1]); al /= np.linalg.norm(al); sd = np.cross(al, [0, 0, 1]); sd /= np.linalg.norm(sd)
            rot[i] = np.stack([sd, al, np.cross(sd, al)], 1); org[i] = np.array([s * .212, .52, -.004]) * H + rot[i] @ np.array([0, .09, .015])
    own = np.repeat(np.arange(len(spans)), spans); P = np.zeros((len(spans), 3)); W = np.zeros((len(spans), len(J)))
    np.add.at(P, own, np.einsum('kij,kj->ki', np.stack(rot)[bones], xyz) + org[bones] * w[:, None]); np.add.at(W, (own, bones), w)
    for side in 'LR':
        g, fo = J.index('grip' + side), J.index('fore2' + side); mir = np.array([-1 if side == 'L' else 1, 1, 1.]); L = (P - org[g]) @ rot[g] * mir
        arm = (W[:, [g, fo, J.index('fore1' + side), J.index('upper' + side)]].sum(1) > .5) & (np.abs(L[:, 0]) < .12)
        gone = arm & (L[:, 1] > -.1); T[gone[T].any(1)] = 0
        live = T[(T[:, 0] != T[:, 1])]; ring = max((r for r in loops(live) if arm[r].all() and (L[r, 1] < -.09).all()), key=len)
        # the new hand, in the axes of the grip: bar along x, fingers up, palm in front
        A = np.stack([D['D'], [-D['D'][1], D['D'][0], 0], [0, 0, 1.]]); V = (D['closed'] - D['C']) @ A.T / 100 * [1, 1, -1] * SIZE; Q = D['Q'].astype(int)[:, ::-1]
        near = {i: set() for i in range(len(V))}
        for a, b, c in Q: near[a] |= {b, c}; near[b] |= {a, c}; near[c] |= {a, b}
        for _ in range(6): V = V + (.5 * D['web'])[:, None] * (np.array([V[list(near[i])].mean(0) for i in range(len(V))]) - V)
        keep = V[:, 1] > -.084; Q = Q[keep[Q].all(1)]; r2 = max(loops(Q), key=len)
        # towards the wrist it takes the place and the size of the forearm
        old = L[ring]; oc, ec = (old.min(0) + old.max(0)) / 2, np.ptp(old, 0); nw = V[r2]; nc, nn = (nw.min(0) + nw.max(0)) / 2, np.ptp(nw, 0)
        k = smooth(-.035, -.086, V[:, 1])[:, None]; V[:, [0, 2]] = (V[:, [0, 2]] - nc[[0, 2]]) * (1 + k * (ec / nn * .97 - 1)[[0, 2]]) + nc[[0, 2]] + k * (oc - nc)[[0, 2]]
        used = np.unique(Q); ix = np.full(len(V), -1); ix[used] = np.arange(len(used)) + len(P); V = V[used]; Q = ix[Q]; r2 = [int(ix[i]) for i in r2]
        base = len(P); L = np.concatenate([L, V]); P = np.concatenate([P, (V * mir) @ rot[g].T + org[g]]); share = W[ring][:, g].mean(); part = share + (1 - share) * smooth(-.1, -.055, V[:, 1])
        X = np.zeros((len(V), len(J))); X[:, g] = part; X[:, fo] = 1 - part; W = np.concatenate([W, X])
        if side == 'L': Q = Q[:, ::-1]; r2 = r2[::-1]
        # sewn together round the wrist: both rings are walked once, by angle, and the one that lags behind takes the next stitch
        a, b = list(ring), list(r2)[::-1]; mid = lambda r: (L[r].min(0) + L[r].max(0)) / 2; ang = lambda r: np.arctan2(L[r, 2] - mid(r)[2], L[r, 0] - mid(r)[0])
        walk = lambda r: np.cumsum(np.r_[0, (np.diff(np.r_[ang(r), ang(r)[:1]]) + np.pi) % (2 * np.pi) - np.pi]); way = np.sign(walk(a)[-1]); assert abs(abs(walk(a)[-1]) - 2 * np.pi) < .01 and abs(walk(a)[-1] - walk(b)[-1]) < .01, 'the rings do not run the same way'
        j = int(np.argmin(np.abs((ang(b) - ang(a)[0] + np.pi) % (2 * np.pi) - np.pi))); b = b[j:] + b[:j]; wa, wb = walk(a) * way, walk(b) * way + ((ang(b)[0] - ang(a)[0] + np.pi) % (2 * np.pi) - np.pi) * way
        new, i, j = [], 0, 0; na, nb = len(a), len(b)
        while i < na or j < nb:
            p, q = a[i % na], b[j % nb]
            if j >= nb or i < na and wa[i + 1] <= wb[j + 1]: new.append((a[(i + 1) % na], p, q)); i += 1
            else: new.append((p, q, b[(j + 1) % nb])); j += 1
        T = np.concatenate([T, Q, np.array(new)])
        # the band around the seam is smoothed
        near = {}
        for tri in T[(T[:, 0] != T[:, 1])]:
            for x in tri: near.setdefault(int(x), set()).update(int(y) for y in tri if y != x)
        band = [i for i in near if (i >= base or arm[i] if i < len(arm) else True) and -.135 < L[i, 1] < -.062 and np.abs(L[i, [0, 2]]).max() < .08]; force = {i: float(smooth(-.135, -.115, L[i, 1]) * smooth(-.062, -.075, L[i, 1])) for i in band}
        for step in range(16):
            to = {i: P[list(near[i])].mean(0) for i in band}
            for i in band: P[i] += (.5 if step % 2 == 0 else -.47) * force[i] * (to[i] - P[i])
            if step < 10:
                tw = {i: W[list(near[i])].mean(0) for i in band}
                for i in band: W[i] += .5 * force[i] * (tw[i] - W[i])
        only = [g, fo]; k = np.array([smooth(-.16, -.12, L[i, 1]) for i in range(len(L))]) * np.isin(np.arange(len(L)), [i for i in near if L[i, 1] > -.16 and np.abs(L[i]).max() < .17 and (i >= base or i < len(arm) and arm[i])])
        rest = W.sum(1) - W[:, only].sum(1); W[:, fo] += rest * k; others = [j for j in range(len(J)) if j not in only]; W[:, others] *= (1 - k)[:, None]   # close to the wrist only the hand and the end of the forearm pull
        print(name, side, 'ring', na, nb, 'new points', len(V))
    # small holes in the skin, most of them in the armpits, are closed with a point in the middle
    for r in loops(T[T[:, 0] != T[:, 1]]):
        if len(r) < 3 or np.ptp(P[r], 0).max() > .12: continue
        c = len(P); P = np.concatenate([P, P[r].mean(0)[None]]); W = np.concatenate([W, W[r].mean(0)[None]]); T = np.concatenate([T, [(r[(i + 1) % len(r)], r[i], c) for i in range(len(r))]]); print('closed', len(r), P[c].round(2))
    # points that are no longer part of the skin go
    live = np.unique(T[T[:, 0] != T[:, 1]]); ix = np.zeros(len(P), int); ix[live] = np.arange(len(live)); T = ix[T] * (T[:, 0] != T[:, 1])[:, None]; P, W = P[live], W[live]; W[W < .004] = 0; W /= W.sum(1)[:, None]
    own, bones = np.nonzero(W); w = W[own, bones]; o = np.lexsort((-w, own)); own, bones, w = own[o], bones[o], w[o]  # the strongest bone first: the player lines the others up with it
    loc = np.einsum('kji,kj->ki', np.stack(rot)[bones], P[own] - org[bones]) * w[:, None]
    R.update(spans=base64.b64encode(np.bincount(own, minlength=len(P)).astype('u1').tobytes()).decode(), bones=base64.b64encode(bones.astype('u1').tobytes()).decode(), xyz=pack(loc), w=pack(w), indices=base64.b64encode(T.astype('<u2').tobytes()).decode(), hands=1)
    file.write_text(text[:at] + json.dumps(R, separators=(',', ':')) + text[n:]); print(name, 'points', len(P), 'triangles', len(T))
