// Speaking and listening with the browser's built-in speech features.
// Text-to-speech runs on the device. Speech recognition in Chrome and Safari sends audio to Google or Apple to transcribe.

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const canListen = () => typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);

let voices = [];
function refreshVoices() {
  try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
}
if (canSpeak()) {
  refreshVoices();
  try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch (e) { /* ignore */ }
}

export function englishVoices() {
  refreshVoices();
  return voices.filter((v) => /^en[-_]/i.test(v.lang));
}

export function speak(text, { accent = "en-IN", rate = 0.9 } = {}) {
  if (!canSpeak()) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = accent;
    u.rate = rate;
    const v = englishVoices();
    const pick = v.find((x) => x.lang.replace("_", "-") === accent) || v.find((x) => x.lang.startsWith("en"));
    if (pick) u.voice = pick;
    window.speechSynthesis.speak(u);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Listen once (or continuously). Returns a controller with stop().
 * onText(finalText, interimText, alternatives) is called as words arrive; onEnd(error|null) when it stops.
 */
export function listen({ lang = "en-IN", continuous = false, onText, onEnd, alternatives = 5 }) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { onEnd && onEnd("not-supported"); return { stop() {} }; }
  const rec = new R();
  rec.lang = lang;
  rec.continuous = continuous;
  rec.interimResults = true;
  rec.maxAlternatives = alternatives;
  let finalText = "";
  let stopped = false;
  let errored = false;
  const alts = [];
  rec.onresult = (ev) => {
    let interim = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const res = ev.results[i];
      if (res.isFinal) {
        finalText += (finalText ? " " : "") + res[0].transcript.trim();
        for (let k = 0; k < res.length; k++) alts.push(res[k].transcript.trim());
      } else interim += res[0].transcript;
    }
    onText && onText(finalText, interim, alts);
  };
  rec.onerror = (ev) => {
    if (ev.error !== "no-speech" && ev.error !== "aborted") { errored = true; onEnd && onEnd(ev.error); }
  };
  rec.onend = () => {
    if (errored) return;
    if (continuous && !stopped) { try { rec.start(); return; } catch (e) { /* fall through */ } }
    onEnd && onEnd(null, finalText, alts);
  };
  try { rec.start(); } catch (e) { onEnd && onEnd(String(e)); }
  return { stop() { stopped = true; try { rec.stop(); } catch (e) { /* ignore */ } } };
}
