// One explaining picture per technique. Each is drawn from the real functions
// and has a single control, so moving it shows what the technique does.
//
// A picture is { say, control, draw(value) -> { figs: [svg, ...], read } }.
//   control: { label, min, max, step, start } for a slider,
//            { steps: ["name", ...], start } for buttons.

const W = 320;
const f1 = (n) => n.toFixed(1);
const two = (n) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2).replace("-", "−");

/** A plotting area. x0..x1 and y0..y1 are the ranges shown, h the height in units. */
function plot({ x0 = 0, x1, y0 = 0, y1, h = 150, label, left = 4, right = 4, top = 10, bottom = 22 }) {
  const X = (x) => left + ((x - x0) / (x1 - x0)) * (W - left - right);
  const Y = (y) => top + ((y1 - y) / (y1 - y0)) * (h - top - bottom);
  const pt = (x, y) => `${f1(X(x))} ${f1(Y(y))}`;
  const N = 90;
  const run = (f, a, b) => Array.from({ length: N + 1 }, (_, i) => { const x = a + ((b - a) * i) / N; return pt(x, f(x)); });
  const parts = [];
  const api = {
    X, Y,
    area(f, a, b, cls = "tint", g = () => 0) {
      if (b > a) parts.push(`<path class="p-${cls}" d="M${run(f, a, b).join("L")}L${run(g, a, b).reverse().join("L")}Z"/>`);
      return api;
    },
    line(f, a, b, cls = "line") { if (b > a) parts.push(`<path class="p-${cls}" d="M${run(f, a, b).join("L")}"/>`); return api; },
    path(points, cls = "line", close = false) { parts.push(`<path class="p-${cls}" d="M${points.map(([x, y]) => pt(x, y)).join("L")}${close ? "Z" : ""}"/>`); return api; },
    bar(xa, xb, ya, yb, cls = "blue") { parts.push(`<rect class="p-${cls}" x="${f1(X(xa))}" y="${f1(Y(yb))}" width="${f1(Math.max(0.5, X(xb) - X(xa)))}" height="${f1(Math.max(0, Y(ya) - Y(yb)))}"/>`); return api; },
    dot(x, y, r = 5, cls = "blue") { parts.push(`<circle class="p-${cls}" cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${r}"/>`); return api; },
    text(x, y, s, { anchor = "middle", dy = 0, dx = 0, cls = "text" } = {}) { parts.push(`<text class="p-${cls}" x="${f1(X(x) + dx)}" y="${f1(Y(y) + dy)}" text-anchor="${anchor}">${s}</text>`); return api; },
    raw(s) { parts.push(s); return api; },
    axis(ticks = [], name = "") {
      parts.push(`<path class="p-axis" d="M${left} ${f1(Y(0))}H${W - right}"/>`);
      for (const [i, [x, s]] of ticks.entries()) {
        if (ticks[i + 1] && X(ticks[i + 1][0]) - X(x) < 14) continue; // no room for both labels
        api.text(x, 0, s, { dy: 16, anchor: X(x) < 14 ? "start" : X(x) > W - 16 ? "end" : "middle" });
      }
      if (name) parts.push(`<text class="p-var" x="${W - right}" y="${f1(Y(0) + 16)}" text-anchor="end">${name}</text>`);
      return api;
    },
    svg: () => `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}">${parts.join("")}</svg>`,
  };
  return api;
}

const PI = Math.PI;
const EXP_AREA = Math.E - 1;

