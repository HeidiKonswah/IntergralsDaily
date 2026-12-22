// The answer box: a small structured editor for maths. The learner sees real
// fractions, powers and roots while typing; `text()` turns them into the plain
// form that mathparse.js reads. MathModel has no DOM in it, so tools can test it.
//
// A row is an array of nodes. A node is an atom { a: "x" } or a box
// { k: "frac" | "pow" | "sqrt", r: [row, ...] }.

const FUNCS = ["arcsin", "arccos", "arctan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "sec", "csc", "cot", "log", "exp", "ln"];
const WORDS = [...FUNCS, "sqrt", "pi"].sort((a, b) => b.length - a.length);
const OPEN = { "(": 1, "[": 1, "{": 1 };
const CLOSE = { ")": 1, "]": 1, "}": 1 };
const SUPERS = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
const isFunc = (n) => Boolean(n && FUNCS.includes(n.a));

/** Brackets opened but not closed in the first `end` nodes of a row. */
function openCount(row, end = row.length) {
  let n = 0;
  for (let i = 0; i < end; i++) {
    if (row[i].a === "(") n++;
    else if (row[i].a === ")") n = Math.max(0, n - 1);
  }
  return n;
}
const barOpen = (row, end = row.length) => row.slice(0, end).filter((n) => n.a === "|").length % 2 === 1;

export class MathModel {
  constructor() {
    this.root = [];
    this.row = this.root;
    this.i = 0;
  }

  clear() {
    this.root = [];
    this.row = this.root;
    this.i = 0;
  }

  /** The box that holds a row: { node, slot, row, i }, or null for the root. */
  parent(target = this.row, row = this.root) {
    for (let i = 0; i < row.length; i++) {
      const boxes = row[i].r || [];
      for (let slot = 0; slot < boxes.length; slot++) {
        if (boxes[slot] === target) return { node: row[i], slot, row, i };
        const deep = this.parent(target, boxes[slot]);
        if (deep) return deep;
      }
    }
    return null;
  }

  put(node) {
    this.row.splice(this.i, 0, node);
    this.i++;
  }

  box(kind, rows = [[]], slot = 0) {
    this.put({ k: kind, r: rows });
    this.row = rows[slot];
    this.i = this.row.length;
  }

  /** Step out of the current box, to just after it. */
  exit() {
    const up = this.parent();
    if (!up) return false;
    this.row = up.row;
    this.i = up.i + 1;
    return true;
  }

  /** The → key: top of a fraction, then bottom, then out. */
  leave() {
    const up = this.parent();
    if (!up) return this.move(1);
    if (up.node.k === "frac" && up.slot === 0) {
      this.row = up.node.r[1];
      this.i = this.row.length;
    } else this.exit();
  }

  /** Every place the cursor can be, in reading order. */
  places(row = this.root, out = []) {
    for (let i = 0; i <= row.length; i++) {
      out.push({ row, i });
      for (const inner of row[i]?.r || []) this.places(inner, out);
    }
    return out;
  }

  move(step) {
    const all = this.places();
    const at = all.findIndex((p) => p.row === this.row && p.i === this.i);
    const to = all[Math.min(all.length - 1, Math.max(0, at + step))];
    this.row = to.row;
    this.i = to.i;
  }

  toEnd() {
    this.row = this.root;
    this.i = this.root.length;
  }

  backspace() {
    if (this.i > 0) {
      const prev = this.row[this.i - 1];
      if (prev.r && prev.r.some((r) => r.length)) {
        // Go inside the box rather than deleting it whole.
        this.row = prev.r[prev.r.length - 1];
        this.i = this.row.length;
        if (this.i === 0) this.leaveBack();
      } else {
        this.row.splice(this.i - 1, 1);
        this.i--;
      }
      return;
    }
    const up = this.parent();
    if (!up) return;
    if (up.node.k === "frac" && up.slot === 1 && !this.row.length) return this.leaveBack();
    // At the start of a box: take the box away and keep what was in it.
    const before = up.node.r.slice(0, up.slot).flat().length;
    up.row.splice(up.i, 1, ...up.node.r.flat());
    this.row = up.row;
    this.i = up.i + before;
  }

  /** From an empty bottom, go back to the end of the top. */
  leaveBack() {
    const up = this.parent();
    if (up && up.slot > 0) {
      this.row = up.node.r[up.slot - 1];
      this.i = this.row.length;
    }
  }

  /** Where the term before the cursor starts: what "/" takes as its top. */
  termStart() {
    const row = this.row;
    let i = this.i;
    while (i > 0) {
      const a = row[i - 1].a;
      if (a === ")") {
        let depth = 0;
        let j = i - 1;
        for (; j >= 0; j--) {
          if (row[j].a === ")") depth++;
          else if (row[j].a === "(" && --depth === 0) break;
        }
        if (j < 0) break;
        i = j;
      } else if (a === "|") {
        if (barOpen(row, i)) break; // an opening bar
        let j = i - 2;
        while (j >= 0 && row[j].a !== "|") j--;
        i = j;
      } else if (a === "(" || a === "+" || a === "-" || a === "*") break;
      else i--;
    }
    return i;
  }

  fraction() {
    const from = this.termStart();
    const top = this.row.splice(from, this.i - from);
    this.i = from;
    this.box("frac", [top, []], top.length ? 1 : 0);
  }

  close() {
    // A closing bracket belongs to the nearest row with an open one.
    let guard = 0;
    while (!openCount(this.row, this.i) && this.parent() && guard++ < 20) this.exit();
    const up = this.parent();
    const wraps = up && this.row[0]?.a === "(" && openCount(this.row, this.i) === 1
      && !this.row.slice(1, this.i).some((_, k) => openCount(this.row, k + 1) === 0);
    if (wraps && this.i === this.row.length && !(up.node.k === "frac" && up.slot === 0)) {
      // x^(3/2): the box already does the job of the brackets.
      this.row.splice(0, 1);
      this.exit();
    } else this.put({ a: ")" });
  }

  bar() {
    while (!barOpen(this.row, this.i) && this.row.length && this.parent() && barOpen(this.parent().row, this.parent().i)) this.exit();
    this.put({ a: "|" });
  }

  /** In typed text, x^3+1 means x³ + 1: an operator ends the power, bottom or root. */
  endBox() {
    for (;;) {
      const up = this.parent();
      if (!up || !this.i || openCount(this.row, this.i) || barOpen(this.row, this.i)) return;
      if (up.node.k === "frac" && up.slot === 0) return;
      const last = this.row[this.i - 1];
      if (isFunc(last) || last.a === "-" || last.a === "+" || last.a === "*") return;
      this.exit();
    }
  }

  /** One typed character. */
  type(ch) {
    if (SUPERS[ch]) {
      const up = this.i > 0 && this.row[this.i - 1];
      if (up && up.k === "pow" && this.superRun) up.r[0].push({ a: SUPERS[ch] });
      else this.put({ k: "pow", r: [[{ a: SUPERS[ch] }]] });
      this.superRun = true;
      return;
    }
    this.superRun = false;
    if (ch === "−" || ch === "–" || ch === "—") ch = "-";
    if (ch === "·" || ch === "×" || ch === "⋅") ch = "*";
    if (ch === "÷") ch = "/";
    if (ch === " ") {
      if (this.i && !isFunc(this.row[this.i - 1])) this.endBox();
    } else if (/[0-9.]/.test(ch)) this.put({ a: ch });
    else if (ch === "+" || ch === "-" || ch === "*") { this.endBox(); this.put({ a: ch }); }
    else if (ch === "/") { this.endBox(); this.fraction(); }
    else if (ch === "^") this.box("pow");
    else if (OPEN[ch]) {
      const last = this.row[this.i - 1];
      if (last && !isFunc(last) && last.a !== "|") this.endBox();
      this.put({ a: "(" });
    } else if (CLOSE[ch]) this.close();
    else if (ch === "|") this.bar();
    else if (ch === "√") this.box("sqrt");
    else if (ch === "π") this.put({ a: "pi" });
    else if (/[a-zA-Z]/.test(ch)) this.letter(ch === "C" ? "C" : ch.toLowerCase());
  }

  letter(ch) {
    this.put({ a: ch });
    // Join letters into a function name as soon as one is complete.
    let run = "";
    for (let j = this.i - 1; j >= 0 && this.row[j].a && /^[a-z]+$/.test(this.row[j].a); j--) run = this.row[j].a + run;
    const word = WORDS.find((w) => run.endsWith(w));
    if (!word) return;
    let len = 0;
    let from = this.i;
    while (len < word.length) len += this.row[--from].a.length;
    if (len !== word.length) return;
    this.row.splice(from, this.i - from);
    this.i = from;
    if (word === "sqrt") this.box("sqrt");
    else this.put({ a: word });
  }

  insert(text) {
    for (const ch of text) this.type(ch);
  }

  /** One key of the on-screen keypad. */
  key(id) {
    this.superRun = false;
    if (/^[0-9.]$/.test(id) || id === "x" || id === "e" || id === "pi" || id === "+" || id === "-") this.put({ a: id });
    else if (id === "exp") { this.put({ a: "e" }); this.box("pow"); }
    else if (FUNCS.includes(id)) { this.put({ a: id }); this.put({ a: "(" }); }
    else if (id === "(") this.put({ a: "(" });
    else if (id === ")") this.close();
    else if (id === "|") this.bar();
    else if (id === "frac") this.fraction();
    else if (id === "pow") this.box("pow");
    else if (id === "sqrt") this.box("sqrt");
    else if (id === "plusC") { this.toEnd(); while (openCount(this.root)) this.close(); this.put({ a: "+" }); this.put({ a: "C" }); }
    else if (id === "next") {
      if (this.i === this.row.length && openCount(this.row)) this.close(); // finish an open bracket first
      else this.leave();
    }
    else if (id === "del") this.backspace();
  }

  text(row = this.root) {
    return row.map((n, i) => {
      if (n.k === "frac") return `((${this.text(n.r[0])})/(${this.text(n.r[1])}))`;
      if (n.k === "pow") return `^(${this.text(n.r[0])})`;
      if (n.k === "sqrt") return `sqrt(${this.text(n.r[0])})`;
      if (n.a === "c") return " C ";
      if (/[a-z]/i.test(n.a)) return ` ${n.a}${row[i + 1]?.k === "pow" ? "" : " "}`;
      return n.a;
    }).join("");
  }

  /** What still needs filling in, as a sentence, or null. */
  unfinished() {
    if (this.places().some((p) => p.row !== this.root && p.row.length === 0)) return "There is an empty box. Fill it in, then check again.";
    const rows = new Set(this.places().map((p) => p.row));
    for (const r of rows) {
      if (openCount(r)) return "A bracket is still open. Add ) and check again.";
      if (barOpen(r)) return "A | is still open. Close it and check again.";
    }
    return null;
  }

  /** A short hint about the box the cursor is in. */
  hint() {
    const up = this.parent();
    if (!up) return "";
    if (up.node.k === "pow") return "In the power. Press → to come back down.";
    if (up.node.k === "sqrt") return "Under the root. Press → to come out.";
    return up.slot === 0 ? "Writing the top. Press → for the bottom." : "Writing the bottom. Press → when done.";
  }
}

// ---------- the box on the page

const SHOW = { pi: "π", "-": "−", "*": "·" };

function draw(model) {
  const el = (cls, ...kids) => {
    const s = document.createElement("span");
    s.className = cls;
    s.append(...kids);
    return s;
  };
  const drawRow = (row) => {
    const out = el("mf-row");
    out.place = { row, i: row.length };
    if (!row.length && row !== model.root) out.append(el("mf-empty"));
    row.forEach((n, i) => {
      if (i === model.i && row === model.row) out.append(el("mf-caret"));
      let node;
      if (n.k === "frac") node = el("mf-frac", drawRow(n.r[0]), drawRow(n.r[1]));
      else if (n.k === "pow") node = el("mf-pow", drawRow(n.r[0]));
      else if (n.k === "sqrt") node = el("mf-sqrt", el("mf-root", "√"), drawRow(n.r[0]));
      else {
        const kind = /^[a-zA-Z]$/.test(n.a) ? " mf-var" : /^[+*-]$/.test(n.a) && i > 0 && row[i - 1].a !== "(" ? " mf-op" : isFunc(n) ? " mf-fn" : "";
        node = el("mf-atom" + kind, SHOW[n.a] || n.a);
      }
      if (!n.r) node.place = { row, i };
      out.append(node);
    });
    if (model.i === row.length && row === model.row) out.append(el("mf-caret"));
    if (row === model.row && row !== model.root) out.classList.add("mf-here");
    return out;
  };
  return drawRow(model.root);
}

/**
 * The editable box. `onsubmit` runs on Enter, `onchange` after every edit.
 * Returns the element, with `press(id)` for keypad keys.
 */
export function mathField(model, { label, describedby, onsubmit, onchange, placeholder }) {
  const box = document.createElement("div");
  box.className = "mf";
  box.tabIndex = 0;
  box.setAttribute("role", "textbox");
  box.setAttribute("aria-label", label);
  if (describedby) box.setAttribute("aria-describedby", describedby);

  const refresh = (edited = true) => {
    const spoken = document.createElement("span");
    spoken.className = "sr-only";
    spoken.textContent = model.text().replace(/\s+/g, " ").trim();
    const view = draw(model);
    view.setAttribute("aria-hidden", "true");
    box.replaceChildren(spoken, view);
    if (!model.root.length) {
      const ph = document.createElement("span");
      ph.className = "mf-placeholder";
      ph.setAttribute("aria-hidden", "true");
      ph.textContent = placeholder;
      box.append(ph);
    }
    // Keep the caret in sight in a long answer.
    const caret = box.querySelector(".mf-caret");
    if (caret && box.isConnected) {
      const b = box.getBoundingClientRect();
      const c = caret.getBoundingClientRect();
      if (c.right > b.right - 12) box.scrollLeft += c.right - b.right + 28;
      else if (c.left < b.left + 4) box.scrollLeft -= b.left - c.left + 28;
    }
    if (edited) onchange?.();
  };

  box.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || (e.altKey && e.key.length > 1) || e.isComposing) return;
    const k = e.key;
    if (k === "Enter") onsubmit?.();
    else if (k === "Backspace") model.backspace();
    else if (k === "ArrowRight") model.move(1);
    else if (k === "ArrowLeft") model.move(-1);
    else if (k === "End") model.toEnd();
    else if (k === "Home") { model.row = model.root; model.i = 0; }
    else if (k.length === 1) model.type(k);
    else return;
    e.preventDefault();
    if (k !== "Enter") refresh();
  });
  box.addEventListener("paste", (e) => {
    e.preventDefault();
    model.insert(e.clipboardData.getData("text").slice(0, 200));
    refresh();
  });
  box.addEventListener("click", (e) => {
    let t = e.target;
    while (t !== box && !t.place) t = t.parentNode;
    if (t === box) model.toEnd();
    else {
      const r = t.getBoundingClientRect();
      const atom = t.classList.contains("mf-atom");
      model.row = t.place.row;
      model.i = atom ? t.place.i + (e.clientX > r.left + r.width / 2 ? 1 : 0) : t.place.row.length;
    }
    refresh();
  });

  box.press = (id) => { model.key(id); refresh(); };
  refresh(false);
  return box;
}

