"""Build Shabd's word data from Open English WordNet 2024 (CC BY 4.0) and wordfreq levels.

    pip install wn wordfreq && python -c "import wn; wn.download('oewn:2024')"
    python tools/build_data.py

Writes docs/data/bank.json (dictionary) and docs/data/content.json (sets, drills, roots...).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import wn
import wordfreq

sys.path.insert(0, str(Path(__file__).parent))
import content as C  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "docs" / "data"
EN = wn.Wordnet("oewn:2024")
POS_NAME = {"n": "noun", "v": "verb", "a": "adjective", "s": "adjective", "r": "adverb"}
WORD_RX = re.compile(r"[a-z][a-z\-]{1,24}")
MIN_Z, MAX_Z = 3.0, 5.0

UK_US = [("yse", "yze"), ("ise", "ize"), ("isation", "ization"), ("our", "or"), ("ptical", "ptical")]


def zipf(w: str) -> float:
    return wordfreq.zipf_frequency(w, "en")


def level(z: float) -> int:
    """1 everyday ... 5 rare."""
    return 1 if z >= 4.5 else 2 if z >= 3.9 else 3 if z >= 3.3 else 4 if z >= 2.7 else 5


def clean_def(d: str) -> str:
    d = re.sub(r"\s+", " ", d or "").strip()
    return d[:1].upper() + d[1:] if d else d


def inflections(word: str) -> set[str]:
    w = word.lower()
    out = {w, w + "s", w + "es", w + "ed", w + "d", w + "ing", w + "ly", w + "er", w + "est"}
    if w.endswith("y"):
        out |= {w[:-1] + "ies", w[:-1] + "ied", w[:-1] + "ily", w[:-1] + "ier", w[:-1] + "iest"}
    if w.endswith("e"):
        out |= {w[:-1] + "ing", w[:-1] + "ion", w[:-1] + "y"}
    if re.search(r"[^aeiou][aeiou][bdgklmnprt]$", w):
        out |= {w + w[-1] + "ed", w + w[-1] + "ing"}
    if w.endswith("le"):
        out.add(w[:-1] + "y")
    return out


def has_word(sentence: str, word: str) -> bool:
    toks = set(re.findall(r"[a-z\-]+", sentence.lower()))
    return bool(toks & inflections(word))


def entry_for(lemma: str, words, prefer_pos: str | None = None) -> dict | None:
    senses = []
    for w in words:
        for s in w.senses():
            senses.append((w.pos, s))
    if not senses:
        return None
    # order: preferred POS first, then by how many senses each POS has (a proxy for how common it is)
    pos_count = {}
    for p, _ in senses:
        k = "a" if p == "s" else p
        pos_count[k] = pos_count.get(k, 0) + 1
    order = sorted(pos_count, key=lambda p: (p != prefer_pos, -pos_count[p]))
    defs, examples, syns, ants, fam, seen_pos = [], [], [], [], set(), []
    for p in order:
        ps = [s for q, s in senses if ("a" if q == "s" else q) == p]
        for i, s in enumerate(ps[:2]):
            ss = s.synset()
            d = clean_def(ss.definition())
            if d and len(defs) < 4:
                defs.append([POS_NAME[p], d])
            for ex in ss.examples():
                if has_word(ex, lemma) and len(examples) < 3 and len(ex) < 140:
                    examples.append(ex[:1].upper() + ex[1:])
            if i == 0:
                for l in ss.lemmas():
                    if l != lemma and WORD_RX.fullmatch(l) and l not in syns and zipf(l) >= 2.2:
                        syns.append(l)
                for a in s.get_related("antonym"):
                    al = a.word().lemma()
                    if al not in ants:
                        ants.append(al)
        for s in ps:
            for d in s.get_related("derivation"):
                dl = d.word().lemma()
                if dl != lemma and WORD_RX.fullmatch(dl) and zipf(dl) >= 2.0:
                    fam.add(dl)
        seen_pos.append(POS_NAME[p])
    ipa = ""
    for w in words:
        try:
            prs = w.lemma(data=True).pronunciations()
        except Exception:
            prs = []
        for pr in prs:
            if pr.variety in (None, "GB"):
                ipa = pr.value
                break
            ipa = ipa or pr.value
        if ipa:
            break
    z = zipf(lemma)
    e = {"w": lemma, "z": round(z, 2), "l": level(z), "d": defs}
    if examples:
        e["x"] = examples
    if syns:
        e["s"] = syns[:6]
    if ants:
        e["a"] = ants[:3]
    if fam:
        e["f"] = sorted(fam, key=lambda x: -zipf(x))[:6]
    if ipa:
        e["i"] = ipa
    return e


def main():
    by_lemma: dict[str, list] = {}
    forms: dict[str, str] = {}
    for w in EN.words():
        l = w.lemma()
        if WORD_RX.fullmatch(l):
            by_lemma.setdefault(l, []).append(w)
            for f in w.forms()[1:]:
                if WORD_RX.fullmatch(f) and f != l:
                    forms.setdefault(f, l)

    # curated words first
    curated, sets, missing = {}, [], []
    for key, (title, blurb, block) in C.SETS.items():
        words = []
        for line in block.strip().splitlines():
            word, pos, ex = [x.strip() for x in line.split("|")]
            lemma = word
            if lemma not in by_lemma:
                for uk, us in UK_US:
                    if lemma.endswith(uk) or uk in lemma:
                        alt = lemma.replace(uk, us)
                        if alt in by_lemma:
                            lemma = alt
                            break
            if lemma not in by_lemma:
                missing.append(word)
                continue
            e = curated.get(word) or entry_for(lemma, by_lemma[lemma], pos)
            if e is None:
                missing.append(word)
                continue
            e = dict(e)
            if lemma != word:
                e["w"], e["us"] = word, lemma
            if not has_word(ex, word):
                raise SystemExit(f"Example for {word!r} does not contain the word: {ex}")
            e["x"] = [ex] + [x for x in e.get("x", []) if x != ex][:2]
            e["c"] = 1
            curated[word] = e
            words.append(word)
        sets.append({"id": key, "title": title, "blurb": blurb, "words": words})
    if missing:
        raise SystemExit(f"Not found in WordNet: {missing}")

    bank = dict(curated)
    for l, ws in by_lemma.items():
        if l in bank:
            continue
        z = zipf(l)
        if MIN_Z <= z <= MAX_Z:
            e = entry_for(l, ws)
            if e and e["d"]:
                bank[l] = e
    # words used in roots/upgrades should be looked up offline too
    extra = {w for _, _, ws in C.ROOTS for w in ws} | {w for _, ups, _ in C.UPGRADES for w in ups}
    extra |= {o for _, opts, _, _ in C.NUANCE for o in opts}
    for w in extra:
        if w not in bank and w in by_lemma:
            e = entry_for(w, by_lemma[w])
            if e and e["d"]:
                bank[w] = e

    # irregular and variant forms that point to a lemma in the bank
    form_map = {f: l for f, l in forms.items() if l in bank and f not in bank}

    # NUANCE answers must be among options; usage etc. are plain text
    for s, opts, ans, why in C.NUANCE:
        assert ans in opts and "___" in s, s

    OUT.mkdir(parents=True, exist_ok=True)
    words_sorted = sorted(bank.values(), key=lambda e: e["w"])
    # very common words: only their spelling, so text analysis knows they are everyday words
    common = sorted(l for l in by_lemma if l not in bank and zipf(l) > MAX_Z)
    common += [w for w in wordfreq.top_n_list("en", 3000) if w.isalpha() and w not in bank and w not in common]
    (OUT / "bank.json").write_text(json.dumps({"v": 1, "words": words_sorted, "forms": form_map,
                                               "common": sorted(set(common))},
                                              ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    contentj = {
        "sets": sets,
        "upgrades": [{"weak": a, "better": b, "note": c} for a, b, c in C.UPGRADES],
        "nuance": [{"s": s, "o": o, "a": a, "why": w} for s, o, a, w in C.NUANCE],
        "roots": [{"root": r, "meaning": m, "words": [w for w in ws if w in bank]} for r, m, ws in C.ROOTS],
        "usage": [{"say_not": a, "say": b, "why": c} for a, b, c in C.USAGE],
        "topics": C.TOPICS,
    }
    (OUT / "content.json").write_text(json.dumps(contentj, ensure_ascii=False, indent=1), encoding="utf-8")
    size = (OUT / "bank.json").stat().st_size
    print(f"bank: {len(bank)} words, {len(form_map)} forms, {size/1e6:.1f} MB; curated {len(curated)}; "
          f"sets {[ (s['id'], len(s['words'])) for s in sets]}")


if __name__ == "__main__":
    main()