export const PICTURES = {
  "power-rule": {
    say: "Draw y = xⁿ inside a square with sides of 1. The area under it is always 1 out of n + 1 equal parts. That is where dividing by n + 1 comes from.",
    control: { label: "Power n", min: 0, max: 7, step: 1, start: 2 },
    draw(n) {
      const p = plot({ x1: 1, y1: 1, h: 250, left: 44, right: 44, label: `Area under x to the power ${n} inside a unit square` });
      p.bar(0, 1, 0, 1, "tint").area((x) => x ** n, 0, 1, "blue").path([[0, 0], [0, 1], [1, 1], [1, 0]], "thin").line((x) => x ** n, 0, 1)
        .axis([[0, "0"], [1, "1"]]);
      return { figs: [p.svg()], read: n ? `Power ${n}: the area is 1/${n + 1} of the square` : "Power 0: the area is the whole square" };
    },
  },
  "exp-log": {
    say: "eˣ is its own antiderivative. So at every point, the height of the curve equals all the area to its left.",
    control: { label: "Move along the curve", min: -2, max: 1.3, step: 0.01, start: 0.6 },
    draw(b) {
      const p = plot({ x0: -4, x1: 1.6, y1: 4.4, h: 230, label: "Area under e to the x, up to the marked point" });
      p.area(Math.exp, -4, b, "blue").line(Math.exp, -4, 1.48).axis([[0, "0"]], "x").path([[b, 0], [b, Math.exp(b)]], "thin").dot(b, Math.exp(b), 5, "dot");
      return { figs: [p.svg()], read: `Height ${two(Math.exp(b))}, area to the left ${two(Math.exp(b))}` };
    },
  },
  "trig-basics": {
    say: "Add up the area under cos x as you move right, and the running total draws sin x. Area below the axis takes away.",
    control: { label: "Move to the right", min: 0.05, max: 6.28, step: 0.01, start: 2.1 },
    draw(b) {
      const a = plot({ x1: 6.4, y0: -1.1, y1: 1.1, h: 150, bottom: 8, label: "Area under cosine up to b" });
      a.area(Math.cos, 0, Math.min(b, PI / 2), "blue").area(Math.cos, PI / 2, Math.min(b, (3 * PI) / 2), "mid").area(Math.cos, (3 * PI) / 2, b, "blue")
        .line(Math.cos, 0, 2 * PI).axis().text(5.1, 0.72, "cos x", { anchor: "end", cls: "var" });
      const s = plot({ x1: 6.4, y0: -1.1, y1: 1.1, h: 150, bottom: 8, label: "Running total, which draws sine" });
      s.line(Math.sin, 0, 2 * PI, "ghost").line(Math.sin, 0, b, "bold").axis().dot(b, Math.sin(b)).text(3.1, 0.72, "sin x", { anchor: "start", cls: "var" });
      return { figs: [a.svg(), s.svg()], read: `Running total ${two(Math.sin(b))}` };
    },
  },
  definite: {
    say: "Drag b to the right and the area grows. The second curve records that total: it is the antiderivative.",
    control: { label: "Drag b to the right", min: 0.05, max: 1.8, step: 0.01, start: 1.2 },
    draw(b) {
      const a = plot({ x1: 1.9, y1: 3.5, h: 180, label: "Area under x squared from 0 to b" });
      a.area((x) => x * x, 0, b, "blue").line((x) => x * x, 0, 1.85).axis([[0, "0"], [b, "<tspan class='p-var'>b</tspan>"]]).text(1.2, 2.5, "y = x²", { anchor: "end", cls: "var" });
      const s = plot({ x1: 1.9, y1: 2.2, h: 130, bottom: 8, label: "The total area so far, as its own curve" });
      s.line((x) => x ** 3 / 3, 0, 1.85, "ghost").line((x) => x ** 3 / 3, 0, b, "bold").axis().dot(b, b ** 3 / 3).text(1.2, 1.55, "area so far = x³/3", { anchor: "end", cls: "var" });
      return { figs: [a.svg(), s.svg()], read: `Area from 0 to ${two(b)} is ${two(b ** 3 / 3)}` };
    },
  },
  "u-sub": {
    say: "Swap x² for u. Each strip changes shape, but its area stays the same.",
    control: { label: "Slide the strip", min: 0, max: 1.13, step: 0.01, start: 0.72 },
    draw(a) {
      const b = a + 0.12;
      const f = (x) => 2 * x * Math.cos(x * x);
      const end = Math.sqrt(PI / 2);
      const area = Math.sin(b * b) - Math.sin(a * a);
      const p = plot({ x1: 1.62, y1: 1.35, h: 160, label: "2x cos of x squared, with one strip marked" });
      p.area(f, 0, end).area(f, a, b, "blue").line(f, 0, end).axis([[0, "0"]], "x").text(1.2, 1.1, "2x cos(x²)", { anchor: "start", cls: "var" });
      const q = plot({ x1: 1.62, y1: 1.35, h: 160, label: "cosine u, with the matching strip marked" });
      q.area(Math.cos, 0, PI / 2).area(Math.cos, a * a, b * b, "blue").line(Math.cos, 0, PI / 2).axis([[0, "0"]], "u").text(1.2, 1.1, "cos u", { anchor: "start", cls: "var" });
      return { figs: [p.svg(), q.svg()], read: `Top strip: 0.12 wide × ${two(area / 0.12)} tall. Bottom strip: ${two(b * b - a * a)} wide × ${two(area / (b * b - a * a))} tall. Both have area ${two(area)}` };
    },
  },
  "log-rule": {
    say: "Call the bottom u. Then the integral is the area under 1/u, and that area is the logarithm. Each time u doubles, the same area is added.",
    control: { label: "Move u to the right", min: 1.05, max: 8, step: 0.05, start: 4 },
    draw(b) {
      const p = plot({ x1: 8.4, y1: 1.5, h: 210, label: "Area under 1 over u from 1 to the marked point" });
      const g = (u) => 1 / u;
      [[1, 2, "blue"], [2, 4, "mid"], [4, 8, "blue"]].forEach(([a, c, cls]) => p.area(g, a, Math.min(b, c), cls));
      p.line(g, 0.68, 8.3).axis([[1, "1"], [2, "2"], [4, "4"], [8, "8"]]).text(1.5, 1.2, "1/u", { anchor: "start", cls: "var" });
      return { figs: [p.svg()], read: `Area from 1 to ${two(b)} is ln ${two(b)} = ${two(Math.log(b))}` };
    },
  },
  "trig-identities": {
    say: "sin²x is a wave around the line y = ½. Flatten the wave and the bumps fill the dips exactly, so the area does not change.",
    control: { label: "Flatten the wave", min: 0, max: 1, step: 0.01, start: 0.35 },
    draw(t) {
      const f = (x) => 0.5 - 0.5 * (1 - t) * Math.cos(2 * x);
      const p = plot({ x1: PI, y1: 1.08, h: 190, label: "Sine squared flattening to a rectangle of height one half" });
      p.area(f, 0, PI, "tint").area(f, PI / 4, (3 * PI) / 4, "blue", () => 0.5).line((x) => Math.sin(x) ** 2, 0, PI, "ghost").line(f, 0, PI)
        .path([[0, 0.5], [PI, 0.5]], "thin").axis([[0, "0"], [PI, "π"]]).text(0.04, 0.5, "½", { anchor: "start", dy: -6 });
      return { figs: [p.svg()], read: `Area from 0 to π stays ${two(PI / 2)}, which is ½ × π` };
    },
  },
  "inverse-trig": {
    say: "In a triangle with base 1 and height x, the angle is arctan x. The area under 1/(1 + t²) up to x is exactly that angle.",
    control: { label: "Raise the height x", min: 0.05, max: 3, step: 0.01, start: 1.3 },
    draw(x) {
      const th = Math.atan(x);
      const S = 50;
      const [ox, oy] = [130, 172];
      const r = 34;
      const tri = `<svg viewBox="0 0 ${W} 192" role="img" aria-label="Right triangle with base 1 and height x"><path class="p-tint" d="M${ox} ${oy}h${S}v${f1(-x * S)}Z"/><path class="p-blue" d="M${ox} ${oy}h${r}A${r} ${r} 0 0 0 ${f1(ox + r * Math.cos(Math.atan(x)))} ${f1(oy - r * Math.sin(Math.atan(x)))}Z"/><path class="p-line" d="M${ox} ${oy}h${S}v${f1(-x * S)}Z"/><text class="p-text" x="${ox + S * 0.8}" y="${oy + 17}" text-anchor="middle">1</text><text class="p-var" x="${ox + S + 9}" y="${f1(oy - (x * S) / 2 + 5)}">x</text><text class="p-text" x="${ox - 8}" y="${oy - 2}" text-anchor="end">angle</text></svg>`;
      const g = (t) => 1 / (1 + t * t);
      const p = plot({ x1: 3.3, y1: 1.12, h: 140, label: "Area under 1 over 1 plus t squared, up to x" });
      p.area(g, 0, x, "blue").line(g, 0, 3.25).axis([[0, "0"], [x, "<tspan class='p-var'>x</tspan>"]]).text(1.2, 0.8, "1/(1 + t²)", { anchor: "start", cls: "var" });
      return { figs: [tri, p.svg()], read: `Angle ${two(th)} radians, area ${two(th)}` };
    },
  },
  area: {
    say: "Fill the gap with thin strips. Each strip is as tall as the top curve minus the bottom curve. More strips, better fit.",
    control: { label: "Number of strips", min: 2, max: 60, step: 1, start: 9 },
    draw(n) {
      const top = Math.sqrt;
      const low = (x) => x * x;
      const p = plot({ x1: 1, y1: 1, h: 270, left: 30, right: 30, label: `${n} strips filling the gap between two curves` });
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const m = (i + 0.5) / n;
        sum += (top(m) - low(m)) / n;
        const gap = n < 26 ? 0.0025 : 0.0008;
        p.bar(i / n + gap, (i + 1) / n - gap, low(m), top(m));
      }
      p.line(top, 0, 1).line(low, 0, 1).axis([[0, "0"], [1, "1"]]).text(0.2, 0.62, "y = √x", { anchor: "end", cls: "var" }).text(0.8, 0.42, "y = x²", { anchor: "start", cls: "var" });
      return { figs: [p.svg()], read: `${n} strips add up to ${sum.toFixed(4)}. The exact area is ${(1 / 3).toFixed(4)}` };
    },
  },
  parts: {
    say: "A curve cuts a rectangle with sides u and v into two integrals. Know the rectangle and one piece, and you know the other.",
    control: { steps: ["Whole", "∫ v du", "Take it away"], start: 0 },
    draw(s) {
      const p = plot({ x1: Math.E, y1: 1, h: 250, left: 26, right: 8, top: 8, bottom: 26, label: "Rectangle with sides u and v, cut by a curve" });
      const V = Array.from({ length: 50 }, (_, i) => 1 + (EXP_AREA * i) / 49).map((v) => [v, Math.log(v)]);
      p.path([[0, 0], ...V, [0, 1]], s === 0 ? "mid" : s === 1 ? "blue" : "tint", true).path([...V, [Math.E, 0]], s === 1 ? "tint" : "blue", true)
        .path(V).path([[0, 0], [Math.E, 0], [Math.E, 1], [0, 1]], "thin", true)
        .text(0.75, 0.55, "∫ v du", { cls: s === 1 ? "big-w" : "big" }).text(2.1, 0.22, "∫ u dv", { cls: s === 1 ? "big" : "big-w" })
        .text(0, 0.5, "u", { anchor: "end", dx: -9, cls: "var" }).text(Math.E / 2, 0, "v", { dy: 19, cls: "var" });
      return {
        figs: [p.svg()],
        read: ["The whole rectangle is u × v", "The left piece is ∫ v du, the easier integral", "uv − ∫ v du leaves ∫ u dv, the one you wanted"][s],
      };
    },
  },
  "trig-powers": {
    say: "Save one sin x for du and write the rest with cos x. With u = cos x, the wavy shape becomes a plain parabola with the same area.",
    control: { label: "Slide the strip", min: 0.4, max: 2.5, step: 0.01, start: 0.9 },
    draw(a) {
      const b = a + 0.2;
      const f = (x) => Math.sin(x) ** 3;
      const g = (u) => 1 - u * u;
      const G = (u) => u - u ** 3 / 3;
      const area = G(Math.cos(a)) - G(Math.cos(b));
      const p = plot({ x1: PI, y1: 1.1, h: 150, label: "Sine cubed with one strip marked" });
      p.area(f, 0, PI).area(f, a, b, "blue").line(f, 0, PI).axis([[0, "0"], [PI, "π"]]).text(0.1, 0.85, "sin³x", { anchor: "start", cls: "var" });
      const q = plot({ x0: -1.6, x1: 1.6, y1: 1.1, h: 150, label: "1 minus u squared with the matching strip marked" });
      q.area(g, -1, 1).area(g, Math.cos(b), Math.cos(a), "blue").line(g, -1, 1).axis([[-1, "−1"], [1, "1"]]).text(-1.55, 0.85, "1 − u²", { anchor: "start", cls: "var" });
      return { figs: [p.svg(), q.svg()], read: `Both strips have area ${two(area)}` };
    },
  },
  "partial-fractions": {
    say: "A complicated fraction can be two simple ones stacked up. Integrate each layer on its own, then add.",
    control: { label: "Move to the right", min: 1.2, max: 5, step: 0.05, start: 2.5 },
    draw(b) {
      const lo = (x) => 2 / (x + 3);
      const hi = (x) => lo(x) + 1 / (x + 1);
      const p = plot({ x1: 5.2, y1: 1.85, h: 230, label: "Two simple fractions stacked to make a harder one" });
      p.area(lo, 0, b, "blue").area(hi, 0, b, "mid", lo).line(hi, 0, 5.15).line(lo, 0, 5.15, "thin").axis([[0, "0"]], "x")
        .text(1.4, 1.5, "(3x + 5) / ((x + 1)(x + 3))", { anchor: "start", cls: "var", dx: -34 }).text(0.12, 0.25, "2/(x + 3)", { anchor: "start", cls: "white" }).text(0.12, 0.85, "1/(x + 1)", { anchor: "start" });
      const A = 2 * Math.log((b + 3) / 3);
      const B = Math.log(b + 1);
      return { figs: [p.svg()], read: `${two(A)} + ${two(B)} = ${two(A + B)}` };
    },
  },
  "trig-sub": {
    say: "√(1 − x²) is a circle. Put x = sin θ and the area splits into a triangle and a slice of the circle, with no root left.",
    control: { label: "Move x", min: 0.03, max: 0.99, step: 0.01, start: 0.6 },
    draw(x) {
      const y = Math.sqrt(1 - x * x);
      const th = Math.asin(x);
      const arc = Array.from({ length: 31 }, (_, i) => [Math.sin((th * i) / 30), Math.cos((th * i) / 30)]);
      const p = plot({ x1: 1.05, y1: 1.05, h: 262, left: 44, right: 44, label: "Quarter circle split into a slice and a triangle" });
      p.path([[0, 0], ...arc], "mid", true).path([[0, 0], [x, 0], [x, y]], "blue", true).line((t) => Math.sqrt(Math.max(0, 1 - t * t)), 0, 1).path([[0, 0], [0, 1]], "thin")
        .axis([[0, "0"], [x, "<tspan class='p-var'>x</tspan>"]]).text(0.055 + th * 0.04, 0.3, "θ");
      return { figs: [p.svg()], read: `Slice θ/2 = ${two(th / 2)}, triangle ${two((x * y) / 2)}, total ${two(th / 2 + (x * y) / 2)}` };
    },
  },
  improper: {
    say: "The curve goes on forever, but the area does not. Move b further out and the total closes in on a fixed number.",
    control: { label: "Move b towards infinity", min: 0.2, max: 14, step: 0.1, start: 4 },
    draw(b) {
      const g = (x) => Math.exp(-x / 2);
      const A = 2 * (1 - Math.exp(-b / 2));
      const p = plot({ x1: 14.6, y1: 1.1, h: 170, label: "Area under a decaying curve from 0 to b" });
      p.area(g, 0, b, "blue").line(g, 0, 14.5).axis([[0, "0"], [b, "<tspan class='p-var'>b</tspan>"]]);
      const q = plot({ x1: 2, y1: 1, h: 54, bottom: 24, top: 4, label: "Total area compared with its limit of 2" });
      q.bar(0, 2, 0, 1, "tint").bar(0, A, 0, 1, "blue").text(0, 0, "0", { anchor: "start", dy: 17 }).text(2, 0, "limit: 2", { anchor: "end", dy: 17 });
      return { figs: [p.svg(), q.svg()], read: `Area so far ${A.toFixed(3)}, still missing ${(2 - A).toFixed(3)}` };
    },
  },
  "gamma-beta": {
    say: "Raise n and the hump under xⁿ⁻¹e⁻ˣ grows. Its whole area is always a factorial: 1, 1, 2, 6, 24.",
    control: { label: "Choose n", min: 1, max: 5, step: 1, start: 3 },
    draw(n) {
      const g = (x) => x ** (n - 1) * Math.exp(-x);
      const fact = [1, 1, 2, 6, 24][n - 1];
      const p = plot({ x1: 14, y1: 4.9, h: 230, label: `Area under x to the ${n - 1} times e to the minus x` });
      for (let k = 1; k <= 5; k++) if (k !== n) p.line((x) => x ** (k - 1) * Math.exp(-x), 0, 14, "ghost");
      p.area(g, 0, 14, "blue").line(g, 0, 14).axis([[0, "0"]], "x");
      return { figs: [p.svg()], read: `Γ(${n}) = ${n - 1}! = ${fact}` };
    },
  },
  multiple: {
    say: "Cut a disc into tiles by distance and angle. Tiles further out are wider, in step with r. That is the extra r in r dr dθ.",
    control: { label: "Move the tile outwards", min: 0, max: 4, step: 1, start: 2 },
    draw(i) {
      const R = 24;
      const [cx, cy] = [160, 128];
      const at = (r, a) => `${f1(cx + r * R * Math.cos(a))} ${f1(cy - r * R * Math.sin(a))}`;
      const a0 = PI / 12;
      const a1 = PI / 4;
      let s = `<circle class="p-tint" cx="${cx}" cy="${cy}" r="${5 * R}"/>`;
      s += `<path class="p-blue" d="M${at(i, a0)}L${at(i + 1, a0)}A${(i + 1) * R} ${(i + 1) * R} 0 0 0 ${at(i + 1, a1)}L${at(i, a1)}${i ? `A${i * R} ${i * R} 0 0 1 ${at(i, a0)}` : ""}Z"/>`;
      for (let r = 1; r <= 5; r++) s += `<circle class="p-thin" cx="${cx}" cy="${cy}" r="${r * R}"/>`;
      for (let k = 0; k < 12; k++) s += `<path class="p-thin" d="M${cx} ${cy}L${at(5, a0 + (k * PI) / 6)}"/>`;
      return {
        figs: [`<svg viewBox="0 0 ${W} 256" role="img" aria-label="Disc cut into tiles, with one tile marked">${s}</svg>`],
        read: `Middle of the tile at r = ${i + 0.5}: its area is ${i + 0.5} × dr × dθ`,
      };
    },
  },
  feynman: {
    say: "Add a dial, a, that changes the curve. How fast the area grows is easy to work out, so you can rebuild the area from its speed.",
    control: { label: "Turn the dial a", min: 0.05, max: 5, step: 0.05, start: 2.4 },
    draw(a) {
      const g = (x) => (x <= 0 ? 0 : x >= 1 ? a : (x ** a - 1) / Math.log(x));
      const p = plot({ x1: 1, y1: 5.2, h: 180, left: 30, right: 30, label: "Area under x to the a minus 1, over log x" });
      p.area(g, 0, 1, "blue").line(g, 0, 1).axis([[0, "0"], [1, "1"]]).text(0.5, 4.3, "(xᵃ − 1) / ln x", { cls: "var" });
      const q = plot({ x1: 5.2, y1: 2, h: 130, label: "The area as a function of the dial" });
      const I = (t) => Math.log(t + 1);
      const slope = 1 / (a + 1);
      const d = 0.8;
      q.line(I, 0, 5.1, "ghost").line(I, 0, a, "bold").path([[Math.max(0, a - d), I(a) - slope * Math.min(a, d)], [a + d, I(a) + slope * d]], "line").axis([[0, "0"]], "a").dot(a, I(a));
      return { figs: [p.svg(), q.svg()], read: `Area ${two(I(a))}, growing at speed 1/(a + 1) = ${two(slope)}` };
    },
  },
  contour: {
    say: "Walk around a loop in the complex plane. The total stays 0 until the loop goes around a pole, then it jumps to one fixed value.",
    control: { label: "Grow the loop", min: 0.6, max: 4, step: 0.05, start: 1.4 },
    draw(R) {
      const S = 36;
      const [cx, cy] = [160, 168];
      const inside = R > 2;
      const r = f1(R * S);
      const loop = `M${f1(cx - R * S)} ${cy}H${f1(cx + R * S)}A${r} ${r} 0 0 0 ${f1(cx - R * S)} ${cy}Z`;
      const py = cy - 2 * S;
      return {
        figs: [`<svg viewBox="0 0 ${W} 192" role="img" aria-label="Half-circle loop ${inside ? "around" : "missing"} the pole at 2i"><path class="p-${inside ? "mid" : "tint"}" d="${loop}"/><path class="p-axis" d="M4 ${cy}H316M${cx} 8V188"/><path class="p-bold" d="${loop}"/><path class="p-line" d="M${cx - 6} ${py - 6}l12 12M${cx + 6} ${py - 6}l-12 12"/><text class="p-text" x="${cx + 14}" y="${py + 5}">pole at 2i</text></svg>`],
        read: Math.abs(R - 2) < 0.03 ? "The loop touches the pole: no value here" : inside ? `Pole inside: the loop around 1/(z² + 4) gives π/2 = ${two(PI / 2)}` : "Pole outside: the loop around 1/(z² + 4) gives 0",
      };
    },
  },
  tricks: {
    say: "Flip the curve left to right. Its area stays the same, and here the curve and its mirror image always add up to 1.",
    control: { steps: ["The curve", "Its mirror", "Both"], start: 0 },
    draw(s) {
      const f = (x) => Math.sqrt(x) / (Math.sqrt(x) + Math.sqrt(1 - x));
      const m = (x) => 1 - f(x);
      const p = plot({ x1: 1, y1: 1.06, h: 220, left: 30, right: 30, label: "A curve and its mirror image filling a rectangle" });
      if (s === 0) p.area(f, 0, 1, "blue").line(m, 0, 1, "ghost").line(f, 0, 1);
      if (s === 1) p.area(m, 0, 1, "mid").line(f, 0, 1, "ghost").line(m, 0, 1);
      if (s === 2) p.area(f, 0, 1, "blue").area(() => 1, 0, 1, "mid", f).line(f, 0, 1);
      p.path([[0, 0], [0, 1], [1, 1], [1, 0]], "thin").axis([[0, "0"], [1, "1"]]);
      return { figs: [p.svg()], read: ["The area we want", "Same shape, flipped, so the same area", "Together they fill the rectangle, so each is half of it"][s] };
    },
  },
};

