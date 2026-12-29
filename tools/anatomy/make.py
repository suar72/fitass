"""Writes public/anatomy.js, the 3D muscles of the Progress tab, from human-muscle-rig (CC BY 4.0, Robin Neubauer, adapted from BodyParts3D).
Take human-muscle-rig-male-<version>.zip from https://github.com/robin38n/human-muscle-rig/releases, unpack it, then:

    python3 tools/anatomy/make.py /path/to/unpacked      needs numpy, scipy, fast-simplification

Only the right side is kept, as the figure is the same on both: src and public/anatomy3d.js mirror it."""
import base64, json, pathlib, struct, sys
import numpy as np, fast_simplification
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
src = pathlib.Path(sys.argv[1])
meta = json.loads((src / 'human-muscle-rig.json').read_text())
raw = (src / 'human-muscle-rig.glb').read_bytes()
n = struct.unpack('<I', raw[12:16])[0]
gltf, blob = json.loads(raw[20:20 + n]), raw[20 + n + 8:]
KEEP = .36          # share of the triangles that stays

def acc(i):
    a = gltf['accessors'][i]; v = gltf['bufferViews'][a['bufferView']]
    t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    assert v.get('byteStride', 0) in (0, w * np.dtype(t).itemsize)
    return np.frombuffer(blob, t, a['count'] * w, o).reshape(-1, w)

# what covers the muscles below it: hidden in the deep view
COVER = ('trapezius_ deltoid_ pectoralis_major_ latissimus_dorsi gluteus_maximus rectus_abdominis external_oblique rectus_femoris vastus_lateralis vastus_medialis sartorius gracilis '
         'tensor_fasciae_latae iliotibial_tract thoracolumbar_fascia linea_alba biceps_brachii_ biceps_femoris_long semitendinosus gastrocnemius_ calcaneal_tendon triceps_long triceps_lateral sternocleidomastoid '
         'brachioradialis flexor_carpi_ palmaris_longus extensor_carpi_radialis_longus extensor_digitorum extensor_carpi_ulnaris tibialis_anterior fibularis_longus head flexor_retinaculum').split()
FACE = {'face_muscles', 'chewing_muscles', 'eyes'}
S = {s['id']: s for s in meta['structures']}
cell = {s['cell']: s['id'] for s in meta['structures']}
cell.update({p['cell']: p['covering'] for p in meta['patches']})

parts = {}
for pr in gltf['meshes'][0]['primitives']:
    P, UV, I = acc(pr['attributes']['POSITION']), acc(pr['attributes']['TEXCOORD_0']), acc(pr['indices']).reshape(-1, 3)
    c = np.floor(UV[:, 0] * meta['palette']['cells']).astype(int)
    for k in np.unique(c[I[:, 0]]):
        if int(k) in cell:
            parts.setdefault(cell[int(k)], []).append((P, I[c[I[:, 0]] == k]))
print(len(parts), 'structures in the file; sides', {s: sum(S[i]['side'] == s for i in parts) for s in {S[i]['side'] for i in parts}})

names, vs, fs, ids, nv, before = [], [], [], [], 0, 0
for sid, L in parts.items():
    s = S[sid]
    if s['side'] == 'left' or s['group'] in FACE:
        continue
    v = np.concatenate([P[I].reshape(-1, 3) for P, I in L])
    u, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True)
    f = inv.reshape(-1, 3); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    before += len(f)
    if len(f) > 120:
        u, f = fast_simplification.simplify(u.astype(np.float32), f.astype(np.int32), target_reduction=1 - KEEP * (.7 if s['layer'] == 'bones' else 1), agg=3)
    used, inv = np.unique(f, return_inverse=True)
    u, f = u[used], inv.reshape(-1, 3)
    base = s['base']
    names.append([base, s['names']['en'], s['names']['la'], {'muscles': 'm', 'bones': 'b', 'connective': 'c', 'shell': 's'}[s['layer']], 1 if any(base == c or c[-1] == '_' and base.startswith(c) for c in COVER) else 0, s['side'] == 'right' and 1 or 0])
    ids += [len(names) - 1] * len(u); vs.append(u); fs.append(f + nv); nv += len(u)
V, F, ID = np.concatenate(vs), np.concatenate(fs), np.array(ids)
right = np.array([x[5] for x in names])[ID]
print(len(names), 'kept,', before, '->', len(F), 'triangles,', len(V), 'points, box', V.min(0), V.max(0))

# light that reaches each point, from depth pictures out of many directions: once for the whole figure, once without what covers it
def normals(V, F):
    N = np.zeros_like(V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], c)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
