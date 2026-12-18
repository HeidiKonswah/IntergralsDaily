import { LEVELS, PROBLEMS } from "./problems.js";
import * as store from "./store.js";

// The daily sequence starts on this date with the first high-school problem
// and climbs level by level, then repeats.
const LAUNCH = "2026-12-18";
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi"];
const LEVEL_ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const main = document.getElementById("main");
const byId = new Map(PROBLEMS.map((p) => [p.id, p]));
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

function dailyProblem(key = store.todayKey()) {
  const n = Math.max(0, dayIndex(key));
  return { problem: PROBLEMS[n % PROBLEMS.length], number: n + 1 };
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

// ---------- problem view (used by Today and by the library)
function problemView(p, { eyebrow, pager }) {
  const total = p.steps.length;
  const shown = Math.min(revealed.get(p.id) || 0, total);
  const solved = store.isSolved(p.id);

  const reveal = () => {
    revealed.set(p.id, shown + 1);
    rerender({ focusStep: shown });
  };
  const hide = () => {
    revealed.set(p.id, 0);
    rerender();
  };
  const toggleSolved = () => {
    if (solved) store.unmarkSolved(p.id);
    else store.markSolved(p.id, shown);
    rerender();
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
  const nextLabel = shown === 0 ? "Show the first step" : "Show the next step";
  const status = shown === 0
    ? `The solution has ${total} steps. Nothing is shown until you ask.`
    : `${shown} of ${total} steps shown`;

  return h("article", {},
    h("div", { class: "kicker" },
      h("span", { class: "eyebrow" }, eyebrow),
      h("span", { class: "topic" }, `${LEVELS[p.level]} · ${p.topic}`),
    ),
    h("h1", { class: "integral", "aria-label": `Integral: ${p.q}` }, tex(p.q, true)),
    h("p", { class: "prompt" }, p.prompt),
    h("hr", { class: "rule" }),
    steps,
    done && h("div", { class: "answer" },
      h("div", { class: "answer-label" }, "Answer"),
      tex(p.answer, true, "answer-math"),
    ),
    h("div", { class: "actions" },
      h("div", { class: "row" },
        !done && h("button", { class: "btn", onclick: reveal }, nextLabel),
        solved
          ? h("span", { class: "solved-badge" }, "✓ Solved")
          : h("button", { class: done ? "btn solid" : "btn solid", onclick: toggleSolved }, "I solved it"),
      ),
      h("p", { class: "note" }, status),
      h("div", { class: "row" },
        shown > 0 && h("button", { class: "link-btn", onclick: hide }, "Hide the steps"),
        solved && h("button", { class: "link-btn", onclick: toggleSolved }, "Mark as unsolved"),
      ),
    ),
    pager,
  );
}

// ---------- routes
function viewToday() {
  const key = store.todayKey();
  const { problem, number } = dailyProblem(key);
  return problemView(problem, {
    eyebrow: `Problem ${number} · ${prettyDate(key)}`,
    pager: h("nav", { class: "pager", "aria-label": "More problems" },
      h("span"),
      h("a", { href: "#/library" }, "Browse all problems →"),
    ),
  });
}

function viewProblem(id) {
  const p = byId.get(id);
  if (!p) return viewNotFound();
  const list = levelProblems(p.level);
  const i = list.indexOf(p);
  const prev = list[i - 1];
  const next = list[i + 1];
  return problemView(p, {
    eyebrow: `Level ${LEVEL_ROMAN[p.level]} · ${i + 1} of ${list.length}`,
    pager: h("nav", { class: "pager", "aria-label": "Problems in this level" },
      prev ? h("a", { href: `#/p/${prev.id}` }, "← Previous") : h("a", { href: "#/library" }, "← Library"),
      next ? h("a", { href: `#/p/${next.id}` }, "Next →") : h("a", { href: "#/library" }, "Library →"),
    ),
  });
}

function viewLibrary() {
  const today = dailyProblem().problem.id;
  return h("div", {},
    h("h1", { class: "page-title" }, "Library"),
    h("p", { class: "page-sub" }, `${PROBLEMS.length} problems in four levels, from high school to advanced.`),
    Object.keys(LEVELS).map(Number).map((lvl) => {
      const list = levelProblems(lvl);
      const solvedN = list.filter((p) => store.isSolved(p.id)).length;
      return h("section", { class: "level", "aria-labelledby": `lvl-${lvl}` },
        h("div", { class: "level-head" },
          h("h2", { id: `lvl-${lvl}` }, h("span", {}, `Level ${LEVEL_ROMAN[lvl]}`), LEVELS[lvl]),
          h("span", { class: "level-count" }, `${solvedN} of ${list.length} solved`),
        ),
        h("ol", { class: "plist" },
          list.map((p, i) => h("li", {},
            h("a", { href: `#/p/${p.id}`, "aria-label": `Problem ${i + 1}: ${p.topic}${store.isSolved(p.id) ? ", solved" : ""}` },
              h("span", { class: "num" }, String(i + 1).padStart(2, "0")),
              h("span", { class: "math" }, tex(p.q)),
              h("span", { class: "meta" },
                p.id === today && h("span", { class: "today-tag" }, "Today"),
                h("span", { class: "topic-name" }, p.topic),
                store.isSolved(p.id) && h("span", { class: "check", "aria-hidden": "true" }, "✓"),
              ),
            ),
          )),
        ),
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
        return h("a", { href: `#/library` },
          h("span", { class: "lv" }, `Level ${LEVEL_ROMAN[lvl]}`),
          h("span", { class: "ct" }, `${n}/${list.length}`),
          h("span", { class: "nm" }, LEVELS[lvl]),
          h("span", { class: "bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.round((100 * n) / list.length)}%` })),
        );
      }),
    ),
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
  return { name: "notfound" };
}

function rerender({ focusStep } = {}) {
  const r = parse();
  const view =
    r.name === "today" ? viewToday() :
    r.name === "library" ? viewLibrary() :
    r.name === "progress" ? viewProgress() :
    r.name === "problem" ? viewProblem(r.id) :
    r.name === "sync" ? viewSync(r.code) : viewNotFound();
  main.replaceChildren(view);
  renderHeader(r.name === "problem" ? "library" : r.name === "sync" ? "progress" : r.name);
  document.title = r.name === "today" ? "Integrals Daily" : `${r.name === "problem" ? "Problem" : r.name[0].toUpperCase() + r.name.slice(1)} · Integrals Daily`;
  if (focusStep != null) {
    const el = document.getElementById(`step-${focusStep}`);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }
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
