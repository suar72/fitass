"""Draws the pictures of head positions, public/moves/pos-head_*.webp, with the figure of the exercise animations and its head turned about the neck.
Needs esbuild and three in node_modules, Pillow and Playwright:  python3 tools/heads.py"""
import base64, functools, http.server, io, json, pathlib, subprocess, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'tools/player/player.ts').read_text()
a = 'skin.pose(fr, form);'
assert src.count(a) == 1 and src.count('cur.skin.pose(f, form);') == 1
src = src.replace(a, a + ' W.HEAD && W.HEAD(skin);').replace('cur.skin.pose(f, form);', 'cur.skin.pose(f, form); W.HEAD && W.HEAD(cur.skin);')
# seen from the side, close to the upper body; gives where the neck and the top of the head are in the picture
src = src.replace("    settle() {", '''    side(at: number | null, want: any, low: number, all: any[], front: number) {
      const go = (f: number) => { cur.skin.pose(f, form); W.HEAD(cur.skin) }
      W.DEG = 0; let f = Math.floor((at || 0) * (cur.skin.frames - 1))
      if (at === null) { let y = 9; for (let i = 0; i < cur.skin.frames; i++) { go(i); if (W.NECK[0][1] < y - 1e-4) { y = W.NECK[0][1]; f = i } } }
      go(f); const rel = W.REL, pitch = W.PITCH, ahead = new Vector3(W.LOOK[0], 0, W.LOOK[2]).normalize(), deg = (w: any) => w.turn !== undefined ? w.turn : w.rel !== undefined ? rel - w.rel : w.level - pitch
      const ax = W.AX, s = ax[0] > 0 ? 1 : -1, F = new Vector3(ax[0] * s, 0, ax[2] * s).normalize().multiplyScalar(Math.cos(front)).addScaledVector(ahead, Math.sin(front)).setY(.04 + front * .12).normalize(), r = new Vector3().crossVectors(up, F).normalize(), t = new Vector3().crossVectors(F, r)
      const P = cur.skin.points, R = cur.skin.rest; let a = 9, b = -9, c = 9, d = -9
      const see = (p: number[], m = 0) => { const x = p[0] * r.x + p[1] * r.y + p[2] * r.z, y = p[0] * t.x + p[1] * t.y + p[2] * t.z; a = Math.min(a, x - m); b = Math.max(b, x + m); c = Math.min(c, y - m); d = Math.max(d, y + m) }
      // the same frame for every choice of an exercise, so only the head moves when you switch
      const end = () => W.EYE.map((v: number, k: number) => v + W.LOOK[k] * .26)
      for (const w of all) { W.DEG = deg(w); go(f); for (let i = 0; i < P.length / 3; i++) if (R[3 * i + 1] > low) see([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); see(end(), .03) }
      W.DEG = deg(want); sweep = 9; clock = f; shown = -1; go(f); const tip = end(), tall = Math.max(d - c, (b - a) * .75) * 1.08, C = r.clone().multiplyScalar((a + b) / 2).addScaledVector(t, (c + d) / 2); yaw = 0; cam = { c: [C.x, C.y, C.z], f: [F.x, F.y, F.z], h: tall, w: tall * 4 / 3 }; draw()
      const at2 = (p: number[]) => { const q = new Vector3(...(p as [number, number, number])).sub(C); return [Math.round(220 + q.dot(r) / tall * 330), Math.round(165 - q.dot(t) / tall * 330)] }
      return { eye: at2(W.EYE), look: at2(tip), frame: f, deg: Math.round(W.DEG), rel: Math.round(W.REL), tall: +tall.toFixed(2) }
    },
    settle() {''', 1)
tmp = ROOT / 'tools/player/_heads.ts'
tmp.write_text(src)
try:
    js = subprocess.run([str(ROOT / 'node_modules/.bin/esbuild'), str(tmp), '--bundle', '--format=iife', '--log-level=error'], capture_output=True, text=True, check=True, cwd=ROOT).stdout
finally:
    tmp.unlink()

