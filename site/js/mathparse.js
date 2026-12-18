// A small parser for answers typed as plain text, e.g. "x^3/3 + C", "e^x(x-1)",
// "1/2 ln|x^2+4|", "sin^2 x / 2", "sqrt(pi)/2". It builds a tree that can be
// evaluated numerically (to check answers) and printed as LaTeX (for the preview).

const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  sec: (v) => 1 / Math.cos(v), csc: (v) => 1 / Math.sin(v), cot: (v) => 1 / Math.tan(v),
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  ln: Math.log, log: Math.log, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs,
};
const FUNC_TEX = {
  sin: "\\sin", cos: "\\cos", tan: "\\tan", sec: "\\sec", csc: "\\csc", cot: "\\cot",
  arcsin: "\\arcsin", arccos: "\\arccos", arctan: "\\arctan", asin: "\\arcsin", acos: "\\arccos", atan: "\\arctan",
  sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh", ln: "\\ln", log: "\\ln", exp: "\\exp",
};
const CONSTS = { pi: Math.PI, "π": Math.PI, e: Math.E, E: Math.E };
const NAMES = [...Object.keys(FUNCS), "pi"].sort((a, b) => b.length - a.length);

function normalise(src) {
  return src
    .replace(/[−–—]/g, "-")
    .replace(/[·×⋅]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\*\*/g, "^")
    .replace(/√/g, "sqrt")
    .replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/\\(?=[a-z])/gi, "") // tolerate \sin, \ln, \pi
    .replace(/\\(left|right)/g, "")
    .trim();
}

