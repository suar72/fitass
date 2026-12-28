"""Finds Thai words that the browser would split wrongly at the end of a line.

    python3 -m pip install "iapp-ai[nlp]" playwright
    python3 build.py && python3 tools/thai_breaks.py

Lays out every Thai sentence of data/th/ in Chromium, one word a line, and compares the breaks with the words that
OpenThai2.0-LATTE-WordSeg-Lite finds (iApp Technology, model CC BY-SA 4.0; it runs on this computer, no key, nothing sent).
Fix a wrong break in WORDS in src/lang.js. The model is only for this check and is not part of the app.
"""
import pathlib, sys
from collections import defaultdict
from iapp_ai.nlp import word_tokenize
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Looked at by hand: the browser is right here, or the break does no harm.
FINE = set((ROOT / 'data/th-breaks-ok.txt').read_text(encoding='utf-8').split())
texts = [l.split('|')[1].replace('#', '5') for f in sorted((ROOT / 'data/th').glob('*.txt')) for l in f.read_text(encoding='utf-8').splitlines()]
JS = """T=>{document.documentElement.lang='th';const d=document.createElement('div');d.style.cssText='width:1px;font:16px sans-serif';document.body.append(d);
return T.map(t=>{t=Lang.hold(t);d.textContent=t;const n=d.firstChild,r=document.createRange();let o='',y=null;
for(let i=0;i<t.length;i++){r.setStart(n,i);r.setEnd(n,i+1);const c=r.getClientRects(),q=c[c.length-1];if(q&&q.width&&y!==null&&q.top>y+4)o+='|';if(q&&q.width)y=q.top;o+=t[i]}
return o.replace(/[\\u2060\\u200b]/g,'').replace(/\\u00a0/g,' ')})}"""
with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.goto((ROOT / 'dist/index.html').as_uri())
    lines = page.evaluate(JS, texts)

bad = defaultdict(list)
for text, line in zip(texts, lines):
    assert line.replace('|', '') == text, text
    cuts, i = set(), 0
    for ch in line:
        if ch == '|':
            cuts.add(i)
        else:
            i += 1
    i, ends = 0, set()
    for w in word_tokenize(text):
        inside = sorted(c for c in cuts if i < c < i + len(w))
        if inside and any('ก' <= c <= '๛' for c in w):
            a = [i, *inside, i + len(w)]
            cut = '|'.join(text[x:y] for x, y in zip(a, a[1:]))
            if cut not in FINE:
                bad[cut].append(text)
        i += len(w)
for cut, where in sorted(bad.items(), key=lambda x: -len(x[1])):
    print(f'{cut}   {len(where)}x   {where[0]}')
print(f'{len(texts)} sentences, {len(bad)} words split in a way the model does not agree with.')
sys.exit(bool(bad))
