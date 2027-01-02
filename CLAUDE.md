# Notes for Claude

- Never commit anything from `private/` or `dist-private/`, and never weaken `.gitignore` or `tools/check_private.py`. Run `git config core.hooksPath .githooks` after cloning.
- `private/` is absent in a fresh clone. Rebuild it from the user's Google Sheet (ask which sheet), not from this repository.
- Never use real figures, dates or names in code, comments, tests, commit messages or screenshots. Use `example/`.
- Edit `src/`, then `python3 build.py` and `python3 tests/smoke.py`. `dist/` is built, never edited.
- Design: deep teal night theme, mint accent, coral for what needs attention. Nested corners: outer radius = inner radius + gap. No liquid glass library (removed for performance).
- The Workout tab makes the programme. While a workout runs it times rest and holds and keeps the sets on the device, as text to copy (`src/timer.js`). It never writes workouts to the sheet.
- Exercise advice needs a real source. Do not invent any.
- After replacing a squat or deadlift clip, run `node tools/barpath.js`, then `node tools/wrists.js --check`.
- After replacing any other clip, run `node tools/form.js` (straight arms at the end of presses, leg press depth) and `node tools/form.js --check`.
- Open hands: `tools/wrist.py` smooths the wrist of fresh `rig-palm*` files. Exercises with a palm on the floor use the rig `palm-flat` and are listed in `ONFLOOR` or `HEEL` in `tools/form.js`.
- `tools/hands.py` gives fresh rig files their hands; `tools/hand/render.py` draws the grip pictures, with both hands (`two-...`) and one up close for the thumb, one for each instrument (`TOOL` in `src/workout.js` says which exercise uses which).
- After replacing the T-bar row clip, run `node tools/tbar.js`, then `node tools/form.js landmine-t-bar-rows`, then `node tools/tbar.js --handle` (the close handle: a V, with the bar at the bottom): the hands must not turn around the handle. Every position picture must show the equipment of its own exercise (the smoke test checks this).
- The player (`tools/player/player.ts`, build with `tools/player/build.sh`) draws equipment as glass, but solid near the hands. Part colour 1 is rubber, 2 stays glass, 3 is solid all over. Glass takes a depth pass and a colour pass: keep the polygon offset, or plates get holes on an iPhone.
- Exercises that are only in a log get their page and picture from `tools/logpics.py` (`WANT`: which clip, `PAGE`: what it says) into `data/logmoves.json`. They are hidden from lists of `EX`, so the planner does not use them. Names without a clip show the figure with their muscles lit.
- An artifact holds 512 files at most and the page uses all of them. New pictures have to replace or share old ones, or be packed together.
- Keep the credits and `public/moves/LICENSES.txt`.
- After changing Thai in `data/th/`, run `tools/thai_breaks.py` (needs `iapp-ai[nlp]`) and fix wrong breaks in `WORDS` in `src/lang.js`. If the split is right, add it to `data/th-breaks-ok.txt`. The tab bar, workout names and exercise names stay in English.
