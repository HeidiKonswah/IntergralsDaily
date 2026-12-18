// Checks that the in-browser answer checker accepts typical typed answers for
// every problem and rejects wrong ones. Run: node tools/test_checker.mjs
import { PROBLEMS } from "../site/js/problems.js";
import { checkAnswer, parse, toTex } from "../site/js/mathparse.js";

const TYPED = {
  "L1-01": ["x^3 + C", "x³+C"], "L1-02": ["x^4 - x^2 + 5x + C"], "L1-03": ["2/3 x^(3/2) + C", "(2/3)x^{3/2}+C", "2x^(3/2)/3"],
  "L1-04": ["-1/(2x^2) + C", "-1/2 x^(-2) + C"], "L1-05": ["8/3", "2.6666666667"], "L1-06": ["x^3/3 + x^2 + x + C", "(x+1)^3/3 + C"],
  "L1-07": ["2e^x + 3x + C", "2exp(x)+3x+C"], "L1-08": ["5ln|x| + C", "5 ln x + C", "5\\ln|x|+C"], "L1-09": ["1"],
  "L1-10": ["sin x - cos x + C", "sin(x)-cos(x)+C"], "L1-11": ["12"], "L1-12": ["x^2/2 + ln|x| + C"], "L1-13": ["x^3/3 - 3x^2/2 + C"],
  "L1-14": ["2"], "L1-15": ["32/3"], "L1-16": ["2sqrt(x) + C", "2√x + C"],
  "L2-01": ["(x^2+1)^6/6 + C"], "L2-02": ["1/3 sin(3x) + C", "sin(3x)/3 + C", "sin 3x / 3 + C"], "L2-03": ["e^(5x)/5 + C", "1/5 e^{5x} + C"],
  "L2-04": ["1/2 ln|2x+1| + C", "ln(2x+1)/2 + C"], "L2-05": ["e^(x^2)/2 + C"], "L2-06": ["sin^2 x / 2 + C", "-cos(2x)/4 + C", "(sin x)^2/2+C", "-cos^2(x)/2 + C"],
  "L2-07": ["ln|sec x| + C", "-ln|cos x| + C"], "L2-08": ["1/2 ln(x^2+4) + C"], "L2-09": ["tan(2x)/2 + C"], "L2-10": ["1/3"],
  "L2-11": ["(ln x)^2/2 + C", "ln^2 x / 2 + C"], "L2-12": ["x/2 - sin(2x)/4 + C"], "L2-13": ["arctan x + C", "atan(x)+C"], "L2-14": ["pi/6", "π/6"],
  "L2-15": ["1/6"], "L2-16": ["ln(1+e^x) + C"],
  "L3-01": ["e^x(x-1) + C", "xe^x - e^x + C", "x e^x - e^x + C"], "L3-02": ["x sin x + cos x + C", "x*sin(x)+cos(x)+C"],
  "L3-03": ["x ln x - x + C", "x(ln(x) - 1) + C"], "L3-04": ["e^x(x^2 - 2x + 2) + C"], "L3-05": ["e^x(sin x - cos x)/2 + C"],
  "L3-06": ["x arctan x - 1/2 ln(1+x^2) + C"], "L3-07": ["-cos x + cos^3 x / 3 + C", "cos(x)^3/3 - cos(x) + C"],
  "L3-08": ["x/8 - sin(4x)/32 + C"], "L3-09": ["1/2(sec x tan x + ln|sec x + tan x|) + C"],
  "L3-10": ["1/2 ln|(x-1)/(x+1)| + C", "ln|x-1|/2 - ln|x+1|/2 + C"], "L3-11": ["2ln|x+1| + ln|x+2| + C"],
  "L3-12": ["ln|x| - 1/2 ln(x^2+1) + C"], "L3-13": ["1/2(x sqrt(1-x^2) + arcsin x) + C"], "L3-14": ["-sqrt(x^2+4)/(4x) + C"],
  "L3-15": ["arctan(x+2) + C"], "L3-16": ["pi"], "L3-17": ["x^3 ln x / 3 - x^3/9 + C"], "L3-18": ["tan(x/2) + C"],
  "L4-01": ["1"], "L4-02": ["6"], "L4-03": ["-1"], "L4-04": ["sqrt(pi)/2", "√π/2"], "L4-05": ["pi"], "L4-06": ["pi/e"],
  "L4-07": ["3"], "L4-08": ["1/8"], "L4-09": ["pi(1 - 1/e)", "pi - pi/e"], "L4-10": ["pi/2"], "L4-11": ["ln 2", "ln(2)"],
  "L1-17": ["x^6 - x^4 + x^2/2 + C"], "L1-18": ["3/4 x^(4/3) + C"], "L1-19": ["x + 1/x + C"], "L1-20": ["e^x - ln|x| + C"],
  "L1-21": ["1"], "L1-22": ["x^2/2 + e^x + C"], "L1-23": ["3sin x + 2cos x + C"], "L1-24": ["2"], "L1-25": ["0"], "L1-26": ["4"],
  "L2-17": ["(x^3+1)^5/15 + C"], "L2-18": ["e^(sin x) + C", "e^{sin(x)} + C"], "L2-19": ["sqrt(x^2+1) + C"],
  "L2-20": ["ln|x^2+3x+1| + C"], "L2-21": ["ln|sin x| + C", "-ln|csc x| + C"], "L2-22": ["x/2 + sin(2x)/4 + C"],
  "L2-23": ["sec x + C", "1/cos(x) + C"], "L2-24": ["1/2 arctan(x/2) + C"], "L2-25": ["arcsin(x/3) + C"], "L2-26": ["4/3"],
  "L3-19": ["-e^(-x)(x+1) + C"], "L3-20": ["x tan x + ln|cos x| + C", "x tan x - ln|sec x| + C"], "L3-21": ["1"],
  "L3-22": ["sin x - sin^3 x/3 + C"], "L3-23": ["tan x - x + C"], "L3-24": ["cos^5 x/5 - cos^3 x/3 + C"],
  "L3-25": ["ln|x/(x+1)| + C", "ln|x| - ln|x+1| + C"], "L3-26": ["3/4 ln|x-2| + 1/4 ln|x+2| + C"],
  "L3-27": ["2ln|x+1| + 2/(x+1) + C", "2 ln(x+1) - 2x/(x+1) + C"], "L3-28": ["ln(x + sqrt(x^2+1)) + C"],
  "L3-29": ["1/2(arcsin x - x sqrt(1-x^2)) + C"],
  "L4-17": ["2"], "L4-18": ["1/2", "0.5"], "L4-19": ["1/ln 2", "1/ln(2)"], "L4-20": ["sqrt(pi)/2"], "L4-21": ["pi/16"],
  "L4-22": ["1/6"], "L4-23": ["4pi", "4π"], "L4-24": ["ln 2"], "L4-25": ["pi"], "L4-26": ["pi/sqrt(2)", "pi sqrt(2)/2"], "L4-27": ["pi^2/4"],
  "L4-12": ["4pi/3", "4/3 pi"], "L4-13": ["-pi/2 ln 2", "-(pi ln 2)/2"], "L4-14": ["pi^2/6"], "L4-15": ["2pi/sqrt(3)", "2π/√3"], "L4-16": ["1/60"],
};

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
