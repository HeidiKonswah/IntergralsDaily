// Progress lives in localStorage on this device only.
const KEY = "integrals-daily:v1";

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && typeof data === "object" && data.solved) {
      data.challenges ||= {};
      return data;
    }
  } catch {}
  return { solved: {}, challenges: {} };
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
}

export function keyOf(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey() {
  return keyOf(new Date());
}

function shiftKey(key, days) {
  const [y, m, d] = key.split("-").map(Number);
  return keyOf(new Date(y, m - 1, d + days));
}

export function isSolved(id) {
  return Boolean(load().solved[id]);
}

export function markSolved(id, stepsSeen, { checked = false } = {}) {
  const data = load();
  const today = todayKey();
  // Keep the first solve date so streak history stays stable.
  if (!data.solved[id]) data.solved[id] = { date: today, steps: stepsSeen, checked };
  const day = (data.challenges[today] ||= []);
  if (!day.includes(id)) day.push(id);
  save(data);
}

/** Problems solved on a given day (used by the daily challenge tracker). */
export function solvedIdsOn(key) {
  return load().challenges[key] || [];
}

export function unmarkSolved(id) {
  const data = load();
  delete data.solved[id];
  for (const [day, ids] of Object.entries(data.challenges)) {
    data.challenges[day] = ids.filter((x) => x !== id);
    if (!data.challenges[day].length) delete data.challenges[day];
  }
  save(data);
}

// ---------- level and daily sets

export function getLevel() {
  const lvl = load().level;
  return [1, 2, 3, 4].includes(lvl) ? lvl : 1;
}

export function setLevel(level) {
  const data = load();
  data.level = level;
  save(data);
}

export function isUpDismissed(level) {
  return (load().dismissedUp || []).includes(level);
}

export function dismissUp(level) {
  const data = load();
  data.dismissedUp = [...new Set([...(data.dismissedUp || []), level])];
  save(data);
}

/** Today's frozen set for a level, created once by `make` so it doesn't reshuffle as you solve. */
export function dailySet(key, level, make) {
  const data = load();
  data.sets ||= {};
  // Keep only the last couple of weeks of sets.
  for (const day of Object.keys(data.sets)) if (day < shiftKey(key, -14)) delete data.sets[day];
  const day = (data.sets[key] ||= {});
  if (!day[level]) {
    day[level] = make();
    save(data);
  }
  return day[level];
}

export function reset() {
  const { level } = load();
  save({ solved: {}, challenges: {}, level });
}

/** Sorted unique dates on which at least one problem was solved. */
export function activeDays() {
  const data = load();
  const days = new Set(Object.values(data.solved).map((s) => s.date));
  for (const day of Object.keys(data.challenges)) days.add(day);
  return [...days].sort();
}

export function solvedOn(key) {
  return activeDays().includes(key);
}

export function lastDays(n) {
  const active = new Set(activeDays());
  const today = todayKey();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = shiftKey(today, -i);
    out.push({ key, active: active.has(key) });
  }
  return out;
}

/**
 * current: consecutive days with a solve, ending today, or ending yesterday
 * if today has no solve yet (the streak is still alive until midnight).
 */
export function streaks() {
  const days = activeDays();
  const set = new Set(days);
  const today = todayKey();
  let cursor = set.has(today) ? today : shiftKey(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = shiftKey(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of days) {
    run = prev && shiftKey(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest };
}

// ---------- sync between devices
// Progress travels inside a link: #/sync/<code>. Nothing is sent to a server.

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function exportCode() {
  const compact = {};
  for (const [id, s] of Object.entries(load().solved)) compact[id] = [s.date, s.steps ?? 0];
  return toBase64Url(JSON.stringify({ v: 1, s: compact, c: load().challenges }));
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Merge progress from a sync code. Returns how many problems were new, or -1 if the code is invalid. */
export function importCode(code) {
  let incoming;
  try {
    incoming = JSON.parse(fromBase64Url(code));
  } catch {
    return -1;
  }
  if (!incoming || incoming.v !== 1 || typeof incoming.s !== "object") return -1;
  const data = load();
  let added = 0;
  for (const [id, entry] of Object.entries(incoming.s)) {
    if (!Array.isArray(entry) || !DATE_RE.test(entry[0]) || !/^L\d-\d{2}$/.test(id)) continue;
    const [date, steps] = entry;
    const mine = data.solved[id];
    if (!mine) {
      data.solved[id] = { date, steps: Number(steps) || 0 };
      added++;
    } else if (date < mine.date) {
      // Keep the earliest solve so both devices agree on the streak history.
      data.solved[id] = { date, steps: Number(steps) || 0 };
    }
  }
  if (incoming.c && typeof incoming.c === "object") {
    for (const [day, ids] of Object.entries(incoming.c)) {
      if (!DATE_RE.test(day) || !Array.isArray(ids)) continue;
      const mineDay = (data.challenges[day] ||= []);
      for (const id of ids) if (/^L\d-\d{2}$/.test(id) && !mineDay.includes(id)) mineDay.push(id);
    }
  }
  save(data);
  return added;
}