N = normals(V, F); flip = np.array([-1, 1, 1])
rng = np.random.default_rng(1)
def samples(F):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    t = rng.choice(len(F), 1500000, p=area / area.sum()); r = np.sqrt(rng.random((len(t), 1))); q = rng.random((len(t), 1))
    P = (1 - r) * a[t] + r * (1 - q) * b[t] + r * q * c[t]
    m = right[F[t, 0]] == 1
    return np.concatenate([P, P[m] * flip])
def light(F, count=160, g=.0025):
    P = samples(F); out = np.zeros(len(V)); tot = np.zeros(len(V))
    for i in range(count):
        y = 1 - 2 * (i + .5) / count; a = i * 2.399963; r = np.sqrt(1 - y * y); d = np.array([r * np.cos(a), y, r * np.sin(a)])
        x = np.cross(d, [0, 1, .01]); x /= np.linalg.norm(x); z = np.cross(d, x)
        def grid(Q): return np.floor((Q @ x + 1.2) / g).astype(int), np.floor((Q @ z + 2.4) / g).astype(int)
        m = np.full((int(2.4 / g), int(4.8 / g)), -9.); gx, gz = grid(P); np.maximum.at(m, (gx, gz), P @ d)
        w = np.maximum(0, N @ d) * (.75 + .25 * y); vx, vz = grid(V + N * .002)
        out += w * ((V @ d) + .007 > m[vx, vz]); tot += w
    return out / np.maximum(tot, 1e-6)
cover = np.array([x[4] for x in names])[ID]
A = light(F); B = light(F[cover[F[:, 0]] == 0]); B[cover == 1] = 1
# soften over neighbours
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); M = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(V), len(V))).tocsr(); M = M + M.T; D = np.asarray(M.sum(1)).ravel()
for _ in range(2): A, B = .5 * A + .5 * (M @ A) / D, .5 * B + .5 * (M @ B) / D

