"""Draws the pictures of body positions that a clip does not show by itself: public/moves/pos-{exercise}_{choice}.webp and data/poses.json.
The figure, its movement and its weights are those of the exercise animation; tools/player/bend.js moves the joints. The body measures 1.82 m.
Needs esbuild and three in node_modules, Pillow and Playwright:  python3 tools/poses.py [exercise ...]"""
import functools, http.server, io, json, math, os, pathlib, subprocess, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
player, skin = (ROOT / 'tools/player/player.ts').read_text(), (ROOT / 'tools/player/skin.ts').read_text()
a = '    this.turn()\n    this.bend()'
assert skin.count(a) == 1 and player.count("from './skin'") == 1 and player.count('    settle() {') == 1
skin = skin.replace(a, '    ;(globalThis as any).EDIT?.(this)\n' + a)
player = player.replace("from './skin'", f"from './_skin{os.getpid()}'").replace('    settle() {', '''    /** One picture. `all` are the edits of every choice of a row, so the frame stays the same when you switch */
    shot(o: any, all: any[]) {
      const F = new Vector3(...(o.from as [number, number, number])).normalize(), r = new Vector3().crossVectors(up, F).normalize(), t = new Vector3().crossVectors(F, r), R = cur.skin.rest
      let a = 9, b = -9, c = 9, d = -9; const see = (x: number, y: number) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) }
      const pose = (e: any) => { const f = typeof e.f === 'number' ? e.f : W.FRAME(cur.skin, e.f); W.MARKS = []; W.PROPS = []; W.EDIT = (s: any) => { W.MARKS = []; W.PROPS = []; e.run(W.BEND.make(s)) }; clock = f; form = e.form || { good: 1 }; cur.skin.pose(f, form); return f }
      for (const e of all) { pose(e); const P = cur.skin.points; for (let i = 0; i < P.length / 3; i++) if (R[3 * i + 1] > (o.low || 0)) see(P[3 * i] * r.x + P[3 * i + 1] * r.y + P[3 * i + 2] * r.z, P[3 * i] * t.x + P[3 * i + 1] * t.y + P[3 * i + 2] * t.z); for (const m of W.MARKS) for (const p of m.p) see(p[0] * r.x + p[1] * r.y + p[2] * r.z, p[0] * t.x + p[1] * t.y + p[2] * t.z) }
      const f = pose(o), tall = Math.max(d - c, (b - a) * .75) * (o.pad || 1.1), C = r.clone().multiplyScalar((a + b) / 2).addScaledVector(t, (c + d) / 2)
      const M = cur.M, parts = M.parts; if (o.bare) cur.eq0 = cur.eq, cur.eq = cur.eq.filter((e: any) => e.k === 'prop'), M.parts = []
      M.parts = [...(M.parts || []), ...W.PROPS]; sweep = 9; shown = -1; yaw = 0; cam = { c: [C.x, C.y, C.z], f: [F.x, F.y, F.z], h: tall, w: tall * 4 / 3 }; draw(); M.parts = parts; if (o.bare) cur.eq = cur.eq0
      const Q = W.BEND.make(cur.skin); return { f, tall, wrist: [Q.wrist('L'), Q.wrist('R')], twist: [Q.twist('L'), Q.twist('R')], foot: [Q.point('L'), Q.point('R')], marks: W.MARKS.map((m: any) => ({ ...m, p: m.p.map((p: number[]) => { const q = new Vector3(...(p as [number, number, number])).sub(C); return [220 + q.dot(r) / tall * 330, 165 - q.dot(t) / tall * 330] }) })) }
    },
    settle() {''', 1)
tmp = [ROOT / f'tools/player/_poses{os.getpid()}.ts', ROOT / f'tools/player/_skin{os.getpid()}.ts']
tmp[0].write_text(player); tmp[1].write_text(skin)
try:
    js = subprocess.run([str(ROOT / 'node_modules/.bin/esbuild'), str(tmp[0]), '--bundle', '--format=iife', '--log-level=error'], capture_output=True, text=True, check=True, cwd=ROOT).stdout
