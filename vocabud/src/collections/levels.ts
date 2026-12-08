import { Level } from "../types";
import { A1 } from "./a1";
import { A2 } from "./a2";
import { B1 } from "./b1";
import { B2 } from "./b2";
import { C1 } from "./c1";
import a1x from "./data/a1x";
import a1y from "./data/a1y";
import a2x from "./data/a2x";
import a2y from "./data/a2y";
import a2z from "./data/a2z";
import b1x from "./data/b1x";
import b1y from "./data/b1y";
import b1z from "./data/b1z";
import b2x from "./data/b2x";
import b2y from "./data/b2y";
import c1x from "./data/c1x";
import c1y from "./data/c1y";
import { Entry } from "./types";

// Parse "word|meaning|sentence" lines.
const parse = (text: string): Entry[] =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split("|"))
    .filter((p) => p.length === 3)
    .map((p) => [p[0].trim(), p[1].trim(), p[2].trim()] as Entry);

const RAW: [Level, Entry[]][] = [
  ["A1", [...A1, ...parse(a1x), ...parse(a1y)]],
  ["A2", [...A2, ...parse(a2x), ...parse(a2y), ...parse(a2z)]],
  ["B1", [...B1, ...parse(b1x), ...parse(b1y), ...parse(b1z)]],
  ["B2", [...B2, ...parse(b2x), ...parse(b2y)]],
  ["C1", [...C1, ...parse(c1x), ...parse(c1y)]],
];

// A word belongs to the lowest level it appears in, and appears once per level.
const seen = new Set<string>();
export const LEVEL_WORDS = {} as Record<Level, Entry[]>;
for (const [lvl, rows] of RAW) {
  const out: Entry[] = [];
  for (const r of rows) {
    const k = r[0].toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  LEVEL_WORDS[lvl] = out;
}
