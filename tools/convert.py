"""Turns clips of TalktoFit 3D Exercises (MIT) into the small files the app loads.

    python3 tools/convert.py <checkout of talktofit-3d-exercises> <clip>[=<name in the app>[:<prop>]] ...

The checkout needs data/clips/<clip>-male.bin, the equipment it names, and motions/sets/*.py for the muscle shares.
A prop after the colon replaces the bar of the clip, for a move that the library draws with another bar.
"""
import base64, json, pathlib, struct, sys
import numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/moves'
HEAD = '/* Motion data from TalktoFit 3D Exercises (https://github.com/cihataykas/talktofit-3d-exercises), MIT License, Copyright (c) 2026 Mustafa Cihat Aykas. Machines from gym3d, MIT License, Copyright (c) 2026 devteamdrew. Converted and reduced. Full licence texts: moves/LICENSES.txt */\n'
FIXED = {'set-5e4bc2c22910': 'thrust-bench', 'set-2b0c1e184e58': 'squat-box', 'set-752cf8baf93a': 'hang-bar', 'set-62c565e52cc9': 'band-post', 'set-baca686c69cd': 'kick-frame', 'set-f55eba17ca66': 'elliptical-frame', 'set-25f93fb736e0': 'cable-frame'}   # scenery made for one clip that the move makes no sense without
b64 = lambda a: base64.b64encode(a.tobytes()).decode()


def q16(a):
    a = np.asarray(a, np.float64).ravel()
    s = float(np.abs(a).max()) or 1.0
    return [round(s, 6), b64(np.round(a / s * 32767).astype('<i2'))]