function tokenize(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i));
      if (!m) throw new Error("number");
      tokens.push({ t: "num", v: parseFloat(m[1]), s: m[1] });
      i += m[1].length;
      continue;
    }
    if (/[a-zA-Zπ]/.test(ch)) {
      const rest = src.slice(i);
      const name = NAMES.find((n) => rest.toLowerCase().startsWith(n));
      if (name) {
        tokens.push(name === "pi" ? { t: "const", v: "pi" } : { t: "func", v: name });
        i += name.length;
      } else {
        tokens.push(ch === "π" ? { t: "const", v: "pi" } : ch === "e" || ch === "E" ? { t: "const", v: "e" } : { t: "var", v: ch });
        i += 1;
      }
      continue;
    }
    if ("+-*/^()[]{}|,".includes(ch)) {
      tokens.push({ t: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected “${ch}”`);
  }
  return tokens;
}

export function parse(input) {
  const src = normalise(input);
  if (!src) throw new Error("empty");
  const tokens = tokenize(src);
  let pos = 0;
  let absDepth = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const expect = (t) => {
    const tok = next();
    if (!tok || tok.t !== t) throw new Error(`Expected “${t}”`);
  };
  const CLOSE = { "(": ")", "[": "]", "{": "}" };

  // Can the token start a factor? Used for implicit multiplication.
  const startsFactor = (tok) =>
    tok && (tok.t === "num" || tok.t === "var" || tok.t === "const" || tok.t === "func" || tok.t === "(" || tok.t === "[" || tok.t === "{" || (tok.t === "|" && absDepth === 0));

  function expr() {
    let node = term();
    while (peek() && (peek().t === "+" || peek().t === "-")) {
      const op = next().t;
      node = { op, a: node, b: term() };
    }
    return node;
  }

  function term() {
    let node = unary();
    for (;;) {
      const tok = peek();
      if (tok && (tok.t === "*" || tok.t === "/")) {
        next();
        node = { op: tok.t, a: node, b: unary() };
      } else if (startsFactor(tok)) {
        node = { op: "*", a: node, b: power(), implicit: true };
      } else break;
    }
    return node;
  }

  function unary() {
    if (peek() && peek().t === "-") { next(); return { op: "neg", a: unary() }; }
    if (peek() && peek().t === "+") { next(); return unary(); }
    return power();
  }

  function power() {
    const base = primary();
    if (peek() && peek().t === "^") {
      next();
      return { op: "^", a: base, b: unary() };
    }
    return base;
  }

  // Argument of a function written without brackets: "sin x", "sin 2x", "ln x^2".
  function bareArg() {
    let node = power();
    while (peek() && (peek().t === "num" || peek().t === "var" || peek().t === "const")) {
      node = { op: "*", a: node, b: power(), implicit: true };
    }
    return node;
  }

  function primary() {
    const tok = next();
    if (!tok) throw new Error("The answer ends too early");
    if (tok.t === "num") return { op: "num", v: tok.v, s: tok.s };
    if (tok.t === "var") return { op: "var", v: tok.v };
    if (tok.t === "const") return { op: "const", v: tok.v };
    if (tok.t in CLOSE) {
      const inner = expr();
      expect(CLOSE[tok.t]);
      return { op: "group", a: inner };
    }
    if (tok.t === "|") {
      absDepth++;
      const inner = expr();
      absDepth--;
      expect("|");
      return { op: "abs", a: inner };
    }
    if (tok.t === "func") {
      // sin^2 x means (sin x)^2
      let exponent = null;
      if (peek() && peek().t === "^") {
        next();
        exponent = power();
      }
      let arg;
      if (peek() && peek().t in CLOSE) {
        const open = next().t;
        arg = expr();
        expect(CLOSE[open]);
      } else if (peek() && peek().t === "|") {
        arg = primary();
      } else {
        arg = bareArg();
      }
      const call = { op: "call", f: tok.v, a: arg };
      return exponent ? { op: "^", a: call, b: exponent, fpow: true } : call;
    }
    throw new Error(`Unexpected “${tok.t}”`);
  }

  const tree = expr();
  if (pos < tokens.length) throw new Error(`Unexpected “${tokens[pos].t === "num" ? tokens[pos].s : tokens[pos].v || tokens[pos].t}”`);
  return tree;
}

export function evaluate(node, vars) {
  switch (node.op) {
    case "num": return node.v;
    case "var": return node.v in vars ? vars[node.v] : NaN;
    case "const": return node.v === "pi" ? Math.PI : Math.E;
    case "group": return evaluate(node.a, vars);
    case "abs": return Math.abs(evaluate(node.a, vars));
    case "neg": return -evaluate(node.a, vars);
    case "+": return evaluate(node.a, vars) + evaluate(node.b, vars);
    case "-": return evaluate(node.a, vars) - evaluate(node.b, vars);
    case "*": return evaluate(node.a, vars) * evaluate(node.b, vars);
    case "/": return evaluate(node.a, vars) / evaluate(node.b, vars);
    case "^": return Math.pow(evaluate(node.a, vars), evaluate(node.b, vars));
    case "call": return FUNCS[node.f](evaluate(node.a, vars));
    default: return NaN;
  }
}

export function variables(node, out = new Set()) {
  if (node.op === "var") out.add(node.v);
  for (const k of ["a", "b"]) if (node[k]) variables(node[k], out);
  return out;
}

const PREC = { "+": 1, "-": 1, neg: 2, "*": 2, "/": 2, "^": 4 };

function wrap(tex, need) {
  return need ? `\\left(${tex}\\right)` : tex;
}

export function toTex(node, parent = 0) {
  switch (node.op) {
    case "num": return node.s;
    case "var": return node.v;
    case "const": return node.v === "pi" ? "\\pi" : "e";
    case "group": return `\\left(${toTex(node.a)}\\right)`;
    case "abs": return `\\left|${toTex(node.a)}\\right|`;
    case "neg": return wrap(`-${toTex(node.a, 2)}`, parent > 2);
    case "+":
    case "-": return wrap(`${toTex(node.a, 1)} ${node.op} ${toTex(node.b, 2)}`, parent > 1);
    case "*": {
      const a = toTex(node.a, 2);
      const b = toTex(node.b, 2);
      const sep = node.implicit ? (/^[0-9]/.test(b) ? " \\cdot " : "\\,") : " \\cdot ";
      return wrap(`${a}${sep}${b}`, parent > 2);
    }
    case "/": return `\\frac{${toTex(strip(node.a))}}{${toTex(strip(node.b))}}`;
    case "^":
      if (node.fpow && node.a.op === "call" && FUNC_TEX[node.a.f]) {
        return `${FUNC_TEX[node.a.f]}^{${toTex(strip(node.b))}}${argTex(node.a.a)}`;
      }
      return `{${toTex(node.a, 5)}}^{${toTex(strip(node.b))}}`;
    case "call":
      if (node.f === "sqrt") return `\\sqrt{${toTex(strip(node.a))}}`;
      if (node.f === "abs") return `\\left|${toTex(strip(node.a))}\\right|`;
      return `${FUNC_TEX[node.f] || node.f}${argTex(node.a)}`;
    default: return "";
  }
}

function strip(node) {
  return node.op === "group" ? node.a : node;
}

function argTex(arg) {
  const inner = strip(arg);
  if (inner.op === "var" || inner.op === "num" || inner.op === "const" || inner.op === "abs") return ` ${toTex(inner)}`;
  return `\\left(${toTex(inner)}\\right)`;
}

// ---------- checking

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * check: { kind: "ind", F, lo, hi } compares antiderivatives up to a constant,
 *        { kind: "val", value } compares a number.
 * Returns { status: "correct" | "wrong" | "unreadable" | "empty", missingC?, message? }
 */
export function checkAnswer(input, check) {
  if (!input.trim()) return { status: "empty" };
  let user;
  try {
    user = parse(input);
  } catch (err) {
    return { status: "unreadable", message: err.message };
  }
  const vars = variables(user);
  const hasC = vars.has("C");
  vars.delete("C");
  const stray = [...vars].filter((v) => v !== "x");
  if (stray.length) return { status: "unreadable", message: `Use x as the variable (found ${stray.join(", ")})` };

  if (check.kind === "val") {
    if (vars.has("x")) return { status: "wrong" };
    const got = evaluate(user, { C: 0 });
    if (!Number.isFinite(got)) return { status: "wrong" };
    const ok = Math.abs(got - check.value) <= 1e-6 * Math.max(1, Math.abs(check.value));
    return { status: ok ? "correct" : "wrong" };
  }

  const truth = parse(check.F);
  const rand = mulberry(7919);
  const diffs = [];
  for (let k = 0; k < 8; k++) {
    const x = check.lo + (check.hi - check.lo) * (0.05 + 0.9 * rand());
    const u = evaluate(user, { x, C: 0 });
    const t = evaluate(truth, { x });
    if (!Number.isFinite(u) || !Number.isFinite(t)) return { status: "wrong" };
    diffs.push({ d: u - t, scale: Math.max(1, Math.abs(t)) });
  }
  const base = diffs[0].d;
  const ok = diffs.every(({ d, scale }) => Math.abs(d - base) <= 1e-7 * scale);
  return ok ? { status: "correct", missingC: !hasC } : { status: "wrong" };
}
