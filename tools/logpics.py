"""Exercises that are only in a log: a page with the animation, steps and mistakes (data/logmoves.json, public/moves/<clip>.js) and a small picture (thumbs-log.webp).
The planner does not use them.

    python3 tools/logpics.py <checkout of talktofit-3d-exercises>

WANT says which clip of the library shows which name in a log, PAGE what its page says. Steps are in our own words after free-exercise-db (Unlicense), ACE and Life Time.
"""
import base64, functools, http.server, io, json, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import convert, thumbs

ROOT = pathlib.Path(__file__).resolve().parent.parent
COLS, SIDE = 8, 176
# clip: names in a log, in small letters. With "(barbell)" behind it, a name counts for that equipment only
WANT = {
    'dumbbell-incline-bench-press': ['incline bench press (dumbbell)', 'dumbbell incline bench press', 'incline dumbbell press'],
    'cable-chest-press': ['cable chest press', 'chest press (cable)'],
    'barbell-curl': ['bicep curl (barbell)', 'barbell curl'],
    'wide-grip-barbell-curl': ['wide grip bicep curl'],
    'barbell-skullcrusher': ['skull crusher (barbell)'],
    'dumbbell-skullcrusher': ['skull crusher'],
    'barbell-close-grip-bench-press': ['close grip bench press'],
    'dumbbell-row-unilateral': ['one arm bent over row', 'one arm dumbbell row'],
    'underhand-barbell-row': ['reverse grip bent over row'],
    'dumbbell-incline-chest-fly': ['incline fly'],
    'dumbbell-upright-row': ['upright row'],
    'dumbbell-single-arm-upright-row': ['one arm upright row'],
    'single-arm-tricep-extension': ['one arm triceps extension', 'one arm tricep extension'],
    'barbell-box-squats': ['box squat'],
    'smith-machine-squat': ['squat (smith machine)'],
    'dumbbell-overhead-squat': ['overhead squat'],
    'barbell-walking-lunge': ['front rack lunge'],
    'forward-lunge': ['lunge (bodyweight)'],
    'bodyweight-hip-abduction': ['hip abduction'],
    'glute-kickback-machine': ['butt blaster'],
    'banded-monster-walk': ['lateral walk'],
    'kettlebell-swing': ['one arm swing', 'kettlebell swing'],
    'single-arm-dumbbell-snatch': ['snatch'],
    'dumbbell-farmer-carry': ["farmer's walk", 'farmers walk'],
    'hollow-body-hold': ['hollow hold'],
    'supermans': ['arch hold', 'superman'],
    'bird-dog': ['bird dog'],
    'v-up': ['jackknife sit up', 'v up'],
    'hanging-knee-raises': ['hanging knee raise'],
    'pallof-press': ['pallof press'],
    'cable-wood-chopper': ['wood chop'],
    'cross-body-hammer-curl': ['cross-body hammer curl'],
    'reverse-grip-barbell-curl': ['reverse bicep curl'],
    'dumbbell-wrist-extension': ['reverse wrist curl'],
    'kettlebell-goblet-curl': ['waiter curl'],
    'arm-circles-front-back': ['arm circles'],
    'elliptical': ['elliptical'],
    'high-knees-running': ['high knees'],
}
# clip: name of the page, kind (as in data/guide.json), steps, note. Steps that data/steps.txt already has are taken from there by name
PAGE = {
    'dumbbell-incline-bench-press': ('Incline Dumbbell Press', 'd2', ['Set the bench to about 30°. Lie back with the dumbbells beside your upper chest and your feet flat.', 'Press them up and slightly together until they are over your shoulders.', 'Lower them slowly, about twice as long as the way up, until they are level with your upper chest.'], ''),
    'cable-chest-press': ('Cable Chest Press', 'm', ['Set both pulleys to chest height. Stand in front of them with a handle in each hand, one foot ahead of the other.', 'Keep your shoulder blades back and your chest up, then press the handles forward and together.', 'Pause with straight arms, then let your hands come back slowly beside your chest.'], 'Palms down all the way, or turned in at the end: both are fine.'),
    'barbell-curl': ('Barbell Curl', 'b', ['Stand tall and hold the bar at shoulder width, palms up, elbows beside your ribs.', 'Curl the bar to about shoulder height. Only your forearms move.', 'Lower it slowly until your arms are straight.'], ''),
    'wide-grip-barbell-curl': ('Wide Grip Bicep Curl', 'b', 'wide grip bicep curl', ''),
    'barbell-skullcrusher': ('Barbell Skull Crusher', 'b', 'skull crusher', ''),
    'dumbbell-skullcrusher': ('Skull Crusher', 'd2', ['Lie on a bench and hold the dumbbells above your shoulders, palms facing each other.', 'Keep your upper arms still and bend your elbows until the weights are beside your head.', 'Straighten your arms.'], ''),
    'barbell-close-grip-bench-press': ('Close Grip Bench Press', 'b', 'close grip bench press', ''),
    'dumbbell-row-unilateral': ('One Arm Bent Over Row', 'd1', ['Take a long step, lean forward with a flat back and rest your free hand on your front thigh.', 'Pull it up beside your waist and keep your upper body still.', 'Lower it until your arm is straight.'], 'You can also rest one hand and one knee on a bench.'),
    'underhand-barbell-row': ('Reverse Grip Bent Over Row', 'b', 'reverse grip bent over row', ''),
    'dumbbell-incline-chest-fly': ('Incline Fly', 'd2', 'incline fly', ''),
    'dumbbell-upright-row': ('Upright Row', 'd2', 'upright row', ''),
    'dumbbell-single-arm-upright-row': ('One Arm Upright Row', 'd1', 'one arm upright row', ''),
    'single-arm-tricep-extension': ('One Arm Triceps Extension', 'd1', 'one arm triceps extension;one arm tricep extension', ''),
    'barbell-box-squats': ('Box Squat', 'b', 'box squat', ''),
    'smith-machine-squat': ('Smith Machine Squat', 'p', ['Set the bar just below shoulder height. Stand under it with the bar across your upper back, not on your neck.', 'Turn the bar to unlock it. Feet about shoulder width apart, toes slightly out.', 'Squat down until your thighs are about level, then push through your whole foot to stand up.'], ''),
    'dumbbell-overhead-squat': ('Overhead Squat', 'b', 'overhead squat', 'The animation shows dumbbells. With a bar the movement is the same.'),
    'barbell-walking-lunge': ('Front Rack Lunge', 'b', ['Rest the bar on the front of your shoulders with your elbows high.', 'Step forward and lower until your back knee nearly touches the floor.', 'Push through the heel of your front foot and bring the back foot forward into the next step.'], 'The animation shows the bar on the upper back. The legs move the same way.'),
    'forward-lunge': ('Bodyweight Lunge', 'w', ['Stand tall with your feet hip width apart.', 'Step forward and lower until your back knee nearly touches the floor.', 'Push through the heel of your front foot to come back up, then change legs.'], ''),
    'bodyweight-hip-abduction': ('Hip Abduction', 'w', ['Lie on your side with your legs straight, one on top of the other.', 'Lift the top leg as far as you can without rolling your hips.', 'Lower it slowly, then change sides after the set.'], ''),
    'glute-kickback-machine': ('Butt Blaster', 'm', ['Lean on the pads with your trunk braced and put one foot on the plate.', 'Push the plate back until your hip is straight, and squeeze for a second.', 'Come back slowly, then change legs after the set.'], ''),
    'banded-monster-walk': ('Lateral Walk', 'w', ['Put a band around your legs, tight enough to pull when your feet are shoulder width apart.', 'Bend your knees a little and take short steps to the side. Keep the band tight.', 'After several steps, go back the other way.'], ''),
    'kettlebell-swing': ('One Arm Swing', 'd1', 'one arm swing', 'The animation shows both hands on the handle. The hips do the same.'),
    'single-arm-dumbbell-snatch': ('One Arm Snatch', 'd1', ['Put the weight between your feet. Push your hips back, keep your back flat and take it with one hand.', 'Drive up fast with your hips and knees and let the weight travel up close to your body.', 'Punch your hand up and finish standing with a straight arm. Lower it with control.'], ''),
    'dumbbell-farmer-carry': ("Farmer's Walk", 'd2', 'farmer s walk;farmers walk', ''),
    'hollow-body-hold': ('Hollow Hold', 'w', ['Lie on your back and press your lower back into the floor.', 'Lift your head, shoulders and legs a little, arms reaching back overhead.', 'Hold and keep breathing. If your lower back lifts, bend your knees.'], ''),
    'supermans': ('Superman', 'w', ['Lie face down with your arms stretched out in front of you.', 'Lift your arms, chest and legs off the floor together and hold for 2 seconds.', 'Lower slowly.'], ''),
    'bird-dog': ('Bird Dog', 'w', ['Kneel on all fours, hands under your shoulders and knees under your hips.', 'Reach one arm forward and the opposite leg back until both are about level. Keep your hips level.', 'Come back slowly, then change sides.'], ''),
    'v-up': ('Jackknife Sit Up', 'w', 'jackknife sit up', ''),
    'hanging-knee-raises': ('Hanging Knee Raise', 'w', 'hanging knee raise', ''),
    'pallof-press': ('Pallof Press', 'm', 'pallof press', ''),
    'cable-wood-chopper': ('Wood Chop', 'm', 'wood chop', ''),
    'cross-body-hammer-curl': ('Cross-Body Hammer Curl', 'd2', 'cross body hammer curl', ''),
    'reverse-grip-barbell-curl': ('Reverse Bicep Curl', 'b', 'reverse bicep curl;reverse curl', ''),
    'dumbbell-wrist-extension': ('Reverse Wrist Curl', 'd2', ['Sit with your forearms on your thighs, palms down, wrists past your knees.', 'Let the weights sink, then bend your wrists up as far as they go.', 'Lower them slowly.'], ''),
    'kettlebell-goblet-curl': ('Waiter Curl', 'd1', ['Hold one weight with both hands in front of you, elbows beside your ribs.', 'Curl it to your chest. Only your forearms move.', 'Lower it slowly until your arms are straight.'], 'The animation shows a kettlebell. With a dumbbell, hold the top end flat on both palms.'),
    'arm-circles-front-back': ('Arm Circles', 'w', 'arm circles', ''),
    'elliptical': ('Elliptical', 'w', ['Step on and start with an easy resistance.', 'Stand tall and push and pull the handles lightly.', 'Add resistance or speed when it feels easy.'], ''),
    'high-knees-running': ('High Knees', 'w', ['Stand tall with your feet hip width apart.', 'Run on the spot and bring each knee up towards your chest, with the opposite arm forward.', 'Land on the balls of your feet and keep your body upright.'], ''),
}
# what to do about a mistake, where the library's label is new or the advice in data/guide.json is for a machine
FIX = {
    'Elbows spread apart': 'Keep the elbows shoulder width apart and pointing at the ceiling.', 'Arms go too low': 'Stop when your hands are level with your chest.',
    'Body leans away': 'Keep the trunk still and move only the leg.', 'Hips roll back': 'Keep one hip straight above the other.', 'Hips roll open': 'Keep both hip bones facing the floor.',
    'Leg stops halfway': 'Push until the hip is straight, and squeeze the glute.', 'Back rounds in the pull': 'Brace and keep the back flat until the weight passes your hips.',
    'Catching with stiff legs': 'Bend the knees a little as the arm locks out.', 'Legs lift only a little': 'Bring the knees at least to hip height.', 'Body swings': 'Wait until you hang still, then lift slowly.',
    'Trunk gives way to the pull': 'Brace the abs and keep your chest facing forward.', 'Forearms lift off the legs': 'Keep the forearms on your thighs and use less weight.',
    'Hanging on the handles': 'Stand tall and hold the handles lightly.', 'Knees stay too low': 'Bring each knee up to about hip height.',
    'Upper back slouches': 'Stand tall with your chest up and your shoulders back.', 'Head drops forward': 'Keep your neck in line with your back.', 'Only half of the way down': 'Lower until the weight is level with your chest.',
    'Chin is pulled to the chest': 'Leave about a fist of space under your chin.', 'Only half of the way': 'Use the whole range you can control, and take weight off if you cannot.', 'Arms do not straighten': 'Straighten the arms fully, with less weight if needed.',
}
FIX_ON = {('single-arm-tricep-extension', 'flare'): 'Keep the upper arm beside your head.', ('dumbbell-incline-bench-press', 'flare'): 'Bring the elbows in to about 45 to 70° from the body.', ('barbell-close-grip-bench-press', 'flare'): 'Keep the elbows close to your body.',
          ('cable-chest-press', 'flare'): 'Keep the elbows a little below your shoulders.', ('v-up', 'arch'): 'Press the lower back down and lower the legs only as far as it stays there.',
          ('dumbbell-row-unilateral', 'swing'): 'Keep your chest facing the floor. If you need to swing, go lighter.'}
