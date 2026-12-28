"""Body figure that follows the scan, made from the exercise model (TalktoFit, MIT). Writes public/bodyfit.js.

1. The model is read standing in the anatomical position (palms forward, thumbs out) and set to the height of the made-up scan in example/scans.json.
2. Each point knows its part (arm, leg, trunk) and its distance from the bone in the middle of that part.
3. 13 controls move the surface: 7 change girth (trunk, waist, hips, each arm and leg), 6 change muscle shape
   (each arm and leg, trunk, and how clearly the muscles show at a given body fat).
4. The 7 girth controls are solved so that litres and tape measures match the scan. The page solves the same way for real scans.
"""
import base64, json, math, pathlib, re, sys
import numpy as np
from scipy import sparse
ROOT = pathlib.Path(__file__).resolve().parents[2]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
raw = lambda s, t: np.frombuffer(base64.b64decode(s), t)

def model():
    s = (ROOT/'public/moves/rig-palm-male.js').read_text(); R = json.JSONDecoder().raw_decode(s, s.index('={"joints"') + 1)[0]
    f = lambda q: raw(q[1], '<i2').astype(float)/32767*q[0]
    J, spans, bones, xyz, w, T = R['joints'], raw(R['spans'], 'u1'), raw(R['bones'], 'u1'), f(R['xyz']).reshape(-1, 3), f(R['w']), raw(R['indices'], '<u2').astype(int).reshape(-1, 3)
    H = 1.82; rot = [np.eye(3)]*len(J); org = np.zeros((len(J), 3))
    for i, n in enumerate(J):
        if n.startswith('grip'):
            s_ = -1 if n.endswith('L') else 1; al = np.array([s_*.38, -1, .12]); al /= np.linalg.norm(al); sd = np.cross(al, [0, 0, -1]); sd /= np.linalg.norm(sd)
            rot[i] = np.stack([sd, al, np.cross(sd, al)], 1); org[i] = np.array([s_*.212, .52, -.004])*H + rot[i]@np.array([0, .09, 0])
    own = np.repeat(np.arange(len(spans)), spans); sw = np.zeros(len(spans)); np.add.at(sw, own, w); w = w/sw[own]; xyz = xyz/sw[own][:, None]
    P = np.zeros((len(spans), 3)); np.add.at(P, own, np.einsum('kij,kj->ki', np.stack(rot)[bones], xyz) + org[bones]*w[:, None])
    W = np.zeros((len(spans), len(J))); np.add.at(W, (own, bones), w)
    return P, T, W, J

P, T, W, J = model(); n = len(P)
if __name__ == '__main__' and '--look' in sys.argv:
    print(n, len(T), P.min(0), P.max(0)); print({j: np.round((P*W[:, [i]]).sum(0)/W[:, i].sum(), 3).tolist() for i, j in enumerate(J)})
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); print('edges used', np.unique(c, return_counts=True), 'unused points', n-len(np.unique(T)))
    sys.exit()

