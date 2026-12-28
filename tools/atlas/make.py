"""Makes public/moves/map.webp (figure and one layer per muscle) and data/map.json (where each layer sits).
Needs esbuild and three in node_modules at the repository root, Pillow and Playwright."""
import base64, functools, http.server, io, json, pathlib, subprocess, sys, threading
import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import dijkstra
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE, FRAME = (sys.argv[1:] + ['dumbbell-lateral-raise', '0'])[:2] if len(sys.argv) > 2 else ('dumbbell-lateral-raise', 0)
CW, CH = 460, 920
js = subprocess.run([str(ROOT / 'node_modules/.bin/esbuild'), str(ROOT / 'tools/atlas/atlas.ts'), '--bundle', '--format=iife', '--log-level=error'], capture_output=True, text=True, check=True, cwd=ROOT).stdout
EX = json.loads((ROOT / 'data/guide.json').read_text())['ex']
# each muscle, from an exercise that carries it as its own group (guide key, group number)
PICK = {'Chest': ('chestpress', 1), 'Front Delts': ('front', 1), 'Side Delts': ('lateral', 1), 'Rear Delts': ('mrear', 1), 'Traps': ('pulldown', 5), 'Upper Back': ('mrear', 2), 'Lats': ('pulldown', 1), 'Lower Back': ('deadlift', 3),
        'Biceps': ('pulldown', 4), 'Triceps': ('kick', 1), 'Forearms': ('apull', 5), 'Core': ('mcrunch', 1), 'Obliques': ('mcrunch', 2), 'Quads': ('squat', 1), 'Glutes': ('squat', 2), 'Hamstrings': ('legcurl', 1), 'Adductors': ('squat', 3), 'Abductors': ('rdl', 4), 'Calves': ('legcurl', 2)}
names = {m: (EX[k]['id'], g) for m, (k, g) in PICK.items()}


def regions(m):
    """Grows each muscle from its own region over the skin. Steps across a groove cost much more, so borders settle in the grooves."""
    P, N, T = np.array(m['points']).reshape(-1, 3), np.array(m['normals']).reshape(-1, 3), np.array(m['tris']).reshape(-1, 3)
    n = len(P); E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    d = P[E[:, 1]] - P[E[:, 0]]; L = np.linalg.norm(d, axis=1) + 1e-9
    groove = np.clip(-((N[E[:, 1]] - N[E[:, 0]]) * d).sum(1) / L, 0, None)  # above 0 where the surface folds inwards
    adj = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); deg = np.asarray(adj.sum(1)).ravel()
    vg = np.zeros(n); np.maximum.at(vg, E[:, 0], groove); np.maximum.at(vg, E[:, 1], groove)
    cost = L * (1 + 26 * np.minimum(1, (vg[E[:, 0]] + vg[E[:, 1]]) * 1.6))
    G = sp.coo_matrix((np.r_[cost, cost], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr()
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; W = {}
    for k, F in m['faces'].items():
        w = np.zeros(n); w[np.unique(np.array([f.split(',') for f in F], int))] = 1
        for _ in range(5): w = (adj @ w) / deg   # only the heart of the region starts the growth
        W[k] = w
    seeds = {k: np.where(w > .93)[0] for k, w in W.items() if k not in ('Abductors',)}
    seeds['Quads'] = np.where((W['Quads'] > .93) & (x > .09))[0]
    seeds['Adductors'] = np.where((x < .055) & (y > .72) & (y < .80) & (x > .02))[0]
    seeds['Traps'] = np.r_[seeds['Traps'], np.where((x < .02) & (N[:, 2] < 0) & (y > 1.33) & (y < 1.50))[0]]
    seeds['Upper Back'] = np.where((W['Upper Back'] > .9) & (x > .085) & (y > 1.24))[0]
    seeds['Lats'] = np.r_[seeds['Lats'], np.where((N[:, 2] < -.2) & (x > .08) & (x < .16) & (y > 1.12) & (y < 1.22))[0]]
    seeds['-'] = np.where((y > 1.565) | (y < .10) | ((x > .25) & (y < .86)) | ((y > .46) & (y < .53) & (N[:, 2] > .1)) | ((N[:, 2] > .3) & (y < .42)))[0]
    keys = list(seeds); D = np.array([dijkstra(G, indices=seeds[k], min_only=True) for k in keys]); lab = D.argmin(0)
    out = {}
    for i, k in enumerate(keys):
        if k == '-': continue
        w = (lab == i).astype(float)
        for _ in range(2): w = .5 * w + .5 * (adj @ w) / deg
        out[k] = w.round(3).tolist()
    return out


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT / 'public')))
threading.Thread(target=sv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page()
    g.goto(f'http://127.0.0.1:{sv.server_port}/moves/LICENSES.txt'); g.add_script_tag(url='/moves/rig-grip-male.js')
    for i in {*(v[0] for v in names.values()), BASE}: g.add_script_tag(url=f'/moves/{i}.js')
    g.add_script_tag(content=js); call = lambda labels: g.evaluate('([a,f,n,w,h,l])=>atlas(a,f,n,w,h,l)', [BASE, int(FRAME), names, CW, CH, labels])
    mesh = call(None); lab = regions(mesh); out = call(lab); b.close()
# which muscle each point of the skin belongs to, for the body on the workout card (0 = none)
own = list(lab); best = np.array([lab[k] for k in own]); m = np.where(best.max(0) > .3, best.argmax(0) + 1, 0).astype('u1')
(ROOT / 'data/muscles.json').write_text(json.dumps({'names': own, 'at': base64.b64encode(m.tobytes()).decode()}, separators=(',', ':')))
np.save('/tmp/mesh_tris.npy', np.array(mesh['tris']))
pic = {k: Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA').resize((CW, CH), Image.LANCZOS) for k, v in out['img'].items()}
cells, index = [], {}
for k, im in pic.items():
    a = im.getchannel('A').point(lambda x: 255 if x > 10 else 0); box = a.getbbox()
    if not box or sum(a.histogram()[200:]) < 260: continue
    cells.append((k, box, im.crop(box)))
cells.sort(key=lambda c: -c[2].height); WID = 1840; x = y = row = 0; place = []
for k, box, im in cells:
    if x + im.width > WID: x, y, row = 0, y + row + 2, 0
    place.append((k, box, im, x, y)); x += im.width + 2; row = max(row, im.height)
sheet = Image.new('RGBA', (WID, y + row))
for k, box, im, x, y in place: sheet.paste(im, (x, y)); index[k] = [x, y, im.width, im.height, box[0], box[1]]
sheet.save(ROOT / 'public/moves/map.webp', quality=84, method=6)
(ROOT / 'data/map.json').write_text(json.dumps({'w': CW, 'h': CH, 'at': index}, separators=(',', ':')))
print(sheet.size, (ROOT / 'public/moves/map.webp').stat().st_size, len(index), 'layers')