const settings = new Map(); // where each control was left, for this visit

/** The picture with its control. `still` shows only the first drawing, with no control. */
export function pictureView(slug, { still = false } = {}) {
  const pic = PICTURES[slug];
  const box = document.createElement("figure");
  box.className = "picture";
  if (!pic) return box;
  const { control } = pic;
  if (still) {
    box.innerHTML = pic.draw(control.steps ? control.steps.length - 1 : control.start).figs[0];
    return box;
  }
  const say = document.createElement("figcaption");
  say.textContent = pic.say;
  const figs = document.createElement("div");
  figs.className = "figs";
  const read = document.createElement("p");
  read.className = "read";
  const show = (v) => {
    settings.set(slug, v);
    const d = pic.draw(v);
    figs.innerHTML = d.figs.join("");
    read.textContent = d.read;
  };
  const start = settings.get(slug) ?? control.start;
  let ctl;
  if (control.steps) {
    ctl = document.createElement("div");
    ctl.className = "seg";
    ctl.setAttribute("role", "group");
    ctl.setAttribute("aria-label", "Steps of the picture");
    control.steps.forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.setAttribute("aria-pressed", String(i === start));
      b.addEventListener("click", () => {
        [...ctl.children].forEach((c, j) => c.setAttribute("aria-pressed", String(i === j)));
        show(i);
      });
      ctl.append(b);
    });
    read.setAttribute("role", "status");
  } else {
    ctl = document.createElement("label");
    ctl.className = "slide";
    ctl.textContent = control.label;
    const input = document.createElement("input");
    input.type = "range";
    for (const k of ["min", "max", "step"]) input[k] = control[k];
    input.value = start;
    const say2 = () => input.setAttribute("aria-valuetext", read.textContent);
    input.addEventListener("input", () => { show(Number(input.value)); say2(); });
    ctl.append(input);
    queueMicrotask(say2);
  }
  show(start);
  box.append(say, figs, read, ctl);
  return box;
}
