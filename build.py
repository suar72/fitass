"""Builds FitAss into one folder.

    python3 build.py            dist/          made-up example data (safe to show anyone)
    python3 build.py --private  dist-private/  your own data from private/ (never committed)
"""
import json, pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent
private = '--private' in sys.argv
data = ROOT / ('private' if private else 'example')
out = ROOT / ('dist-private' if private else 'dist')

read = lambda p: (ROOT / p).read_text(encoding='utf-8')
cut = lambda f: read(f'src/{f}').split('if(typeof module')[0]
compact = lambda name: json.dumps(json.loads((data / name).read_text(encoding='utf-8')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')

if not (data / 'config.json').exists():
    sys.exit(f'{data.name}/config.json is missing. See "Your own data" in README.md.')

page = read('src/template.html')
def thai():
    """data/th/*.txt: one sentence a line, English|Thai, with # for each number, month or day."""
    d = {}
    for f in sorted((ROOT / 'data/th').glob('*.txt')):
        for line in f.read_text(encoding='utf-8').splitlines():
            en, th = line.split('|')
            if en.count('#') != th.count('#'):
                sys.exit(f'{f.name}: the numbers do not match in: {line}')
            if en != th:
                d[en] = th
    return json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


parts = {
    '/*PARSER*/': cut('parser.js') + cut('fields.js') + cut('workouts.js'),
    '/*LANG*/': read('src/lang.js').replace('/*TH*/{}', thai()),
    '/*TRAIN*/': read('src/train.js') + read('src/timer.js') + read('src/workout.js') + read('src/progress.js') + read('src/art.js') + read('src/terrain.js') + read('src/scapes.js') + read('src/stretch.js') + read('src/sync.js'),
    '/*SHARES*/{}': read('data/shares.json'),
    '/*HEADS*/{}': read('data/heads.json').strip(),
    '/*POSES*/{}': read('data/poses.json').strip(),
    '/*RANKS*/{}': read('data/ranks.json').strip(),
    '/*LOGMOVES*/{}': read('data/logmoves.json').strip(),
    '/*STEPS*/{}': json.dumps({l.split('|')[0]: l.split('|')[1:] for l in read('data/steps.txt').splitlines()}, separators=(',', ':'), ensure_ascii=False),
    '/*NAMES*/{}': read('data/names.json'),
    '/*MAP*/{w:460,h:920,at:{}}': read('data/map.json'),
    "/*LIB*/{ex:{},prog:{},mus:{},gen:''}": read('data/guide.json'),
    '/*SEEDS*/[]': compact('scans.json'),
    '/*WSEED*/[]': compact('workouts.json'),
}
for mark, text in parts.items():
    if mark not in page:
        sys.exit(f'Marker not found in the source: {mark}')
    page = page.replace(mark, text)
page = page.replace('/*SHEET*/', json.loads((data / 'config.json').read_text())['sheetId'])

shutil.rmtree(out, ignore_errors=True)
shutil.copytree(ROOT / 'public', out)
(out / 'index.html').write_text(page, encoding='utf-8')
print(f'Built {out.name}/ from {data.name}/')
