"""Stops personal data from being committed. Runs before every commit (see .githooks/pre-commit).

Looks at the files git is about to commit for: anything in private/ or dist-private/, PDFs and spreadsheets,
links or IDs of Google Sheets, e-mail addresses, key files, and, when private/ exists on this computer,
the real values in it (sheet ID, name, scan rows, workout logs).
"""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
git = lambda *a: subprocess.run(['git', '-C', str(ROOT), *a], capture_output=True, check=True).stdout
files = [f for f in git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').decode().split('\0') if f] if '--all' not in sys.argv \
    else [f for f in git('ls-files', '-z').decode().split('\0') if f]

BAD_PATH = re.compile(r'(^|/)(private|dist-private)/|\.(pdf|xlsx?|csv|pem|key|env)$|(^|/)\.env|workout.history.*\.md$', re.I)
RULES = {'a Google Sheet link or ID': r'spreadsheets/d/[\w-]{25,}|sheetId"\s*:\s*"[\w-]{10,}', 'an e-mail address': r'\w@(gmail|hotmail|outlook|icloud|yahoo|student|mahidol)\.[\w.]+', 'a private key': r'-----BEGIN [A-Z ]*PRIVATE KEY'}

exact = {}
own = ROOT / 'private'
if (own / 'config.json').exists():
    exact['your sheet ID'] = [json.loads((own / 'config.json').read_text())['sheetId']]
if (own / 'scans.json').exists():
    S = json.loads((own / 'scans.json').read_text())
    exact['your name'] = list({s['name'] for s in S if s.get('name')})
    exact['a scan of yours'] = [f"{s['date']}\",\"time\":\"{s['time']}" for s in S]
if (own / 'workouts.json').exists():
    W = json.loads((own / 'workouts.json').read_text())[1:]
    exact['a workout of yours'] = [json.dumps(r[15], ensure_ascii=False)[1:-1] for r in W if len(r) > 15 and len(r[15]) > 60]

found = []
for f in files:
    if BAD_PATH.search(f):
        found.append(f'{f}: this kind of file must stay out of the repository')
        continue
    text = git('show', f':{f}').decode('utf-8', 'ignore')
    tight = re.sub(r'\s*([:,])\s*(?=")', r'\1', text)
    found += [f'{f}: contains {what}' for what, rx in RULES.items() if re.search(rx, text)]
    found += [f'{f}: contains {what}' for what, L in exact.items() if any(v and (v.lower() in text.lower() if what == 'your name' else v in text or v in tight) for v in L)]

if found:
    print('Commit stopped, personal data found:\n  ' + '\n  '.join(found))
    sys.exit(1)
print(f'Privacy check passed, {len(files)} files.')
