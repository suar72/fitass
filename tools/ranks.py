"""Makes data/ranks.json from the results of OpenPowerlifting (public domain, https://www.openpowerlifting.org):
what lifters of a body weight squat, bench press and deadlift. Each lifter counts once for each body weight, with the best good lift.

    git clone --depth 1 https://github.com/sstangl/openpowerlifting && python3 tools/ranks.py openpowerlifting

Raw lifting only (no suits, shirts or knee wraps), meets from 2015 on, ages 18 to 39 where the age is known."""
import collections, csv, json, pathlib, re, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1])
PCT = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99]
LIFT = {'s': 'Squat', 'b': 'Bench', 'd': 'Deadlift'}
num = lambda s: float(s) if s and re.fullmatch(r'-?\d+(\.\d+)?', s) else None
best = collections.defaultdict(dict); used = collections.Counter(); last = ''
for f in (src / 'meet-data').rglob('entries.csv'):
    meet = f.parent / 'meet.csv'
    date = next(csv.DictReader(meet.open(encoding='utf-8')))['Date']
    if date < '2015':
        continue
    hit = False
    for r in csv.DictReader(f.open(encoding='utf-8')):
        used['rows'] += 1
        sex, bw = r.get('Sex'), num(r.get('BodyweightKg'))
        if sex not in ('M', 'F') or not bw or r.get('Place') in ('DQ', 'DD', 'NS') or not r.get('Name'):
            continue
        age = num(r.get('Age')); by = (r.get('BirthDate') or r.get('BirthYear') or '')[:4]
        if age is None and by.isdigit():
            age = int(date[:4]) - int(by)
        if age is None or not 18 <= age < 40:
            continue
        eq = r.get('Equipment')
        for k, n in LIFT.items():
            if (r.get(n + 'Equipment') or eq) != 'Raw':
                continue
            A = [num(r.get(f'Best3{n}Kg'))] + [num(r.get(f'{n}{i}Kg')) for i in (1, 2, 3)]
            A = [a for a in A if a and a > 0]
            if not A:
                continue
            c = 5 * round(bw / 5); key = r['Name']; d = best[(sex, k, c)]
            d[key] = max(d.get(key, 0), max(A)); hit = True
    if hit:
        last = max(last, date); used['meets'] += 1
out = {'p': PCT, 'to': last, 'n': {}, 'M': {}, 'F': {}}
people = set()
for (sex, k, c), d in sorted(best.items()):
    if len(d) < 1000 or not (45 if sex == 'F' else 55) <= c <= (110 if sex == 'F' else 140):
        continue
    people.update((sex, x) for x in d)
    out[sex].setdefault(k, {})[c] = [round(float(x) * 2) / 2 for x in np.percentile(list(d.values()), PCT)]
    out['n'][f'{sex}{k}{c}'] = len(d)
out['people'] = len(people)
(ROOT / 'data/ranks.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
print(dict(used), 'last', last, 'people', len(people), (ROOT / 'data/ranks.json').stat().st_size)
for k in 'sbd':
    for c in (65, 70, 75, 80): print(k, c, out['n'][f'M{k}{c}'], out['M'][k][c])
# to compare with van den Hoek et al., 2024: the 90th percentile for men of 18 to 35 is 2.83, 1.95 and 3.25 times body weight
print({k: round(float(np.median([v[PCT.index(90)] / c for c, v in out['M'][k].items() if 65 <= c <= 100])), 2) for k in 'sbd'}, {k: list(out[s][k]) for s in 'MF' for k in 'sbd'})
