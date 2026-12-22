import { LEVELS, PROBLEMS, GUIDES } from "./problems.js";
import * as store from "./store.js";
import { checkAnswer } from "./mathparse.js";
import { MathModel, mathField, keypad, shortcutRow } from "./mathfield.js";
import { pictureView } from "./pictures.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const LEVEL_IDS = Object.keys(LEVELS).map(Number);
const SET_SIZE = 4; // problems in the daily challenge

const main = document.getElementById("main");
const byId = new Map(PROBLEMS.map((p) => [p.id, p]));
const guideBySlug = new Map(GUIDES.map((g) => [g.slug, g]));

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

function prettyDate(key) {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** Level name that never breaks inside "A-level". */
function levelName(level) {
  return LEVELS[level].replace("-", "\u2011");
}

function levelProblems(level) {
  return PROBLEMS.filter((p) => p.level === level);
}


function techProblems(slug) {
  return PROBLEMS.filter((p) => p.tech === slug);
}

function solvedIn(list) {
  return list.filter((p) => store.isSolved(p.id)).length;
}

function meter(n, total) {
  return h("span", { class: "meter", "aria-hidden": "true" }, h("i", { style: `width:${(100 * n) / total}%` }));
}

/** The technique to continue with: the last one practised, or the next with problems left. Null when all are solved. */
function currentGuide() {
  const open = (g) => solvedIn(techProblems(g.slug)) < techProblems(g.slug).length;
  const at = Math.max(0, GUIDES.findIndex((g) => g.slug === store.lastTechnique()));
  return [...GUIDES.slice(at), ...GUIDES.slice(0, at)].find(open) || null;
}

/** The next unsolved problem in a technique, after `from` if given; or null. */
function nextOpen(slug, from) {
  const list = techProblems(slug);
  const at = from ? list.indexOf(from) + 1 : 0;
  return [...list.slice(at), ...list.slice(0, at)].find((p) => p !== from && !store.isSolved(p.id)) || null;
}

// ---------- answering a problem (used by practice and by the daily challenge)
const models = new Map(); // problem id -> what is typed in the answer box
const feedback = new Map(); // problem id -> { status, missingC, message }
const revealed = new Map(); // problem id -> number of steps shown this visit

function modelFor(id) {
  if (!models.has(id)) models.set(id, new MathModel());
  return models.get(id);
}

function fillStatus(el, p) {
  const fb = feedback.get(p.id);
  el.className = `status${fb ? ` ${fb.status}` : ""}`;
  if (!fb) el.replaceChildren(modelFor(p.id).hint());
  else if (fb.status === "correct") {
    el.replaceChildren("Correct. ", tex(p.answer.replace(/\\[dt]frac/g, "\\frac")));
    if (fb.missingC) el.append(h("span", { class: "fb-note" }, " Remember the + C: every antiderivative has one."));
  } else if (fb.status === "wrong") el.replaceChildren("Not quite. Try again, or reveal a step.");
  else el.replaceChildren(fb.message || "I couldn’t read that. Check for a missing number or bracket.");
}

/**
 * head: what goes above the problem. solved: whether it counts as solved here.
 * next: { label, href, onclick } for after a correct answer. guide: link to the picture.
 */
function problemView(p, { head, solved, next, skip, guide, unsolve }) {
  const total = p.steps.length;
  const shown = Math.min(revealed.get(p.id) || 0, total);
  const model = modelFor(p.id);
  const status = h("div", { role: "status", id: "status" });

  const check = () => {
    const missing = model.root.length ? model.unfinished() : null;
    const r = missing ? { status: "unreadable", message: missing } : checkAnswer(model.text(), p.check);
    if (r.status === "empty") {
      feedback.set(p.id, { status: "unreadable", message: "Type your answer first." });
    } else if (r.status === "unreadable" && !missing) {
      feedback.set(p.id, { status: "unreadable", message: /^Use x/.test(r.message) ? `${r.message}.` : null });
    } else feedback.set(p.id, r);
    if (r.status === "correct") {
      store.markSolved(p.id, shown, { checked: true });
      rerender({ focusId: "next-btn" });
    } else {
      fillStatus(status, p);
      field.focus({ preventScroll: true });
    }
  };
  const reveal = () => {
    revealed.set(p.id, shown + 1);
    rerender({ focusId: `step-${shown}`, scroll: true });
  };
  const field = mathField(model, {
    label: "Your answer",
    describedby: "problem status",
    placeholder: p.check.kind === "ind" ? "Your answer, with + C" : "Your answer",
    onsubmit: check,
    onchange: () => {
      feedback.delete(p.id);
      fillStatus(status, p);
    },
  });
  field.id = "answer";
  const press = (id) => {
    field.press(id);
    field.focus({ preventScroll: true });
  };
  const checkButton = (cls) => h("button", { class: cls, type: "button", onclick: check }, "Check answer");
  fillStatus(status, p);

  return h("article", { class: `problem${solved ? " is-solved" : ""}` },
    head,
    h("div", { class: "question" },
      h("h1", { class: "integral", id: "problem", "aria-label": `Integral: ${p.q}` }, tex(p.q, true)),
      h("p", { class: "prompt" }, p.prompt),
    ),
    h("ol", { class: "steps", "aria-live": "polite" },
      p.steps.slice(0, shown).map((s, i) =>
        h("li", { id: `step-${i}`, tabindex: "-1" }, h("div", { class: "step-title" }, s.title), richText(s.body, "step-body")),
      ),
      shown >= total && h("li", { class: "answer" }, h("div", { class: "step-title" }, "Answer"), tex(p.answer, true, "step-body")),
    ),
    h("div", { class: "help" },
      shown < total && h("button", { class: "link-btn", type: "button", onclick: reveal }, shown ? "Reveal the next step" : "Reveal a step"),
      guide && h("a", { class: "link-btn to-picture", href: `#/guide/${guide}/${p.id}` }, "See the picture"),
      !guide && !solved && skip && h("a", { class: "link-btn touch-skip", href: skip.href, onclick: skip.onclick }, skip.label),
    ),
    solved
      ? h("div", { class: "done" },
        feedback.get(p.id) ? status : h("p", { class: "status correct" }, "You have solved this one."),
        next && h("a", { class: "btn", href: next.href, id: "next-btn", onclick: next.onclick }, next.label),
        unsolve && h("button", { class: "link-btn", type: "button", onclick: unsolve }, "Mark as unsolved"),
      )
      : h("div", { class: "dock" },
        field,
        status,
        shortcutRow(press),
        h("p", { class: "shortcut-note" }, "Click a symbol, or type what is written under it."),
        h("div", { class: "desk-actions" }, checkButton("btn"), skip && h("a", { class: "link-btn", href: skip.href, onclick: skip.onclick }, skip.label)),
        keypad(press, checkButton("key k-check")),
      ),
  );
}

// ---------- learn (home)
function techRow(g, current) {
  const list = techProblems(g.slug);
  const n = solvedIn(list);
  return h("a", { class: `tech${current ? " current" : ""}`, href: `#/guide/${g.slug}`, "aria-current": current ? "true" : null },
    h("span", { class: "tech-name" }, g.title),
    h("span", { class: "tech-count" }, n === list.length ? `all ${n}` : `${n} of ${list.length}`),
    meter(n, list.length),
  );
}

function viewLearn() {
  const now = currentGuide();
  const list = now && techProblems(now.slug);
  const next = now && nextOpen(now.slug);
  const started = PROBLEMS.some((p) => store.isSolved(p.id));
  const hero = now
    ? h("section", { class: "hero" },
      h("a", { class: "hero-pic", href: `#/guide/${now.slug}`, "aria-label": `${now.title}: see how it works` }, pictureView(now.slug, { still: true })),
      h("div", { class: "hero-text" },
        h("h1", {}, now.title),
        h("p", {}, `${levelName(now.level)}, problem ${list.indexOf(next) + 1} of ${list.length}`),
        h("a", { class: "btn", href: `#/p/${next.id}` }, started ? "Continue practising" : "Start practising"),
        h("a", { class: "link-btn", href: `#/guide/${now.slug}` }, "See how it works"),
      ),
    )
    : h("section", { class: "hero" }, h("div", { class: "hero-text" },
      h("h1", {}, `All ${PROBLEMS.length} problems solved`),
      h("p", {}, "Open any technique below to go over it again."),
    ));
  return h("div", { class: "page learn" },
    hero,
    h("div", { class: "levels" }, LEVEL_IDS.map((lvl) => {
      const all = levelProblems(lvl);
      const n = solvedIn(all);
      const guides = GUIDES.filter((g) => g.level === lvl);
      return h("details", { class: "level", open: lvl === (now?.level ?? 1) },
        h("summary", {},
          h("h2", {}, levelName(lvl)),
          h("span", { class: "level-count" }, n === all.length ? `all ${n}` : `${n} of ${all.length}`),
          h("span", { class: "level-names" }, guides.map((g) => g.title).join(", ")),
        ),
        guides.map((g) => techRow(g, g === now)),
      );
    })),
    h("a", { class: "daily-link", href: "#/daily" }, h("span", {}, "Daily challenge"), h("span", {}, "four problems")),
  );
}

/** Splits a long chain of equalities before its last "=" so that it fits a phone. */
function breakLong(src) {
  const at = src.lastIndexOf(" = ");
  return src.length > 70 && at > 0 ? [src.slice(0, at), src.slice(at + 1)] : [src];
}

/** Lines of a worked example ("left &= right"), broken after the left side so that they fit a phone. */
function exampleLines(lines) {
  return lines.flatMap((line) => {
    const [left, right] = line.split("&").map((s) => s.trim());
    if (left && left.length < 7) return breakLong(left + right).map((r, i) => tex(r, true, i ? "then" : ""));
    return [left && tex(left, true), ...breakLong(right).map((r) => tex(r, true, "then"))];
  });
}

// ---------- one technique: its picture, guide and problems
function viewGuide(slug, fromId) {
  const g = guideBySlug.get(slug);
  if (!g) return viewNotFound();
  const list = techProblems(slug);
  const from = byId.get(fromId);
  const next = nextOpen(slug);
  const target = from || next || list[0];
  return h("article", { class: "page guide" },
    h("div", { class: "guide-main" },
      h("h1", {}, g.title),
      h("p", { class: "lead" }, g.intro),
      pictureView(slug),
      h("a", { class: "btn", href: `#/p/${target.id}` }, from ? "Back to the problem" : next ? "Try one yourself" : "Practise again"),
    ),
    h("div", { class: "guide-more" },
      h("section", {}, h("h2", {}, "The rule"), h("div", { class: "rule-math" }, g.rule.split(/\\q?quad/).flatMap(breakLong).map((r) => tex(r, true)))),
      h("section", {}, h("h2", {}, "When to use it"), h("ul", {}, g.when.map((w) => h("li", {}, richText(w))))),
      h("section", {}, h("h2", {}, "Worked example"),
        h("div", { class: "example" }, exampleLines(g.example)),
        richText(g.tip, "tip")),
      h("section", {}, h("h2", {}, "Problems"),
        h("ol", { class: "plist" }, list.map((p, i) => {
          const done = store.isSolved(p.id);
          return h("li", {}, h("a", { href: `#/p/${p.id}`, "aria-label": `Problem ${i + 1}: ${p.topic}${done ? ", solved" : ""}` },
            h("span", { class: "num" }, String(i + 1)),
            h("span", { class: "math" }, tex(p.q)),
            h("span", { class: "tick" }, done ? "Solved" : ""),
          ));
        }))),
    ),
  );
}

// ---------- practice
function viewProblem(id) {
  const p = byId.get(id);
  if (!p) return viewNotFound();
  store.setLastTechnique(p.tech);
  const g = guideBySlug.get(p.tech);
  const list = techProblems(p.tech);
  const i = list.indexOf(p);
  const solved = store.isSolved(id);
  const after = nextOpen(p.tech, p);
  const following = GUIDES.slice(GUIDES.indexOf(g) + 1).find((x) => nextOpen(x.slug));
  const next = after ? { label: "Next problem", href: `#/p/${after.id}` }
    : following ? { label: `Next: ${following.title}`, href: `#/guide/${following.slug}` }
      : { label: "Back to Learn", href: "#/" };
  const arrow = (q, name, label) => q
    ? h("a", { class: "step-link", href: `#/p/${q.id}`, "aria-label": label }, name)
    : h("span", { class: "step-link", "aria-hidden": "true" });
  const n = solvedIn(list);
  return h("div", { class: "desk" },
    h("nav", { class: "desk-nav", "aria-label": "Techniques in this level" },
      h("h2", {}, levelName(p.level)),
      GUIDES.filter((x) => x.level === p.level).map((x) => techRow(x, x === g)),
      h("a", { class: "link-btn", href: "#/" }, "All levels"),
      h("a", { class: "link-btn", href: "#/daily" }, "Daily challenge"),
    ),
    problemView(p, {
      solved, next, guide: p.tech,
      skip: list[i + 1] && { label: "Skip for now", href: `#/p/${list[i + 1].id}` },
      head: h("header", { class: "problem-head" },
        h("a", { class: "head-name", href: `#/guide/${g.slug}` }, g.title),
        h("span", { class: "head-count" }, arrow(list[i - 1], "‹", "Previous problem"), h("span", {}, `${i + 1} of ${list.length}`), arrow(list[i + 1], "›", "Next problem")),
        meter(n, list.length),
      ),
      unsolve: () => {
        store.unmarkSolved(id);
        feedback.delete(id);
        models.delete(id);
        revealed.delete(id);
        rerender({ focusId: "answer" });
      },
    }),
    h("aside", { class: "desk-picture", "aria-label": "How it works" }, pictureView(p.tech)),
  );
}

// ---------- daily challenge
let challengePick = null; // index chosen with Next, for today's key
let challengeKey = null;

/** The level the daily challenge draws from: the lowest one with problems left. */
function challengeLevel() {
  return LEVEL_IDS.find((lvl) => levelProblems(lvl).some((p) => !store.isSolved(p.id))) || LEVEL_IDS[LEVEL_IDS.length - 1];
}

function dailyChallenge(key) {
  const level = challengeLevel();
  const list = levelProblems(level);
  const ids = store.dailySet(key, level, () => {
    // Next unsolved problems in teaching order; top up with solved ones if the level is nearly done.
    const open = list.filter((p) => !store.isSolved(p.id));
    const done = list.filter((p) => store.isSolved(p.id));
    return [...open, ...done].slice(0, SET_SIZE).map((p) => p.id);
  });
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

function viewDaily() {
  const key = store.todayKey();
  if (challengeKey !== key) {
    challengeKey = key;
    challengePick = null;
  }
  const problems = dailyChallenge(key);
  const solvedToday = new Set(store.solvedIdsOn(key));
  const isDone = (p) => solvedToday.has(p.id);
  const firstOpen = problems.findIndex((p) => !isDone(p));
  const idx = Math.min(challengePick ?? (firstOpen === -1 ? 0 : firstOpen), problems.length - 1);
  challengePick = idx; // stay on this problem after it is solved, until "Next"
  const p = problems[idx];
  const go = (e) => {
    e.preventDefault();
    challengePick = idx + 1;
    rerender({ focusId: "main", top: true });
  };
  const more = idx < problems.length - 1;
  return h("div", { class: "desk single" },
    problemView(p, {
      solved: isDone(p),
      next: more ? { label: "Next", href: "#/daily", onclick: go } : { label: "Back to Learn", href: "#/" },
      skip: more && { label: "Next", href: "#/daily", onclick: go },
      head: h("header", { class: "daily-head" },
        h("p", {}, prettyDate(key)),
        h("ol", { class: "tracker", "aria-label": "Today’s problems" },
          problems.map((q, i) => h("li", {
            class: `${isDone(q) ? "solved" : ""}${i === idx ? " current" : ""}`,
            "aria-current": i === idx ? "step" : null,
            "aria-label": `Problem ${i + 1}${isDone(q) ? ", solved" : ""}`,
          }, String(i + 1)))),
      ),
    }),
  );
}

// ---------- progress
function progressHeadline() {
  const state = LEVEL_IDS.map((lvl) => ({ lvl, n: solvedIn(levelProblems(lvl)), total: levelProblems(lvl).length }));
  const done = state.filter((s) => s.n === s.total);
  const going = state.filter((s) => s.n && s.n < s.total);
  const names = (list) => list.map((s) => levelName(s.lvl)).join(" and ");
  if (done.length === state.length) return "Every level is finished.";
  if (!done.length && !going.length) return "Your progress starts with your first problem.";
  const parts = [];
  if (done.length) parts.push(`${names(done)} ${done.length > 1 ? "are" : "is"} finished.`);
  if (going.length === 1 || (going.length && done.length)) parts.push(`${names(going)} ${going.length > 1 ? "are" : "is"} under way.`);
  else if (going.length) parts.push(`${going.length} levels are under way.`);
  return parts.join(" ");
}

function viewProgress() {
  const now = currentGuide();
  return h("div", { class: "page progress" },
    h("h1", {}, progressHeadline()),
    h("p", { class: "lead" }, `${solvedIn(PROBLEMS)} of ${PROBLEMS.length} problems solved`),
    h("div", { class: "levels-bars" }, LEVEL_IDS.map((lvl) => {
      const all = levelProblems(lvl);
      const n = solvedIn(all);
      const guides = GUIDES.filter((g) => g.level === lvl);
      const learned = guides.filter((g) => solvedIn(techProblems(g.slug)) === techProblems(g.slug).length).length;
      return h("section", {},
        h("h2", {}, levelName(lvl), h("span", {}, n === all.length ? `all ${n}` : `${n} of ${all.length}`)),
        h("div", { class: "techbar", style: `grid-template-columns:${guides.map((g) => `${techProblems(g.slug).length}fr`).join(" ")}` },
          guides.map((g) => {
            const list = techProblems(g.slug);
            const k = solvedIn(list);
            return h("a", { href: `#/guide/${g.slug}`, title: g.title, "aria-label": `${g.title}: ${k} of ${list.length} solved` }, meter(k, list.length));
          })),
        h("p", {}, n === all.length ? "Every technique finished"
          : now?.level === lvl && n ? `Now: ${now.title}`
            : `${learned ? `${learned} of ${guides.length} techniques finished` : guides.map((g) => g.title).join(", ")}`),
      );
    })),
    h("p", { class: "bar-note" }, "Each bar is one technique. Longer bars have more problems."),
    syncSection(),
    h("button", {
      class: "link-btn reset", type: "button",
      onclick: () => {
        if (window.confirm("Clear all progress on this device?")) {
          store.reset();
          models.clear();
          feedback.clear();
          revealed.clear();
          rerender();
        }
      },
    }, "Reset progress"),
  );
}

function syncLink() {
  return `${location.origin}${location.pathname}#/sync/${store.exportCode()}`;
}

function syncSection() {
  const status = h("p", { class: "sync-status", role: "status" });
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
    h("h2", { id: "sync-h" }, "Use another device"),
    h("p", { class: "sync-text" }, "Open this link on your phone or computer to add your progress there. It holds your solved problems, so keep it to yourself. Do it again whenever you switch devices; progress from both sides is combined."),
    field,
    h("div", { class: "row" }, h("button", { class: "btn solid", onclick: copy }, "Copy link"), share),
    status,
  );
}

function viewSync(code) {
  const added = store.importCode(code);
  // Drop the code from the address bar so it isn't bookmarked or re-imported.
  history.replaceState(null, "", `${location.pathname}#/`);
  return h("div", { class: "page" },
    h("h1", {}, added < 0 ? "That link didn’t work" : "Progress synced"),
    h("p", {}, added < 0
      ? "The sync link looks incomplete. Copy it again from the Progress page on your other device."
      : added === 0 ? "This device already had everything in that link." : `Added ${added} solved ${added === 1 ? "problem" : "problems"} to this device.`),
    h("p", {}, h("a", { href: "#/progress" }, "See your progress →")),
  );
}

function viewNotFound() {
  return h("div", { class: "page" },
    h("h1", {}, "Not found"),
    h("p", {}, h("a", { href: "#/" }, "Go to Learn")),
  );
}

// ---------- router
function parse() {
  const [route, arg, extra] = location.hash.replace(/^#\/?/, "").split("/");
  if (!route || route === "library") return { name: "learn", title: "Integrals Daily" };
  if (route === "daily") return { name: "daily", title: "Daily challenge" };
  if (route === "progress") return { name: "progress", title: "Progress" };
  if (route === "p" && arg) return { name: "problem", id: decodeURIComponent(arg), title: "Practise" };
  if (route === "guide" && arg) return { name: "guide", slug: arg, from: extra, title: guideBySlug.get(arg)?.title || "Not found" };
  if (route === "sync" && arg) return { name: "sync", code: arg, title: "Sync" };
  return { name: "notfound", title: "Not found" };
}

function rerender({ focusId, scroll, top } = {}) {
  const r = parse();
  const view = {
    learn: () => viewLearn(), daily: () => viewDaily(), progress: () => viewProgress(), problem: () => viewProblem(r.id),
    guide: () => viewGuide(r.slug, r.from), sync: () => viewSync(r.code), notfound: () => viewNotFound(),
  }[r.name]();
  main.replaceChildren(view);
  document.body.dataset.view = r.name;
  const tab = r.name === "progress" || r.name === "sync" ? "progress" : "learn";
  for (const a of document.querySelectorAll("[data-nav]")) {
    if (a.dataset.nav === tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  document.title = r.name === "learn" ? r.title : `${r.title} · Integrals Daily`;
  if (top) window.scrollTo(0, 0);
  const el = focusId && document.getElementById(focusId);
  if (el) {
    el.focus({ preventScroll: true });
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (scroll) el.scrollIntoView({ block: "start", behavior });
    else if (!top) el.scrollIntoView({ block: "nearest", behavior });
  }
}

window.addEventListener("hashchange", () => {
  rerender();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
// Roll over to the new day's challenge if the app stays open past midnight.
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
  // When a new version of the site takes over, reload once so the page shows it.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
}