// ---------- keys

const slot = '<i class="k-box"></i>';
const FACE = {
  x: ["<em>x</em>", "x"], e: ["<em>e</em>", "e"], pi: ["π", "pi"], ".": [".", "decimal point"],
  "+": ["+", "plus"], "-": ["−", "minus"], "(": ["(", "open bracket"], ")": [")", "close bracket"], "|": ["|", "absolute value bar"],
  pow: [`<em>x</em><sup>${slot}</sup>`, "power"], exp: [`<em>e</em><sup>${slot}</sup>`, "e to a power"],
  frac: [`<span class="k-frac">${slot}<b></b>${slot}</span>`, "fraction"], sqrt: [`√${slot}`, "square root"],
  plusC: ["+ <em>C</em>", "plus C"], next: ["→", "next box"],
  del: ['<svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.5h14v15H8L1.5 9zM12 6l6 6M18 6l-6 6"/></svg>', "delete"],
};

function keyButton(id, press, extra = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `key k-${/^\w+$/.test(id) ? id : "sym"}`;
  b.setAttribute("aria-label", FACE[id]?.[1] || id);
  b.innerHTML = `<span class="k-face">${FACE[id]?.[0] || id}</span>${extra}`;
  // Keep focus (and the caret) in the answer box.
  b.addEventListener("pointerdown", (e) => e.preventDefault());
  b.addEventListener("click", () => press(id));
  return b;
}

