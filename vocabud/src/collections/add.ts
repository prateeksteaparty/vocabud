import { makeId } from "../csv";
import { Card } from "../types";
import { Collection } from "./types";

export const norm = (w: string) => w.trim().toLowerCase();

/** New cards for every word in the collection that isn't in the deck yet. */
export function cardsFrom(col: Collection, existing: Card[]): Card[] {
  const have = new Set(existing.map((c) => norm(c.word)));
  const now = Date.now();
  return col.words
    .filter(([w]) => !have.has(norm(w)))
    .map(([word, meaning, sentence]) => ({
      id: makeId(word), word, meaning, sentence, box: 0, due: now, right: 0, wrong: 0, deck: col.id,
    }));
}

/** Cards that belong to a collection: tagged with it, or the same word added another way. */
export function cardsIn(col: Collection, cards: Card[]): Card[] {
  const words = new Set(col.words.map(([w]) => norm(w)));
  return cards.filter((c) => c.deck === col.id || words.has(norm(c.word)));
}
