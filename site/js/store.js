// Progress lives in localStorage on this device only.
const KEY = "integrals-daily:v1";

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && typeof data === "object" && data.solved) return data;
  } catch {}
  return { solved: {} };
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

export function markSolved(id, stepsSeen) {
  const data = load();
  data.solved[id] = { date: todayKey(), steps: stepsSeen };
  save(data);
}

export function unmarkSolved(id) {
  const data = load();
  delete data.solved[id];
  save(data);
}

export function reset() {
  save({ solved: {} });
}

/** Sorted unique dates on which at least one problem was solved. */
export function activeDays() {
  const days = new Set(Object.values(load().solved).map((s) => s.date));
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
