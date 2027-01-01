"""Makes the pictures in docs/ for README.md, from the example data only.

    python3 build.py && python3 tools/shots.py
"""
import base64, datetime, functools, http.server, io, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
NOW = '2026-06-23T09:41:00+07:00'
OPEN = "document.querySelectorAll('dialog[open]').forEach(d=>d.close());"
TH = "document.querySelector('#lang [data-k=th]').click();"
# name, what to do, how long to wait for it
PHONE = [
    ('overview', "showTab('overview')", 2500), ('body', "showTab('body-map')", 2500), ('workout', "showTab('workout')", 2000), ('progress', "showTab('progress')", 9000),
    ('choose', "showTab('workout');$('wchange').click();$('wshelf').querySelector('[data-k=sit]').click();$('wrows').querySelector('[data-v=stand]').click();$('wshelf').querySelector('[data-k=part]').click();$('wrows').querySelector('[data-v=\"g:core\"]').click();$('wshelf').querySelector('[data-k=sit]').click()", 1200),
    ('exercise', "openEx({k:'deadlift'},null)", 2500),
    ('position', "setTimeout(()=>{const t=document.querySelector('#dexb .ptile img.hand').closest('.ptile');t.click();$('dexb').scrollTop+=document.querySelector('#dexb .ph').getBoundingClientRect().top-158},400);openEx({k:'row'},null)", 2500),
    ('thai', TH + "showTab('workout')", 2000)]
# a workout while it runs, on a page of its own
DURING = [
    ('fit', "W.mute=true;showTab('workout');$('wfit').querySelector('[data-f=time]').click()", 1500), ('pushup', "openEx({k:'pushup'},null)", 2800),
    ('rest', "W.pick={k:'u',id:'t'};W.on=Math.floor(nowNo());W.own.push({id:'t',n:'Floor',L:[{k:'pushup',s:3},{k:'plank',s:2},{k:'bridge',s:2}]});W.t='free';workout();$('wstart').click();setTimeout(()=>$('tmgo').click(),900)", 4000),
    ('log', "for(let i=0;i<4;i++)$('tmgo').click();$('dex').close();$('wlog').click()", 1500)]
# the same space on every side, and between the phones
PAGE = """<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box;margin:0}html,body{width:max-content;height:max-content}body{background:radial-gradient(120%% 90%% at 50%% 0,#17343a,#0c161a 70%%);padding:56px;display:flex;gap:56px}
.s{position:absolute;inset:0 0 auto;height:54px;width:auto!important;border-radius:0!important;background:none!important;color:#e8f3f1;font:600 16px Inter,sans-serif}.s i{position:absolute;left:50%%;top:12px;width:112px;height:32px;margin-left:-56px;border-radius:99px;background:#05090b}.s b{position:absolute;left:48px;top:18px;font-weight:600}.s svg{position:absolute;right:38px;top:20px;width:62px;height:16px}
.p{padding:11px;border-radius:61px;background:#05090b;box-shadow:0 0 0 1.5px #3a4f56,0 18px 36px -14px rgba(0,0,0,.6)}.p>div{position:relative;width:%(w)dpx;border-radius:50px;overflow:hidden;background:#0c161a}.p img{display:block;width:100%%}
.d{padding:12px;border-radius:26px;background:#05090b;box-shadow:0 0 0 1.5px #3a4f56,0 18px 36px -14px rgba(0,0,0,.6)}.d img{display:block;width:1180px;border-radius:14px}</style>%(b)s"""

BAR = '<div class="s"><b>9:41</b><i></i><svg viewBox="0 0 62 16" fill="#e8f3f1"><rect x="0" y="9" width="3" height="5" rx="1"/><rect x="5" y="6.500" width="3" height="7.500" rx="1"/><rect x="10" y="4" width="3" height="10" rx="1"/><rect x="15" y="1.500" width="3" height="12.500" rx="1"/><rect x="33.500" y="2" width="24" height="12" rx="4" fill="none" stroke="#e8f3f1" stroke-opacity=".5"/><rect x="35.500" y="4" width="20" height="8" rx="2.300"/><rect x="59" y="6" width="1.600" height="4" rx=".8" opacity=".5"/></svg></div>'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
uri = lambda b: 'data:image/png;base64,' + base64.b64encode(b).decode()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])

    def app(w, h, scale, **k):
        g = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, timezone_id='Asia/Bangkok', **k).new_page()
        g.clock.install(time=datetime.datetime.fromisoformat(NOW))   # the day after the last entry of the example, so no real date shows
        g.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        if w < 700: g.context.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 54, 'bottom': 24}})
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
        shot[name] = f'<div class="p"><div><img src="{uri(g.screenshot())}">{BAR}</div></div>'
    frame('phones', ''.join(shot[k] for k in ('overview', 'body', 'workout', 'progress')))
    frame('details', ''.join(shot[k] for k in ('choose', 'exercise', 'position', 'thai')))
    g = app(393, 852, 2)
    for name, do, wait in DURING:
        g.evaluate(OPEN); g.wait_for_timeout(400)
        g.evaluate(do); g.wait_for_timeout(wait)
        shot[name] = f'<div class="p"><div><img src="{uri(g.screenshot())}">{BAR}</div></div>'
    frame('workout', ''.join(shot[k] for k in ('fit', 'pushup', 'rest', 'log')))
    g = app(1280, 752, 2)
    g.evaluate("showTab('overview')"); g.wait_for_timeout(2500)
    frame('desktop', f'<div class="d"><img src="{uri(g.screenshot())}"></div>')
    b.close()
