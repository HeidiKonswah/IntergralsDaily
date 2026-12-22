// Types every sample answer into the answer box, one character at a time, and
// checks that the site accepts it. Also covers the keypad. Run: node tools/test_mathfield.mjs
import { PROBLEMS } from "../site/js/problems.js";
import { checkAnswer } from "../site/js/mathparse.js";
import { MathModel } from "../site/js/mathfield.js";
import { TYPED } from "./typed_answers.mjs";

let failures = 0;
const fail = (msg) => { console.log(`FAIL ${msg}`); failures++; };
const byId = new Map(PROBLEMS.map((p) => [p.id, p]));

for (const [id, answers] of Object.entries(TYPED)) {
  for (const t of answers) {
    const m = new MathModel();
    m.insert(t);
    const r = checkAnswer(m.text(), byId.get(id).check);
    if (r.status !== "correct" || m.unfinished()) fail(`${id}: typed "${t}" became "${m.text()}" -> ${r.status} ${m.unfinished() || ""}`);
  }
}

const KEYS = [
  ["L1-05", "8 frac 3"], ["L1-01", "x pow 3 next plusC"], ["L1-03", "2 frac 3 next x pow 3 frac 2 next next plusC"],
  ["L2-01", "( x pow 2 next + 1 ) pow 6 next frac 6 plusC"], ["L2-02", "sin 3 x ) frac 3 plusC"], ["L2-05", "exp x pow 2 next next frac 2 plusC"],
  ["L2-19", "sqrt x pow 2 next + 1 plusC"], ["L2-14", "pi frac 6"], ["L2-06", "( sin x ) ) pow 2 next frac 2 plusC"],
  ["L3-01", "x exp x next - exp x plusC"], ["L3-10", "1 frac 2 next ln | x - 1 frac x + 1 next | ) plusC", "wrong"],
  ["L3-10", "1 frac 2 next ln frac x - 1 next x + 1 next ) plusC"], ["L2-25", "arcsin x frac 3 next ) plusC"], ["L2-23", "sec x ) plusC"],
];
for (const [id, keys, want = "correct"] of KEYS) {
  const m = new MathModel();
  for (const k of keys.split(" ")) m.key(k);
  const r = checkAnswer(m.text(), byId.get(id).check);
  if (r.status !== want || m.unfinished()) fail(`${id}: keys "${keys}" became "${m.text()}" -> ${r.status} ${m.unfinished() || ""}`);
}

// Deleting always ends with an empty box, and never gets stuck.
for (const t of ["x^3/3 + C", "1/2 ln|(x-1)/(x+1)| + C", "e^(x^2)/2", "sqrt(x^2+1)", "sin^2 x"]) {
  const m = new MathModel();
  m.insert(t);
  let n = 0;
  while (m.root.length && n++ < 100) m.backspace();
  if (m.root.length) fail(`could not delete all of "${t}"`);
  m.insert(t);
  const count = m.places().length;
  for (let i = 0; i < count; i++) m.move(-1);
  if (m.row !== m.root || m.i !== 0) fail(`← did not reach the start of "${t}"`);
}
// → and + C finish an open bracket.
for (const keys of [["ln", "x", "next", "plusC"], ["ln", "x", "plusC"]]) {
  const m = new MathModel();
  for (const k of keys) m.key(k);
  if (m.unfinished()) fail(`${keys.join(" ")} left a bracket open: "${m.text()}"`);
}
const open = new MathModel();
open.key("sin"); open.key("x");
if (!open.unfinished()) fail("an open bracket was not reported");
open.key(")"); open.key("frac"); 
if (!open.unfinished()) fail("an empty box was not reported");

console.log(failures ? `${failures} failures` : "all answer-box tests passed");
process.exit(failures ? 1 : 0);
