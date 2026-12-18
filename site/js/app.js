import { LEVELS, PROBLEMS, GUIDES } from "./problems.js";
import * as store from "./store.js";
import { parse as parseMath, toTex, checkAnswer } from "./mathparse.js";

// The daily sequence starts on this date with the first high-school problem
// and climbs level by level, then repeats.
const LAUNCH = "2026-12-18";
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi"];
const LEVEL_ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const main = document.getElementById("main");
const byId = new Map(PROBLEMS.map((p) => [p.id, p]));
const guideBySlug = new Map(GUIDES.map((g) => [g.slug, g]));
const SET_SIZE = 4;
const revealed = new Map(); // problem id -> number of steps shown this visit

// ---------- helpers
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function tex(src, display = false, cls = "") {
  const el = h(display ? "div" : "span", { class: cls });
  try {
    window.katex.render(src, el, { displayMode: display, throwOnError: false });
  } catch {
    el.textContent = src;
  }
  return el;
}

function richText(src, cls) {
  const el = h("div", { class: cls }, src);
  if (window.renderMathInElement) {
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
      throwOnError: false,
    });
  }
  return el;
}

function dayIndex(key) {
  const [y, m, d] = key.split("-").map(Number);
  const [ly, lm, ld] = LAUNCH.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ly, lm - 1, ld)) / 86400000);
}

