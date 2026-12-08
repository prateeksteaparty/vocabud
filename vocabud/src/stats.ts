import { ActivityLog, Card, DayLog } from "./types";

export const LEARNED_BOX = 3; // a card in box 3+ has been known 3 times in a row

export function dayKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export function recordReview(log: ActivityLog, knewIt: boolean, becameLearned: boolean): ActivityLog {
  const k = dayKey();
  const cur: DayLog = log[k] ?? { reviewed: 0, correct: 0, learned: 0 };
  return {
    ...log,
    [k]: {
      reviewed: cur.reviewed + 1,
      correct: cur.correct + (knewIt ? 1 : 0),
      learned: cur.learned + (becameLearned ? 1 : 0),
    },
  };
}

const active = (log: ActivityLog, d: Date) => (log[dayKey(d)]?.reviewed ?? 0) > 0;

/** Days in a row with at least one review. Today not done yet doesn't break the streak. */
export function currentStreak(log: ActivityLog): number {
  let n = 0;
  let i = active(log, daysAgo(0)) ? 0 : 1;
  while (active(log, daysAgo(i))) {
    n++;
    i++;
  }
  return n;
}

export function bestStreak(log: ActivityLog): number {
  const days = Object.keys(log).filter((k) => log[k].reviewed > 0).sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const k of days) {
    const t = new Date(k + "T12:00:00").getTime();
    run = prev !== null && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

export function lastDays(log: ActivityLog, n: number): { label: string; key: string; reviewed: number }[] {
  const names = ["S", "M", "T", "W", "T", "F", "S"];
  return Array.from({ length: n }, (_, i) => {
    const d = daysAgo(n - 1 - i);
    const key = dayKey(d);
    return { key, label: names[d.getDay()], reviewed: log[key]?.reviewed ?? 0 };
  });
}

export function totals(log: ActivityLog) {
  let reviewed = 0;
  let correct = 0;
  for (const d of Object.values(log)) {
    reviewed += d.reviewed;
    correct += d.correct;
  }
  return { reviewed, correct, accuracy: reviewed ? Math.round((correct / reviewed) * 100) : 0 };
}

export function cardStatus(c: Card): "new" | "learning" | "learned" {
  if (c.box >= LEARNED_BOX) return "learned";
  if (c.right + c.wrong === 0) return "new";
  return "learning";
}