finally:
    for t in tmp: t.unlink()
G = {**json.loads((ROOT / 'data/guide.json').read_text())['ex'], **json.loads((ROOT / 'data/logmoves.json').read_text())['ex']}
only, DREW = sys.argv[1:], set()


def overlay(marks):
    """Angles, lines and distances as SVG, in the style of the other position pictures"""
    out = []
    for m in marks:
        p = m['p']; k = m['k']
        if k == 'angle':
            (ox, oy), a, b = p; ends = [(ox + (x - ox), oy + (y - oy)) for x, y in (a, b)]; s, e = (math.atan2(y - oy, x - ox) for x, y in ends)
            d = (e - s + math.pi) % (2 * math.pi) - math.pi; R = min(math.dist((ox, oy), q) for q in ends) * .62; mid = s + d / 2; tx, ty = ox + math.cos(mid) * (R + 24), oy + math.sin(mid) * (R + 24) + 5
            out.append(f'<path d="M{a[0]:.0f} {a[1]:.0f}L{ox:.0f} {oy:.0f}L{b[0]:.0f} {b[1]:.0f}" stroke="#9bf3da"/><path d="M{ox + R * math.cos(s):.1f} {oy + R * math.sin(s):.1f}A{R:.0f} {R:.0f} 0 0 {int(d > 0)} {ox + R * math.cos(e):.1f} {oy + R * math.sin(e):.1f}" stroke="#9bf3da" stroke-width="2.5"/>' + (f'<text x="{tx:.0f}" y="{ty:.0f}" text-anchor="middle">{m["t"]}</text>' if m.get('t') else ''))
        elif k == 'line': out.append(f'<path d="M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in p) + '" stroke="#9bf3da" stroke-dasharray="5 5"/>')
        elif k == 'ring': out.append(f'<circle cx="{p[0][0]:.1f}" cy="{p[0][1]:.1f}" r="13" stroke="#9bf3da" stroke-width="2.5"/>')
        elif k == 'path':
            c = '#5cdcc2' if m['t'] == 'good' else '#ff8f7d'; line = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in p[1:]); x, y = p[0]
            out.append(f'<path d="{line}" stroke="#0c161a" stroke-width="11" stroke-linejoin="round"/><path d="{line}" stroke="{c}" stroke-width="5" stroke-linejoin="round"/><circle cx="{x:.1f}" cy="{y:.1f}" r="9" fill="{c}" stroke="#0c161a" stroke-width="3"/>')
        elif k == 'span':
            (x0, y0), (x1, y1) = p; d = math.dist(*p) or 1; nx, ny = -(y1 - y0) / d * 6, (x1 - x0) / d * 6
            out.append(f'<path d="M{x0:.0f} {y0:.0f}L{x1:.0f} {y1:.0f}M{x0 - nx:.0f} {y0 - ny:.0f}L{x0 + nx:.0f} {y0 + ny:.0f}M{x1 - nx:.0f} {y1 - ny:.0f}L{x1 + nx:.0f} {y1 + ny:.0f}" stroke="#9bf3da"/>' + (f'<text x="{(x0 + x1) / 2:.0f}" y="{y0 - 12 if m.get("over") else max(y0, y1) + 22:.0f}" text-anchor="middle">{m["t"]}</text>' if m.get('t') else ''))
    return ''.join(out)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'public')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
