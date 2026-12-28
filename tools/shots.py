"""Makes the pictures in docs/ for README.md, from the example data only.

    python3 build.py && python3 tools/shots.py
"""
import base64, functools, http.server, io, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OPEN = "document.querySelectorAll('dialog[open]').forEach(d=>d.close());"
TH = "document.querySelector('#lang [data-k=th]').click();"
# name, what to do, how long to wait for it
PHONE = [
    ('overview', "showTab('overview')", 2500), ('body', "showTab('body-map')", 2500), ('workout', "showTab('workout')", 2000), ('progress', "showTab('progress')", 9000),
    ('choose', "showTab('workout');$('wchange').click();$('wshelf').querySelector('[data-k=sit]').click()", 1200),
    ('exercise', "openEx({k:'goblet'},null)", 2500),
    ('position', "setTimeout(()=>{const r=[...document.querySelectorAll('#dexb .prow')].find(x=>/Depth/.test(x.textContent));r.open=true;$('dexb').scrollTop+=r.getBoundingClientRect().top-150},400);openEx({k:'goblet'},null)", 2500),
    ('thai', TH + "showTab('workout')", 2000)]
PAGE = """<meta charset=utf-8><style>*{box-sizing:border-box;margin:0}body{width:max-content;background:radial-gradient(120%% 90%% at 50%% 0,#17343a,#0c161a 70%%);padding:72px;display:flex;gap:44px;align-items:center}
.p{padding:11px;border-radius:61px;background:#05090b;box-shadow:0 0 0 1.5px #3a4f56,0 34px 60px -18px rgba(0,0,0,.65)}.p div{width:%(w)dpx;border-radius:50px;overflow:hidden;background:#0c161a}.p img{display:block;width:100%%}
.d{padding:12px;border-radius:26px;background:#05090b;box-shadow:0 0 0 1.5px #3a4f56,0 34px 60px -18px rgba(0,0,0,.65)}.d img{display:block;width:1180px;border-radius:14px}</style>%(b)s"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
uri = lambda b: 'data:image/png;base64,' + base64.b64encode(b).decode()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])

    def app(w, h, scale, **k):
        g = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, timezone_id='Asia/Bangkok', **k).new_page()
        g.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        g.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
        g.wait_for_timeout(1500)
        return g

    def frame(name, body, width=393):
        g = b.new_page(viewport={'width': 2400, 'height': 100}, device_scale_factor=1.5)
        g.set_content(PAGE % {'w': width, 'b': body})
        g.wait_for_timeout(300)
        im = Image.open(io.BytesIO(g.locator('body').screenshot())).convert('RGB')
        im.save(ROOT / f'docs/{name}.webp', quality=88, method=6)
        print(name, im.size, (ROOT / f'docs/{name}.webp').stat().st_size)
        g.close()

    shot = {}
    g = app(393, 852, 2)
    for name, do, wait in PHONE:
        g.evaluate(OPEN); g.wait_for_timeout(400)
        g.evaluate(do); g.wait_for_timeout(wait)
        shot[name] = f'<div class="p"><div><img src="{uri(g.screenshot())}"></div></div>'
    frame('phones', ''.join(shot[k] for k in ('overview', 'body', 'workout', 'progress')))
    frame('details', ''.join(shot[k] for k in ('choose', 'exercise', 'position', 'thai')))
    g = app(1280, 800, 2)
    g.evaluate("showTab('overview')"); g.wait_for_timeout(2500)
    frame('desktop', f'<div class="d"><img src="{uri(g.screenshot())}"></div>')
    b.close()
