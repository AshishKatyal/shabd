// Shabd learning engine: dictionary index, word forms, quizzes, checks and text analysis.
// Pure functions, no DOM, so they can be tested in Node.
import { isMastered, memoryNow } from "./fsrs.js";

export const LEVEL_NAME = { 0: "Everyday", 1: "Everyday", 2: "Common", 3: "Useful", 4: "Advanced", 5: "Rare" };
const DAY = 86400000;

// ------------------------------------------------------------------ dictionary
export class Bank {
  constructor(json) {
    this.list = json.words;
    this.map = new Map(json.words.map((e) => [e.w, e]));
    this.forms = json.forms || {};
    this.common = new Set(json.common || []);
    for (const e of json.words) if (e.us && !this.map.has(e.us)) this.map.set(e.us, e);
    this.byPos = {};
    for (const e of json.words) {
      const p = e.d[0][0];
      (this.byPos[p] ||= []).push(e);
    }
  }
  get(w) { return this.map.get(w); }
  has(w) { return this.map.has(w); }
  pos(e) { return e.d[0][0]; }
  /** Base form of a word as found in text ("analysed" -> "analyse"), or null. */
  lemma(token) {
    const t = token.toLowerCase().replace(/^'+|'+$/g, "");
    if (this.map.has(t)) return t;
    if (this.forms[t]) return this.forms[t];
    for (const cand of candidates(t)) if (this.map.has(cand)) return cand;
    return null;
  }
  isCommon(token) {
    return this.commonLemma(token) !== null;
  }
  commonLemma(token) {
    const t = token.toLowerCase();
    const base = candidates(t).find((c) => this.common.has(c));
    return base || (this.common.has(t) ? t : null);
  }
}

export function candidates(t) {
  const out = [];
  const add = (x) => { if (x && x.length > 1 && !out.includes(x)) out.push(x); };
  if (t.endsWith("ies")) add(t.slice(0, -3) + "y");
  if (t.endsWith("ied")) add(t.slice(0, -3) + "y");
  if (t.endsWith("ier")) add(t.slice(0, -3) + "y");
  if (t.endsWith("iest")) add(t.slice(0, -4) + "y");
  if (t.endsWith("ily")) add(t.slice(0, -3) + "y");
  if (t.endsWith("es")) add(t.slice(0, -2));
  if (t.endsWith("s") && !t.endsWith("ss")) add(t.slice(0, -1));
  for (const suf of ["ed", "ing", "er", "est"]) {
    if (t.endsWith(suf)) {
      const stem = t.slice(0, -suf.length);
      add(stem);
      add(stem + "e");
      if (/(.)\1$/.test(stem)) add(stem.slice(0, -1));
    }
  }
  if (t.endsWith("ly")) { add(t.slice(0, -2)); add(t.slice(0, -2) + "le"); }
  if (t.endsWith("ally")) add(t.slice(0, -4));
  return out;
}

/** All surface forms that count as using `word` (for checking sentences and speech). */
export function formsOf(word) {
  const w = word.toLowerCase();
  const s = new Set([w, w + "s", w + "es", w + "ed", w + "d", w + "ing", w + "ly", w + "er", w + "est"]);
  if (w.endsWith("y")) ["ies", "ied", "ily", "ier", "iest"].forEach((x) => s.add(w.slice(0, -1) + x));
  if (w.endsWith("e")) ["ing", "ion", "ions", "ed", "y", "ly"].forEach((x) => s.add(w.slice(0, -1) + x));
  if (w.endsWith("le")) s.add(w.slice(0, -1) + "y");
  if (/[^aeiou][aeiou][bdgklmnprt]$/.test(w)) ["ed", "ing", "er"].forEach((x) => s.add(w + w.at(-1) + x));
  if (w.endsWith("ise")) formsOf(w.slice(0, -3) + "ize").forEach((x) => s.add(x));
  if (w.endsWith("yse")) formsOf(w.slice(0, -3) + "yze").forEach((x) => s.add(x));
  return s;
}

