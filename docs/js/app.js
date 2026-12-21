// Shabd app: screens and interactions. Data and logic live in engine.js, fsrs.js, store.js.
import * as F from "./fsrs.js";
import * as E from "./engine.js";
import * as S from "./store.js";
import * as AI from "./ai.js";
import * as SP from "./speech.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 86400000;

let state = S.load();
let bank, content;
let cleanup = null;      // stops a microphone or timer when leaving a screen
let session = null;     // today's review session
let drill = null;       // a practice drill
let talk = null;        // the speaking challenge
const view = () => $("#view");

const ICON = {
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
};

// ------------------------------------------------------------------ helpers
function persist() {
  if (!S.save(state)) toast("This browser is not saving progress (private mode or storage full). Use Backup in Me.");
}
let toastTimer;
function toast(msg, ms = 2600) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), ms);
}
const say = (text) => SP.speak(text, { accent: state.settings.accent, rate: state.settings.rate });
const aiReady = () => AI.aiOn(state.settings.ai);
const levelBadge = (e) => `<span class="badge lvl${e.l}">${esc(E.LEVEL_NAME[e.l] || "")}</span>`;

function highlight(sentence, word) {
  const forms = E.formsOf(word);
  return esc(sentence).replace(/[A-Za-z][A-Za-z'\-]*/g, (t) => (forms.has(t.toLowerCase()) ? `<mark>${t}</mark>` : t));
}

function addCustomToBank(e) {
  if (bank.has(e.w)) return;
  bank.map.set(e.w, e);
  bank.list.push(e);
  (bank.byPos[e.d[0][0]] ||= []).push(e);
}

function cardStatus(w) {
  const c = state.cards[w];
  if (!c) return state.known.includes(w) ? "known" : "none";
  if (c.state === "new") return "new";
  return F.isMastered(c) ? "mastered" : "learning";
}
const STATUS_LABEL = { new: "Waiting", learning: "Learning", mastered: "Mastered", known: "Known", none: "" };

function whenText(due) {
  const d = Math.round((due - Date.now()) / DAY);
  if (d <= 0) return "due now";
  if (d === 1) return "tomorrow";
  if (d < 30) return `in ${d} days`;
  if (d < 365) return `in ${Math.round(d / 30)} months`;
  return "in a year";
}

// ------------------------------------------------------------------ word display
function entryHTML(e, { compact = false } = {}) {
  const defs = (compact ? e.d.slice(0, 1) : e.d).map(([p, d]) => `<p class="def"><span class="pos">${esc(p)}</span>${esc(d)}</p>`).join("");
  const exs = (e.x || []).slice(0, compact ? 1 : 3).map((x) => `<p class="ex">${highlight(x, e.w)}</p>`).join("");
  const chips = (label, words) => words && words.length ? `<h3>${label}</h3><div class="chips">${words.map((w) =>
    bank.has(w) ? `<button class="chip" data-act="word" data-w="${esc(w)}">${esc(w)}</button>` : `<span class="chip">${esc(w)}</span>`).join("")}</div>` : "";
  return `
    <div class="row between">
      <div><p class="word">${esc(e.w)}</p>
        <div class="row small">${e.i ? `<span class="ipa">/${esc(e.i)}/</span>` : ""} ${levelBadge(e)} ${e.us ? `<span class="muted">US: ${esc(e.us)}</span>` : ""}</div></div>
      ${SP.canSpeak() ? `<button class="iconbtn" data-act="say" data-w="${esc(e.w)}" aria-label="Hear ${esc(e.w)}">${ICON.speaker}</button>` : ""}
    </div>
    <div class="stack">${defs}${exs}</div>
    ${compact ? "" : chips("Similar", e.s) + chips("Opposite", e.a) + chips("Word family", e.f)}
    ${compact ? "" : `<div id="ai-extra"></div>`}`;
}

// ------------------------------------------------------------------ navigation
const TABS = [
  ["today", "Today", '<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>'],
  ["learn", "Learn", '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M8 7h8M8 11h6"/>'],
  ["practice", "Practice", '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'],
  ["speak", "Speak", '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>'],
  ["me", "Progress", '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'],
];

function renderNav(active) {
  $("#tabs").innerHTML = TABS.map(([id, label, path]) => `<button data-act="tab" data-tab="${id}" ${active === id ? 'aria-current="page"' : ""}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>${label}</button>`).join("");
  const st = E.streak(state.history);
  $("#streak").textContent = `🔥 ${st} day${st === 1 ? "" : "s"}`;
}

function route() {
  if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
  const [tab, a, b] = (location.hash.slice(1) || "today").split("/").map(decodeURIComponent);
  const top = { session: "today", word: "learn", set: "learn", words: "learn", roots: "learn", read: "learn" }[tab] || tab;
  renderNav(top);
  window.scrollTo(0, 0);
  const r = {
    today: renderToday, session: renderSession, learn: renderLearn, word: () => renderWord(a), set: () => renderSet(a),
    words: () => renderMyWords(a), roots: renderRoots, read: renderRead, practice: () => renderPractice(a), speak: () => renderSpeak(a), me: renderMe,
  }[tab] || renderToday;
  r();
}
const go = (hash) => { if (location.hash === "#" + hash) route(); else location.hash = hash; };
const backBtn = (label = "Back") => `<button class="btn ghost small" data-act="back">${ICON.back.replace("<svg", '<svg width="18" height="18"')} ${label}</button>`;

// ------------------------------------------------------------------ TODAY
function renderToday() {
  const cards = Object.values(state.cards);
  const t = S.today(state);
  const { due, fresh } = E.buildSession(cards, Date.now(), state.settings.newPerDay, t.newWords);
  const st = E.stats(cards, state.history);
  const wod = E.wordOfDay(bank, content);
  const mins = Math.max(1, Math.round((due.length * 12 + fresh.length * 45) / 60));
  let main;
  if (!cards.length && !state.known.length) {
    main = `<div class="card hero"><div class="big">Shabd</div><p class="muted">Five minutes a day. Words that stick, and that you actually use.</p>
      <p>Pick a set to begin. You can add more any time, or add words from anything you read.</p>
      <div class="stack">${content.sets.map((s) => `<button class="btn block" data-act="addset" data-set="${s.id}">${esc(s.title)} <span class="muted small">· ${s.words.length} words</span></button>`).join("")}</div></div>`;
  } else if (due.length + fresh.length) {
    main = `<div class="card hero">
      <svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--line)" stroke-width="12"/>
        <circle cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" transform="rotate(-90 60 60)"
          stroke-dasharray="${(2 * Math.PI * 50).toFixed(1)}" stroke-dashoffset="${(2 * Math.PI * 50 * (1 - Math.min(1, t.reviews / Math.max(1, t.reviews + due.length + fresh.length)))).toFixed(1)}"/>
        <text x="60" y="66" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">${due.length + fresh.length}</text></svg>
      <div><b>${due.length}</b> to review · <b>${fresh.length}</b> new · about ${mins} min</div>
      <button class="btn primary block" style="margin-top:14px" data-act="start">Start today's session</button></div>`;
  } else {
    const waiting = cards.filter((c) => c.state === "new").length;
    main = `<div class="card hero"><div class="big">✓</div><p><b>All done for today.</b> Your words will come back just before you would forget them.</p>
      ${waiting ? `<button class="btn block" data-act="start-extra">Learn ${Math.min(5, waiting)} extra words</button>` : `<button class="btn block" data-act="tab" data-tab="learn">Add more words</button>`}
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn small" data-act="go" data-to="practice">Practise</button>
      <button class="btn small" data-act="go" data-to="speak/challenge">Speaking challenge</button></div></div>`;
  }
  view().innerHTML = `${main}
    <div class="card"><div class="row between"><h2>Word of the day</h2>${state.cards[wod.w] ? `<span class="chip">${STATUS_LABEL[cardStatus(wod.w)]}</span>` : `<button class="btn small" data-act="add" data-w="${esc(wod.w)}">${ICON.plus.replace("<svg", '<svg width="16" height="16"')} Add</button>`}</div>
      ${entryHTML(wod, { compact: true })}<button class="btn ghost small" data-act="word" data-w="${esc(wod.w)}">More about this word</button></div>
    ${cards.length ? `<div class="grid3">
      <div class="stat"><b>${st.learning + st.waiting}</b><span>my words</span></div>
      <div class="stat"><b>${st.mastered}</b><span>mastered</span></div>
      <div class="stat"><b>${st.accuracy ?? "–"}${st.accuracy != null ? "%" : ""}</b><span>correct</span></div></div>` : ""}`;
}

// ------------------------------------------------------------------ SESSION
function startSession(extra = false) {
  const cards = Object.values(state.cards);
  const t = S.today(state);
  let { due, fresh } = E.buildSession(cards, Date.now(), state.settings.newPerDay, extra ? 0 : t.newWords);
  if (extra) { due = []; fresh = fresh.slice(0, 5); }
  const queue = [];
  const reviews = E.shuffle(due).map((c) => ({ t: "q", w: c.w }));
  const gap = fresh.length ? Math.max(1, Math.floor(reviews.length / (fresh.length + 1))) : 0;
  let ri = 0;
  for (const f of fresh) {
    for (let k = 0; k < gap && ri < reviews.length; k++) queue.push(reviews[ri++]);
    queue.push({ t: "intro", w: f.w });
  }
  while (ri < reviews.length) queue.push(reviews[ri++]);
  if (!queue.length) return toast("Nothing to review right now.");
  session = { queue, i: 0, answered: 0, correct: 0, newWords: 0, tries: {}, start: Date.now(), shownAt: Date.now(), extra };
  go("session");
}

function insertLater(item, gap = 3) {
  const pos = Math.min(session.queue.length, session.i + 1 + gap);
  session.queue.splice(pos, 0, item);
}

function renderSession() {
  if (!session) return go("today");
  if (session.i >= session.queue.length) return renderSessionEnd();
  const item = session.queue[session.i];
  const remainingQ = session.queue.slice(session.i).filter((x) => x.t === "q" || x.t === "intro").length;
  const pct = Math.round(100 * session.answered / Math.max(1, session.answered + remainingQ));
  const head = `<div class="row between small muted" style="margin-bottom:8px"><button class="btn ghost small" data-act="end-session">${ICON.back.replace("<svg", '<svg width="18" height="18"')} Stop</button><span>${session.answered} done · ${remainingQ} left</span></div>
    <div class="progress" style="margin-bottom:14px"><div style="width:${pct}%"></div></div>`;
  const e = bank.get(item.w);
  if (!e || !state.cards[item.w]) { session.i++; return renderSession(); }
  session.shownAt = Date.now();
  if (item.t === "intro") {
    view().innerHTML = `${head}<div class="card"><span class="badge">New word</span><div style="margin-top:8px">${entryHTML(e)}</div>
      <div class="grid2" style="margin-top:16px"><button class="btn" data-act="intro-known">I already know it</button>
      <button class="btn primary" data-act="intro-next">Got it</button></div></div>`;
    if (state.settings.autoSay !== false) say(e.w);
    aiExtras(e);
    return;
  }
  const q = E.makeQuestion(bank, state.cards[item.w], { noSpeech: !SP.canSpeak() });
  session.q = q;
  session.hinted = false;
  const title = { meaning: "What does this word mean?", word: "Which word fits this meaning?", cloze: "Fill the gap",
    type: "Type the word", spell: "Listen and spell", sentence: "Use it" }[q.kind];
  let body = "";
  if (q.options) {
    const p = q.kind === "meaning" ? `<p class="prompt wordish">${esc(q.prompt)}</p>` : `<p class="prompt">${esc(q.prompt)}</p>`;
    body = `${p}<div class="opts">${q.options.map((o, i) => `<button class="opt" data-act="opt" data-i="${i}">${esc(o)}</button>`).join("")}</div>`;
  } else if (q.kind === "type" || q.kind === "spell") {
    body = q.kind === "type"
      ? `<p class="prompt">${esc(q.prompt)}</p><p class="muted small" id="hint"></p>`
      : `<div class="center"><button class="iconbtn" style="width:72px;height:72px" data-act="say" data-w="${esc(q.word)}" aria-label="Play the word">${ICON.speaker}</button></div>`;
    body += `<input type="text" id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word" style="margin-top:12px">
      <div class="grid2" style="margin-top:10px"><button class="btn" data-act="hint">${q.kind === "type" ? "Hint" : "Show answer"}</button><button class="btn primary" data-act="check-typed">Check</button></div>`;
  } else {
    body = `<p class="prompt"><b>${esc(q.word)}</b>: ${esc(e.d[0][1])}</p><p class="muted small">Write a sentence about your own life, work or studies.</p>
      <textarea id="sent" placeholder="My sentence…"></textarea>
      <button class="btn primary block" style="margin-top:10px" data-act="check-sentence">Check my sentence</button>`;
  }
  view().innerHTML = `${head}<div class="card"><h2>${title}</h2>${body}<div id="fb"></div></div>`;
  if (q.kind === "spell") setTimeout(() => say(q.word), 250);
  const inp = $("#typed");
  if (inp) { inp.focus(); inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") act("check-typed"); }); }
}

function grade(w, correct, { almost = false, rating = null } = {}) {
  const card = state.cards[w];
  if (!card) return;
  const tries = (session.tries[w] = (session.tries[w] || 0) + 1);
  const g = rating || E.ratingFor({ correct, almost, seconds: (Date.now() - session.shownAt) / 1000, hinted: session.hinted });
  if (tries === 1 || correct) state.cards[w] = F.review(card, g, Date.now(), state.settings.retention);
  const t = S.today(state);
  t.reviews++;
  if (correct) { t.correct++; session.correct++; }
  session.answered++;
  if (!correct && tries < 3) insertLater({ t: "q", w });
  persist();
  return state.cards[w];
}

function feedback(kind, html) {
  $("#fb").innerHTML = `<div class="feedback ${kind}">${html}</div><button class="btn primary block" style="margin-top:12px" data-act="next" id="nextbtn">Next</button>`;
  $("#nextbtn").focus({ preventScroll: true });
  $("#nextbtn").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function afterText(card, correct) {
  if (!correct) return "It will come back in a few minutes.";
  return `Next review ${whenText(card.due)}.`;
}

function renderSessionEnd() {
  const secs = Math.round((Date.now() - session.start) / 1000);
  S.today(state).seconds += secs;
  persist();
  const pct = session.answered ? Math.round(100 * session.correct / session.answered) : 0;
  const st = E.streak(state.history);
  view().innerHTML = `<div class="card hero"><div class="big">🎉</div><h2>Session complete</h2>
    <div class="grid3" style="margin:14px 0"><div class="stat"><b>${session.answered}</b><span>answers</span></div>
    <div class="stat"><b>${pct}%</b><span>correct</span></div><div class="stat"><b>${session.newWords}</b><span>new words</span></div></div>
    <p>🔥 Streak: <b>${st} day${st === 1 ? "" : "s"}</b> · ${Math.max(1, Math.round(secs / 60))} min today</p>
    <p class="muted small">Want the words to stick? Use two of them in the speaking challenge or in a sentence today.</p>
    <div class="grid2"><button class="btn" data-act="go" data-to="speak/challenge">Speaking challenge</button><button class="btn primary" data-act="tab" data-tab="today">Done</button></div></div>`;
  session = null;
  renderNav("today");
}

async function aiExtras(e) {
  const box = $("#ai-extra");
  if (!box) return;
  if (!aiReady()) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML = `<div class="sep"></div><div class="row"><button class="btn small" data-act="ai-hindi" data-w="${esc(e.w)}">हिंदी अर्थ</button>
    <button class="btn small" data-act="ai-examples" data-w="${esc(e.w)}">More examples</button>
    ${(e.s || []).length ? `<button class="btn small" data-act="ai-diff" data-w="${esc(e.w)}">${esc(e.w)} vs ${esc(e.s[0])}</button>` : ""}</div><div id="ai-out"></div>`;
}

async function runAI(fn, render) {
  const out = $("#ai-out");
  out.innerHTML = `<p class="muted small">Asking the AI helper…</p>`;
  try {
    const r = await fn();
    out.innerHTML = render(r);
  } catch (err) {
    out.innerHTML = `<div class="feedback warn small">${esc(err.message)}</div>`;
  }
}

// ------------------------------------------------------------------ LEARN
function renderLearn() {
  const counts = { new: 0, learning: 0, mastered: 0 };
  for (const w of Object.keys(state.cards)) counts[cardStatus(w)]++;
  view().innerHTML = `
    <div class="card"><h2>Look up a word</h2>
      <input type="search" id="lookup" placeholder="Type any English word" autocomplete="off" autocapitalize="off">
      <ul class="list" id="lookup-res"></ul></div>
    <div class="card"><h2>Words from what you read</h2><p class="muted small">Paste a news article, a paper or your own writing. Shabd picks the words worth learning.</p>
      <button class="btn block" data-act="go" data-to="read">Paste text</button></div>
    <div class="card"><h2>Word sets</h2><ul class="list">${content.sets.map((s) => {
      const have = s.words.filter((w) => state.cards[w] || state.known.includes(w)).length;
      return `<li><div class="grow"><b>${esc(s.title)}</b><span>${esc(s.blurb)}</span></div><button class="btn small" data-act="go" data-to="set/${s.id}">${have}/${s.words.length}</button></li>`;
    }).join("")}
      <li><div class="grow"><b>Roots and word families</b><span>Learn one root, understand a dozen words.</span></div><button class="btn small" data-act="go" data-to="roots">${content.roots.length}</button></li></ul></div>
    <div class="card"><div class="row between"><h2>My words</h2><button class="btn small" data-act="go" data-to="words/all">See all</button></div>
      <div class="grid3"><div class="stat"><b>${counts.new}</b><span>waiting</span></div><div class="stat"><b>${counts.learning}</b><span>learning</span></div><div class="stat"><b>${counts.mastered}</b><span>mastered</span></div></div></div>`;
  const inp = $("#lookup");
  let timer;
  inp.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => lookupList(inp.value), 150); });
  inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") openLookup(inp.value); });
}

function lookupList(q) {
  const t = q.trim().toLowerCase();
  const res = $("#lookup-res");
  if (!t) { res.innerHTML = ""; return; }
  const lemma = bank.lemma(t);
  const hits = [];
  if (lemma) hits.push(bank.get(lemma));
  for (const e of bank.list) { if (hits.length >= 8) break; if (e.w.startsWith(t) && !hits.includes(e)) hits.push(e); }
  res.innerHTML = hits.map((e) => `<li data-act="word" data-w="${esc(e.w)}" style="cursor:pointer"><div class="grow"><b>${esc(e.w)}</b><span>${esc(e.d[0][1])}</span></div>${levelBadge(e)}</li>`).join("")
    || `<li><div class="grow"><b>${esc(t)}</b><span>Not in the offline dictionary.</span></div><button class="btn small" data-act="online" data-w="${esc(t)}">Look up online</button></li>`;
}

function openLookup(q) {
  const t = q.trim().toLowerCase();
  if (!t) return;
  const l = bank.lemma(t);
  if (l) go("word/" + encodeURIComponent(l));
  else lookupOnline(t);
}

async function lookupOnline(w) {
  toast("Looking up online…");
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`);
    if (!res.ok) throw new Error(res.status === 404 ? `“${w}” was not found.` : "The online dictionary is not answering.");
    const data = await res.json();
    const d = [], x = [], s = new Set(), a = new Set();
    let ipa = "";
    for (const entry of data) {
      ipa = ipa || entry.phonetic || (entry.phonetics || []).find((p) => p.text)?.text || "";
      for (const m of entry.meanings || []) {
        (m.synonyms || []).forEach((y) => s.add(y)); (m.antonyms || []).forEach((y) => a.add(y));
        for (const def of (m.definitions || []).slice(0, 2)) {
          if (d.length < 4) d.push([m.partOfSpeech, def.definition]);
          if (def.example && E.usesWord(def.example, w) && x.length < 3) x.push(def.example);
          (def.synonyms || []).forEach((y) => s.add(y));
        }
      }
    }
    if (!d.length) throw new Error(`No definition found for “${w}”.`);
    const e = { w, z: 0, l: 4, d, x, s: [...s].filter((y) => !y.includes(" ")).slice(0, 6), a: [...a].slice(0, 3), i: ipa.replace(/^\/|\/$/g, ""), online: 1 };
    state.custom[w] = e;
    addCustomToBank(e);
    persist();
    go("word/" + encodeURIComponent(w));
  } catch (err) {
    toast(err.message || "You seem to be offline.");
  }
}

function renderWord(w) {
  const e = bank.get(w);
  if (!e) return go("learn");
  const st = cardStatus(e.w);
  const c = state.cards[e.w];
  const status = st === "none" ? "" : `<span class="chip">${STATUS_LABEL[st]}${c && c.state !== "new" ? ` · next ${whenText(c.due)}` : ""}</span>`;
  const actions = st === "none" || st === "known"
    ? `<button class="btn primary" data-act="add" data-w="${esc(e.w)}">${ICON.plus.replace("<svg", '<svg width="16" height="16"')} Add to my words</button>${st === "none" ? `<button class="btn" data-act="known" data-w="${esc(e.w)}">I know it</button>` : ""}`
    : `<button class="btn" data-act="remove" data-w="${esc(e.w)}">Remove from my words</button>`;
  view().innerHTML = `${backBtn()}<div class="card">${entryHTML(e)}<div class="sep"></div><div class="row between">${status}<div class="row">${actions}</div></div>
    ${e.online ? `<p class="muted small">From the Free Dictionary API (Wiktionary, CC BY-SA). Saved for offline use.</p>` : ""}</div>`;
  aiExtras(e);
}

function renderSet(id) {
  const s = content.sets.find((x) => x.id === id);
  if (!s) return go("learn");
  const items = s.words.map((w) => bank.get(w)).filter(Boolean);
  const notAdded = items.filter((e) => cardStatus(e.w) === "none").length;
  view().innerHTML = `${backBtn()}<div class="card"><h2>${esc(s.title)}</h2><p class="muted small">${esc(s.blurb)}</p>
    <button class="btn primary block" data-act="addset" data-set="${s.id}" ${notAdded ? "" : "disabled"}>${notAdded ? `Add all ${notAdded} words` : "All added"}</button>
    <p class="muted small">New words are introduced ${state.settings.newPerDay} a day, so adding many at once is fine.</p>
    <ul class="list">${items.map((e) => {
      const st = cardStatus(e.w);
      return `<li><span class="dot ${st}"></span><div class="grow" data-act="word" data-w="${esc(e.w)}" style="cursor:pointer"><b>${esc(e.w)}</b><span>${esc(e.d[0][1])}</span></div>
      ${st === "none" ? `<button class="btn small" data-act="add" data-w="${esc(e.w)}" aria-label="Add ${esc(e.w)}">${ICON.plus.replace("<svg", '<svg width="16" height="16"')}</button>` : `<span class="muted small">${STATUS_LABEL[st]}</span>`}</li>`;
    }).join("")}</ul></div>`;
}

function renderRoots() {
  view().innerHTML = `${backBtn()}<div class="card"><h2>Roots and word families</h2><p class="muted small">Many English words are built from Latin and Greek parts. Know the part, guess the word.</p>
    <ul class="list">${content.roots.map((r) => `<li style="display:block"><div class="row between"><b style="font-size:1.1rem">${esc(r.root)}</b><span class="muted">${esc(r.meaning)}</span></div>
      <div class="chips" style="margin-top:6px">${r.words.map((w) => `<button class="chip" data-act="word" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div></li>`).join("")}</ul></div>`;
}

function renderMyWords(filter = "all") {
  const all = [
    ...Object.values(state.cards).map((c) => ({ w: c.w, st: cardStatus(c.w), c })),
    ...state.known.map((w) => ({ w, st: "known" })),
  ];
  const shown = all.filter((x) => filter === "all" || x.st === filter).sort((a, b) => a.w.localeCompare(b.w));
  const f = (id, label) => `<button class="btn small" aria-pressed="${filter === id}" data-act="go" data-to="words/${id}">${label} (${id === "all" ? all.length : all.filter((x) => x.st === id).length})</button>`;
  view().innerHTML = `${backBtn()}<div class="card"><h2>My words</h2><div class="tabs2">${f("all", "All")}${f("new", "Waiting")}${f("learning", "Learning")}${f("mastered", "Mastered")}${f("known", "Known")}</div>
    ${shown.length ? `<ul class="list">${shown.map((x) => {
      const e = bank.get(x.w);
      const mem = x.c && x.c.state !== "new" ? `${Math.round(100 * F.memoryNow(x.c))}% · ${whenText(x.c.due)}` : STATUS_LABEL[x.st];
      return `<li data-act="word" data-w="${esc(x.w)}" style="cursor:pointer"><span class="dot ${x.st}"></span><div class="grow"><b>${esc(x.w)}</b><span>${esc(e ? e.d[0][1] : "")}</span></div><span class="muted small">${mem}</span></li>`;
    }).join("")}</ul>` : `<p class="muted">No words here yet.</p>`}</div>`;
}

function renderRead() {
  view().innerHTML = `${backBtn()}<div class="card"><h2>Words from what you read</h2>
    <textarea id="readtext" placeholder="Paste an article, a page of a book, a research abstract, or your own writing…" style="min-height:180px"></textarea>
    <button class="btn primary block" style="margin-top:10px" data-act="find-words">Find words worth learning</button><div id="read-out"></div></div>`;
}

// ------------------------------------------------------------------ PRACTICE
function renderPractice(sub) {
  if (sub === "nuance") return drillNuance();
  if (sub === "usage") return drillUsage();
  if (sub === "writing") return renderWriting();
  if (sub === "use") return drillUse();
  if (sub === "quiz") return drillQuiz();
  const learning = Object.values(state.cards).filter((c) => c.state !== "new").length;
  const tile = (to, title, text) => `<li><div class="grow"><b>${title}</b><span>${text}</span></div><button class="btn small primary" data-act="go" data-to="practice/${to}">Start</button></li>`;
  view().innerHTML = `<div class="card"><h2>Practice</h2><p class="muted small">Extra practice. Your daily schedule is not changed by these.</p><ul class="list">
    ${tile("nuance", "Choose the precise word", "Big, vast or massive? Pick the word that fits best.")}
    ${tile("writing", "Writing upgrade", "Paste your writing: find weak and overused words, and sharper ones.")}
    ${tile("use", "Use your words", "Write your own sentences with words you are learning.")}
    ${tile("usage", "Indian English check", "Common phrases that sound odd outside India, and better choices.")}
    ${learning >= 4 ? tile("quiz", "Quick quiz", "Ten fast questions on your words.") : ""}</ul></div>`;
}

function drillState(name, items) {
  return (drill = { drill: name, items, i: 0, score: 0, answered: false });
}

function drillNuance() {
  const d = drill?.drill === "nuance" ? drill : drillState("nuance", E.shuffle(content.nuance).slice(0, 6));
  if (d.i >= d.items.length) return drillEnd(d, "practice/nuance");
  const it = d.items[d.i];
  const opts = E.shuffle(it.o);
  view().innerHTML = `${backBtn("Practice")}<div class="card"><div class="row between"><h2>Choose the precise word</h2><span class="muted small">${d.i + 1}/${d.items.length}</span></div>
    <p class="prompt">${esc(it.s).replace("___", "<b>_____</b>")}</p>
    <div class="opts">${opts.map((o) => `<button class="opt" data-act="nuance-opt" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
}

function drillUsage() {
  const d = drill?.drill === "usage" ? drill : drillState("usage", E.shuffle(content.usage).slice(0, 6));
  if (d.i >= d.items.length) return drillEnd(d, "practice/usage");
  const it = d.items[d.i];
  const pair = E.shuffle([{ t: it.say, ok: true }, { t: it.say_not, ok: false }]);
  view().innerHTML = `${backBtn("Practice")}<div class="card"><div class="row between"><h2>Which is clearer for everyone?</h2><span class="muted small">${d.i + 1}/${d.items.length}</span></div>
    <div class="opts">${pair.map((p) => `<button class="opt" data-act="usage-opt" data-ok="${p.ok}">${esc(p.t)}</button>`).join("")}</div><div id="fb"></div></div>`;
}

function drillQuiz() {
  const words = Object.values(state.cards).filter((c) => c.state !== "new");
  const d = drill?.drill === "quiz" ? drill : drillState("quiz", E.shuffle(words).slice(0, 10).map((c) => E.makeQuestion(bank, { ...c, s: 5 }, { kind: E.shuffle(["meaning", "word", "cloze"])[0] })).filter(Boolean));
  if (d.i >= d.items.length) return drillEnd(d, "practice/quiz");
  const q = d.items[d.i];
  view().innerHTML = `${backBtn("Practice")}<div class="card"><div class="row between"><h2>Quick quiz</h2><span class="muted small">${d.i + 1}/${d.items.length}</span></div>
    <p class="prompt ${q.kind === "meaning" ? "wordish" : ""}">${esc(q.prompt)}</p>
    <div class="opts">${q.options.map((o, i) => `<button class="opt" data-act="quiz-opt" data-i="${i}">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
}

function drillUse() {
  const words = Object.values(state.cards).filter((c) => c.state !== "new").sort((a, b) => b.last - a.last).slice(0, 3);
  if (!words.length) {
    view().innerHTML = `${backBtn("Practice")}<div class="card"><p>Learn a few words in today's session first.</p></div>`;
    return;
  }
  view().innerHTML = `${backBtn("Practice")}<div class="card"><h2>Use your words</h2><p class="muted small">Write one sentence for each. Make it about your own life: it sticks better.</p>
    ${words.map((c, i) => { const e = bank.get(c.w); return `<div style="margin-top:14px"><b>${esc(e.w)}</b> <span class="muted small">${esc(e.d[0][1])}</span>
      <textarea id="use-${i}" data-w="${esc(e.w)}" style="min-height:70px;margin-top:6px"></textarea><button class="btn small" data-act="use-check" data-i="${i}">Check</button><div id="use-fb-${i}"></div></div>`; }).join("")}</div>`;
}

function drillEnd(d, again) {
  view().innerHTML = `<div class="card hero"><div class="big">${d.score}/${d.items.length}</div><p>${d.score === d.items.length ? "Perfect!" : "Good practice. The explanations are where the learning happens."}</p>
    <div class="grid2"><button class="btn" data-act="tab" data-tab="practice">Practice menu</button><button class="btn primary" data-act="drill-again" data-to="${again}">Again</button></div></div>`;
  drill = null;
}

function renderWriting() {
  view().innerHTML = `${backBtn("Practice")}<div class="card"><h2>Writing upgrade</h2><p class="muted small">Paste an email, an essay or a paragraph of your thesis. Nothing leaves this device${aiReady() ? " unless you press the AI button" : ""}.</p>
    <textarea id="wtext" style="min-height:180px" placeholder="Paste your writing here…"></textarea>
    <button class="btn primary block" style="margin-top:10px" data-act="analyse">Analyse my writing</button><div id="w-out"></div></div>`;
}

function showWritingReport(text) {
  const a = E.analyseText(text, bank, content, new Map(Object.entries(state.cards)), new Set(state.known));
  // highlighted text
  const marks = [...a.weak.map((h) => ({ ...h, cls: "weak", tip: `Try: ${h.better.join(", ")}` })),
    ...a.usage.map((h) => ({ ...h, cls: "usage", tip: `Better: ${h.say}. ${h.why}` }))].sort((x, y) => x.start - y.start);
  let html = "", pos = 0;
  for (const m of marks) {
    if (m.start < pos) continue;
    html += esc(text.slice(pos, m.start)) + `<span class="hl ${m.cls}" title="${esc(m.tip)}">${esc(text.slice(m.start, m.end))}</span>`;
    pos = m.end;
  }
  html += esc(text.slice(pos));
  const div = a.diversity;
  const divText = div == null ? "–" : div >= 80 ? "rich" : div >= 55 ? "good" : "repetitive";
  const p = a.profile, tot = Object.values(p).reduce((x, y) => x + y, 0) || 1;
  const bar = (n, color) => `<div style="width:${(100 * n / tot).toFixed(1)}%;background:${color};height:100%"></div>`;
  $("#w-out").innerHTML = `
    <h3>Your text</h3><div class="analysed">${html}</div>
    <p class="muted small"><span class="hl weak">yellow</span> plain or overused · <span class="hl usage">red</span> Indian English that may confuse others. Tap and hold for the tip.</p>
    <div class="grid3"><div class="stat"><b>${a.words}</b><span>words</span></div><div class="stat"><b>${div ?? "–"}</b><span>variety (${divText})</span></div><div class="stat"><b>${a.advancedShare}%</b><span>richer words</span></div></div>
    <h3>Vocabulary level</h3><div class="progress" style="height:14px;display:flex">${bar(p.everyday, "color-mix(in srgb,var(--muted) 30%,var(--line))")}${bar(p.common, "color-mix(in srgb,var(--accent) 30%,var(--line))")}${bar(p.useful, "color-mix(in srgb,var(--accent) 60%,var(--line))")}${bar(p.advanced + p.rare, "var(--accent)")}</div>
    <p class="muted small">Everyday → common → useful → advanced. Clear writing is mostly everyday words, with precise words where they matter.</p>
    ${a.weak.length ? `<h3>Sharper choices</h3><ul class="list">${dedupe(a.weak, (h) => h.text.toLowerCase()).slice(0, 12).map((h) => `<li><div class="grow"><b>${esc(h.text)}</b><span>${esc(h.note)}</span></div><span class="small">${h.better.map(esc).join(", ")}</span></li>`).join("")}</ul>` : `<p>✓ No overused words found.</p>`}
    ${a.usage.length ? `<h3>Clearer for everyone</h3><ul class="list">${a.usage.map((u) => `<li><div class="grow"><b>${esc(u.text)} → ${esc(u.say)}</b><span>${esc(u.why)}</span></div></li>`).join("")}</ul>` : ""}
    ${a.repeats.length ? `<h3>Repeated words</h3><ul class="list">${a.repeats.map((r) => `<li><div class="grow"><b>${esc(r.w)} × ${r.n}</b><span>${r.alts.length ? "Try: " + r.alts.map(esc).join(", ") : "Vary with a pronoun or rephrase."}</span></div></li>`).join("")}</ul>` : ""}
    ${a.personal.length ? `<h3>Use your new words</h3><ul class="list">${a.personal.map((x) => `<li><div class="grow"><b>${esc(x.instead)} → ${esc(x.yours)}</b><span>You are learning “${esc(x.yours)}”. Could it fit here?</span></div></li>`).join("")}</ul>` : ""}
    ${a.long.length ? `<h3>Long sentences</h3><p class="small">${a.long.length} sentence${a.long.length > 1 ? "s have" : " has"} more than 30 words. Consider splitting.</p>` : ""}
    ${a.learn.length ? `<h3>Words here worth learning</h3><div class="chips">${a.learn.slice(0, 12).map((w) => `<button class="chip" data-act="word" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>` : ""}
    ${aiReady() ? `<div class="sep"></div><button class="btn block" data-act="ai-upgrade">Suggest an upgraded version (AI)</button><div id="ai-out"></div>` : ""}`;
}

function dedupe(arr, key) {
  const seen = new Set();
  return arr.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; });
}

// ------------------------------------------------------------------ SPEAK
function renderSpeak(sub) {
  if (sub === "challenge") return renderChallenge();
  if (sub === "pron") return renderPron();
  const hist = state.speeches.slice(-5).reverse();
  view().innerHTML = `<div class="card"><h2>Speak</h2><p class="muted small">Words become yours when you say them out loud.</p><ul class="list">
      <li><div class="grow"><b>One-minute challenge</b><span>Talk on a topic and use your target words. Get your pace, fillers and word variety.</span></div><button class="btn small primary" data-act="go" data-to="speak/challenge">Start</button></li>
      <li><div class="grow"><b>Pronunciation</b><span>Hear a word, say it, and check that it was understood.</span></div><button class="btn small primary" data-act="go" data-to="speak/pron">Start</button></li></ul>
    ${SP.canListen() ? "" : `<div class="feedback warn small">This browser cannot listen to speech. Use Chrome on Android or a computer, or Safari on iPhone. You can still hear words.</div>`}
    <p class="muted small">Listening uses your browser's speech recognition, which sends the audio to Google (Chrome) or Apple (Safari) to turn it into text.</p></div>
    ${hist.length ? `<div class="card"><h2>Your recent talks</h2><ul class="list">${hist.map((h) => `<li><div class="grow"><b>${esc(h.topic)}</b><span>${new Date(h.at).toLocaleDateString()} · ${h.wpm} words/min · ${h.fillers} fillers · ${h.used}/${h.targets} target words</span></div></li>`).join("")}</ul></div>` : ""}`;
}

function pickTargets(n = 3) {
  const learning = Object.values(state.cards).filter((c) => c.state !== "new").sort((a, b) => b.last - a.last).map((c) => c.w);
  const pool = learning.length >= n ? learning.slice(0, 12) : [...learning, ...content.sets[1].words];
  return E.shuffle([...new Set(pool)]).slice(0, n);
}

function renderChallenge() {
  const topic = E.shuffle(content.topics)[0];
  const targets = pickTargets();
  const ch = { topic, targets, text: "", interim: "", secs: 60, running: false };
  const draw = () => {
    view().innerHTML = `${backBtn("Speak")}<div class="card"><h2>One-minute challenge</h2>
      <p class="prompt"><b>${esc(ch.topic)}</b></p><div class="row"><span class="muted small">Try to use:</span>${ch.targets.map((w) => `<button class="chip accent" data-act="word" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>
      <div class="timer" id="timer">1:00</div>
      <div class="transcript" id="tr"><i>Your words will appear here as you speak.</i></div>
      <div class="grid2" style="margin-top:12px"><button class="btn" data-act="new-topic">New topic</button>
      <button class="btn primary" id="go-btn">${ICON.mic.replace("<svg", '<svg width="18" height="18"')} Start</button></div>
      ${SP.canListen() ? "" : `<p class="feedback warn small">Listening is not available in this browser. Speak anyway with the timer, or type what you said below.</p><textarea id="typed-talk" placeholder="Type what you said…"></textarea><button class="btn block" data-act="typed-talk">See results</button>`}
      <div id="ch-out"></div></div>`;
    $("#go-btn").onclick = toggle;
  };
  let timer = null, rec = null, started = 0;
  const finish = () => {
    clearInterval(timer); timer = null;
    if (rec) { rec.stop(); rec = null; }
    ch.running = false;
    $("#go-btn") && ($("#go-btn").innerHTML = `${ICON.mic.replace("<svg", '<svg width="18" height="18"')} Try again`);
    const secs = Math.max(5, Math.round((Date.now() - started) / 1000));
    showChallengeResult(ch, (ch.text + " " + ch.interim).trim(), secs);
  };
  function toggle() {
    if (ch.running) return finish();
    ch.text = ""; ch.interim = ""; ch.running = true; started = Date.now();
    $("#ch-out").innerHTML = "";
    $("#go-btn").textContent = "Stop";
    let left = ch.secs;
    $("#timer").textContent = "1:00";
    timer = setInterval(() => {
      left--;
      $("#timer").textContent = `0:${String(Math.max(0, left)).padStart(2, "0")}`;
      if (left <= 0) finish();
    }, 1000);
    if (SP.canListen()) {
      rec = SP.listen({ lang: state.settings.accent, continuous: true,
        onText: (fin, interim) => { ch.text = fin; ch.interim = interim; $("#tr").innerHTML = `${esc(fin)} <i>${esc(interim)}</i>`; },
        onEnd: (err) => { if (err && err !== "aborted") { toast(err === "not-allowed" ? "Allow the microphone to use this." : `Listening stopped (${err}).`); } } });
    }
  }
  ch.redraw = draw;
  talk = ch;
  draw();
  cleanup = () => { clearInterval(timer); if (rec) rec.stop(); };
}

function showChallengeResult(ch, transcript, secs) {
  if (!transcript) { $("#ch-out").innerHTML = `<p class="feedback warn">No speech was picked up. Check the microphone permission and try again.</p>`; return; }
  const r = E.analyseSpeech(transcript, secs, ch.targets, bank, content);
  state.speeches.push({ at: Date.now(), topic: ch.topic, wpm: r.wpm, words: r.words, fillers: r.fillerCount, diversity: r.diversity, used: r.targetsUsed.length, targets: ch.targets.length });
  state.speeches = state.speeches.slice(-100);
  persist();
  const paceNote = r.wpm < 100 ? "a little slow; aim for 120–150" : r.wpm > 170 ? "fast; slow down a touch for clarity" : "a comfortable pace";
  const prev = state.speeches.slice(-6, -1);
  const avgF = prev.length ? Math.round(prev.reduce((s, x) => s + x.fillers, 0) / prev.length) : null;
  $("#ch-out").innerHTML = `<div class="sep"></div><h3>Your results</h3>
    <div class="grid3"><div class="stat"><b>${r.wpm}</b><span>words/min</span></div><div class="stat"><b>${r.fillerCount}</b><span>fillers${avgF != null ? ` (avg ${avgF})` : ""}</span></div><div class="stat"><b>${r.targetsUsed.length}/${ch.targets.length}</b><span>target words</span></div></div>
    <p class="small">Pace: ${paceNote}. ${r.diversity ? `Word variety: ${r.diversity}.` : ""}</p>
    ${r.fillerCount ? `<p class="small">Fillers: ${Object.entries(r.fillers).map(([f, n]) => `“${esc(f)}” × ${n}`).join(", ")}. Replace them with a short pause.</p>` : `<p class="small">✓ No fillers. Excellent.</p>`}
    ${r.targetsMissed.length ? `<p class="small">Not used: ${r.targetsMissed.map(esc).join(", ")}. Try one in your next attempt.</p>` : `<p class="small">✓ You used all your target words.</p>`}
    ${r.weak.length ? `<p class="small">Plain words you used: ${dedupe(r.weak, (h) => h.text.toLowerCase()).slice(0, 5).map((h) => `<b>${esc(h.text)}</b> → ${esc(h.better[0])}`).join(" · ")}</p>` : ""}
    ${aiReady() ? `<button class="btn block" data-act="ai-speech">Coach feedback (AI)</button><div id="ai-out"></div>` : ""}`;
  ch.lastTranscript = transcript;
}

function renderPron() {
  const words = pickTargets(5);
  view().innerHTML = `${backBtn("Speak")}<div class="card"><h2>Pronunciation</h2><p class="muted small">Tap the speaker to hear it, then the microphone and say it clearly.</p>
    <ul class="list">${words.map((w, i) => { const e = bank.get(w); return `<li><div class="grow"><b>${esc(w)}</b><span>${e?.i ? "/" + esc(e.i) + "/" : esc(e?.d[0][1] || "")}</span><span id="pr-${i}"></span></div>
      <button class="iconbtn" data-act="say" data-w="${esc(w)}" aria-label="Hear ${esc(w)}">${ICON.speaker}</button>
      ${SP.canListen() ? `<button class="iconbtn" data-act="pron-try" data-i="${i}" data-w="${esc(w)}" aria-label="Say ${esc(w)}">${ICON.mic}</button>` : ""}</li>`; }).join("")}</ul>
    <p class="muted small">Recognition is a rough check: it tells you whether the word was understood, not a full accent score.</p></div>`;
}

// ------------------------------------------------------------------ ME
function renderMe() {
  const cards = Object.values(state.cards);
  const st = E.stats(cards, state.history);
  const maxF = Math.max(1, ...st.forecast);
  const days = ["Today", "Tmrw", ...Array.from({ length: 5 }, (_, i) => new Date(Date.now() + (i + 2) * DAY).toLocaleDateString(undefined, { weekday: "short" }))];
  // 12-week heat map, oldest first, Monday rows
  const cells = [];
  const end = new Date(); end.setHours(0, 0, 0, 0);
  const startDay = new Date(end.getTime() - (83 - ((end.getDay() + 6) % 7)) * DAY);
  for (let i = 0; i < 84; i++) {
    const d = new Date(startDay.getTime() + i * DAY);
    const h = state.history[E.dayKey(d.getTime())];
    const n = h?.reviews || 0;
    cells.push(`<span class="${d > end ? "" : n >= 30 ? "h3" : n >= 12 ? "h2" : n > 0 ? "h1" : ""}" title="${E.dayKey(d.getTime())}: ${n} answers"></span>`);
  }
  const ai = state.settings.ai;
  const voices = SP.englishVoices();
  const accents = [...new Set(["en-IN", "en-GB", "en-US", ...voices.map((v) => v.lang.replace("_", "-"))])];
  view().innerHTML = `
    <div class="card"><h2>Progress</h2><div class="grid3">
      <div class="stat"><b>${st.streak}</b><span>day streak</span></div><div class="stat"><b>${st.mastered}</b><span>mastered</span></div><div class="stat"><b>${st.learning}</b><span>learning</span></div>
      <div class="stat"><b>${state.known.length}</b><span>already known</span></div><div class="stat"><b>${st.accuracy ?? "–"}${st.accuracy != null ? "%" : ""}</b><span>correct</span></div><div class="stat"><b>${st.avgMemory}%</b><span>memory now</span></div></div>
      <h3>Reviews coming up</h3><div class="bars">${st.forecast.map((n, i) => `<div><span>${n}</span><i style="height:${Math.round(70 * n / maxF)}%"></i>${days[i]}</div>`).join("")}</div>
      <h3>Last 12 weeks</h3><div class="heat">${cells.join("")}</div>
      <p class="muted small">“Mastered” means you will still remember it three weeks from now with 90% likelihood. “Memory now” is the average chance you would recall your words today.</p></div>
    <div class="card"><h2>Settings</h2>
      <label class="field" for="s-new">New words per day</label><select id="s-new">${[3, 5, 8, 12, 20].map((n) => `<option ${state.settings.newPerDay === n ? "selected" : ""}>${n}</option>`).join("")}</select>
      <label class="field" for="s-ret">How well you want to remember</label><select id="s-ret">${[[0.85, "85% (fewer reviews)"], [0.9, "90% (recommended)"], [0.95, "95% (more reviews)"]].map(([v, l]) => `<option value="${v}" ${state.settings.retention === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <label class="field" for="s-acc">Accent for listening and speaking</label><select id="s-acc">${accents.map((a) => `<option ${state.settings.accent === a ? "selected" : ""}>${a}</option>`).join("")}</select>
      <label class="field" for="s-theme">Theme</label><select id="s-theme">${["auto", "light", "dark"].map((t) => `<option ${state.settings.theme === t ? "selected" : ""}>${t}</option>`).join("")}</select>
    </div>
    <div class="card"><h2>AI helper (optional)</h2><p class="muted small">Checks your sentences, gives Hindi meanings, explains differences and coaches your speaking. Everything else works without it.</p>
      <label class="field" for="ai-p">Where the AI runs</label><select id="ai-p">${Object.entries(AI.PROVIDERS).map(([k, v]) => `<option value="${k}" ${ai.provider === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}</select>
      <div id="ai-fields"></div></div>
    <div class="card"><h2>Backup</h2><p class="muted small">Your progress lives only in this browser. Save a backup file now and then, and use it to move to another phone.</p>
      <div class="grid2"><button class="btn" data-act="export">Save backup</button><label class="btn" for="imp">Restore backup</label></div><input type="file" id="imp" accept=".json,application/json" class="hidden">
      <button class="btn ghost small" data-act="reset" style="margin-top:8px">Delete all my data…</button></div>
    <div class="card small muted"><b>About Shabd</b> · free and open source (MIT). Dictionary: Open English WordNet 2024 (CC BY 4.0), word levels from wordfreq (CC BY-SA 4.0), online look-ups from the Free Dictionary API (Wiktionary, CC BY-SA). Scheduling: FSRS-4.5. No ads, no tracking, no account.</div>`;
  const bindSel = (id, fn) => $(id).addEventListener("change", (ev) => { fn(ev.target.value); persist(); });
  bindSel("#s-new", (v) => (state.settings.newPerDay = +v));
  bindSel("#s-ret", (v) => (state.settings.retention = +v));
  bindSel("#s-acc", (v) => { state.settings.accent = v; say("Hello, this is how words will sound."); });
  bindSel("#s-theme", (v) => { state.settings.theme = v; applyTheme(); });
  bindSel("#ai-p", (v) => { state.settings.ai = { provider: v, model: "", key: v === ai.provider ? ai.key : "", url: "" }; renderAIFields(); });
  $("#imp").addEventListener("change", importBackup);
  renderAIFields();
}

function renderAIFields() {
  const ai = state.settings.ai;
  const p = AI.PROVIDERS[ai.provider];
  const box = $("#ai-fields");
  if (ai.provider === "off") { box.innerHTML = ""; return; }
  const help = {
    ollama: `<details class="small" style="margin-top:8px"><summary>How to set up Ollama</summary><ol>
      <li>Install Ollama from ollama.com and run: <code>ollama pull ${esc(p.model)}</code></li>
      <li>Allow this website to talk to it: set the environment variable <code>OLLAMA_ORIGINS</code> to <code>${esc(location.origin)}</code>, then restart Ollama.</li>
      <li>If the browser asks to allow access to devices on your network, allow it.</li></ol>Works on the computer where Ollama runs, not on your phone.</details>`,
    gemini: `<details class="small" style="margin-top:8px"><summary>How to get a free key</summary><ol><li>Open aistudio.google.com and sign in.</li><li>Choose “Get API key”, create one, and paste it here.</li></ol>
      The free tier has daily limits, and Google may use free-tier requests to improve its products. Your key stays in this browser and is never put in backups.</details>`,
    openai: `<p class="muted small">Any service with an OpenAI-style /chat/completions address, for example Groq or OpenRouter. Enter its address, your key and a model name.</p>`,
  }[ai.provider];
  box.innerHTML = `
    ${ai.provider !== "gemini" ? `<label class="field" for="ai-url">Address</label><input type="url" id="ai-url" value="${esc(ai.url || p.url)}">` : ""}
    ${ai.provider !== "ollama" ? `<label class="field" for="ai-key">API key</label><input type="password" id="ai-key" value="${esc(ai.key)}" autocomplete="off">` : ""}
    <label class="field" for="ai-model">Model</label><input type="text" id="ai-model" value="${esc(ai.model || p.model)}" autocapitalize="off" spellcheck="false">
    <button class="btn block" data-act="ai-test" style="margin-top:10px">Test the connection</button><div id="ai-test-out"></div>${help}`;
  for (const [id, key] of [["#ai-url", "url"], ["#ai-key", "key"], ["#ai-model", "model"]]) {
    const el = $(id);
    if (el) el.addEventListener("change", () => { state.settings.ai[key] = el.value.trim(); persist(); });
  }
}

function applyTheme() {
  const t = state.settings.theme;
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}

function importBackup(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  f.text().then((txt) => {
    try {
      const s = S.importJSON(txt);
      if (!confirmInline(`Restore ${Object.keys(s.cards).length} words from this backup? This replaces what is in this browser.`)) return;
      state = s;
      for (const e of Object.values(state.custom || {})) addCustomToBank(e);
      persist(); applyTheme(); toast("Backup restored."); route();
    } catch (err) { toast(err.message); }
  });
}

// Dialogs are blocked inside some embedded previews, so confirmations are inline: tap twice.
const pending = {};
function confirmInline(msg, key = msg) {
  if (pending[key] && Date.now() - pending[key] < 5000) { delete pending[key]; return true; }
  pending[key] = Date.now();
  toast(msg + " Tap again to confirm.", 5000);
  return false;
}

// ------------------------------------------------------------------ actions
const ACT = {
  tab: (el) => { drill = null; go(el.dataset.tab); },
  go: (el) => go(el.dataset.to),
  back: () => (history.length > 1 ? history.back() : go("today")),
  word: (el) => go("word/" + encodeURIComponent(el.dataset.w)),
  say: (el) => { if (!say(el.dataset.w)) toast("This browser cannot speak words."); },
  add: (el) => { if (S.addWord(state, el.dataset.w)) { persist(); toast(`Added “${el.dataset.w}”. It will appear in a coming session.`); route(); } },
  known: (el) => { S.markKnown(state, el.dataset.w); persist(); toast("Marked as known."); route(); },
  remove: (el) => { if (confirmInline(`Remove “${el.dataset.w}”?`)) { S.removeWord(state, el.dataset.w); persist(); route(); } },
  addset: (el) => {
    const s = content.sets.find((x) => x.id === el.dataset.set);
    let n = 0;
    for (const w of s.words) if (!state.cards[w] && !state.known.includes(w) && S.addWord(state, w)) n++;
    persist(); toast(`Added ${n} words. You will meet ${state.settings.newPerDay} new ones a day.`); route();
  },
  online: (el) => lookupOnline(el.dataset.w),
  start: () => startSession(false),
  "start-extra": () => startSession(true),
  "end-session": () => { if (session && session.answered) { S.today(state).seconds += Math.round((Date.now() - session.start) / 1000); persist(); } session = null; go("today"); },
  "intro-next": () => {
    const w = session.queue[session.i].w;
    S.today(state).newWords++; session.newWords++; persist();
    insertLater({ t: "q", w }, 2);
    session.i++; renderSession();
  },
  "intro-known": () => {
    const w = session.queue[session.i].w;
    S.markKnown(state, w); persist();
    session.i++; renderSession();
  },
  next: () => { session.i++; renderSession(); },
  opt: (el) => {
    const q = session.q;
    if ($("#fb").innerHTML) return;
    const chosen = q.options[+el.dataset.i];
    const correct = chosen === q.answer;
    $$(".opt").forEach((b, i) => { b.disabled = true; if (q.options[i] === q.answer) b.classList.add("right"); });
    if (!correct) el.classList.add("wrong");
    const card = grade(q.word, correct);
    const e = q.entry;
    feedback(correct ? "good" : "bad", `<b>${correct ? "Correct!" : "Not quite."}</b> <b>${esc(e.w)}</b>: ${esc(e.d[0][1])}
      ${e.x?.[0] ? `<p class="ex small">${highlight(e.x[0], e.w)}</p>` : ""}<p class="small muted">${afterText(card, correct)}</p>`);
    if (!correct || q.kind !== "meaning") say(e.w);
  },
  hint: () => {
    const q = session.q;
    session.hinted = true;
    if (q.kind === "type") {
      const h = $("#hint");
      const shown = h.dataset.n ? +h.dataset.n + 1 : 1;
      h.dataset.n = shown;
      h.textContent = shown >= Math.ceil(q.answer.length / 2) ? `Answer: ${q.answer}` : `Starts with “${q.answer.slice(0, shown)}” · ${q.answer.length} letters`;
    } else $("#typed").value = q.answer;
  },
  "check-typed": () => {
    const q = session.q;
    if ($("#fb").innerHTML) return act("next");
    const typed = $("#typed").value.trim();
    if (!typed) return;
    const correct = E.typedCorrect(typed, q.answer);
    const almost = !correct && E.editDistance(typed.toLowerCase(), q.answer.toLowerCase()) <= 1;
    const card = grade(q.word, correct || almost, { almost, rating: almost ? 2 : null });
    feedback(correct ? "good" : almost ? "warn" : "bad", `<b>${correct ? "Correct!" : almost ? "Nearly! Check the spelling:" : "The answer is:"}</b> <b>${esc(q.answer)}</b> — ${esc(q.entry.d[0][1])}<p class="small muted">${afterText(card, correct || almost)}</p>`);
    say(q.answer);
  },
  "check-sentence": async (el) => {
    const q = session.q;
    const text = $("#sent").value.trim();
    if (!text) return;
    el.disabled = true;
    const rule = E.checkSentence(text, q.entry);
    if (!rule.ok && !E.usesWord(text, q.word)) {
      el.disabled = false;
      $("#fb").innerHTML = `<div class="feedback warn"><ul>${rule.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`;
      return;
    }
    const selfRate = `<p class="small" style="margin-top:10px">How sure are you that it is right?</p><div class="grid3">
      <button class="btn small" data-act="rate" data-g="1">Wrong</button><button class="btn small" data-act="rate" data-g="2">Not sure</button><button class="btn small good" data-act="rate" data-g="3">Confident</button></div>`;
    if (aiReady()) {
      $("#fb").innerHTML = `<p class="muted small">Checking with the AI helper…</p>`;
      try {
        const r = await AI.checkSentence(state.settings.ai, q.word, q.entry.d[0][1], text);
        const g = { correct: 3, awkward: 2, incorrect: 1 }[r.verdict] || 2;
        const card = grade(q.word, g > 1, { rating: g });
        feedback(g === 3 ? "good" : g === 2 ? "warn" : "bad", `<b>${esc({ correct: "Well used!", awkward: "Understandable, but a little awkward.", incorrect: "Not quite right." }[r.verdict] || "")}</b>
          <p>${esc(r.explanation || "")}</p>${r.better ? `<p class="ex">${highlight(r.better, q.word)}</p>` : ""}${r.tip ? `<p class="small">Tip: ${esc(r.tip)}</p>` : ""}<p class="small muted">${afterText(card, g > 1)}</p>`);
        return;
      } catch (err) {
        $("#fb").innerHTML = `<div class="feedback warn small">${esc(err.message)} Checking without AI instead.</div>`;
      }
    }
    $("#fb").innerHTML += `<div class="feedback ${rule.ok ? "good" : "warn"}">${rule.good.map((g) => `✓ ${esc(g)}`).join("<br>")}${rule.issues.length ? `<ul>${rule.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
      <p class="small">Compare with how it is used:</p>${(q.entry.x || []).slice(0, 2).map((x) => `<p class="ex small">${highlight(x, q.word)}</p>`).join("")}</div>${selfRate}`;
  },
  rate: (el) => {
    const g = +el.dataset.g;
    const card = grade(session.q.word, g > 1, { rating: g });
    feedback(g === 3 ? "good" : g === 2 ? "warn" : "bad", `<p class="small">${afterText(card, g > 1)}</p>`);
  },
  "nuance-opt": (el) => {
    const d = drill; const it = d.items[d.i];
    if (d.answered) return;
    d.answered = true;
    const ok = el.dataset.o === it.a;
    if (ok) d.score++;
    $$(".opt").forEach((b) => { b.disabled = true; if (b.dataset.o === it.a) b.classList.add("right"); });
    if (!ok) el.classList.add("wrong");
    drillFeedback(ok, it.why, it.a);
  },
  "usage-opt": (el) => {
    const d = drill; const it = d.items[d.i];
    if (d.answered) return;
    d.answered = true;
    const ok = el.dataset.ok === "true";
    if (ok) d.score++;
    $$(".opt").forEach((b) => { b.disabled = true; if (b.dataset.ok === "true") b.classList.add("right"); });
    if (!ok) el.classList.add("wrong");
    drillFeedback(ok, it.why);
  },
  "quiz-opt": (el) => {
    const d = drill; const q = d.items[d.i];
    if (d.answered) return;
    d.answered = true;
    const ok = q.options[+el.dataset.i] === q.answer;
    if (ok) d.score++;
    $$(".opt").forEach((b, i) => { b.disabled = true; if (q.options[i] === q.answer) b.classList.add("right"); });
    if (!ok) el.classList.add("wrong");
    drillFeedback(ok, `${q.entry.w}: ${q.entry.d[0][1]}`, q.entry.w);
  },
  "drill-next": () => { drill.i++; drill.answered = false; renderPractice(drill.drill); },
  "drill-again": (el) => { drill = null; go(el.dataset.to); },
  "use-check": async (el) => {
    const i = el.dataset.i;
    const ta = $(`#use-${i}`);
    const w = ta.dataset.w, e = bank.get(w), text = ta.value.trim();
    const out = $(`#use-fb-${i}`);
    if (!text) return;
    if (aiReady()) {
      out.innerHTML = `<p class="muted small">Checking…</p>`;
      try {
        const r = await AI.checkSentence(state.settings.ai, w, e.d[0][1], text);
        out.innerHTML = `<div class="feedback ${r.verdict === "correct" ? "good" : r.verdict === "awkward" ? "warn" : "bad"} small"><b>${esc(r.verdict)}</b> · ${esc(r.explanation)}${r.better ? `<p class="ex">${highlight(r.better, w)}</p>` : ""}</div>`;
        return;
      } catch (err) { out.innerHTML = `<div class="feedback warn small">${esc(err.message)}</div>`; }
    }
    const r = E.checkSentence(text, e);
    out.innerHTML += `<div class="feedback ${r.ok ? "good" : "warn"} small">${r.good.map((g) => "✓ " + esc(g)).join("<br>")}${r.issues.length ? `<ul>${r.issues.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}<p>Compare:</p><p class="ex">${highlight((e.x || [""])[0], w)}</p></div>`;
  },
  analyse: () => { const t = $("#wtext").value.trim(); if (t) showWritingReport(t); else toast("Paste some text first."); },
  "find-words": () => {
    const t = $("#readtext").value.trim();
    if (!t) return toast("Paste some text first.");
    const a = E.analyseText(t, bank, content, new Map(Object.entries(state.cards)), new Set(state.known));
    $("#read-out").innerHTML = a.learn.length ? `<h3>${a.learn.length} words worth learning</h3><p class="muted small">Untick any you already know.</p>
      <ul class="list">${a.learn.map((w) => { const e = bank.get(w); return `<li><input type="checkbox" checked data-w="${esc(w)}" aria-label="${esc(w)}" style="width:22px;height:22px"><div class="grow" data-act="word" data-w="${esc(w)}" style="cursor:pointer"><b>${esc(w)}</b><span>${esc(e.d[0][1])}</span></div>${levelBadge(e)}</li>`; }).join("")}</ul>
      <button class="btn primary block" data-act="add-found">Add selected words</button>` : `<p class="feedback good">No new useful words here that you are not already learning.</p>`;
  },
  "add-found": () => {
    let n = 0;
    $$("#read-out input[type=checkbox]").forEach((c) => { if (c.checked && S.addWord(state, c.dataset.w)) n++; });
    persist(); toast(`Added ${n} words.`); go("learn");
  },
  "new-topic": () => { const ch = talk; if (ch && !ch.running) { ch.topic = E.shuffle(content.topics.filter((t) => t !== ch.topic))[0]; ch.targets = pickTargets(); ch.redraw(); } },
  "typed-talk": () => { const ch = talk; const t = $("#typed-talk").value.trim(); if (ch && t) showChallengeResult(ch, t, 60); },
  "pron-try": (el) => {
    const w = el.dataset.w, out = $(`#pr-${el.dataset.i}`);
    out.innerHTML = `<i class="small">Listening…</i>`;
    let heard = [];
    SP.listen({ lang: state.settings.accent, continuous: false,
      onText: (fin, interim, alts) => { heard = alts.length ? alts : [fin]; },
      onEnd: (err) => {
        if (err) { out.innerHTML = `<span class="small" style="color:var(--bad)">${err === "not-allowed" ? "Allow the microphone." : "Could not listen: " + esc(err)}</span>`; return; }
        const ok = heard.some((h) => E.usesWord(h, w));
        out.innerHTML = ok ? `<span class="small" style="color:var(--good)">✓ Understood as “${esc(w)}”</span>`
          : `<span class="small" style="color:var(--bad)">Heard “${esc(heard[0] || "nothing")}”. Listen again and try once more.</span>`;
      } });
  },
  export: () => {
    const blob = new Blob([S.exportJSON(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `shabd-backup-${E.dayKey()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  reset: () => { if (confirmInline("This deletes all your words and progress in this browser.", "reset")) { S.reset(); state = S.load(); persist(); toast("All data deleted."); go("today"); } },
  "ai-test": async () => {
    const out = $("#ai-test-out");
    out.innerHTML = `<p class="muted small">Testing…</p>`;
    try { const r = await AI.test(state.settings.ai); out.innerHTML = `<p class="feedback good small">✓ Connected.${r.word ? ` Its word for you: “${esc(r.word)}”.` : ""}</p>`; }
    catch (err) { out.innerHTML = `<p class="feedback warn small">${esc(err.message)}</p>`; }
  },
  "ai-hindi": (el) => { const e = bank.get(el.dataset.w); runAI(() => AI.hindiMeaning(state.settings.ai, e.w, e.d[0][1]), (r) => `<div class="feedback good"><b style="font-size:1.2rem">${esc(r.hindi)}</b><p>${esc(r.explain || "")}</p>${r.example_hi ? `<p class="ex">${esc(r.example_hi)}</p>` : ""}<p class="muted small">AI-generated: check with a dictionary if unsure.</p></div>`); },
  "ai-examples": (el) => { const e = bank.get(el.dataset.w); runAI(() => AI.moreExamples(state.settings.ai, e.w, e.d[0][1]), (r) => `<div class="feedback good">${(r.examples || []).map((x) => `<p class="ex">${highlight(x, e.w)}</p>`).join("")}${(r.collocations || []).length ? `<p class="small">Often used with: ${r.collocations.map(esc).join(", ")}</p>` : ""}</div>`); },
  "ai-diff": (el) => { const e = bank.get(el.dataset.w); runAI(() => AI.difference(state.settings.ai, e.w, e.s[0]), (r) => `<div class="feedback good"><p><b>${esc(r.summary)}</b></p><p class="small">${esc(r.use_a)}</p><p class="small">${esc(r.use_b)}</p></div>`); },
  "ai-speech": () => { const ch = talk; if (!ch) return; runAI(() => AI.speakingFeedback(state.settings.ai, ch.topic, ch.lastTranscript, ch.targets), (r) => `<div class="feedback good small"><p>👍 ${esc(r.strength)}</p><p>🎯 ${esc(r.improve)}</p>${(r.upgrades || []).map((u) => `<p>“${esc(u.said)}” → <b>${esc(u.try)}</b></p>`).join("")}${r.next ? `<p class="ex">${esc(r.next)}</p>` : ""}</div>`); },
  "ai-upgrade": () => { const t = $("#wtext").value.trim(); runAI(() => AI.upgradeWriting(state.settings.ai, t), (r) => `<div class="feedback good"><p style="white-space:pre-wrap">${esc(r.rewritten)}</p>${(r.changes || []).length ? `<ul class="small">${r.changes.slice(0, 12).map((c) => `<li>${esc(c.from)} → <b>${esc(c.to)}</b> <span class="muted">${esc(c.why)}</span></li>`).join("")}</ul>` : ""}<p class="muted small">Keep only the changes that still sound like you.</p></div>`); },
};

function drillFeedback(ok, why, word) {
  $("#fb").innerHTML = `<div class="feedback ${ok ? "good" : "bad"}"><b>${ok ? "Correct!" : "Not quite."}</b> ${esc(why)}</div>
    <button class="btn primary block" style="margin-top:12px" data-act="drill-next" id="nextbtn">Next</button>`;
  if (word) say(word);
  $("#nextbtn").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function act(name, el) {
  const fn = ACT[name];
  if (fn) fn(el || document.createElement("span"));
}

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled) return;
  ev.preventDefault();
  act(el.dataset.act, el);
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && ev.target.tagName !== "TEXTAREA" && ev.target.tagName !== "INPUT" && $("#nextbtn")) { ev.preventDefault(); $("#nextbtn").click(); }
  if (/^[1-4]$/.test(ev.key) && ev.target.tagName !== "INPUT" && ev.target.tagName !== "TEXTAREA") {
    const opts = $$(".opt:not([disabled])");
    if (opts[+ev.key - 1]) opts[+ev.key - 1].click();
  }
});
window.addEventListener("hashchange", route);

// ------------------------------------------------------------------ start
async function boot() {
  applyTheme();
  try {
    const [b, c] = await Promise.all([fetch("data/bank.json").then((r) => r.json()), fetch("data/content.json").then((r) => r.json())]);
    bank = new E.Bank(b);
    content = c;
    for (const e of Object.values(state.custom || {})) addCustomToBank(e);
  } catch (err) {
    view().innerHTML = `<div class="card"><h2>Could not load the dictionary</h2><p>${esc(err.message)}</p><p>Check the internet connection and reload. After the first visit Shabd works offline.</p></div>`;
    return;
  }
  if (S.isMemoryOnly()) toast("This browser is not saving progress. Use Backup in Progress.", 5000);
  if (window.claude) {
    const n = $("#preview-note");
    n.className = "card small";
    n.style.margin = "10px 14px 0";
    n.textContent = "Preview inside Claude: the microphone, backup files, online look-up and the AI helper work on the full website, not here.";
  }
  route();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !window.claude) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
boot();

// for tests
window.__shabd = { get state() { return state; }, get session() { return session; }, get drill() { return drill; }, get talk() { return talk; }, showChallengeResult };