function prettyDate(key) {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

function levelProblems(level) {
  return PROBLEMS.filter((p) => p.level === level);
}

// ---------- header
function renderHeader(route) {
  for (const a of document.querySelectorAll("[data-nav]")) {
    if (a.dataset.nav === route) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const chip = document.getElementById("streak-chip");
  const { current } = store.streaks();
  const week = store.lastDays(7);
  chip.replaceChildren(
    h("span", { class: "dots", "aria-hidden": "true" }, week.map((d) => h("span", { class: "dot" + (d.active ? " on" : "") }))),
    current === 1 ? "1-day streak" : `${current}-day streak`,
  );
  chip.setAttribute("aria-label", `Your streak: ${current} ${current === 1 ? "day" : "days"}. See progress.`);
}

// ---------- problem view (used by the daily challenge and by the library)
const drafts = new Map(); // problem id -> text typed in the answer box
const feedback = new Map(); // problem id -> { status, missingC }

function answerPreview(text) {
  const box = h("div", { class: "answer-preview", "aria-hidden": "true" });
  if (!text.trim()) return box;
  try {
    const t = toTex(parseMath(text));
    box.append(h("span", { class: "preview-cap" }, "Reads as"), tex(t, false, "preview-math"));
  } catch {
    box.append(h("span", { class: "preview-cap" }, "Reads as"), h("span", { class: "preview-wait" }, "…"));
  }
  return box;
}

function feedbackView(p) {
  const fb = feedback.get(p.id);
  const el = h("p", { class: "feedback" + (fb ? ` ${fb.status}` : ""), role: "status", id: `fb-${p.id}` });
  if (!fb) return el;
  if (fb.status === "correct") {
    el.append("Correct.\u00a0", tex(p.answer.replace(/\\[dt]frac/g, "\\frac")));
    if (fb.missingC) el.append(h("span", { class: "fb-note" }, " Remember the + C: every antiderivative has one."));
  } else if (fb.status === "wrong") {
    el.append("Not quite. Try again, or reveal a step.");
  } else if (fb.status === "unreadable") {
    el.append("I couldn’t read that. Try a form like x^2/2 + C or sqrt(pi)/2.");
  } else if (fb.status === "paper") {
    el.append("Marked as solved.");
  }
  return el;
}

function problemView(p, { header, eyebrow, next }) {
  const total = p.steps.length;
  const shown = Math.min(revealed.get(p.id) || 0, total);
  const solved = header ? header.isSolved(p.id) : store.isSolved(p.id);

  const reveal = () => {
    revealed.set(p.id, shown + 1);
    rerender({ focusId: `step-${shown}` });
  };
  const hide = () => {
    revealed.set(p.id, 0);
    rerender();
  };
  const unsolve = () => {
    store.unmarkSolved(p.id);
    feedback.delete(p.id);
    rerender();
  };
  const onPaper = () => {
    store.markSolved(p.id, shown, { checked: false });
    feedback.set(p.id, { status: "paper" });
    rerender({ focusId: "next-btn" });
  };

  const input = h("input", {
    class: "answer-input", id: `ans-${p.id}`, type: "text", inputmode: "text",
    autocapitalize: "off", autocomplete: "off", autocorrect: "off", spellcheck: "false",
    placeholder: p.check.kind === "ind" ? "e.g. x^3/3 + C" : "e.g. pi/4",
    value: drafts.get(p.id) || "",
    "aria-describedby": `fb-${p.id}`,
  });
  let preview = answerPreview(drafts.get(p.id) || "");
  input.addEventListener("input", () => {
    drafts.set(p.id, input.value);
    const fresh = answerPreview(input.value);
    preview.replaceWith(fresh);
    preview = fresh;
  });
  const submit = (e) => {
    e.preventDefault();
    drafts.set(p.id, input.value);
    const r = checkAnswer(input.value, p.check);
    if (r.status === "empty") {
      input.focus();
      return;
    }
    feedback.set(p.id, r);
    if (r.status === "correct") {
      store.markSolved(p.id, shown, { checked: true });
      rerender({ focusId: "next-btn", scrollId: `fb-${p.id}` });
    } else {
      rerender({ focusId: `ans-${p.id}`, scrollId: `fb-${p.id}` });
    }
  };

  const steps = h("ol", { class: "steps", "aria-live": "polite" },
    p.steps.slice(0, shown).map((s, i) =>
      h("li", { class: "step", id: `step-${i}`, tabindex: "-1" },
        h("span", { class: "step-n", "aria-hidden": "true" }, `${ROMAN[i] || i + 1}.`),
        h("div", {},
          h("div", { class: "step-title" }, s.title),
          richText(s.body, "step-body"),
        ),
      ),
    ),
  );
  const done = shown >= total;

  return h("article", {},
    header && header.view,
    h("div", { class: "kicker" },
      eyebrow && h("span", { class: "eyebrow" }, eyebrow),
      h("span", { class: "topic" }, header ? p.topic : `${LEVELS[p.level]} · ${p.topic}`),
    ),
    h("h1", { class: "integral", "aria-label": `Integral: ${p.q}` }, tex(p.q, true)),
    h("p", { class: "prompt" }, p.prompt),
    h("hr", { class: "rule" }),
    h("form", { class: "answer-form", onsubmit: submit, novalidate: true },
      h("label", { class: "eyebrow answer-label", for: `ans-${p.id}` }, "Your answer"),
      input,
      preview,
      feedbackView(p),
      h("div", { class: "actions" },
        h("div", { class: "row" },
          solved && next
            ? h("a", { class: "btn solid", href: next.href, id: "next-btn", onclick: next.onclick }, next.label)
            : h("button", { class: "btn solid", type: "submit" }, "Check answer"),
          !done && h("button", { class: "btn", type: "button", onclick: reveal }, shown === 0 ? "Reveal a step" : "Reveal the next step"),
        ),
        h("div", { class: "row links" },
          guideBySlug.has(p.tech) && h("a", { class: "link-btn", href: `#/guide/${p.tech}/${p.id}` }, "Read the quick guide"),
          solved
            ? h("span", { class: "solved-badge" }, "✓ Solved")
            : h("button", { class: "link-btn", type: "button", onclick: onPaper }, "I solved it on paper"),
          shown > 0 && h("button", { class: "link-btn", type: "button", onclick: hide }, "Hide the steps"),
          solved && h("button", { class: "link-btn", type: "button", onclick: unsolve }, "Mark as unsolved"),
        ),
      ),
    ),
    steps,
    done && h("div", { class: "answer" },
      h("div", { class: "answer-label" }, "Answer"),
      tex(p.answer, true, "answer-math"),
    ),
  );
}

// ---------- daily challenge
let challengePick = null; // index chosen with the tracker, for today's key and level
let challengeKey = null;

function levelSelect(id, label, { focusAfter } = {}) {
  const current = store.getLevel();
  return h("label", { class: "level-pick", for: id },
    h("span", { class: "preview-cap" }, label),
    h("span", { class: "select-wrap" },
      h("select", {
        class: "level-select", id,
        onchange: (e) => {
          store.setLevel(Number(e.target.value));
          challengePick = null;
          rerender({ focusId: focusAfter || id });
        },
      }, Object.keys(LEVELS).map((lvl) => {
        const o = h("option", { value: lvl }, `Level ${LEVEL_ROMAN[lvl]} · ${LEVELS[lvl]}`);
        if (Number(lvl) === current) o.selected = true;
        return o;
      })),
    ),
  );
}

function dailyChallenge(key = store.todayKey(), level = store.getLevel()) {
  const n = Math.max(0, dayIndex(key));
  const list = levelProblems(level);
  const ids = store.dailySet(key, level, () => {
    // Next unsolved problems in library order; top up with the earliest solved ones.
    const open = list.filter((p) => !store.isSolved(p.id));
    const done = list.filter((p) => store.isSolved(p.id));
    return [...open, ...done].slice(0, SET_SIZE).map((p) => p.id);
  });
  return { number: n + 1, level, problems: ids.map((id) => byId.get(id)).filter(Boolean) };
}

function levelUpPrompt(level) {
  if (level >= 4 || store.isUpDismissed(level)) return null;
  const list = levelProblems(level);
  const solved = list.filter((p) => store.isSolved(p.id)).length;
  if (solved < Math.ceil(list.length * 0.75)) return null;
  const nextLevel = level + 1;
  return h("div", { class: "level-up", role: "status" },
    h("p", {}, `You’ve solved ${solved} of ${list.length} Level ${LEVEL_ROMAN[level]} problems. Ready for Level ${LEVEL_ROMAN[nextLevel]} · ${LEVELS[nextLevel]}?`),
    h("div", { class: "actions" }, h("div", { class: "row" },
      h("button", { class: "btn solid", type: "button", onclick: () => { store.setLevel(nextLevel); challengePick = null; rerender({ focusId: "main", top: true }); } }, `Move to Level ${LEVEL_ROMAN[nextLevel]}`),
      h("button", { class: "link-btn", type: "button", onclick: () => { store.dismissUp(level); rerender(); } }, "Not yet"),
    )),
  );
}

function viewToday() {
  const key = store.todayKey();
  const level = store.getLevel();
  const { number, problems } = dailyChallenge(key, level);
  const solvedToday = new Set(store.solvedIdsOn(key));
  const isDone = (p) => solvedToday.has(p.id);
  if (challengeKey !== `${key}:${level}`) {
    challengeKey = `${key}:${level}`;
    challengePick = null;
  }
  const firstOpen = problems.findIndex((p) => !isDone(p));
  const idx = Math.min(challengePick ?? (firstOpen === -1 ? 0 : firstOpen), problems.length - 1);
  challengePick = idx; // stay on this problem after it is solved, until "Next problem"
  const p = problems[idx];
  const count = problems.filter(isDone).length;
  const allDone = count === problems.length;

  const go = (i) => (e) => {
    if (e) e.preventDefault();
    challengePick = i;
    rerender({ focusId: "main", top: true });
  };

  const tracker = h("ol", { class: "tracker", "aria-label": "Today’s problems" },
    problems.map((q, i) =>
      h("li", { class: `tk ${isDone(q) ? "solved" : "open"}${i === idx ? " current" : ""}${i < problems.length - 1 && isDone(q) ? " joined" : ""}` },
        h("button", {
          type: "button", onclick: go(i), "aria-current": i === idx ? "step" : null,
          "aria-label": `Problem ${i + 1} of ${problems.length}, ${q.topic}${isDone(q) ? ", solved" : ""}`,
        },
          h("span", { class: "tk-dot", "aria-hidden": "true" }, String(i + 1)),
          h("span", { class: "tk-label", "aria-hidden": "true" }, q.topic),
        ),
      ),
    ),
  );

  const nextOpen = problems.findIndex((q, i) => i > idx && !isDone(q));
  const anyOpen = problems.findIndex((q, i) => i !== idx && !isDone(q));
  const target = nextOpen !== -1 ? nextOpen : anyOpen;
  const next = target !== -1
    ? { label: "Next problem →", href: "#/", onclick: go(target) }
    : { label: "See your progress", href: "#/progress" };

  const header = {
    isSolved: (id) => solvedToday.has(id),
    view: h("header", { class: "challenge-head" },
      h("div", { class: "kicker" }, h("span", { class: "eyebrow" }, `Challenge ${number} · ${prettyDate(key)}`)),
      levelSelect("level-today", "Your level"),
      tracker,
      h("p", { class: "tracker-note", "aria-live": "polite" }, allDone ? `All ${problems.length} solved` : `${count} of ${problems.length} solved`),
      levelUpPrompt(level),
      allDone && h("div", { class: "complete" },
        h("p", {}, "That’s today’s four. See you tomorrow."),
        h("a", { class: "link-btn", href: "#/progress" }, "See your progress"),
      ),
    ),
  };

  const view = problemView(p, { header, next });
  view.append(h("nav", { class: "pager", "aria-label": "Today’s problems" },
    idx > 0 ? h("a", { href: "#/", onclick: go(idx - 1) }, "← Previous problem") : h("span"),
    idx < problems.length - 1 ? h("a", { href: "#/", onclick: go(idx + 1) }, "Next problem →") : h("a", { href: "#/library" }, "Browse the library →"),
  ));
  return view;
}

// ---------- guides
function guideView(slug, fromId) {
  const g = guideBySlug.get(slug);
  if (!g) return viewNotFound();
  const first = PROBLEMS.find((p) => p.tech === slug);
  const from = fromId && byId.get(fromId);
  const i = GUIDES.indexOf(g);
  const prev = GUIDES[i - 1];
  const nxt = GUIDES[i + 1];
  return h("article", { class: "guide" },
    h("div", { class: "kicker" }, h("span", { class: "eyebrow" }, `Level ${LEVEL_ROMAN[g.level]} · Quick guide`)),
    h("h1", { class: "page-title" }, g.title),
    h("p", { class: "page-sub" }, g.intro),
    h("div", { class: "guide-rule" }, tex(g.rule, true)),
    h("h2", { class: "section-label" }, "When to use it"),
    h("ul", { class: "guide-list" }, g.when.map((w) => h("li", {}, richText(w, "guide-li")))),
    h("h2", { class: "section-label" }, "Worked example"),
    h("div", { class: "guide-example" }, tex(`\\begin{aligned}${g.example.join("\\\\[4pt]")}\\end{aligned}`, true)),
    h("p", { class: "guide-tip" }, h("span", { class: "preview-cap" }, "Tip"), " ", richText(g.tip, "guide-tip-text")),
    h("div", { class: "actions" }, h("div", { class: "row" },
      from
        ? h("a", { class: "btn solid", href: `#/p/${from.id}` }, "← Back to the problem")
        : first && h("a", { class: "btn solid", href: `#/p/${first.id}` }, "Try the first problem →"),
      h("a", { class: "link-btn", href: "#/library" }, "Back to the library"),
    )),
    h("nav", { class: "pager", "aria-label": "Guides" },
      prev ? h("a", { href: `#/guide/${prev.slug}` }, "← Previous guide") : h("span"),
      nxt ? h("a", { href: `#/guide/${nxt.slug}` }, "Next guide →") : h("span"),
    ),
  );
}

// ---------- routes
function viewProblem(id) {
  const p = byId.get(id);
  if (!p) return viewNotFound();
  const list = levelProblems(p.level);
  const i = list.indexOf(p);
  const prev = list[i - 1];
  const nxt = list[i + 1];
  const view = problemView(p, {
    eyebrow: `Level ${LEVEL_ROMAN[p.level]} · ${i + 1} of ${list.length}`,
    next: nxt ? { label: "Next problem →", href: `#/p/${nxt.id}` } : { label: "Back to the library", href: "#/library" },
  });
  view.append(h("nav", { class: "pager", "aria-label": "Problems in this level" },
    prev ? h("a", { href: `#/p/${prev.id}` }, "← Previous") : h("a", { href: "#/library" }, "← Library"),
    nxt ? h("a", { href: `#/p/${nxt.id}` }, "Next →") : h("a", { href: "#/library" }, "Library →"),
  ));
  return view;
}

function viewLibrary() {
  const today = new Set(dailyChallenge().problems.map((p) => p.id));
  const myLevel = store.getLevel();
  return h("div", {},
    h("h1", { class: "page-title" }, "Library"),
    h("p", { class: "page-sub" }, `${PROBLEMS.length} problems in four levels, each technique with a quick guide.`),
    Object.keys(LEVELS).map(Number).map((lvl) => {
      const list = levelProblems(lvl);
      const solvedN = list.filter((p) => store.isSolved(p.id)).length;
      const groups = GUIDES.filter((g) => g.level === lvl);
      return h("section", { class: "level", "aria-labelledby": `lvl-${lvl}` },
        h("div", { class: "level-head" },
          h("h2", { id: `lvl-${lvl}` }, h("span", {}, `Level ${LEVEL_ROMAN[lvl]}`), LEVELS[lvl]),
          h("span", { class: "level-count" },
            lvl === myLevel && h("span", { class: "today-tag" }, "Your level "),
            `${solvedN} of ${list.length} solved`),
        ),
        groups.map((g, gi) => {
          const items = list.filter((p) => p.tech === g.slug);
          return h("div", { class: "tech-group" },
            h("h3", { class: "tech-head" }, g.title, h("span", {}, `${gi + 1} of ${groups.length}`)),
            h("ol", { class: "plist" },
              h("li", { class: "guide-row" },
                h("a", { href: `#/guide/${g.slug}` },
                  h("span", { class: "g-mark", "aria-hidden": "true" }, "§"),
                  h("span", { class: "g-title" }, "Quick guide"),
                  h("span", { class: "g-go", "aria-hidden": "true" }, "Read →"),
                ),
              ),
              items.map((p) => {
                const i = list.indexOf(p);
                return h("li", {},
                  h("a", { href: `#/p/${p.id}`, "aria-label": `Problem ${i + 1}: ${p.topic}${store.isSolved(p.id) ? ", solved" : ""}` },
                    h("span", { class: "num" }, String(i + 1).padStart(2, "0")),
                    h("span", { class: "math" }, tex(p.q)),
                    h("span", { class: "meta" },
                      today.has(p.id) && h("span", { class: "today-tag" }, "Today"),
                      h("span", { class: "topic-name" }, p.topic),
                      store.isSolved(p.id) && h("span", { class: "check", "aria-hidden": "true" }, "✓"),
                    ),
                  ),
                );
              }),
            ),
          );
        }),
      );
    }),
  );
}

function viewProgress() {
  const { current, longest } = store.streaks();
  const solvedTotal = PROBLEMS.filter((p) => store.isSolved(p.id)).length;
  const activeDays = store.activeDays().length;

  // Calendar: the last 5 full weeks plus this one, Monday first.
  const todayKey = store.todayKey();
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const today = new Date(ty, tm - 1, td);
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = new Date(ty, tm - 1, td - mondayOffset - 35);
  const active = new Set(store.activeDays());
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = store.keyOf(d);
    const future = key > todayKey;
    cells.push(h("span", {
      class: "d" + (active.has(key) ? " on" : "") + (key === todayKey ? " today" : "") + (future ? " future" : ""),
      title: future ? null : `${prettyDate(key)}${active.has(key) ? ": solved" : ""}`,
    }));
  }

  return h("div", {},
    h("h1", { class: "page-title" }, "Progress"),
    h("div", { class: "big-streak" },
      h("div", { class: "n" }, String(current)),
      h("div", { class: "label" }, current === 1 ? "day streak" : "day streak"),
    ),
    h("p", { class: "note" }, current === 0
      ? "Solve today’s problem to start a streak."
      : store.solvedOn(todayKey) ? "You’ve solved a problem today. See you tomorrow." : `Solve a problem today to make it ${current + 1}.`),
    h("div", { class: "stats" },
      h("div", {}, h("b", {}, String(longest)), h("span", {}, "Longest streak")),
      h("div", {}, h("b", {}, `${solvedTotal}/${PROBLEMS.length}`), h("span", {}, "Solved")),
      h("div", {}, h("b", {}, String(activeDays)), h("span", {}, "Days practised")),
    ),
    h("h2", { class: "section-label" }, "By level"),
    h("div", { class: "levels-grid" },
      Object.keys(LEVELS).map(Number).map((lvl) => {
        const list = levelProblems(lvl);
        const n = list.filter((p) => store.isSolved(p.id)).length;
        const mine = lvl === store.getLevel();
        return h("a", { href: `#/library`, class: mine ? "current" : null },
          h("span", { class: "lv" }, `Level ${LEVEL_ROMAN[lvl]}${mine ? " · yours" : ""}`),
          h("span", { class: "ct" }, `${n}/${list.length}`),
          h("span", { class: "nm" }, LEVELS[lvl]),
          h("span", { class: "bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.round((100 * n) / list.length)}%` })),
        );
      }),
    ),
    h("div", { class: "progress-level" }, levelSelect("level-progress", "Challenge level")),
    h("h2", { class: "section-label" }, "Last six weeks"),
    h("div", { class: "cal", role: "img", "aria-label": `${activeDays} days practised in total` },
      ["M", "T", "W", "T", "F", "S", "S"].map((d) => h("span", { class: "h", "aria-hidden": "true" }, d)),
      cells,
    ),
    syncSection(),
    h("div", { class: "danger-zone" },
      h("button", {
        class: "link-btn",
        onclick: () => {
          if (window.confirm("Clear all progress and your streak on this device?")) {
            store.reset();
            rerender();
          }
        },
      }, "Reset progress"),
    ),
  );
}

function syncLink() {
  return `${location.origin}${location.pathname}#/sync/${store.exportCode()}`;
}

function syncSection() {
  const status = h("p", { class: "note", role: "status" });
  const field = h("input", { class: "sync-field", type: "text", readonly: true, value: syncLink(), "aria-label": "Your sync link", onfocus: (e) => e.target.select() });
  const copy = async () => {
    field.value = syncLink();
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = "Link copied. Open it on your other device.";
    } catch {
      field.select();
      status.textContent = "Select the link above and copy it.";
    }
  };
  const share = navigator.share
    ? h("button", { class: "btn", onclick: () => navigator.share({ title: "Integrals Daily progress", url: syncLink() }).catch(() => {}) }, "Share link")
    : null;
  return h("section", { class: "sync", "aria-labelledby": "sync-h" },
    h("h2", { class: "section-label", id: "sync-h" }, "Use another device"),
    h("p", { class: "sync-text" }, "Open this link on your phone or computer to add your progress there. It holds your solved problems and streak, so keep it to yourself. Do it again whenever you switch devices; progress from both sides is combined."),
    field,
    h("div", { class: "row" }, h("button", { class: "btn solid", onclick: copy }, "Copy link"), share),
    status,
  );
}

function viewSync(code) {
  const added = store.importCode(code);
  // Drop the code from the address bar so it isn't bookmarked or re-imported.
  history.replaceState(null, "", `${location.pathname}#/`);
  return h("div", {},
    h("h1", { class: "page-title" }, added < 0 ? "That link didn’t work" : "Progress synced"),
    h("p", { class: "page-sub" }, added < 0
      ? "The sync link looks incomplete. Copy it again from the Progress page on your other device."
      : added === 0 ? "This device already had everything in that link." : `Added ${added} solved ${added === 1 ? "problem" : "problems"} to this device.`),
    h("p", { class: "page-sub" }, h("a", { href: "#/progress" }, "See your progress →")),
  );
}

function viewNotFound() {
  return h("div", {},
    h("h1", { class: "page-title" }, "Not found"),
    h("p", { class: "page-sub" }, h("a", { href: "#/" }, "Go to today’s problem")),
  );
}

// ---------- router
function parse() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [route, arg] = hash.split("/");
  if (!route) return { name: "today" };
  if (route === "library") return { name: "library" };
  if (route === "progress") return { name: "progress" };
  if (route === "p" && arg) return { name: "problem", id: decodeURIComponent(arg) };
  if (route === "sync" && arg) return { name: "sync", code: arg };
  if (route === "guide" && arg) return { name: "guide", slug: arg, from: hash.split("/")[2] };
  return { name: "notfound" };
}

function rerender({ focusId, scrollId, top } = {}) {
  const r = parse();
  const view =
    r.name === "today" ? viewToday() :
    r.name === "library" ? viewLibrary() :
    r.name === "progress" ? viewProgress() :
    r.name === "problem" ? viewProblem(r.id) :
    r.name === "sync" ? viewSync(r.code) :
    r.name === "guide" ? guideView(r.slug, r.from) : viewNotFound();
  main.replaceChildren(view);
  renderHeader(r.name === "problem" || r.name === "guide" ? "library" : r.name === "sync" ? "progress" : r.name);
  document.title = r.name === "today" ? "Integrals Daily" : `${r.name === "problem" ? "Problem" : r.name === "guide" ? (guideBySlug.get(r.slug)?.title || "Guide") : r.name[0].toUpperCase() + r.name.slice(1)} · Integrals Daily`;
  const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  if (top) window.scrollTo(0, 0);
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus({ preventScroll: true });
      if (!top) el.scrollIntoView({ block: "nearest", behavior: smooth });
    }
  }
  if (scrollId) document.getElementById(scrollId)?.scrollIntoView({ block: "nearest", behavior: smooth });
}

window.addEventListener("hashchange", () => {
  rerender();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
// Roll over to the new day's problem if the app stays open past midnight.
let lastDay = store.todayKey();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && store.todayKey() !== lastDay) {
    lastDay = store.todayKey();
    rerender();
  }
});
window.addEventListener("storage", () => rerender());

rerender();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
