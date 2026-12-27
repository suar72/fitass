"""Turns clips of TalktoFit 3D Exercises (MIT) into the small files the app loads.

    python3 tools/convert.py <checkout of talktofit-3d-exercises> <clip>[=<name in the app>[:<prop>]] ...

The checkout needs data/clips/<clip>-male.bin, the equipment it names, and motions/sets/*.py for the muscle shares.
A prop after the colon replaces the bar of the clip, for a move that the library draws with another bar.
"""
import base64, json, pathlib, struct, sys
import numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/moves'
HEAD = '/* Motion data from TalktoFit 3D Exercises (https://github.com/cihataykas/talktofit-3d-exercises), MIT License, Copyright (c) 2026 Mustafa Cihat Aykas. Machines from gym3d, MIT License, Copyright (c) 2026 devteamdrew. Converted and reduced. Full licence texts: moves/LICENSES.txt */\n'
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
    if h.get('prop'): eq.append({'k': 'prop', 'n': m['prop']})
    m['eq'] = eq
    (OUT / f'{app}.js').write_text(HEAD + f'(window.MOVES=window.MOVES||{{}})["{app}"]=' + json.dumps(m, separators=(',', ':')) + ';\n')
    return [e['n'] for e in eq]


def gear(src, name):
    f = OUT / f'eq-{name}.js'
    if f.exists(): return
    h = json.loads((src / f'data/equipment/{name}.json').read_text())
    raw = (src / f'data/equipment/{name}.bin').read_bytes()
    get = lambda k, t: np.frombuffer(raw, t, h['layout'][k][1] // np.dtype(t).itemsize, h['layout'][k][0])
    # points that round to the same millimetre become one
    p, i = np.round(get('positions', '<f4').reshape(-1, 3), 3), get('indices', '<u2')
    p, back = np.unique(p, axis=0, return_inverse=True)
    t = back.ravel()[i].reshape(-1, 3)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    f.write_text(HEAD + f'(window.EQ=window.EQ||{{}})["{name}"]=' + json.dumps({'p': q16(p), 'i': b64(t.astype('<u2'))}, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1])
    for a in sys.argv[2:]:
        # clip=name:prop@shares
        a, share = a.split('@')
        name, _, app = a.partition('=')
        app, _, prop = (app or name).partition(':')
        for n in clip(src, name, app, prop, [float(x) for x in share.split(',')]): gear(src, n)
        print(app, (OUT / f'{app}.js').stat().st_size)
