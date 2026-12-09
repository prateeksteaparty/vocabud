import { FLUENT } from "./fluentData";

// Card pictures: Microsoft's Fluent 3D illustrations (MIT licence), loaded from GitHub and
// cached on the phone. Picked from the AI's emoji when there is one, otherwise by matching
// the English meaning against each picture's name and keywords.

const BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/";
const clean = (e: string) => e.replace(/[️\u{1F3FB}-\u{1F3FF}]/gu, "");

const byGlyph = new Map<string, string>();
const byName = new Map<string, string>();
const byKeyword = new Map<string, string[]>();
for (const [glyph, path, name, kws] of FLUENT) {
  byGlyph.set(clean(glyph), path);
  byName.set(name, path);
  for (const k of kws.split(" ")) {
    if (!k) continue;
    const list = byKeyword.get(k) ?? [];
    list.push(path);
    byKeyword.set(k, list);
  }
}

const STOP = new Set(
  "the a an to of in on at for and or with be get make have do go up off out into by from as it its one someone something sth sb oneself very not no all more most some any this that over about".split(" ")
);

export const pictureUrl = (path: string) => BASE + path.split("/").map(encodeURIComponent).join("/");

export function pictureForEmoji(emoji: string): string | null {
  const p = emoji ? byGlyph.get(clean(emoji)) : undefined;
  return p ? pictureUrl(p) : null;
}

/** Best picture for a card: the AI's emoji, then an exact name, then our own pick, then keywords. */
export function pictureFor(meaning: string, aiEmoji: string, ownEmoji: string): string | null {
  return pictureForEmoji(aiEmoji) ?? pictureForMeaning(meaning, true) ?? pictureForEmoji(ownEmoji) ?? pictureForMeaning(meaning, false);
}

export function pictureForMeaning(meaning: string, exactOnly = false): string | null {
  const phrases = meaning
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[;,/]/)
    .map((s) => s.trim().replace(/^(the|a|an|to)\s+/, "").trim())
    .filter(Boolean);
  // 1. a picture named exactly like the meaning ("red apple", "dog")
  for (const ph of phrases) {
    const p = byName.get(ph);
    if (p) return pictureUrl(p);
  }
  if (exactOnly) return null;
  // 2. a single word matching a picture name or one of its keywords
  for (const ph of phrases) {
    const words = ph.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
    for (const w of words) {
      const p = byName.get(w) ?? byKeyword.get(w)?.[0] ?? (w.endsWith("s") ? byName.get(w.slice(0, -1)) ?? byKeyword.get(w.slice(0, -1))?.[0] : undefined);
      if (p) return pictureUrl(p);
    }
  }
  return null;
}
