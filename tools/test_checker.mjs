// Checks that the in-browser answer checker accepts typical typed answers for
// every problem and rejects wrong ones. Run: node tools/test_checker.mjs
import { PROBLEMS } from "../site/js/problems.js";
import { checkAnswer, parse, toTex } from "../site/js/mathparse.js";
import { TYPED } from "./typed_answers.mjs";

const WRONG = {
  "L1-01": "x^3/3 + C", "L1-08": "5/x^2", "L2-06": "cos^2 x / 2 + C x", "L3-01": "e^x(x+1) + C", "L3-09": "1/2 sec x tan x + C",
  "L4-04": "sqrt(pi)", "L4-13": "pi/2 ln 2", "L2-14": "pi/3",
};

let failures = 0;
for (const p of PROBLEMS) {
  const typed = TYPED[p.id];
  if (!typed) { console.log(`MISSING test for ${p.id}`); failures++; continue; }
  for (const t of typed) {
    const r = checkAnswer(t, p.check);
    if (r.status !== "correct") { console.log(`FAIL ${p.id}: "${t}" -> ${JSON.stringify(r)}`); failures++; }
    else toTex(parse(t));
  }
  if (WRONG[p.id]) {
    const r = checkAnswer(WRONG[p.id], p.check);
    if (r.status === "correct") { console.log(`FAIL ${p.id}: wrong answer "${WRONG[p.id]}" accepted`); failures++; }
  }
}
const ind = PROBLEMS.find((p) => p.id === "L1-01").check;
const cases = [["x^3", "correct", true], ["x^3 + 7", "correct", true], ["x^^3", "unreadable"], ["y^3 + C", "unreadable"], ["", "empty"], ["(x^3", "unreadable"]];
for (const [t, want, missingC] of cases) {
  const r = checkAnswer(t, ind);
  if (r.status !== want || (missingC !== undefined && r.missingC !== missingC)) { console.log(`FAIL "${t}" -> ${JSON.stringify(r)}`); failures++; }
}
console.log(failures ? `${failures} failures` : `all answer-checker tests passed`);
process.exit(failures ? 1 : 0);