export const tokens = (text) => (text.match(/[A-Za-z][A-Za-z'\-]*/g) || []);

export function usesWord(text, word) {
  const f = formsOf(word);
  return tokens(text).some((t) => f.has(t.toLowerCase()));
}

// ------------------------------------------------------------------ random helpers
export function rng(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export function shuffle(arr, r = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ------------------------------------------------------------------ quizzes
/** Distractor words: same part of speech, similar level, not synonyms of the answer. */
export function distractors(bank, entry, n = 3, r = Math.random) {
  const pos = bank.pos(entry);
  const avoid = new Set([entry.w, entry.us, ...(entry.s || []), ...(entry.a || []), ...(entry.f || [])]);
  const pool = (bank.byPos[pos] || []).filter((e) => !avoid.has(e.w) && Math.abs(e.l - entry.l) <= 1
    && !e.w.includes("-") && e.w.length > 3 && !e.w.startsWith(entry.w.slice(0, 4)));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 500 && pool.length) {
    const e = pool[Math.floor(r() * pool.length)];
    if (!out.includes(e)) out.push(e);
  }
  return out;
}

const blankOut = (sentence, word) => {
  const f = formsOf(word);
  let found = null;
  const s = sentence.replace(/[A-Za-z][A-Za-z'\-]*/g, (t) => {
    if (!found && f.has(t.toLowerCase())) { found = t; return "_____"; }
    return t;
  });
  return found ? { text: s, form: found } : null;
};

/**
 * Make a question for a card. Kinds:
 *  meaning  - word -> pick the meaning (recognition, for new and weak words)
 *  word     - meaning -> pick the word
 *  cloze    - sentence with a blank -> pick the word
 *  type     - meaning (+ first letter) -> type the word (recall)
 *  spell    - hear it -> type it
 *  sentence - write your own sentence with the word
 */
export function makeQuestion(bank, card, opts = {}) {
  const r = opts.random || Math.random;
  const e = bank.get(card.w);
  if (!e) return null;
  const S = card.s || 0;
  let kinds;
  if (card.state === "new" || S < 2) kinds = ["meaning", "meaning", "word"];
  else if (S < 10) kinds = ["word", "cloze", "meaning", "type"];
  else kinds = ["type", "cloze", "spell", "sentence"];
  if (opts.kind) kinds = [opts.kind];
  const exs = (e.x || []).filter((x) => blankOut(x, e.w));
  kinds = kinds.filter((k) => k !== "cloze" || exs.length);
  if (opts.noSpeech) kinds = kinds.filter((k) => k !== "spell");
  const kind = kinds[Math.floor(r() * kinds.length)] || "meaning";
  const ds = distractors(bank, e, 3, r);
  const def = e.d[0][1];
  if (kind === "meaning") {
    const options = shuffle([def, ...ds.map((x) => x.d[0][1])], r);
    return { kind, word: e.w, prompt: e.w, options, answer: def, entry: e };
  }
  if (kind === "word") {
    const options = shuffle([e.w, ...ds.map((x) => x.w)], r);
    return { kind, word: e.w, prompt: def, options, answer: e.w, entry: e };
  }
  if (kind === "cloze") {
    const b = blankOut(exs[Math.floor(r() * exs.length)], e.w);
    const options = shuffle([e.w, ...ds.map((x) => x.w)], r);
    return { kind, word: e.w, prompt: b.text, form: b.form, options, answer: e.w, entry: e };
  }
  if (kind === "type") return { kind, word: e.w, prompt: def, hint: e.w[0] + "…" + ` (${e.w.length} letters)`, answer: e.w, entry: e };
  if (kind === "spell") return { kind, word: e.w, prompt: "Listen and type the word", answer: e.w, entry: e };
  return { kind: "sentence", word: e.w, prompt: `Write a sentence using “${e.w}”`, answer: null, entry: e };
}

/** Accept the word itself or any of its forms, ignoring case and spaces. */
export function typedCorrect(typed, word) {
  const t = (typed || "").trim().toLowerCase();
  return t === word.toLowerCase() || formsOf(word).has(t);
}

/** Small spelling slips (one letter) count as "almost". */
export function editDistance(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Turn a quiz result into an FSRS rating. */
export function ratingFor({ correct, seconds = 5, hinted = false, almost = false }) {
  if (!correct) return almost ? 2 : 1;
  if (hinted || seconds > 15) return 2;
  return 3;
}

// ------------------------------------------------------------------ sentence check without AI
export function checkSentence(sentence, entry) {
  const s = (sentence || "").trim();
  const words = tokens(s);
  const issues = [], good = [];
  if (!usesWord(s, entry.w) && !(entry.us && usesWord(s, entry.us))) issues.push(`Use “${entry.w}” (or a form of it, like ${[...formsOf(entry.w)].slice(1, 3).join(", ")}).`);
  else good.push("You used the word.");
  if (words.length < 6) issues.push("Write a fuller sentence (at least 6 words) so the meaning is clear from context.");
  else good.push("Good length.");
  const ex = (entry.x || []).map((x) => x.toLowerCase().replace(/[^a-z ]/g, ""));
  if (ex.includes(s.toLowerCase().replace(/[^a-z ]/g, ""))) issues.push("That is the example sentence. Try one from your own life.");
  if (s && s[0] !== s[0].toUpperCase()) issues.push("Start with a capital letter.");
  if (s && !/[.!?]$/.test(s)) issues.push("End with a full stop, question mark or exclamation mark.");
  const vague = s.match(/\b(very|really|thing|things|stuff|nice|good|bad)\b/gi);
  if (vague) good.push(`Tip: could “${vague[0]}” be more precise?`);
  return { ok: issues.length === 0, issues, good };
}

// ------------------------------------------------------------------ text analysis
const STOP = new Set("a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those i me my we our you your he him his she her they them their there here not no do does did have has had will would can could should may might must so than then too very just also into about over under up down out more most such only own same few other some any each both all what which who whom whose when where why how".split(" "));
const FILLERS = ["um", "uh", "erm", "hmm", "like", "basically", "actually", "literally", "you know", "i mean", "sort of", "kind of", "so yeah"];

/** MTLD lexical diversity (McCarthy & Jarvis 2010): higher = more varied vocabulary. ~70+ is rich. */
export function mtld(words, threshold = 0.72) {
  const pass = (ws) => {
    let factors = 0, types = new Set(), count = 0;
    for (const w of ws) {
      types.add(w); count++;
      if (types.size / count <= threshold) { factors++; types = new Set(); count = 0; }
    }
    if (count > 0) factors += (1 - types.size / count) / (1 - threshold);
    return factors > 0 ? ws.length / factors : ws.length;
  };
  const ws = words.map((w) => w.toLowerCase());
  if (ws.length < 50) return null; // too short to judge reliably
  return Math.round((pass(ws) + pass(ws.slice().reverse())) / 2);
}

function findPhrase(text, phrase) {
  const rx = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")}\\b`, "gi");
  const hits = [];
  let m;
  while ((m = rx.exec(text))) hits.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  return hits;
}

/**
 * Analyse a piece of writing (or a speech transcript).
 * deck: Map word -> card (to suggest words you are learning); known: Set of words marked known.
 */
export function analyseText(text, bank, content, deck = new Map(), known = new Set()) {
  const toks = tokens(text);
  const lower = toks.map((t) => t.toLowerCase());
  const content_ = lower.filter((t) => !STOP.has(t) && t.length > 2);
  const sentences = (text.match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim()).filter(Boolean);
  // weak words, longest phrases first, no overlaps
  const weak = [];
  const taken = [];
  const ups = content.upgrades.slice().sort((a, b) => b.weak.length - a.weak.length);
  for (const u of ups) {
    for (const h of findPhrase(text, u.weak)) {
      if (taken.some(([a, b]) => h.start < b && h.end > a)) continue;
      taken.push([h.start, h.end]);
      weak.push({ ...h, better: u.better, note: u.note });
    }
  }
  weak.sort((a, b) => a.start - b.start);
  const usage = [];
  for (const u of content.usage) {
    const phrase = u.say_not.replace(/\s*\(.*?\)\s*/g, " ").split("/")[0].trim();
    for (const h of findPhrase(text, phrase)) usage.push({ ...h, ...u });
  }
  // level profile of content words
  const profile = { everyday: 0, common: 0, useful: 0, advanced: 0, rare: 0, unknown: 0 };
  const lemmas = [], allLemmas = [];
  for (const t of content_) {
    const l = bank.lemma(t);
    const e = l && bank.get(l);
    if (e) {
      lemmas.push(l);
      profile[["everyday", "everyday", "common", "useful", "advanced", "rare"][e.l]]++;
      allLemmas.push(l);
    } else {
      const c = bank.commonLemma(t);
      if (c) profile.everyday++;
      else profile.unknown++;
      allLemmas.push(c || t);
    }
  }
  const total = Object.values(profile).reduce((a, b) => a + b, 0) || 1;
  const advancedShare = Math.round(100 * (profile.useful + profile.advanced + profile.rare) / total);
  // repeated content words
  const counts = {};
  for (const l of allLemmas) counts[l] = (counts[l] || 0) + 1;
  const repeats = Object.entries(counts).filter(([w, n]) => n >= 3 && n / Math.max(1, toks.length) > 0.015)
    .sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w, n]) => ({ w, n, alts: (bank.get(w)?.s || []).slice(0, 3) }));
  // words you are learning that could replace a plainer word you used
  const personal = [];
  const used = new Set(lower);
  for (const [w] of deck) {
    const e = bank.get(w);
    for (const syn of (e?.s || [])) {
      if (used.has(syn) && syn !== w) { personal.push({ yours: w, instead: syn }); break; }
    }
  }
  // words worth learning from this text
  const learn = [...new Set(lemmas)].filter((l) => {
    const e = bank.get(l);
    return e && e.l >= 3 && !deck.has(l) && !known.has(l);
  }).sort((a, b) => bank.get(b).l - bank.get(a).l).slice(0, 25);
  const long = sentences.filter((s) => tokens(s).length > 30);
  return {
    words: toks.length, sentences: sentences.length,
    avgSentence: sentences.length ? Math.round(toks.length / sentences.length) : 0,
    diversity: mtld(toks), profile, advancedShare, weak, usage, repeats, personal, learn, long,
  };
}

/** Speaking challenge results from a transcript. */
export function analyseSpeech(transcript, seconds, targets, bank, content) {
  const a = analyseText(transcript, bank, content);
  const low = " " + transcript.toLowerCase().replace(/[^a-z' ]/g, " ") + " ";
  const fillers = {};
  for (const f of FILLERS) {
    const n = (low.match(new RegExp(` ${f} `, "g")) || []).length;
    if (n) fillers[f] = n;
  }
  const used = targets.filter((t) => usesWord(transcript, t));
  return {
    ...a,
    wpm: seconds > 0 ? Math.round(a.words / (seconds / 60)) : 0,
    fillers, fillerCount: Object.values(fillers).reduce((x, y) => x + y, 0),
    targetsUsed: used, targetsMissed: targets.filter((t) => !used.includes(t)),
  };
}

// ------------------------------------------------------------------ sessions and stats
/** Today's session: due reviews first (most overdue first), then new words up to the daily limit. */
export function buildSession(cards, now = Date.now(), newLimit = 8, newDoneToday = 0, maxReviews = 120) {
  const due = cards.filter((c) => c.state !== "new" && c.due <= now + 60000).sort((a, b) => a.due - b.due).slice(0, maxReviews);
  const fresh = cards.filter((c) => c.state === "new").sort((a, b) => a.added - b.added)
    .slice(0, Math.max(0, newLimit - newDoneToday));
  return { due, fresh };
}

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function streak(history, now = Date.now()) {
  // history: { "YYYY-MM-DD": {reviews, correct, newWords, minutes} }
  let n = 0;
  let t = now;
  if (!history[dayKey(t)]?.reviews) t -= DAY; // today not done yet does not break the streak
  while (history[dayKey(t)]?.reviews) { n++; t -= DAY; }
  return n;
}

export function stats(cards, history, now = Date.now()) {
  const learning = cards.filter((c) => c.state !== "new");
  const mastered = cards.filter(isMastered).length;
  let rev = 0, ok = 0;
  for (const h of Object.values(history)) { rev += h.reviews || 0; ok += h.correct || 0; }
  const forecast = [];
  for (let i = 0; i < 7; i++) {
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    const until = end.getTime() + i * DAY;
    const from = i === 0 ? -Infinity : end.getTime() + (i - 1) * DAY;
    forecast.push(learning.filter((c) => c.due > from && c.due <= until).length);
  }
  const avgMemory = learning.length ? Math.round(100 * learning.reduce((s, c) => s + memoryNow(c, now), 0) / learning.length) : 0;
  return {
    total: cards.length, waiting: cards.length - learning.length, learning: learning.length - mastered, mastered,
    reviews: rev, accuracy: rev ? Math.round((100 * ok) / rev) : null, forecast, avgMemory, streak: streak(history, now),
  };
}

/** Word of the day: the same for everyone on a given date, from the curated sets. */
export function wordOfDay(bank, content, now = Date.now()) {
  const all = content.sets.flatMap((s) => s.words);
  const n = Math.floor(new Date(dayKey(now)).getTime() / DAY);
  return bank.get(all[(n * 7919) % all.length]);
}
