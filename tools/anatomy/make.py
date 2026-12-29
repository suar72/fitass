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