# every exercise with its own movement and equipment: family, moment (0 to 1, or None for the lowest point of the neck)
G = json.loads((ROOT / 'data/guide.json').read_text())['ex']
FAM = {'sq': 'squat frontsq goblet bwsquat sumosq', 'dl': 'deadlift sumodl rdl dbrdl bbrow dbrow kbrow tbar rear kick hinge1', 'bp': 'bench incline dbbench ezskull', 'op': 'military', 'pu': 'pullup apull', 'cr': 'crunch situp bicycle', 'pl': 'plank pushup'}
AT = {'pu': .5, 'sq': None, 'dl': None, 'bp': .5, 'cr': .5, 'pl': 0}
# where the eyes look: `rel` is the angle between the line of sight and the back (90 is straight out from the chest), `level` the angle with the horizon, `turn` a plain turn of the head
WANT = {'sq': {'ok': {'level': -4}, 'down': {'level': -58}, 'up': {'level': 24}}, 'dl': {'ok': {'rel': 90}, 'down': {'rel': 124}, 'up': {'rel': 50}}, 'bp': {'ok': {'rel': 101}, 'lift': {'rel': 134}},
        'cr': {'ok': {'rel': 122}, 'pull': {'rel': 150}, 'up': {'rel': 98}}, 'pl': {'ok': {'rel': 96}, 'down': {'rel': 122}, 'up': {'rel': 52}}, 'op': {'back': {'turn': 16}, 'thru': {'turn': 0}, 'up': {'turn': 44}}, 'pu': {'ok': {'level': 4}, 'up': {'level': 52}}}
