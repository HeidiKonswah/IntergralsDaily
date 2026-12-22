# Integrals Daily

A practice path through integration: 19 techniques in four levels, from high school to advanced. Each technique has a picture you can move that shows why it works, a short guide and its own problems. You build your answer on a maths keypad (phones and tablets) or by typing (computers), and the site checks it, accepting any equivalent form. The solution can be revealed one step at a time when you ask. Progress is counted by technique and level. A daily challenge of four problems is there as an extra. The site installs as an app on phones (PWA) and works offline.

Progress is saved in the browser. To use more than one device, the Progress page has a sync link. Opening it on another device merges your solved problems there. No account or server is involved: the progress travels inside the link.

## Layout

- `site/` is the static site that GitHub Pages serves. No build step.
- `tools/problems.py` is the problem set: 108 problems in four levels. Only append to it: problem ids come from their order within a level.
- `tools/guides.py` lists each level's techniques in teaching order, maps every topic to one, and holds a quick guide per technique.
- `site/js/app.js` holds the pages: Learn (home), a technique, practice, the daily challenge and Progress.
- `site/js/pictures.js` draws the interactive picture for each technique. Every technique in `tools/guides.py` needs one.
- `site/js/mathfield.js` is the answer box, the phone keypad and the desktop shortcuts; `node tools/test_mathfield.mjs` tests it.
- `site/js/store.js` saves progress and makes sync links. Keep its format: people's progress is already stored in it.
- `site/js/mathparse.js` parses typed answers and checks them numerically; `node tools/test_checker.mjs` tests it against typed answers for every problem.
- `tools/typed_answers.mjs` has sample answers for both tests. Add one for every new problem.
- `tools/build.py` checks every answer numerically (with SymPy and mpmath), then writes `site/js/problems.js`.

## Adding or editing problems

1. Edit `tools/problems.py`.
2. Run `pip install sympy mpmath` once, then `python3 tools/build.py`.
3. Add a sample answer to `tools/typed_answers.mjs` and run both tests.
4. Commit both `tools/problems.py` and `site/js/problems.js`.

The deploy workflow runs `python3 tools/build.py --check` and refuses to deploy if an answer is wrong or `problems.js` is stale.

Each day's challenge takes the next four unsolved problems from your current level (the lowest level with unsolved problems), in teaching order, and stays fixed for the day. When you add problems, bump `VERSION` in `site/sw.js` so installed apps pick up the change.

## Run locally

```
cd site && python3 -m http.server 8000
```

Then open http://localhost:8000.

## Credits

Math typesetting by [KaTeX](https://katex.org) (MIT). Type set in [EB Garamond](https://github.com/octaviopardo/EBGaramond12) (SIL Open Font License).