lo, hi = V.min(0), V.max(0); scale = float(np.abs(V - [0, (lo[1] + hi[1]) / 2, 0]).max()); mid = float((lo[1] + hi[1]) / 2)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
out = {'n': len(V), 'scale': round(scale, 6), 'names': names, 'v': b64(np.round((V - [0, mid, 0]) / scale * 32767).astype('<i2')), 'i': b64(F.astype('<u2')), 's': b64(ID.astype('u1')), 'a': b64(np.round(np.stack([A, B], 1) * 255).clip(0, 255).astype('u1'))}
assert len(V) < 32768 and len(names) < 256
(ROOT / 'public/anatomy.js').write_text(f'/* {meta["attribution"]} Changed for this page: right side only, fewer triangles, shading added. */\nwindow.ANATOMY=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print('file', (ROOT / 'public/anatomy.js').stat().st_size, 'light', A.mean(), B.mean())

# ---- what bends the figure for the stretches: public/stretches.js. The poses and clips are those of the same project, sampled
import zlib
from scipy.spatial import cKDTree
repo = pathlib.Path(sys.argv[2])          # a copy of the repository, for motion/
J = meta['joints']; jid = {j['name']: i for i, j in enumerate(J)}
order = [jid[gltf['nodes'][k]['name']] for k in gltf['skins'][0]['joints']]
W = np.zeros((len(V), 4)); K = np.zeros((len(V), 4), int)
src_of = {}
for pr in gltf['meshes'][0]['primitives']:
    a = pr['attributes']; P, UV, jj, ww, I = acc(a['POSITION']), acc(a['TEXCOORD_0']), acc(a['JOINTS_0']), acc(a['WEIGHTS_0']), acc(pr['indices']).reshape(-1, 3)
    c = np.floor(UV[:, 0] * meta['palette']['cells']).astype(int)
    for k in np.unique(c):
        if int(k) in cell: q = np.flatnonzero(c == k); src_of.setdefault(cell[int(k)], []).append((P[q], jj[q], ww[q]))
byname = {(S[s]['base'], S[s]['side']): L for s, L in src_of.items()}
for i, x in enumerate(names):
    L = byname[(x[0], 'right' if x[5] else 'midline')]; P, jj, ww = (np.concatenate(z) for z in zip(*L)); q = np.flatnonzero(ID == i)
    d, near = cKDTree(P).query(V[q]); K[q] = np.array(order)[jj[near]]; W[q] = ww[near]
W = np.round(W / W.sum(1, keepdims=True) * 255); W[:, 0] += 255 - W.sum(1)
assert W.min() >= 0 and len(J) < 256
def clip(name):
    r = (repo / f'motion/stretches/{name}.json.deflate').read_bytes()
    for w in (15, -15):
        try: return json.loads(zlib.decompress(r, w))
        except zlib.error: pass
r3 = lambda a, n=4: [round(float(x), n) for x in a]
Q = {}
def frame(rot, root): return {'r': {str(jid[k]): r3(q) for k, q in rot.items() if abs(q[3]) < .99999}, 't': r3(root)}
def pose(n): p = meta['poses'][n]; return frame(p['rotations'], p['rootTranslation'])
def taken(name, times, f):
    c = clip(name); out = []
    for t in times:
        i = min(c['frames'] - 1, round(t * c['fps'])); out.append(frame({k: (v[i] if isinstance(v[0], list) else v) for k, v in c['rotations'].items()}, c['rootTranslation'][i]))
    return {'f': out, 's': f, 'loop': bool(c['loop'])}
step = lambda a, b, n: [a + (b - a) * i / n for i in range(n + 1)]
stand = pose('stand')
for k in 'pike pancake side_split deep_lunge doorway_stretch half_kneeling_stretch overhead_triceps_stretch front_split'.split(): Q[k] = {'f': [pose(k)], 's': 1, 'loop': False}
# two poses of our own, put together from the parts of theirs: a forward fold (the pike with the legs upright and the feet flat) and a calf stretch at a wall
from scipy.spatial.transform import Rotation as Rot
def world(rot, root):
    R, O = {}, {}
    def go(j):
        n = J[j]['name']; q = Rot.from_quat(rot.get(n, [0, 0, 0, 1])); p = J[j]['parent']; r = np.array(J[j]['position'])
        if not p: R[j], O[j] = q, r + root; return
        p = jid[p]
        if p not in R: go(p)
        O[j] = O[p] + R[p].apply(r - np.array(J[p]['position'])); R[j] = R[p] * q
    for j in range(len(J)):
        if j not in R: go(j)
    return R, O
VV = np.concatenate([V, V[right == 1] * flip]); mirror = np.array([jid[j['mirror']] for j in J]); KK = np.concatenate([K, mirror[K[right == 1]]]); WW = np.concatenate([W, W[right == 1]]) / 255
def skin(rot, root):
    R, O = world(rot, root); M = np.stack([R[j].as_matrix() for j in range(len(J))]); T = np.stack([O[j] for j in range(len(J))]); at = np.array([j['position'] for j in J])
    return sum(WW[:, [c]] * (np.einsum('nij,nj->ni', M[KK[:, c]], VV - at[KK[:, c]]) + T[KK[:, c]]) for c in range(4))
def turn(n, **deg):
    q = Rot.identity()
    for k, a in deg.items(): q = Rot.from_rotvec(np.radians(a) * np.array(J[jid[n]]['dof'][k])) * q
    return q
def settle(rot):
    root = np.zeros(3); P = skin(rot, root); root[1] = -P[:, 1].min(); return frame(rot, root)
rot_of = lambda n: {k: list(v) for k, v in meta['poses'][n]['rotations'].items()}
a = rot_of('pike'); st = rot_of('stand')
for k in list(a):
    if k.startswith(('foot', 'toes', 'hand', 'index', 'middle', 'ring', 'little', 'thumb')): a.pop(k)
a.update({k: v for k, v in st.items() if k.startswith(('hand', 'index', 'middle', 'ring', 'little', 'thumb'))})
R, O = world(a, np.zeros(3)); leg = O[jid['foot_r']] - O[jid['thigh_r']]; leg[0] = 0
back = Rot.align_vectors([[0, -1, 0]], [leg / np.linalg.norm(leg)])[0]; a['root'] = (back * Rot.from_quat(a['root'])).as_quat()
R, O = world(a, np.zeros(3)); keep = {s: R[jid['thigh_' + s]] for s in 'rl'}
a['root'] = (Rot.from_rotvec([np.radians(1), 0, 0]) * Rot.from_quat(a['root'])).as_quat()          # a little deeper at the hips
R, O = world(a, np.zeros(3))
for s in 'rl': a['thigh_' + s] = (R[jid[J[jid['thigh_' + s]]['parent']]].inv() * keep[s]).as_quat()
R, O = world(a, np.zeros(3))
for s in 'rl':       # soles flat
    a['foot_' + s] = (R[jid[J[jid['foot_' + s]]['parent']]].inv() * Rot.from_rotvec([0, 0, 0])).as_quat()
Q['fold'] = {'f': [settle(a)], 's': 1, 'loop': False}
c = {k: v for k, v in rot_of('stand').items() if not k.startswith(('girdle', 'shoulder', 'acromion', 'clavicle', 'scapula', 'upper_arm', 'forearm', 'radius', 'hand', 'thigh', 'shin', 'foot', 'index', 'middle', 'ring', 'little', 'thumb'))}
c.update({k: v for k, v in rot_of('plank').items() if k.startswith(('girdle', 'shoulder', 'acromion', 'clavicle', 'scapula', 'upper_arm', 'forearm', 'radius', 'hand', 'index', 'middle', 'ring', 'little', 'thumb'))})
c['root'] = turn('root', flexion=14).as_quat()
c['thigh_r'] = turn('thigh_r', flexion=-14).as_quat()                               # back leg, 28 degrees from upright, knee straight
c['thigh_l'] = turn('thigh_l', flexion=42).as_quat(); c['shin_l'] = turn('shin_l', flexion=42).as_quat()
R, O = world(c, np.zeros(3))
for s in 'rl': c['foot_' + s] = (R[jid[J[jid['foot_' + s]]['parent']]].inv() * Rot.from_rotvec([0, 0, 0])).as_quat()
# the front foot stands on the floor as well: straighten or bend its knee until both soles are level
for _ in range(40):
    R, O = world(c, np.zeros(3)); gap = O[jid['foot_l']][1] - O[jid['foot_r']][1]
    if abs(gap) < .001: break
    b = Rot.from_quat(c['shin_l']).magnitude() - gap * 1.2; th = np.degrees(b)
    c['shin_l'] = turn('shin_l', flexion=th).as_quat(); c['thigh_l'] = turn('thigh_l', flexion=th * .5 + 21).as_quat(); R, O = world(c, np.zeros(3)); c['foot_l'] = R[jid[J[jid['foot_l']]['parent']]].inv().as_quat()
fc = settle(c); P = skin(c, np.array(fc['t'])); hand = P[P[:, 1] > P[:, 1].max() - .7][:, 2].max()
Q['calf'] = {'f': [fc], 's': 1, 'loop': False}
print('calf gap', gap, 'hands at', hand)
Q['stand'] = {'f': [stand], 's': 1, 'loop': False}
Q['couch_stretch'] = taken('couch_stretch', step(0, 3.4, 12), 3.4)
Q['figure_four_stretch'] = taken('figure_four_stretch', step(0, 5, 16), 5)
Q['standing_side_reach'] = taken('standing_side_reach', step(0, 5, 14), 5)
Q['cat_cow'] = taken('cat_cow', step(0, 6, 18), 6)
Q['foam_roller_extension'] = taken('foam_roller_extension', step(0, 10, 12), 10)
mot = json.loads((repo / 'motion/stretches.json').read_text())['setups']
props = {k: [{x: p[x] for x in ('kind', 'at', 'size', 'axis', 'radius', 'length') if x in p} for p in (meta['setups'].get(k) or mot[k])['props']] for k in ('wall', 'doorway', 'foam_roller')}
props['front'] = [{'kind': 'box', 'at': [0, 1.0, round(float(hand) + .03, 4)], 'size': [.7, 2.0, .06]}]
mir = [jid[j['mirror']] for j in J]
rig = {'parent': [jid[j['parent']] if j['parent'] else -1 for j in J], 'pos': [r3(np.array(j['position'])) for j in J], 'mirror': mir, 'mid': round(mid, 5), 'k': b64(K.astype('u1')), 'w': b64(W.astype('u1')), 'props': props, 'poses': Q}
(ROOT / 'public/stretches.js').write_text(f'/* {meta["attribution"]} Changed for this page: poses and clips sampled, weights moved onto the lighter figure. */\nwindow.STRETCHRIG=' + json.dumps(rig, separators=(',', ':')) + ';\n', encoding='utf-8')
print('stretches', (ROOT / 'public/stretches.js').stat().st_size, 'nearest', d.max())

# which muscles each stretch lengthens, from their attachments (straight lines, so a rough check): over 1.045 times the length when standing
def lengths(f):
    R, O = world({J[int(k)]['name']: v for k, v in f['r'].items()}, np.array(f['t'])); out = {}
    for x in meta['structures']:
        A = x.get('attachments')
        if x['layer'] == 'muscles' and A and len(A) > 1:
            P = [O[jid[a['joint']]] + R[jid[a['joint']]].apply(np.array(a['offset'])) for a in A]; out[x['id']] = sum(np.linalg.norm(P[i + 1] - P[i]) for i in range(len(P) - 1))
    return out
L0 = lengths(stand)
for k, v in Q.items():
    if k == 'stand': continue
    best = {}
    for f in v['f']:
        for m, l in lengths(f).items(): best[m[:-2]] = max(best.get(m[:-2], 0), l / L0[m])
    print(k, ' '.join(f'{m} {r:.2f}' for m, r in sorted(best.items(), key=lambda z: -z[1]) if r > 1.045 and S.get(m + '_r', {}).get('group') not in ('hand_muscles', 'foot_muscles', 'forearm_flexors', 'forearm_extensors', 'neck'))[:520])