# how far down the body the picture goes, in metres above the ground when standing
LOW = {'sq': .30, 'dl': .55, 'bp': .80, 'op': .95, 'pu': .95, 'cr': .35, 'pl': .80}
FRONT = {'sumosq': .75}          # turned towards the front, in radians, where the weight hides behind a leg
S = {f'{k}_{w}': (G[k]['id'], {'back': .25, 'thru': .5}.get(w if f == 'op' else '', .25 if f == 'op' else AT.get(f)), want, .02 if k in FRONT else LOW[f], [x for y, x in WANT[f].items() if f != 'op' or y == w], FRONT.get(k, 0)) for f, ks in FAM.items() for k in ks.split() for w, want in WANT[f].items()}
HOOK = """
window.DEG=0;
window.HEAD=skin=>{const R=skin.rest,P=skin.points,N=skin.normals,n=P.length/3,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  // the neck: middle of the posed ring at its base, and at the top
  const mid=(lo,hi)=>{const s=[0,0,0];let c=0;for(let i=0;i<n;i++)if(R[3*i+1]>lo&&R[3*i+1]<hi&&Math.abs(R[3*i])<.075){for(let k=0;k<3;k++)s[k]+=P[3*i+k];c++}return s.map(v=>v/c)};
  const B=mid(1.52,1.56),top=mid(1.70,1.84);window.NECK=[B,top];
  // chin up is a turn about the axis from ear to ear, whichever way the body faces
  const L=[0,0,0],Q=[0,0,0];let a=0,b=0;for(let i=0;i<n;i++)if(R[3*i+1]>1.62&&R[3*i+1]<1.74){const s=R[3*i];if(s>.05){for(let k=0;k<3;k++)L[k]+=P[3*i+k];a++}else if(s<-.05){for(let k=0;k<3;k++)Q[k]+=P[3*i+k];b++}}
  let ax=L.map((v,k)=>v/a-Q[k]/b);const l=Math.hypot(...ax);ax=ax.map(v=>v/l);window.AX=ax;
  const face=()=>{let e=-1,z=-9,o=-1,y=9;for(let i=0;i<n;i++)if(Math.abs(R[3*i])<.03&&Math.abs(R[3*i+1]-1.725)<.02){if(R[3*i+2]>z){z=R[3*i+2];e=i}if(R[3*i+2]<y){y=R[3*i+2];o=i}}const g=k=>P[3*e+k],h=k=>P[3*o+k],v=[0,1,2].map(k=>g(k)-h(k)),l=Math.hypot(...v);window.EYE=[0,1,2].map(g);window.LOOK=v.map(q=>q/l);const W=mid(1.22,1.30),up=[0,1,2].map(k=>B[k]-W[k]),u=Math.hypot(...up),U=up.map(q=>q/u),K=window.LOOK,dot=U[0]*K[0]+U[1]*K[1]+U[2]*K[2];window.REL=Math.acos(dot)*180/Math.PI;window.PITCH=Math.asin(K[1])*180/Math.PI};
  if(!window.DEG){face();return}const T=-window.DEG*Math.PI/180;
  const rot=(v,t)=>{const c=Math.cos(t),s=Math.sin(t),d=v[0]*ax[0]+v[1]*ax[1]+v[2]*ax[2],x=[ax[1]*v[2]-ax[2]*v[1],ax[2]*v[0]-ax[0]*v[2],ax[0]*v[1]-ax[1]*v[0]];return v.map((q,k)=>q*c+x[k]*s+ax[k]*d*(1-c))};
  for(let i=0;i<n;i++){const y=R[3*i+1];if(y<1.50||Math.abs(R[3*i])>.13)continue;const w=ss(1.51,1.64,y)*(1-ss(.09,.13,Math.abs(R[3*i]))*(y<1.6?1:0));if(!w)continue;
    const p=rot([P[3*i]-B[0],P[3*i+1]-B[1],P[3*i+2]-B[2]],T*w),m=rot([N[3*i],N[3*i+1],N[3*i+2]],T*w);for(let k=0;k<3;k++){P[3*i+k]=p[k]+B[k];N[3*i+k]=m[k]}}face()};
"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'public')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
only = sys.argv[1:]; eyes = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    g = b.new_page(viewport={'width': 440, 'height': 330}, device_scale_factor=2)
    g.on('pageerror', lambda e: print('ERR', e))
    g.goto(f'http://127.0.0.1:{srv.server_port}/moves/LICENSES.txt'); g.set_content('<body style="margin:0;background:transparent"><div id=h style="width:440px;height:330px;position:relative"></div><style>canvas{position:absolute;inset:0;width:100%;height:100%}')
    g.add_script_tag(content=HOOK); g.add_script_tag(content='window.MOVES=window.MOVES||{};window.RIGS=window.RIGS||{};window.EQ=window.EQ||{};')
    for r in (ROOT / 'public/moves').glob('rig-*.js'): g.add_script_tag(url=f'/moves/{r.name}')
    for r in (ROOT / 'public/moves').glob('eq-*.js'): g.add_script_tag(url=f'/moves/{r.name}')
    g.add_script_tag(content=js)
    g.evaluate("window.PL=MovePlayer(h)")
    for name, (mv, at, want, low, every, front) in S.items():
        if only and name.split('_')[0] not in only and name not in only: continue
        if not g.evaluate("k=>!!MOVES[k]", mv): g.add_script_tag(url=f'/moves/{mv}.js')
        out = g.evaluate("""async([mv,at,want,low,every,front])=>{PL.load(mv);PL.play(false);await new Promise(r=>setTimeout(r,250));return PL.side(at,want,low,every,front)}""", [mv, at, want, low, every, front]); print(name, out['frame'], out['deg'], out['rel'], out['tall'])
        g.wait_for_timeout(200)
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True)))
        im.save(ROOT / f'public/moves/pos-head_{name}.webp', quality=80, method=6)
        eyes['head_' + name] = out
    b.close()
# the line of sight, for OV in src/workout.js
for k, o in eyes.items():
    (x0, y0), (x1, y1) = o['eye'], o['look']; d = max(1, ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** .5); ux, uy = (x1 - x0) / d, (y1 - y0) / d; a, b = x0 + ux * 8, y0 + uy * 8; q = f'M{x1 - ux * 9 - uy * 6:.0f} {y1 - uy * 9 + ux * 6:.0f}L{x1} {y1}L{x1 - ux * 9 + uy * 6:.0f} {y1 - uy * 9 - ux * 6:.0f}'
    eyes[k] = f'<path d="M{a:.0f} {b:.0f}L{x1} {y1}" stroke="#9bf3da" stroke-dasharray="4 5"/><path d="{q}" stroke="#9bf3da"/>'
if only: eyes = {**json.loads((ROOT / 'data/heads.json').read_text()), **eyes}
(ROOT / 'data/heads.json').write_text(json.dumps(eyes, separators=(',', ':')) + '\n')