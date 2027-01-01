# FitAss

A body composition dashboard and workout planner. It reads Evolt 360 scans and a workout log, shows what changed on a 3D figure, and builds a workout programme with animated exercises.

![Overview, Body, Workout and Progress on a phone](docs/phones.webp)

![Choosing a workout, an exercise, how to hold the equipment, and the app in Thai](docs/details.webp)

![Fitting a workout to today, the push up, the rest timer and the log to copy](docs/workout.webp)

![Overview on a computer](docs/desktop.webp)

The pictures show the made-up example person. `tools/shots.py` makes them again.

This repository holds **no personal data**. It builds with made-up figures out of the box.

```sh
python3 build.py                 # dist/, example data
python3 -m http.server -d dist   # open http://localhost:8000
```

## Folders

| Folder | What is in it |
|---|---|
| `src/` | The page (`template.html`) and its scripts |
| `public/` | Files served as they are: 3D bodies, exercise animations, pictures, licences |
| `data/` | Exercise guide and muscle shares |
| `example/` | A made-up person: scans, workouts, empty sheet ID |
| `private/` | Your own data. Ignored by git, only on your computer |
| `docs/` | Pictures for this page |
| `tools/` | Privacy check, guide generator, source of the animation player |
| `tests/` | Smoke test |

## Your own data

Create `private/` with three files in the same shape as those in `example/`:

- `config.json`: the ID of your Google Sheet, `{"sheetId": "..."}`
- `scans.json` and `workouts.json`: a starting copy, shown until the sheet answers

Then run `python3 build.py --private`. The result goes to `dist-private/`, which git also ignores. **Do not put `dist-private/` on a public host**: the data can be read in the page source.

The Google Sheet is the record. Without `private/`, both data files can be made again from its Scans and Workouts tabs.

## Keeping personal data out

Turn the check on once after cloning:

```sh
git config core.hooksPath .githooks
```

Every commit is then checked, and stopped if it holds anything from `private/`, a PDF, a spreadsheet, a sheet link, an e-mail address or a key. To check everything already in the repository: `python3 tools/check_private.py --all`.

The muscles in `public/anatomy.js` (Progress, Muscles, Every muscle in 3D) are [human-muscle-rig](https://github.com/robin38n/human-muscle-rig) by Robin Neubauer, CC BY 4.0, adapted from BodyParts3D, © The Database Center for Life Science, CC BY 4.0. `python3 tools/anatomy/make.py RELEASE REPOSITORY` makes it and `public/stretches.js` (the poses of the stretches; the forward fold and the calf stretch are put together from its parts).

The pictures of head positions (`public/moves/pos-head_*.webp`, `data/heads.json`) are drawn by `tools/heads.py` with the exercise figure.
The other position pictures (`data/poses.json`) are drawn by `tools/poses.py` from `tools/player/poses.js`. After converting a clip, run `node tools/wrists.js`: it straightens wrists that bend further than a real one goes. `node tools/smooth_arms.js` softens the forearm grooves of a fresh rig file, and `sh tools/player/build.sh` builds `public/moves/player.js`.

Strength next to people who compete: `data/ranks.json`, worked out by `tools/ranks.py` from the results of [OpenPowerlifting](https://www.openpowerlifting.org), public domain. Steps in `data/steps.txt` and `src/stretch.js` are in our own words, after [free-exercise-db](https://github.com/yuhonas/free-exercise-db), Unlicense.

The 3D body in `public/bodyfit.js` is the exercise model, brought to the figures of the example person by `python3 tools/body/make.py` (needs numpy and scipy). It takes the shape of a real scan only in the browser.

## Reading the sheet

The page reads and writes Google Sheets through the connector of a Claude artifact. Opened anywhere else, it shows the copy it was built with.

## Credits

See `public/moves/LICENSES.txt` and "About and credits" in the app. Keep both when you change or share this. `data/names.json` is made by `tools/names.py` from the [MoveKit Exercise Database](https://github.com/movekit-dev/exercise-database) (CC BY 4.0, metadata only, never its previews).

## Sync

Home weights, own workouts and the plan are kept on the device and in the private part of the artifact's store (`db` and `user` capabilities, `src/sync.js`). Without them, the page works from the device alone.

## Thai

The Thai is in `data/th/*.txt`, one `English|Thai` a line, with `#` for each number, month or day. Text with no line there stays in English. Names of workouts and exercises, the tab bar and notes on studies are English on purpose. `src/lang.js` swaps the text and keeps words the browser would break wrongly in one piece. `tools/thai_breaks.py` checks the line breaks with [OpenThai2.0-LATTE-WordSeg-Lite](https://huggingface.co/iapp/OpenThai2.0-LATTE-WordSeg-Lite) by iApp Technology (CC BY-SA 4.0). The model is used for checking only and is not shipped.

## Workout log in the sheet

The `Workouts` tab has one row a workout. The `Sets` tab has one row a set: Date, Time, Workout, Set, Exercise, Equipment, Kind, Reps, Seconds, Weight (kg), Body weight (kg), As exported. Barbell weights are the plates only, and 0 is the bar alone. Where a workout has rows in `Sets`, they are used in place of its `Exercises` cell.

## Licence

The code of this project is under the [MIT licence](LICENSE). Parts made by others keep their own licence, and the MIT licence above does not replace it:

| Part | Licence |
|---|---|
| Muscles in 3D and the stretches (`public/anatomy.js`, `public/stretches.js`), from human-muscle-rig and BodyParts3D | CC BY 4.0: name the makers |
| Exercise names (`data/names.json`), from the MoveKit Exercise Database | CC BY 4.0: name the maker |
| Hands and foot of the figure and the grip pictures, from Anny | [Apache 2.0](docs/Apache-2.0.txt) |
| Exercise figure, animations and gym machines, from TalktoFit, gym3d and OpenGym3D; functions from three.js | MIT, each with its own copyright line |
| MakeHuman shape, Quaternius animation | CC0 |

The full list, with the notices to keep, is in `public/moves/LICENSES.txt` and under "About and credits" in the app.