const MAIN_ROW = ["sin", "cos", "tan", "ln", "sqrt", "(", ")"];
const MORE_ROW = ["arcsin", "arctan", "sec", "csc", "cot", "|", ")"];
const REST = ["x", "exp", "pow", "7", "8", "9", "del", "e", "pi", "frac", "4", "5", "6", "+", null, ".", "0", "1", "2", "3", "-", "plusC", "next"];
let moreKeys = false; // which top row is showing

/** The full keypad, for phones and tablets. */
export function keypad(press, submitButton) {
  const pad = document.createElement("div");
  pad.className = "keypad";
  pad.setAttribute("role", "group");
  pad.setAttribute("aria-label", "Maths keypad");
  const fill = () => {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "key k-more";
    more.setAttribute("aria-pressed", String(moreKeys));
    more.setAttribute("aria-label", "More functions");
    more.innerHTML = '<span class="k-face">more</span>';
    more.addEventListener("pointerdown", (e) => e.preventDefault());
    more.addEventListener("click", () => { moreKeys = !moreKeys; fill(); pad.querySelector(".k-more").focus({ preventScroll: true }); });
    pad.replaceChildren(
      ...(moreKeys ? MORE_ROW : MAIN_ROW).map((id) => keyButton(id, press)),
      ...REST.map((id) => (id === null ? more : keyButton(id, press))),
      submitButton,
    );
  };
  fill();
  return pad;
}

const SHORTCUTS = [["pow", "^"], ["frac", "/"], ["sqrt", "sqrt"], ["pi", "pi"], ["sin", "sin"], ["ln", "ln"], ["exp", "e ^"], ["next", "→"]];

/** The row of symbols for computers: click one, or type what is written under it. */
export function shortcutRow(press) {
  const row = document.createElement("div");
  row.className = "shortcuts";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Maths symbols");
  row.append(...SHORTCUTS.map(([id, typed]) => keyButton(id, press, `<kbd>${typed}</kbd>`)));
  return row;
}
