# Integrals Daily

One integral a day, from high school to advanced. You see the problem first, and reveal the solution one step at a time only when you ask. Progress and your daily streak are saved in the browser. It installs as an app on phones (PWA) and works offline.

To use more than one device, the Progress page has a sync link. Opening it on another device merges your solved problems and streak there. No account or server is involved: the progress travels inside the link.

## Layout

- `site/` is the static site that GitHub Pages serves. No build step.
- `tools/problems.py` is the problem set: 66 problems in four levels.
- `tools/build.py` checks every answer numerically (with SymPy and mpmath), then writes `site/js/problems.js`.

## Adding or editing problems

1. Edit `tools/problems.py`.
2. Run `pip install sympy mpmath` once, then `python3 tools/build.py`.
3. Commit both `tools/problems.py` and `site/js/problems.js`.

The deploy workflow runs `python3 tools/build.py --check` and refuses to deploy if an answer is wrong or `problems.js` is stale.

The daily problem starts with the first high-school problem on 18 December 2026 and climbs one problem per day through the levels, then repeats. When you add problems, bump `VERSION` in `site/sw.js` so installed apps pick up the change.

## Run locally

```
cd site && python3 -m http.server 8000
```

Then open http://localhost:8000.

## Credits

Math typesetting by [KaTeX](https://katex.org) (MIT). Type set in [EB Garamond](https://github.com/octaviopardo/EBGaramond12) (SIL Open Font License).
