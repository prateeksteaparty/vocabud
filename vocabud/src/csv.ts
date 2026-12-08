import Papa from "papaparse";
import { Card } from "./types";

const WORD = ["word", "term", "vocab", "vocabulary", "english", "front"];
const MEANING = ["meaning", "definition", "translation", "back", "answer"];
const SENTENCE = ["sentence", "example", "example sentence", "usage", "context"];

function pick(row: Record<string, string>, names: string[]): string {
  for (const key of Object.keys(row)) {
    if (names.includes(key.trim().toLowerCase())) return (row[key] ?? "").trim();
  }
  return "";
}

export function makeId(word: string): string {
  return word.toLowerCase().trim() + "-" + Math.random().toString(36).slice(2, 8);
}

/**
 * Accepts a CSV with a header row (word, meaning, sentence in any order)
 * or without one (columns are then read as word, meaning, sentence).
 */
export function parseCsv(text: string): Card[] {
  const firstLine = text.split(/\r?\n/)[0]?.toLowerCase() ?? "";
  const hasHeader = [...WORD, ...MEANING].some((h) => firstLine.includes(h));
  const now = Date.now();
  const rows: { word: string; meaning: string; sentence: string }[] = [];

  if (hasHeader) {
    const res = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
    for (const r of res.data) {
      rows.push({ word: pick(r, WORD), meaning: pick(r, MEANING), sentence: pick(r, SENTENCE) });
    }
  } else {
    const res = Papa.parse<string[]>(text, { skipEmptyLines: true });
    for (const r of res.data) {
      rows.push({ word: (r[0] ?? "").trim(), meaning: (r[1] ?? "").trim(), sentence: (r[2] ?? "").trim() });
    }
  }

  return rows
    .filter((r) => r.word && r.meaning)
    .map((r) => ({ id: makeId(r.word), ...r, box: 0, due: now, right: 0, wrong: 0 }));
}
