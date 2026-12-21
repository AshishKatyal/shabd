# Shabd (शब्द) — words that stick

A free vocabulary builder that works on any phone, in the browser. No account, no ads, works offline after the first visit, and can be installed to the home screen.

**Live:** https://ashishkatyal.github.io/shabd/ (after you enable GitHub Pages, see below)

## Why another vocabulary app

Most apps teach word lists. People memorise a word, never use it, and forget it. Shabd is built around *using* words:

- **Five minutes a day.** A daily session timed by **FSRS-4.5**, the modern spaced-repetition scheduler: each word comes back just before you would forget it.
- **Words from your own reading.** Paste an article, a paper or your own writing; Shabd picks out the words worth learning.
- **Questions that get harder as you improve:** meaning → word → fill-the-gap → type it → spell it from audio → write your own sentence.
- **Choose the precise word:** "vast, big or heavy?" drills with explanations.
- **Writing upgrade:** highlights plain and overused words (*very good, a lot of, things*), Indian English that confuses others (*discuss about, revert back, do the needful*), repeated words, word variety (MTLD) and vocabulary level, and suggests words you are already learning.
- **Speak:** hear every word; a one-minute speaking challenge on a topic with target words, giving pace (words per minute), filler words, target words used and word variety; pronunciation check.
- **Roots and word families:** learn *spect* and understand a dozen words.
- **Progress:** streak, words mastered, accuracy, "memory now", 7-day review forecast, 12-week activity map.
- **Optional AI helper:** checks your sentences, Hindi meanings, "X vs Y" explanations, speaking coach, writing rewrite. Off by default. Choose *Ollama* on your own computer (free, private), *Google Gemini* with your own free key (works on phones), or any OpenAI-compatible service. Keys stay in your browser and are never put in backups.
- **Your data stays yours:** everything is stored in your browser; save a backup file to move to another phone.

## Word data

* 18,600+ words with definitions, examples, synonyms, opposites, word families and pronunciation, from **Open English WordNet 2024** (CC BY 4.0).
* Word levels (everyday → rare) from **wordfreq** (CC BY-SA 4.0).
* 177 hand-picked words in five sets — Academic writing, Speaking & presentations, Workplace & email, Describing people & ideas, Exam level (CAT/GRE/IELTS) — each with an original example sentence; 30 precise-word drills, 50 roots, 24 Indian English usage notes, 30 speaking topics.
* Any other word: looked up online from the Free Dictionary API (Wiktionary, CC BY-SA) and saved for offline use.

`docs/data/bank.json` is therefore shared under **CC BY-SA 4.0**. The code is **MIT**.

## Put it online (GitHub Pages)

1. Create a repository `shabd` and upload everything in this folder.
2. Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/docs` → Save.
3. After a minute it is live at `https://<your-username>.github.io/shabd/`.

On a phone: open the link in Chrome → menu → *Add to Home screen* (Safari: Share → *Add to Home Screen*).

When you change any file, also change `VERSION` in `docs/sw.js` so phones pick up the new version.

## Speech and privacy

Hearing words uses the phone's own text-to-speech. Listening (speaking challenge, pronunciation) uses the browser's speech recognition, which in Chrome sends the audio to Google and in Safari to Apple to turn it into text. Shabd itself has no server and collects nothing.

## Develop

```bash
python3 -m http.server -d docs 8000          # open http://localhost:8000
node --test tests/                            # engine and scheduler tests
pip install wn wordfreq && python -c "import wn; wn.download('oewn:2024')"
python tools/build_data.py                    # rebuild docs/data from tools/content.py
```

Plain JavaScript modules, no build step: `docs/js/fsrs.js` (scheduler), `engine.js` (dictionary, questions, analysis), `store.js` (saving), `ai.js`, `speech.js`, `app.js` (screens).