AT = {'forward-lunge': .28, 'bird-dog': .25}          # how far into the clip, 0 to 1. The others are taken near the top of the lift
TURN = {}        # radians, when the working muscle faces away


def main(src):
    cat = json.loads((src / 'data/catalog.json').read_text()); cat = cat if isinstance(cat, list) else next(v for v in cat.values() if isinstance(v, list))
    share = {c['id']: [m['share'] for m in c['muscles']] for c in cat}
    muscles = {c['id']: [m['name'] for m in c['muscles'] if m['share'] >= .5] for c in cat}; wrong = {c['id']: c['mistakes'] for c in cat}
    out = ROOT / 'public/moves'
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(thumbs.Quiet, directory=str(ROOT / 'public'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    at, done, ex = {}, [], {}
    guide = json.loads((ROOT / 'data/guide.json').read_text())['ex']; known = {(m[0], m[1]): m[2] for e in guide.values() for m in e['mis']}
    steps = {l.split('|')[0]: l.split('|')[1:] for l in (ROOT / 'data/steps.txt').read_text().splitlines()}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        taken = {e['id'] for e in guide.values()} & set(WANT); assert not taken, f'{taken}: these clips belong to pages of the guide, with changes of their own'
        for clip, names in WANT.items():
            for n in convert.clip(src, clip, clip, '', share[clip]): convert.gear(src, n)
            text = (out / f'{clip}.js').read_text(); m = json.JSONDecoder().raw_decode(text[text.index(']=') + 2:])[0]
            rig = m['rig'].replace('body-', '', 1)
            if not (out / f'rig-{rig}.js').exists(): print('no rig', clip, rig); continue
            g = b.new_page(viewport={'width': 400, 'height': 400}, device_scale_factor=2); bad = []
            g.on('pageerror', lambda e: bad.append(str(e))); g.add_init_script(thumbs.LOOK)
            g.goto(f'http://127.0.0.1:{srv.server_port}/moves/LICENSES.txt'); g.set_content('<body style="margin:0"><div id="h" style="width:352px;height:352px"></div>')
            for s in ['player', f'rig-{rig}', clip, *dict.fromkeys(f"eq-{e['n']}" for e in m['eq'])]: g.add_script_tag(url=f'http://127.0.0.1:{srv.server_port}/moves/{s}.js')
            try: g.evaluate('([id,turn])=>{window.P=MovePlayer(h);P.load(id);P.turn(turn)}', [clip, TURN.get(clip, 0)])
            except Exception as x: print('failed', clip, str(x)[:160]); g.close(); continue
            g.wait_for_timeout(500); frames = len(base64.b64decode(m['q']['depth'][1])) // 2
            g.evaluate('f=>P.still(f,1.06)', round(frames * AT.get(clip, .45)))
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate("h.querySelector('canvas').toDataURL()").split(',')[1]))).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS); g.close()
            if bad: print(clip, bad[:1])
            for n in names: at[n] = clip
            title, kind, how, note = PAGE[clip]; how = steps[how] if isinstance(how, str) else how
            fix = lambda m: FIX_ON.get((clip, m['id'])) or FIX.get(m['label']) or known[(m['id'], m['label'])]
            mu = list(dict.fromkeys('Upper Back' if x == 'Traps' else x for x in muscles[clip]))
            ex[clip] = {'n': title, 'id': clip, 'rig': rig.replace('-male', ''), 'eq': list(dict.fromkeys(e['n'] for e in m['eq'])), 'k': kind, 'log': [title], 'f': '', 'mu': mu, 'cap': False, 'mis': [[x['id'], x['label'], fix(x)] for x in wrong[clip] if x['id'] in m['paths']], 'how': how, 'i': len(done), 'lo': 1, **({'note': note} if note else {})}
            done.append(im)
    rows = -(-len(done) // COLS); sheet = Image.new('RGBA', (COLS * SIDE, rows * SIDE))
    for i, im in enumerate(done): sheet.paste(im, (i % COLS * SIDE, i // COLS * SIDE))
    f = ROOT / 'public/moves/thumbs-log.webp'; sheet.save(f, quality=86, method=6)
    (ROOT / 'data/logmoves.json').write_text(json.dumps({'n': len(done), 'at': at, 'ex': ex}, separators=(',', ':'), ensure_ascii=False) + '\n')
    print(len(done), 'pictures', f.stat().st_size)


if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
