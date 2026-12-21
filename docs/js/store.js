// Everything the learner does is kept in this browser (localStorage). No account, no server.
import { newCard } from "./fsrs.js";
import { dayKey } from "./engine.js";

const KEY = "shabd.v1";
const DEFAULTS = {
  version: 1,
  cards: {},          // word -> FSRS card
  known: [],          // words marked "already know"
  custom: {},         // words looked up online, kept for offline use
  history: {},        // day -> {reviews, correct, newWords, seconds}
  speeches: [],       // speaking challenge results
  settings: { newPerDay: 8, retention: 0.9, accent: "en-IN", rate: 0.9, theme: "auto",
    ai: { provider: "off", model: "", key: "", url: "" } },
  created: Date.now(),
};

let memoryOnly = false;

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}),
        ai: { ...DEFAULTS.settings.ai, ...((s.settings || {}).ai || {}) } } };
    }
  } catch (e) {
    memoryOnly = true;
  }
  return structuredClone(DEFAULTS);
}

export function save(state) {
  if (memoryOnly) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    memoryOnly = true;
    return false;
  }
}

export const isMemoryOnly = () => memoryOnly;

export function addWord(state, word, now = Date.now()) {
  if (state.cards[word]) return false;
  state.known = state.known.filter((w) => w !== word);
  state.cards[word] = newCard(word, now + Object.keys(state.cards).length); // keeps adding order
  return true;
}

export function markKnown(state, word) {
  delete state.cards[word];
  if (!state.known.includes(word)) state.known.push(word);
}

export function removeWord(state, word) {
  delete state.cards[word];
}

export function today(state, now = Date.now()) {
  const k = dayKey(now);
  return (state.history[k] ||= { reviews: 0, correct: 0, newWords: 0, seconds: 0 });
}

export function exportJSON(state) {
  const copy = structuredClone(state);
  copy.settings.ai = { ...copy.settings.ai, key: "" }; // never put an API key in a backup file
  copy.exported = new Date().toISOString();
  return JSON.stringify(copy, null, 1);
}

export function importJSON(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== "object" || !s.cards || !s.history) throw new Error("This is not a Shabd backup file.");
  return { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}),
    ai: { ...DEFAULTS.settings.ai, ...((s.settings || {}).ai || {}), key: "" } } };
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}