file = ROOT / 'data/poses.json'
marks = json.loads(file.read_text()) if file.exists() and only else {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    g = b.new_page(viewport={'width': 440, 'height': 330}, device_scale_factor=2)
    g.on('pageerror', lambda e: print('ERR', e))
    g.goto(f'http://127.0.0.1:{srv.server_port}/moves/LICENSES.txt'); g.set_content('<body style="margin:0;background:transparent"><div id=h style="width:440px;height:330px;position:relative"></div><style>canvas{position:absolute;inset:0;width:100%;height:100%}')
    g.add_script_tag(content='window.MOVES=window.MOVES||{};window.RIGS=window.RIGS||{};window.EQ=window.EQ||{};')
    for r in ['rig-*.js', 'eq-*.js']:
        for q in (ROOT / 'public/moves').glob(r): g.add_script_tag(url=f'/moves/{q.name}')
    for q in ['bend.js', 'poses.js']: g.add_script_tag(content=(ROOT / 'tools/player' / q).read_text())
    g.add_script_tag(content=js)
    # the same bar with plates of 20 cm: a full plate seen from the side hides the body
    g.evaluate('''()=>{for(const n of ['bar','bar-heavy','bar-light']){const E=EQ[n],[s,d]=E.p,a=new Int16Array(Uint8Array.from(atob(d),c=>c.charCodeAt(0)).buffer),v=a.slice();for(let i=0;i<a.length;i+=3){const y=a[i+1]/32767*s,z=a[i+2]/32767*s,r=Math.hypot(y,z);if(r>.045){const k=(.045+(r-.045)*.31)/r;v[i+1]=a[i+1]*k;v[i+2]=a[i+2]*k}}let b='';for(const c of new Uint8Array(v.buffer))b+=String.fromCharCode(c);EQ[n+'-small']={...E,p:[s,btoa(b)]}}}''')
    g.evaluate('window.PL=MovePlayer(h)')
    for row, (k, names) in g.evaluate('Object.fromEntries(Object.entries(POSES).map(([r,o])=>[r,[o.ex,Object.keys(o.S)]]))').items():
        if only and k not in only and row not in only: continue
        mv = G[k]['id']; small = g.evaluate('r=>!!POSES[r].small', row)
        if not g.evaluate('k=>!!MOVES[k]', mv): g.add_script_tag(url=f'/moves/{mv}.js')
        if small: g.evaluate("mv=>{if(!MOVES[mv+'~'])MOVES[mv+'~']={...MOVES[mv],eq:MOVES[mv].eq.map(e=>/^bar/.test(e.n)?{...e,n:e.n+'-small'}:e)}}", mv); mv += '~'
        g.evaluate('async mv=>{window.EDIT=null;PL.load(mv);PL.play(false);await new Promise(r=>setTimeout(r,250))}', mv)
        for n in names:
            o = g.evaluate('([r,n])=>{const P=POSES[r],A=Object.entries(P.S).map(([k,run])=>({f:(P.F||{})[k]||P.f,run,form:(P.form||{})[k]})),q=PL.shot({...P,f:(P.F||{})[n]||P.f,run:P.S[n],form:(P.form||{})[n],S:0},A);window.EDIT=null;return q}', [row, n]); g.wait_for_timeout(150)
            Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(ROOT / f'public/moves/pos-{row}_{n}.webp', quality=80, method=6)
            print(row, n, 'frame', o['f'], f"{o['tall']:.2f} m", 'wrists', o['wrist'], 'twist', o['twist'], 'foot', o['foot'])
            assert all(-12 <= t <= 110 for t in o['twist']) and all(abs(w[0]) <= 32 for w in o['wrist']), f'{row}_{n}: the forearm or wrist is bent further than a real one goes'
            assert all(-55 <= t <= 48 for t in o['foot']), f'{row}_{n}: an ankle is bent further than a real one goes'
            DREW.add(f'{row}_{n}'); marks[f'{row}_{n}'] = overlay(o['marks'])
    b.close()
done = {k for k, v in marks.items() if k in DREW}; now = json.loads(file.read_text()) if file.exists() and only else {}; marks = {**now, **{k: marks[k] for k in done}}   # others may have drawn in the meantime
marks = {k: v for k, v in marks.items() if (ROOT / f'public/moves/pos-{k}.webp').exists()}
file.write_text(json.dumps(marks, separators=(',', ':'), ensure_ascii=False, sort_keys=True) + '\n')
