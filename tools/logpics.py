"""Small pictures for exercises that are in a log but have no page in the app: public/moves/thumbs-log.webp and data/logpics.json.

    python3 tools/logpics.py <checkout of talktofit-3d-exercises>

WANT says which clip of the library shows which name in a log. The clips themselves are not kept, only the pictures.
"""
import base64, functools, http.server, io, json, pathlib, shutil, sys, tempfile, threading
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import convert, thumbs

ROOT = pathlib.Path(__file__).resolve().parent.parent
COLS, SIDE = 8, 176
# clip: names in a log, in small letters. With "(barbell)" behind it, a name counts for that equipment only
WANT = {
    'dumbbell-incline-bench-press': ['incline bench press (dumbbell)', 'dumbbell incline bench press', 'incline dumbbell press'],
    'cable-chest-press': ['cable chest press', 'chest press (cable)'],
    'barbell-curl': ['bicep curl (barbell)', 'barbell curl'],
    'wide-grip-barbell-curl': ['wide grip bicep curl'],
    'barbell-skullcrusher': ['skull crusher (barbell)'],
    'dumbbell-skullcrusher': ['skull crusher'],
    'barbell-close-grip-bench-press': ['close grip bench press'],
    'dumbbell-row-unilateral': ['one arm bent over row', 'one arm dumbbell row'],
    'underhand-barbell-row': ['reverse grip bent over row'],
    'dumbbell-incline-chest-fly': ['incline fly'],
    'dumbbell-upright-row': ['upright row'],
    'dumbbell-single-arm-upright-row': ['one arm upright row'],
    'single-arm-tricep-extension': ['one arm triceps extension', 'one arm tricep extension'],
    'barbell-box-squats': ['box squat'],
    'smith-machine-squat': ['squat (smith machine)'],
    'dumbbell-overhead-squat': ['overhead squat'],
    'barbell-walking-lunge': ['front rack lunge'],
    'forward-lunge': ['lunge (bodyweight)'],
    'bodyweight-hip-abduction': ['hip abduction'],
    'machine-hip-abduction': ['hip abduction (machine)'],
    'glute-kickback-machine': ['butt blaster'],
    'banded-monster-walk': ['lateral walk'],
    'kettlebell-swing': ['one arm swing', 'kettlebell swing'],
    'single-arm-dumbbell-snatch': ['snatch'],
    'dumbbell-farmer-carry': ["farmer's walk", 'farmers walk'],
    'hollow-body-hold': ['hollow hold'],
    'supermans': ['arch hold', 'superman'],
    'bird-dog': ['bird dog'],
    'v-up': ['jackknife sit up', 'v up'],
    'hanging-knee-raises': ['hanging knee raise'],
    'pallof-press': ['pallof press'],
    'cable-wood-chopper': ['wood chop'],
    'cross-body-hammer-curl': ['cross-body hammer curl'],
    'reverse-grip-barbell-curl': ['reverse bicep curl'],
    'dumbbell-wrist-extension': ['reverse wrist curl'],
    'kettlebell-goblet-curl': ['waiter curl'],
    'arm-circles-front-back': ['arm circles'],
    'elliptical': ['elliptical'],
    'high-knees-running': ['high knees'],
}
AT = {'forward-lunge': .28, 'bird-dog': .25}          # how far into the clip, 0 to 1. The others are taken near the top of the lift
TURN = {}        # radians, when the working muscle faces away


def main(src):
    cat = json.loads((src / 'data/catalog.json').read_text()); cat = cat if isinstance(cat, list) else next(v for v in cat.values() if isinstance(v, list))
    share = {c['id']: [m['share'] for m in c['muscles']] for c in cat}
    tmp = pathlib.Path(tempfile.mkdtemp()); out = tmp / 'moves'; out.mkdir()
    for f in (ROOT / 'public/moves').iterdir():
        if f.name[:4] in ('rig-', 'eq-b', 'eq-g', 'eq-d', 'eq-k', 'eq-s', 'eq-c') or f.name == 'player.js' or f.name == 'LICENSES.txt': shutil.copy(f, out)
    convert.OUT = out
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(thumbs.Quiet, directory=str(tmp))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    at, done = {}, []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for clip, names in WANT.items():
            for n in convert.clip(src, clip, clip, '', share[clip]): convert.gear(src, n)
            text = (out / f'{clip}.js').read_text(); m = json.JSONDecoder().raw_decode(text[text.index(']=') + 2:])[0]
            rig = m['rig'].replace('body-', '', 1)
            if not (out / f'rig-{rig}.js').exists(): print('no rig', clip, rig); continue
            g = b.new_page(viewport={'width': 400, 'height': 400}, device_scale_factor=2); bad = []
            g.on('pageerror', lambda e: bad.append(str(e))); g.add_init_script(thumbs.LOOK)
            g.goto(f'http://127.0.0.1:{srv.server_port}/moves/LICENSES.txt'); g.set_content('<body style="margin:0"><div id="h" style="width:352px;height:352px"></div>')
            for s in ['player', f'rig-{rig}', clip, *dict.fromkeys(f"eq-{e['n']}" for e in m['eq'])]: g.add_script_tag(url=f'http://127.0.0.1:{srv.server_port}/moves/{s}.js')
            try: g.evaluate('([id,turn])=>{window.P=MovePlayer(h);P.load(id);P.turn(turn)}', [clip, TURN.get(clip, 0)])
            except Exception as x: print('failed', clip, str(x)[:160]); g.close(); continue
            g.wait_for_timeout(500); frames = len(base64.b64decode(m['q']['depth'][1])) // 2
            g.evaluate('f=>P.still(f,1.06)', round(frames * AT.get(clip, .45)))
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate("h.querySelector('canvas').toDataURL()").split(',')[1]))).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS); g.close()
            if bad: print(clip, bad[:1])
            for n in names: at[n] = len(done)
            done.append(im)
    rows = -(-len(done) // COLS); sheet = Image.new('RGBA', (COLS * SIDE, rows * SIDE))
    for i, im in enumerate(done): sheet.paste(im, (i % COLS * SIDE, i // COLS * SIDE))
    f = ROOT / 'public/moves/thumbs-log.webp'; sheet.save(f, quality=86, method=6)
    (ROOT / 'data/logpics.json').write_text(json.dumps({'n': len(done), 'at': at}, separators=(',', ':'), ensure_ascii=False) + '\n')
    shutil.rmtree(tmp); print(len(done), 'pictures', f.stat().st_size)


if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
