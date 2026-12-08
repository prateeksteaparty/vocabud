import { Card } from "./types";

// Simple Leitner boxes: each "knew it" pushes the card further into the future.
const DAYS = [0, 1, 3, 7, 14, 30, 60];
const DAY = 24 * 60 * 60 * 1000;

export function markRight(card: Card): Card {
  const box = Math.min(card.box + 1, DAYS.length - 1);
  return { ...card, box, due: Date.now() + DAYS[box] * DAY, right: card.right + 1 };
}

export function markWrong(card: Card): Card {
  return { ...card, box: 0, due: Date.now(), wrong: card.wrong + 1 };
}

export function dueCards(cards: Card[]): Card[] {
  const now = Date.now();
  return cards.filter((c) => c.due <= now).sort((a, b) => a.box - b.box || a.due - b.due);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