EXA = json.loads((ROOT/'example/scans.json').read_text())[0]; H = EXA['height']/100; P = P*(H/1.82)
ix = lambda *k: [i for i, j in enumerate(J) if j.startswith(k)]
E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(len(E)*2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1
L = sparse.diags(1/np.asarray(A.sum(1)).ravel())@A
def soft(x, k, lam=.5):
    for _ in range(k): x = x + lam*(L@x - x)
    return x
ramp = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
left = P[:, 0] < 0; x, y, z = P.T
arm, leg = soft(W[:, ix('upper', 'fore', 'grip')].sum(1), 6), soft(W[:, ix('thigh', 'shin', 'foot')].sum(1), 6); trunk = np.clip(1-arm-leg, 0, 1)
hand, foot, head = W[:, ix('grip')].sum(1), W[:, ix('foot')].sum(1), ramp(y, .845*H, .875*H)*(arm < .5)
PART = [(arm > .5) & left, (arm > .5) & ~left, (leg > .5) & left, (leg > .5) & ~left]

# the middle of each part, slice by slice along its bone
def middle(sel, along, bins=36):
    a = along[sel]; q = P[sel]; g = np.linspace(a.min(), a.max(), bins); c = []
    for t in g:
        m = np.abs(a-t) < (g[1]-g[0])*1.2; c.append((q[m].min(0)+q[m].max(0))/2 if m.sum() > 3 else np.full(3, np.nan))
    c = np.array(c); ok = ~np.isnan(c[:, 0])
    c = np.stack([np.interp(g, g[ok], c[ok, k]) for k in range(3)], 1)
    for _ in range(6): c[1:-1] = (c[:-2]+2*c[1:-1]+c[2:])/4
    return lambda t: np.stack([np.interp(t, g, c[:, k]) for k in range(3)], 1)
def radial(P):
    R = np.zeros((n, 3)); c = middle((trunk > .6) & (y < .84*H), y)(y); c[:, 0] = 0; c[:, 1] = y; R += trunk[:, None]*(P-c)
    for s in (-1, 1):
        side = left if s < 0 else ~left; d = np.array([s*.106, -.262, .025]); d /= np.linalg.norm(d); a = P@d
        for w, t, dr in ((arm, a, d), (leg, y, np.array([0, 1., 0]))):
            c = middle((w > .7) & side, t)(t); v = P-c; v -= np.outer(v@dr, dr); R += (w*side)[:, None]*v
    return soft(R, 8)
hang = np.array([.106, -.262, .025]); hang /= np.linalg.norm(hang)
down = np.abs(x)*hang[0]+y*hang[1]+z*hang[2]; wrist = ramp(down, np.quantile(down[arm > .5], .62), np.quantile(down[arm > .5], .80))
# the same body with its muscles smoothed over: the surface that bends least while staying close to the model
from scipy.sparse.linalg import splu
keep = np.clip(hand*1.6+foot*1.4+head*1.5, 0, 1); G = sparse.identity(n)-L
sm = splu((sparse.diags(1+400*keep)+900*(G.T@G)).tocsc()).solve((1+400*keep)[:, None]*P); D = (P-sm)*(1-soft(keep, 4))[:, None]
bell = lambda c, s: np.exp(-((y/H-c)/s)**2)

def fields(P):
    """How far each point moves for one unit of each control, in metres."""
    R = radial(P); F = []
    F.append(R*(.12*trunk*(1-.85*head)*(1-.45*bell(.60, .085)))[:, None])
    front = np.where(z > middle((trunk > .6) & (y < .84*H), y)(y)[:, 2], 1.25, .55)
    F.append(R*(.14*trunk*bell(.60, .085))[:, None]*np.stack([np.ones(n), 0*x, front], 1))
    body = np.stack([x, 0*x, P[:, 2]-middle((trunk > .6) & (y < .84*H), y)(y)[:, 2]], 1); F.append(soft(body, 4)*(.10*(trunk+.85*leg)*bell(.495, .05))[:, None])
    for w, taper in ((arm, 1-.8*wrist), (leg, 1-.55*ramp(-y, -.12*H, -.05*H))):
        for side in (left, ~left): F.append(R*(.12*w*side*taper)[:, None])
    belly = {'arm': (1-wrist), 'leg': ramp(y, .1*H, .2*H)}
    for w, b in ((arm, belly['arm']), (leg, belly['leg'])):
        for side in (left, ~left): F.append((D*.45+R*.05*b[:, None])*(w*side)[:, None])
    F.append((D*.45+R*(.05*bell(.76, .07))[:, None])*trunk[:, None])
    F.append(D*.36)
    return np.array([soft(f, 2) for f in F])

def girth(P, h, use):
    e = E[use[E].all(1)]; a, b = P[e[:, 0]], P[e[:, 1]]; c = (a[:, 1] < h) != (b[:, 1] < h); a, b = a[c], b[c]; t = ((h-a[:, 1])/(b[:, 1]-a[:, 1]))[:, None]; q = (a+t*(b-a))[:, [0, 2]]
    from scipy.spatial import ConvexHull
    return ConvexHull(q).area*100
TP = [np.array([T[(m[T].sum(1) >= 2)]]).reshape(-1, 3) for m in PART]
def litres(P, t):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); k = e[:, 0]*n+e[:, 1]; r = e[:, 1]*n+e[:, 0]; rim = e[~np.isin(k, r)]
    o = P[np.unique(rim)].mean(0) if len(rim) else P.mean(0); a, b, c = P[t[:, 0]]-o, P[t[:, 1]]-o, P[t[:, 2]]-o
    v = np.einsum('ij,ij->', a, np.cross(b, c))/6
    if len(rim):  # the lid: every rim edge turned round, joined to the middle, adds nothing, as the middle is the origin
        pass
    return v*1000
