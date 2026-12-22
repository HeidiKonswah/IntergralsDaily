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
  // Keep the first solve date.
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
  save({ solved: {}, challenges: {} });
}

// ---------- where to continue

/** The technique practised last on this device, or null. */
export function lastTechnique() {
  return load().last || null;
}

export function setLastTechnique(slug) {
  const data = load();
  if (data.last === slug) return;
  data.last = slug;
  save(data);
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
      // Keep the earliest solve so both devices agree.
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
