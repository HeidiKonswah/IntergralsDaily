# Integrals Daily

A daily challenge of four integrals from your current level (high school to advanced), with a quick guide for every technique. You type your answer and the site checks it, accepting any equivalent form. The solution can be revealed one step at a time when you ask. Progress and your daily streak are saved in the browser. It installs as an app on phones (PWA) and works offline.

To use more than one device, the Progress page has a sync link. Opening it on another device merges your solved problems and streak there. No account or server is involved: the progress travels inside the link.

## Layout

- `site/` is the static site that GitHub Pages serves. No build step.
- `tools/problems.py` is the problem set: 108 problems in four levels. Only append to it: problem ids come from their order within a level.
- `tools/guides.py` lists each level's techniques in teaching order, maps every topic to one, and holds a quick guide per technique.
- `site/js/mathparse.js` parses typed answers and checks them numerically; `node tools/test_checker.mjs` tests it against typed answers for every problem.
- `tools/build.py` checks every answer numerically (with SymPy and mpmath), then writes `site/js/problems.js`.

## Adding or editing problems

1. Edit `tools/problems.py`.
2. Run `pip install sympy mpmath` once, then `python3 tools/build.py`.
3. Commit both `tools/problems.py` and `site/js/problems.js`.

The deploy workflow runs `python3 tools/build.py --check` and refuses to deploy if an answer is wrong or `problems.js` is stale.

Each day's challenge takes the next four unsolved problems in your chosen level, in library order, and stays fixed for the day. Once you've solved 75% of a level the site offers to move you up. When you add problems, bump `VERSION` in `site/sw.js` so installed apps pick up the change.

## Run locally

```
cd site && python3 -m http.server 8000
```

Then open http://localhost:8000.

## Credits

Math typesetting by [KaTeX](https://katex.org) (MIT). Type set in [EB Garamond](https://github.com/octaviopardo/EBGaramond12) (SIL Open Font License).
