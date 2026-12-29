"""Draws small pictures of exercises into public/moves/thumbs.webp, in the look of those already there.

    python3 tools/thumbs.py <key> [<key> ...]      keys of data/guide.json; each lands at its place in that list
"""
import functools, http.server, io, json, pathlib, sys, threading, base64
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
EX = json.loads((ROOT / 'data/guide.json').read_text())['ex']
COLS, SIDE = 8, 176
AT = {'carry': .1, 'windmill': .42, 'revlunge': .25, 'cossack': .2, 'ezskull': .5, 'ezcurl': .27, 'ezrev': .3}   # how far into the clip, 0 to 1. The others are taken near the top of the lift
TURN = {'cossack': -.5}               # radians, when the working muscle faces away


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


LOOK = """
const src=WebGLRenderingContext.prototype.shaderSource,ctx=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(t,o){return ctx.call(this,t,Object.assign({},o,{preserveDrawingBuffer:true}))};
WebGLRenderingContext.prototype.shaderSource=function(h,s){
 if(s.includes('uniform float halo'))s=`#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 N;varying vec2 A;varying float Y;uniform float halo;uniform vec3 rest,work;
void main(){if(halo>0.){gl_FragColor=vec4(0.);return;}vec3 n=normalize(N);float k=smoothstep(0.,1.,clamp(A.y,0.,1.));
float d=clamp(dot(n,normalize(vec3(-.35,.62,.70)))*.62+.42,0.,1.);vec3 C=mix(vec3(.30,.50,.56),vec3(.33,.98,.78),k);gl_FragColor=vec4(C*mix(.32,1.02,pow(d,1.35)),1.);}`;
 else if(s.includes('varying vec3 Q;void main(){vec3 n=normalize(cross('))s=`#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 Q;void main(){vec3 n=normalize(cross(dFdx(Q),dFdy(Q)));if(n.z<0.)n=-n;float d=clamp(dot(n,normalize(vec3(-.35,.62,.70)))*.6+.42,0.,1.);gl_FragColor=vec4(vec3(.26,.40,.45)*mix(.4,1.05,d),1.);}`;
 return src.call(this,h,s)}
"""


def main(keys):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'public')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    f = ROOT / 'public/moves/thumbs.webp'
    old, order = Image.open(f).convert('RGBA'), list(EX)
    rows = -(-len(order) // COLS)
    sheet = Image.new('RGBA', (COLS * SIDE, rows * SIDE))
    sheet.paste(old, (0, 0))
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for k in keys:
            e = EX[k]
            g = b.new_page(viewport={'width': 400, 'height': 400}, device_scale_factor=2)
            g.add_init_script(LOOK)
            g.goto(f'http://127.0.0.1:{srv.server_port}/moves/LICENSES.txt')
            g.set_content('<body style="margin:0"><div id="h" style="width:352px;height:352px"></div>')
            for s in ['player', f"rig-{e['rig']}-male", e['id'], *(f'eq-{n}' for n in e['eq'])]: g.add_script_tag(url=f'http://127.0.0.1:{srv.server_port}/moves/{s}.js')
            g.evaluate('([id,at,turn])=>{window.P=MovePlayer(h);P.load(id);P.turn(turn)}', [e['id'], 0, TURN.get(k, 0)])
            g.wait_for_timeout(600)
            text = (ROOT / f"public/moves/{e['id']}.js").read_text()
            frames = len(base64.b64decode(json.JSONDecoder().raw_decode(text[text.index(']=') + 2:])[0]['q']['depth'][1])) // 2
            g.evaluate('f=>P.still(f,1.06)', round(frames * AT.get(k, .45)))
            u = g.evaluate("h.querySelector('canvas').toDataURL()")
            im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
            im = im.resize((SIDE, SIDE), Image.LANCZOS)
            i = order.index(k); x, y = i % COLS * SIDE, i // COLS * SIDE
            sheet.paste(Image.new('RGBA', (SIDE, SIDE)), (x, y))
            sheet.paste(im, (x, y))
            g.close()
    sheet.save(f, quality=86, method=6)
    print(sheet.size, f.stat().st_size)


if __name__ == '__main__': main(sys.argv[1:])
