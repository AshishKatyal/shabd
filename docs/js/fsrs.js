// FSRS-4.5 spaced-repetition scheduler (Free Spaced Repetition Scheduler, open-spaced-repetition project).
// Ratings: 1 Again, 2 Hard, 3 Good, 4 Easy. Stability (S) is in days: the time for recall to fall to 90%.

export const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367,
  1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
const DAY = 86400000;
export const MAX_INTERVAL_DAYS = 365;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** Probability of recall after `days` with stability S. */
export function retrievability(days, S) {
  return Math.pow(1 + FACTOR * days / S, DECAY);
}

/** Days until recall probability falls to `retention`. */
export function intervalFor(S, retention = 0.9) {
  const d = (S / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
  return clamp(Math.round(d), 1, MAX_INTERVAL_DAYS);
}

const initS = (g) => W[g - 1];
const initD = (g) => clamp(W[4] - (g - 3) * W[5], 1, 10);

function nextD(D, g) {
  const d = D - W[6] * (g - 3);
  return clamp(W[7] * initD(3) + (1 - W[7]) * d, 1, 10); // mean reversion
}

function recallS(D, S, R, g) {
  const hard = g === 2 ? W[15] : 1;
  const easy = g === 4 ? W[16] : 1;
  return S * (Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * hard * easy + 1);
}

function forgetS(D, S, R) {
  const s = W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R));
  return Math.min(s, S); // forgetting never increases stability
}

export function newCard(word, now = Date.now()) {
  return { w: word, state: "new", s: 0, d: 0, reps: 0, lapses: 0, last: 0, due: now, added: now };
}

/** Apply a rating; returns a new card. Again schedules a repeat later in the same session (1 minute). */
export function review(card, g, now = Date.now(), retention = 0.9) {
  const c = { ...card };
  if (c.state === "new" || !c.s) {
    c.s = initS(g);
    c.d = initD(g);
  } else {
    const days = Math.max(0, (now - c.last) / DAY);
    const R = retrievability(days, c.s);
    c.d = nextD(c.d, g);
    c.s = g === 1 ? forgetS(c.d, c.s, R) : recallS(c.d, c.s, R, g);
  }
  c.reps += 1;
  c.last = now;
  if (g === 1) {
    if (card.state === "review") c.lapses += 1;
    c.state = card.state === "new" || card.state === "learning" ? "learning" : "relearning";
    c.due = now + 60 * 1000;
  } else {
    c.state = "review";
    c.due = now + intervalFor(c.s, retention) * DAY;
  }
  return c;
}

/** What each button would do, for showing "1d / 3d / 9d" under the buttons. */
export function preview(card, now = Date.now(), retention = 0.9) {
  const out = {};
  for (const g of [1, 2, 3, 4]) {
    const c = review(card, g, now, retention);
    out[g] = g === 1 ? 0 : Math.round((c.due - now) / DAY);
  }
  return out;
}

export function memoryNow(card, now = Date.now()) {
  if (!card.s || card.state === "new") return 0;
  return retrievability(Math.max(0, (now - card.last) / DAY), card.s);
}

export const isMastered = (card) => card.state === "review" && card.s >= 21;
