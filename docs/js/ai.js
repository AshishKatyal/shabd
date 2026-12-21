// Optional AI helper. Off by default. The learner chooses where requests go:
//  - ollama : a model running on their own computer (free, private; laptop/desktop only)
//  - gemini : Google's Gemini API with the learner's own free key (works on phones)
//  - openai : any OpenAI-compatible service (Groq, OpenRouter, a college server...) with their own key
// Keys stay in this browser and are sent only to the service the learner picked.

export const PROVIDERS = {
  off: { label: "Off" },
  ollama: { label: "Ollama on this computer (free, private)", url: "http://localhost:11434", model: "qwen2.5:7b" },
  gemini: { label: "Google Gemini (your own free key)", url: "https://generativelanguage.googleapis.com", model: "gemini-3.5-flash-lite" },
  openai: { label: "Other OpenAI-compatible service", url: "https://api.groq.com/openai/v1", model: "" },
};

export const aiOn = (ai) => ai && ai.provider && ai.provider !== "off";

function extractJSON(text) {
  const t = (text || "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(t); } catch (e) { /* try to find an object inside */ }
  const m = t.match(/\{[\s\S]*\}/);
  if (m) return JSON.parse(m[0]);
  throw new Error("The AI reply was not in the expected format. Try again.");
}

async function call(ai, system, user, timeoutMs = 90000) {
  const p = PROVIDERS[ai.provider];
  const model = ai.model || p.model;
  const base = (ai.url || p.url).replace(/\/+$/, "");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let res, text;
    if (ai.provider === "ollama") {
      res = await fetch(`${base}/api/chat`, {
        method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, stream: false, format: "json", options: { temperature: 0.3 },
          messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      });
      if (!res.ok) throw new Error(`Ollama answered ${res.status}. Is the model "${model}" installed? (ollama pull ${model})`);
      text = (await res.json()).message?.content;
    } else if (ai.provider === "gemini") {
      if (!ai.key) throw new Error("Add your Gemini API key in Settings.");
      res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST", signal: ctrl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": ai.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { temperature: 0.3, responseMimeType: "application/json" } }),
      });
      if (!res.ok) throw new Error(`Gemini answered ${res.status}: ${(await res.text()).slice(0, 160)}`);
      const j = await res.json();
      text = j.candidates?.[0]?.content?.parts?.map((x) => x.text).join("") || "";
    } else {
      if (!model) throw new Error("Enter the model name in Settings.");
      res = await fetch(`${base}/chat/completions`, {
        method: "POST", signal: ctrl.signal,
        headers: { "Content-Type": "application/json", ...(ai.key ? { Authorization: `Bearer ${ai.key}` } : {}) },
        body: JSON.stringify({ model, temperature: 0.3, response_format: { type: "json_object" },
          messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      });
      if (!res.ok) throw new Error(`The service answered ${res.status}: ${(await res.text()).slice(0, 160)}`);
      text = (await res.json()).choices?.[0]?.message?.content;
    }
    return extractJSON(text);
  } catch (e) {
    if (e.name === "AbortError") throw new Error("The AI took too long to answer.");
    if (e instanceof TypeError && ai.provider === "ollama")
      throw new Error("Could not reach Ollama. Start it, and allow this site: set OLLAMA_ORIGINS to this page's address (see Settings > Help).");
    if (e instanceof TypeError) throw new Error("Could not reach the AI service. Check the internet connection and the address.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const SYS = "You are a warm, precise English vocabulary coach for learners in India. Use simple, clear English. " +
  "Always answer with one JSON object only, exactly in the requested shape.";

export function checkSentence(ai, word, meaning, sentence) {
  return call(ai, SYS,
    `The learner is practising the word "${word}" (meaning: ${meaning}).\nTheir sentence: """${sentence}"""\n` +
    `Judge whether the word is used correctly and naturally. Ignore small typing slips unless they change meaning.\n` +
    `Reply as {"verdict":"correct"|"awkward"|"incorrect","explanation":"one or two short sentences","better":"an improved version of their sentence keeping their idea","tip":"one short usage tip (collocation or grammar pattern)"}`);
}

export function hindiMeaning(ai, word, meaning) {
  return call(ai, SYS,
    `Give the Hindi meaning of the English word "${word}" in the sense: ${meaning}.\n` +
    `Reply as {"hindi":"1-3 Hindi words in Devanagari","explain":"one short Hindi sentence explaining it","example_hi":"a short Hindi example sentence"}`);
}

export function difference(ai, a, b) {
  return call(ai, SYS,
    `Explain the difference between "${a}" and "${b}" for an English learner.\n` +
    `Reply as {"summary":"one sentence","use_a":"when to use ${a}, with a short example","use_b":"when to use ${b}, with a short example"}`);
}

export function moreExamples(ai, word, meaning) {
  return call(ai, SYS,
    `Write 3 natural example sentences for "${word}" (meaning: ${meaning}) set in everyday Indian life: college, work, family.\n` +
    `Reply as {"examples":["...","...","..."],"collocations":["2-4 common word partners"]}`);
}

export function speakingFeedback(ai, topic, transcript, targets) {
  return call(ai, SYS,
    `A learner spoke for one minute on: "${topic}". Target words: ${targets.join(", ")}.\n` +
    `Speech-to-text transcript (may have recognition errors, ignore those): """${transcript}"""\n` +
    `Reply as {"strength":"one specific thing done well","improve":"one specific thing to improve","upgrades":[{"said":"plain phrase they used","try":"stronger phrase"}],"next":"one sentence to try next time, using a target word"}`);
}

export function upgradeWriting(ai, text) {
  return call(ai, SYS,
    `Improve the vocabulary of this text without changing its meaning or making it pompous. Keep names, numbers and facts.\n` +
    `Text: """${text.slice(0, 3000)}"""\n` +
    `Reply as {"rewritten":"the improved text","changes":[{"from":"original words","to":"new words","why":"short reason"}]}`);
}

export async function test(ai) {
  const r = await call(ai, SYS, 'Reply as {"ok":true,"word":"one interesting English word"}', 60000);
  return r;
}