measure = lambda P: np.array([litres(P, T), girth(P, .605*H, arm < .5), girth(P, .495*H, arm < .5)]+[litres(P, t) for t in TP])

K = ['la', 'ra', 'll', 'rl']; lit = lambda q: q['lean']['v']/1.1+q['fat']['v']/.9; cl = lambda v, a: max(-a, min(a, v))
want = np.array([EXA['lbm']['v']/1.1+EXA['bfm']['v']/.9, EXA['abd'], EXA['abd']/EXA['whr']['v']]+[lit(EXA['seg'][k]) for k in K])
expl = [cl(.6*(r['v']-(r['lo']+r['hi'])/2)/((r['hi']-r['lo'])/2), 1) for r in (EXA['seg'][k]['lean'] for k in K+['tr'])]+[cl((20-EXA['bf']['v'])/8, 1)]
print('model', np.round(measure(P), 2)); print('want ', np.round(want, 2))
Q = P-D*.70  # muscles show about a third as clearly as on the athletic model at the example's 21% body fat
for _ in range(14):
    F = fields(Q)[:7]; m0 = measure(Q); Ja = np.stack([(measure(Q+.05*f)-m0)/.05 for f in F], 1); step = np.linalg.solve(Ja.T@Ja+1e-3*np.eye(7), Ja.T@(want-m0)); step = np.clip(step, -.7, .7); Q = Q+np.tensordot(step, F, 1)
print('fit  ', np.round(measure(Q), 2)); F = fields(Q); m0 = measure(Q)
jac = np.stack([(measure(Q+.2*f)-measure(Q-.2*f))/.4 for f in F], 1); JB, JE = jac[:, :7], jac[:, 7:]
M = np.linalg.solve(JB.T@JB+2e-3*np.eye(7), JB.T)
out = lambda a: (np.asarray(a)-np.array([0, .6*H, 0]))/H
v = out(Q); scale = .62; f8 = lambda a: np.clip(np.round(a*127), -127, 127).astype('i1')
nrm = np.zeros((n, 3)); fn = np.cross(Q[T[:, 1]]-Q[T[:, 0]], Q[T[:, 2]]-Q[T[:, 0]]); [np.add.at(nrm, T[:, k], fn) for k in range(3)]; nrm /= np.linalg.norm(nrm, axis=1)[:, None]
groove = np.clip(soft((D*nrm).sum(1), 1)/.006, -1, 1)
sc, ds = [], []
for q in F/H: m = np.abs(q).max()/127; sc.append(float('%.6g' % m)); ds.append(np.round(q/m).astype('i1'))
MU = json.loads((ROOT/'data/muscles.json').read_text())  # made by tools/atlas/make.py: the muscle under each point
data = dict(n=n, height=EXA['height'], scale=scale, top=float(np.round(v[:, 1].max(), 4)), shapeScale=sc, M=np.round(M, 6).tolist(), JE=np.round(JE, 6).tolist(), refTargets=np.round(want, 6).tolist(), refExplicit=np.round(expl, 6).tolist(),
    v=b64(np.round(v/scale*32767).astype('<i2')), f=b64(np.stack([f8(np.clip((arm-.5)*2, -1, 1)), f8(np.clip((leg-.5)*2, -1, 1)), f8(groove)], 1)), i=b64(T.astype('<u2')), d=b64(np.array(ds)), muscles=MU['names'], m=MU['at'])
(ROOT/'public/bodyfit.js').write_text('/* Body that follows the scan. The exercise model of TalktoFit 3D Exercises (MIT License, Copyright (c) 2026 Mustafa Cihat Aykas; see moves/LICENSES.txt), reshaped by tools/body/make.py. base = shape of the made-up scan in example/scans.json; shapes = change per unit of each control. */\nwindow.BODYC='+json.dumps(data, separators=(',', ':'))+';\n')
print('file', (ROOT/'public/bodyfit.js').stat().st_size); np.savez('/tmp/body.npz', P=P, Q=Q, T=T, F=F, arm=arm, leg=leg, groove=groove, sm=sm, want=want, M=M, JE=JE)