def clip(src, name, app, prop, share):
    raw = (src / f'data/clips/{name}-male.bin').read_bytes()
    assert raw[:4] == b'TTF1'
    start = struct.unpack('<I', raw[4:8])[0]
    h, _ = json.JSONDecoder().raw_decode(raw[8:start].decode('latin1'))
    part = lambda k, t: np.frombuffer(raw, t, h['layout'][k][1] // np.dtype(t).itemsize, start + h['layout'][k][0])
    paths = set(h['paths'].values())
    m = {k: h[k] for k in ('rig', 'fps', 'camera', 'guides', 'counts') if k in h}
    m['share'] = share
    # the zone a mistake lights up is the one stored just before its path
    region, seen = {}, None
    for k in h['layout']:
        if k.endswith('L') and k[:-1] + 'R' in h['layout']: seen = k[:-1]
        elif k in paths and k != 'good': region[k] = seen
    for k, v in h['paths'].items():
        if k not in region and k != 'good': region[k] = seen
    m['region'] = region
    m['q'], m['u'], m['m'] = {}, {}, {}
    for k in h['layout']:
        if k in paths:
            a = part(k, '<f4').reshape(-1, 3, 4)
            m['m'][k] = [q16(a[:, :, :3]), q16(a[:, :, 3]), len(a)]
        elif k == 'faces' or (k[-1] in 'LR' and k[:-1] in set(region.values())): m['u'][k] = b64(part(k, '<u2'))
        else: m['q'][k] = q16(part(k, '<f4'))
    for k in ('propJoints', 'parts', 'rigid', 'timings', 'overheadSwitch'):
        if k in h: m[k] = h[k]
    if h.get('prop'): m['prop'] = prop or h['prop']
    m['paths'] = h['paths']
    eq = [{'k': 'still', 'n': p[0], 'at': p[1:]} for p in h.get('pieces', [])] + [{'k': 'rigid', 'n': n} for n in h.get('rigid', [])]
    if h.get('stationary') in FIXED: n = FIXED[h['stationary']]; eq.insert(0, {'k': 'still', 'n': n, 'at': [0, 0, 0, 0, 0, 0, 1]}); gear(src, h['stationary'], n)
    if h.get('prop'): eq.append({'k': 'prop', 'n': m['prop']})
    m['eq'] = eq
    (OUT / f'{app}.js').write_text(HEAD + f'(window.MOVES=window.MOVES||{{}})["{app}"]=' + json.dumps(m, separators=(',', ':')) + ';\n')
    return [e['n'] for e in eq if e['n'] not in FIXED.values()]


def standing(src, name, legs, app, share):
    """A seated clip made standing: trunk, head, arms and weight keep their motion, moved as one onto the trunk of a standing clip, whose pelvis and legs they get."""
    clip(src, name, app, '', share)
    f = OUT / f'{app}.js'; text = f.read_text(); m = json.loads(text[text.index(']=') + 2:].rstrip().rstrip(';'))
    back = lambda q: np.frombuffer(base64.b64decode(q[1]), '<i2') / 32767 * q[0]
    raw = (src / f'data/clips/{legs}-male.bin').read_bytes(); start = struct.unpack('<I', raw[4:8])[0]; h, _ = json.JSONDecoder().raw_decode(raw[8:start].decode('latin1'))
    at, size = h['layout'][h['paths']['good']]; L = np.frombuffer(raw, '<f4', size // 4, start + at).reshape(-1, 19, 3, 4)[0].astype(float)
    whole = lambda a: np.vstack([a, [0, 0, 0, 1]]); LOW = [0, 3, 4, 5, 11, 12, 13]  # pelvis, thighs, shins, feet
    M = {k: np.concatenate([back(v[0]).reshape(-1, 3, 3), back(v[1]).reshape(-1, 3, 1)], 2).reshape(-1, 19, 3, 4) for k, v in m['m'].items()}
    X = whole(L[1]) @ np.linalg.inv(whole(M[m['paths']['good']][0, 1]))
    for k, a in M.items():
        a = np.einsum('ij,kljm->klim', X[:3, :3], a); a[:, :, :, 3] += X[:3, 3]; a[:, LOW] = L[LOW]
        m['m'][k] = [q16(a[..., :3]), q16(a[..., 3]), len(a) * 19]
    for k in list(m['q']):
        if k.endswith('Bar'): m['q'][k] = q16(back(m['q'][k]).reshape(-1, 3) @ X[:3, :3].T + X[:3, 3])
    move = lambda c: [round(float(v), 3) for v in X[:3, :3] @ np.array(c) + X[:3, 3]]
    m['eq'] = [e for e in m['eq'] if e['k'] != 'still']
    m['camera'] = {**h['camera'], 'from': m['camera']['from']}
    for g in m['guides'].values(): g['center'] = move(g['center'])
    f.write_text(HEAD + f'(window.MOVES=window.MOVES||{{}})["{app}"]=' + json.dumps(m, separators=(',', ':')) + ';\n')
    return [e['n'] for e in m['eq']]


def barcalf(src, share):
    """The library has standing calf raises with a bar only in a Smith machine. The same raise, with the free bar where the back squat carries it."""
    app = 'barbell-standing-calf-raise'
    clip(src, 'smith-machine-calf-raise', app, '', share)
    f = OUT / f'{app}.js'; text = f.read_text(); m = json.loads(text[text.index(']=') + 2:].rstrip().rstrip(';'))
    back = lambda q: np.frombuffer(base64.b64decode(q[1]), '<i2') / 32767 * q[0]
    q = json.loads((lambda t: t[t.index(']=') + 2:].rstrip().rstrip(';'))((OUT / 'barbell-squat.js').read_text()))
    whole = lambda a: np.vstack([a, [0, 0, 0, 1]])
    frames = lambda v: np.concatenate([back(v[0]).reshape(-1, 3, 3), back(v[1]).reshape(-1, 3, 1)], 2).reshape(-1, 19, 3, 4)
    bar = np.append(back(q['q']['goodBar']).reshape(-1, 3)[0], 1)
    hold = np.linalg.inv(whole(frames(q['m']['good'])[0, 1])) @ bar
    for k in [k for k in m['q'] if k.endswith(('Parts', 'Rigid'))]: del m['q'][k]
    for k, v in m['m'].items(): m['q'][k + 'Bar'] = q16(np.array([(whole(a[1]) @ hold)[:3] for a in frames(v)]))
    for k in ('parts', 'rigid'): m.pop(k, None)
    m['prop'] = 'bar-heavy'; m['eq'] = [{'k': 'still', 'n': 'calf-step', 'at': [0, 0, 0, 0, 0, 0, 1]}, {'k': 'prop', 'n': 'bar-heavy'}]
    f.write_text(HEAD + f'(window.MOVES=window.MOVES||{{}})["{app}"]=' + json.dumps(m, separators=(',', ':')) + ';\n')
    gear(src, 'set-d2299a5a3977', 'calf-step', .3)   # the step only, without the hooks of the rack


def gear(src, name, app='', below=9):
    app = app or name
    f = OUT / f'eq-{app}.js'
    if f.exists(): return
    h = json.loads((src / f'data/equipment/{name}.json').read_text())
    raw = (src / f'data/equipment/{name}.bin').read_bytes()
    get = lambda k, t: np.frombuffer(raw, t, h['layout'][k][1] // np.dtype(t).itemsize, h['layout'][k][0])
    # points that round to the same millimetre become one
    p, i = np.round(get('positions', '<f4').reshape(-1, 3), 3), get('indices', '<u2')
    p, back = np.unique(p, axis=0, return_inverse=True)
    t = back.ravel()[i].reshape(-1, 3)
    t = t[(p[t][:, :, 1] < below).all(1)]
    keep, t = np.unique(t, return_inverse=True); p, t = p[keep], t.reshape(-1, 3)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    f.write_text(HEAD + f'(window.EQ=window.EQ||{{}})["{app}"]=' + json.dumps({'p': q16(p), 'i': b64(t.astype('<u2'))}, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1])
    if sys.argv[2] == '--barcalf':
        barcalf(src, [float(x) for x in sys.argv[3].split(',')]); sys.exit()
    if sys.argv[2] == '--standing':
        # --standing clip standing-clip name shares
        standing(src, *sys.argv[3:6], [float(x) for x in sys.argv[6].split(',')]); sys.exit()
    for a in sys.argv[2:]:
        # clip=name:prop@shares
        a, share = a.split('@')
        name, _, app = a.partition('=')
        app, _, prop = (app or name).partition(':')
        for n in clip(src, name, app, prop, [float(x) for x in share.split(',')]): gear(src, n)
        print(app, (OUT / f'{app}.js').stat().st_size)
