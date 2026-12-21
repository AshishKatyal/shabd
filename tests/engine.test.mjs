import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as F from "../docs/js/fsrs.js";
import * as E from "../docs/js/engine.js";

const bank = new E.Bank(JSON.parse(fs.readFileSync(new URL("../docs/data/bank.json", import.meta.url))));
const content = JSON.parse(fs.readFileSync(new URL("../docs/data/content.json", import.meta.url)));
const DAY = 86400000;

test("fsrs: first ratings and growth", () => {
  const t0 = Date.UTC(2026, 0, 1);
  let c = F.newCard("meticulous", t0);
  const good = F.review(c, 3, t0);
  assert.equal(good.state, "review");
  assert.ok(Math.abs(good.s - F.W[2]) < 1e-9);
  assert.equal(Math.round((good.due - t0) / DAY), F.intervalFor(F.W[2]));
  const again = F.review(c, 1, t0);
  assert.equal(again.state, "learning");
  assert.equal(again.due - t0, 60000);
  // repeated good reviews on time make intervals grow
  let cur = good, last = 0;
  for (let i = 0; i < 5; i++) {
    const at = cur.due;
    cur = F.review(cur, 3, at);
    const iv = Math.round((cur.due - at) / DAY);
    assert.ok(iv > last || iv === F.MAX_INTERVAL_DAYS, `interval should grow: ${iv} > ${last}`);
    last = iv;
  }
  // a lapse lowers stability and counts
  const lapse = F.review(cur, 1, cur.due);
  assert.ok(lapse.s < cur.s && lapse.lapses === 1 && lapse.state === "relearning");
  // easy > good > hard
  const p = F.preview(good, good.due);
  assert.ok(p[4] > p[3] && p[3] > p[2] && p[1] === 0, JSON.stringify(p));
  // retrievability is 90% at stability
  assert.ok(Math.abs(F.retrievability(10, 10) - 0.9) < 1e-3);
});

test("word forms and lemmas", () => {
  assert.equal(bank.lemma("analysed"), "analyse");
  assert.equal(bank.lemma("mitigating"), "mitigate");
  assert.equal(bank.lemma("discrepancies"), "discrepancy");
  assert.ok(E.usesWord("She was meticulously careful.", "meticulous"));
  assert.ok(E.usesWord("They emphasized it.", "emphasise"));
  assert.ok(!E.usesWord("They used a method.", "meticulous"));
  assert.ok(E.typedCorrect(" Mitigated ", "mitigate"));
  assert.equal(E.editDistance("meticulus", "meticulous"), 1);
});

test("questions of every kind", () => {
  const r = E.rng(42);
  const card = { w: "meticulous", state: "review", s: 5 };
  for (const kind of ["meaning", "word", "cloze", "type", "spell", "sentence"]) {
    const q = E.makeQuestion(bank, card, { kind, random: r });
    assert.equal(q.kind, kind);
    if (q.options) {
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.includes(q.answer));
    }
    if (kind === "cloze") assert.ok(q.prompt.includes("_____") && !/meticulous/i.test(q.prompt));
  }
  // distractors never include synonyms
  const e = bank.get("ubiquitous");
  for (let i = 0; i < 20; i++) for (const d of E.distractors(bank, e, 3, r)) assert.ok(!(e.s || []).includes(d.w));
});

test("every curated word can make a cloze question", () => {
  const words = content.sets.flatMap((s) => s.words);
  assert.ok(words.length >= 170);
  for (const w of words) {
    const q = E.makeQuestion(bank, { w, state: "review", s: 5 }, { kind: "cloze" });
    assert.equal(q.kind, "cloze", w);
  }
});

test("sentence check without AI", () => {
  const e = bank.get("meticulous");
  assert.ok(E.checkSentence("My mother keeps meticulous accounts of the household budget.", e).ok);
  const bad = E.checkSentence("it was good", e);
  assert.ok(!bad.ok && bad.issues.length >= 3);
  const copy = E.checkSentence(e.x[0], e);
  assert.ok(copy.issues.some((i) => i.includes("example")));
});

test("writing analysis", () => {
  const text = "This is a very good report. Due to the fact that we got a lot of data, we did a lot of things. " +
    "We will discuss about the results. The results are good and the results show a big change. The results matter.";
  const deck = new Map([["meticulous", {}], ["demonstrate", {}]]);
  const a = E.analyseText(text + " " + text, bank, content, deck);
  const weak = a.weak.map((w) => w.text.toLowerCase());
  assert.ok(weak.includes("very good") && weak.includes("due to the fact that") && weak.includes("a lot of"));
  assert.ok(!weak.includes("good") || weak.filter((w) => w === "good").length <= 2);
  assert.ok(a.usage.some((u) => u.say_not === "discuss about"));
  assert.ok(a.repeats.some((r) => r.w === "result"));
  assert.ok(a.personal.some((p) => p.yours === "demonstrate" && p.instead === "show"));
  assert.ok(a.diversity > 0 && a.words > 50);
  assert.equal(E.analyseText("Too short to judge.", bank, content).diversity, null);
});

test("speech analysis", () => {
  const s = E.analyseSpeech("Um so basically I think the plan is pragmatic and um you know very feasible", 30, ["pragmatic", "resilient"], bank, content);
  assert.equal(s.fillerCount, 4);
  assert.deepEqual(s.targetsUsed, ["pragmatic"]);
  assert.equal(s.wpm, 30);
});

test("sessions and stats", () => {
  const now = Date.UTC(2026, 5, 1, 6);
  const cards = [
    { ...F.newCard("a", now - 3000), },
    { ...F.newCard("b", now - 2000) },
    { ...F.newCard("c", now - 1000) },
    { w: "d", state: "review", s: 30, d: 5, due: now - DAY, last: now - 31 * DAY, reps: 4, lapses: 0, added: 0 },
    { w: "e", state: "review", s: 3, d: 5, due: now + 3 * DAY, last: now, reps: 2, lapses: 0, added: 0 },
  ];
  const s = E.buildSession(cards, now, 2, 0);
  assert.deepEqual(s.due.map((c) => c.w), ["d"]);
  assert.deepEqual(s.fresh.map((c) => c.w), ["a", "b"]);
  assert.equal(E.buildSession(cards, now, 2, 2).fresh.length, 0);
  const hist = { [E.dayKey(now)]: { reviews: 5, correct: 4 }, [E.dayKey(now - DAY)]: { reviews: 3, correct: 3 } };
  const st = E.stats(cards, hist, now);
  assert.equal(st.mastered, 1);
  assert.equal(st.streak, 2);
  assert.equal(st.accuracy, 88);
  assert.equal(st.forecast.reduce((a, b) => a + b, 0), 2);
  assert.ok(E.wordOfDay(bank, content, now));
});
