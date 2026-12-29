"""Makes data/names.json from the open data of MoveKit (CC BY 4.0, https://github.com/movekit-dev/exercise-database): names and other names of exercises with the muscles they train.
Only the metadata is used, never the watermarked previews. Usage: python3 tools/names.py /path/to/exercise-database"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
M = 'Chest Shoulders Triceps Back Trapezius Biceps Forearms Quadriceps Glutes Hamstrings Adductors Calves Core Neck'.split() + ['Lower Back', 'Tibialis']
SKIP = {'Mobility', 'Stretch', 'Cardio', 'Plyometric'}   # not counted as sets for a muscle


def plain(n):
    """The same in src/train.js: small letters, no plural"""
    n = re.sub(r'[^a-z0-9 ]', ' ', n.lower().replace("'", '').replace('-', ' '))
    return ' '.join(w[:-1] if len(w) > 3 and w.endswith('s') and not w.endswith('ss') else w for w in n.split())


out = {}
for x in json.loads((pathlib.Path(sys.argv[1]) / 'data/exercises.json').read_text())['exercises']:
    code = lambda k: ''.join(chr(97 + M.index(m)) for m in x[k])
    v = code('primaryMuscles') + '|' + code('secondaryMuscles') + ('|x' if SKIP & set(x['movementPattern']) else '')
    for n in [x['name'], *x['aliases']]:
        out.setdefault(plain(n), v)
by = {}
for n, v in sorted(out.items()):
    by.setdefault(v, []).append(n)
(ROOT / 'data/names.json').write_text(json.dumps({v: ','.join(L) for v, L in sorted(by.items())}, separators=(',', ':')) + '\n')
print(len(out), 'names,', (ROOT / 'data/names.json').stat().st_size // 1024, 'KB')
