import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { CardExtra, fetchCardExtras } from "./ai";
import { pictureFor } from "./pictures";
import { Card } from "./types";

// Fill-in-the-gap support for cards: which word to blank out, an English translation of the
// sentence and a picture (emoji). Works offline with a best guess; with a Gemini key the
// exact answers are fetched in small batches and kept on the phone forever.

const KEY = "vocabud.extras.v1";
const store: Record<string, CardExtra> = {};
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();

const keyOf = (c: Pick<Card, "word" | "sentence">) => `${c.word.trim().toLowerCase()}|${c.sentence.trim()}`;

function load() {
  if (!loaded) {
    loaded = AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) Object.assign(store, JSON.parse(raw));
      })
      .catch(() => {});
  }
  return loaded;
}
load();

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(store)).catch(() => {}), 500);
}

const ARTICLES = ["der", "die", "das", "ein", "eine", "sich", "the", "a", "an", "to"];

/** Best offline guess at the word as written in the sentence. */
export function guessGap(word: string, sentence: string): string {
  const words = word.trim().split(/\s+/).filter((w) => !ARTICLES.includes(w.toLowerCase()));
  const main = (words.sort((a, b) => b.length - a.length)[0] ?? "").replace(/[()]/g, "");
  if (!main || !sentence) return "";
  const tokens = sentence.match(/[A-Za-zÀ-ÖØ-öø-ÿß-]+/g) ?? [];
  const target = main.toLowerCase();
  // Verbs lose their ending when conjugated: lernen -> lern-, sammeln -> samml-.
  const stem = target.length > 4 ? target.replace(/(eln|ern|en|n)$/, "") : target;
  let best = "";
  let bestScore = 0;
  for (const t of tokens) {
    const low = t.toLowerCase();
    let p = 0;
    while (p < low.length && p < target.length && low[p] === target[p]) p++;
    const covers = low.startsWith(stem) ? stem.length + 1 : p;
    const score = covers / Math.max(target.length, 1);
    if (score > bestScore && covers >= Math.min(3, target.length)) {
      bestScore = score;
      best = t;
    }
  }
  return bestScore >= 0.5 ? best : "";
}

// A small picture dictionary for the most common meanings, used until the AI picks one.
const PICS: [RegExp, string][] = [
  [/\b(house|home|flat|apartment)\b/, "🏠"], [/\b(car)\b/, "🚗"], [/\b(train|platform|station)\b/, "🚆"],
  [/\b(bus)\b/, "🚌"], [/\b(bike|bicycle|cycle)\b/, "🚲"], [/\b(plane|flight|airport)\b/, "✈️"],
  [/\b(ship|ferry|boat|sail)\b/, "⛴️"], [/\b(money|cash|price|cost|pay|salary|wage)\b/, "💶"],
  [/\b(bank|account)\b/, "🏦"], [/\b(book|read|library)\b/, "📚"], [/\b(school|pupil|lesson|class)\b/, "🏫"],
  [/\b(teacher|teach|explain)\b/, "🧑‍🏫"], [/\b(doctor|hospital|ill|sick|medicine|pill|tablet)\b/, "🩺"],
  [/\b(eat|food|meal|dish)\b/, "🍽️"], [/\b(drink|water|thirsty)\b/, "🥤"], [/\b(coffee)\b/, "☕"], [/\b(tea)\b/, "🍵"],
  [/\b(bread|roll|bakery)\b/, "🥖"], [/\b(cake|bake)\b/, "🍰"], [/\b(apple|fruit)\b/, "🍎"], [/\b(cheese)\b/, "🧀"],
  [/\b(egg)\b/, "🥚"], [/\b(milk)\b/, "🥛"], [/\b(meat|sausage|ham)\b/, "🥩"], [/\b(fish)\b/, "🐟"],
  [/\b(dog)\b/, "🐕"], [/\b(cat)\b/, "🐈"], [/\b(bird)\b/, "🐦"], [/\b(horse)\b/, "🐎"], [/\b(animal)\b/, "🐾"],
  [/\b(sun|sunny)\b/, "☀️"], [/\b(rain)\b/, "🌧️"], [/\b(snow)\b/, "❄️"], [/\b(wind|storm)\b/, "🌬️"],
  [/\b(weather|cloud)\b/, "⛅"], [/\b(tree|forest|wood)\b/, "🌳"], [/\b(flower|plant)\b/, "🌷"],
  [/\b(sea|beach|coast|wave)\b/, "🏖️"], [/\b(mountain|hill)\b/, "⛰️"], [/\b(river|lake)\b/, "🏞️"],
  [/\b(time|clock|hour|watch|late|early)\b/, "⏰"], [/\b(day|week|month|year|calendar|date|appointment)\b/, "📅"],
  [/\b(night|sleep|tired|bed)\b/, "🌙"], [/\b(morning)\b/, "🌅"], [/\b(work|job|office|employ)/, "💼"],
  [/\b(computer|screen|keyboard|file|download|online|internet)\b/, "💻"], [/\b(phone|call|ring)\b/, "📱"],
  [/\b(letter|post|parcel|send|mail|stamp)\b/, "✉️"], [/\b(write|pen|sign)/, "✍️"], [/\b(speak|say|talk|tell|chat|conversation)\b/, "💬"],
  [/\b(listen|hear|music|song|concert)\b/, "🎵"], [/\b(see|look|watch|view|eye)\b/, "👀"], [/\b(love|heart|fall in love)\b/, "❤️"],
  [/\b(happy|glad|cheerful|joy|fun)\b/, "😊"], [/\b(sad|cry)\b/, "😢"], [/\b(angry|annoyed|furious|rage)\b/, "😠"],
  [/\b(afraid|fear|anxious|scared)\b/, "😨"], [/\b(surprise)/, "😮"], [/\b(laugh|funny|joke)\b/, "😄"],
  [/\b(woman|wife|lady|girl)\b/, "👩"], [/\b(man|husband|gentleman|boy)\b/, "👨"], [/\b(person|people|someone)\b/, "🧑"],
  [/\b(family|parents)\b/, "👪"], [/\b(child|kid|baby)\b/, "🧒"], [/\b(mother|mum)\b/, "👩"], [/\b(father|dad)\b/, "👨"],
  [/\b(friend)/, "🤝"], [/\b(wedding|marri)/, "💍"], [/\b(party|celebrat|birthday)/, "🎉"], [/\b(present|gift)\b/, "🎁"],
  [/\b(clothes|shirt|dress|jacket|coat|trousers)\b/, "👕"], [/\b(shoe|boot)\b/, "👟"], [/\b(hat|cap)\b/, "🧢"],
  [/\b(shop|buy|sell|supermarket|market|customer)\b/, "🛒"], [/\b(city|town|centre|district)\b/, "🏙️"],
  [/\b(village|country)\b/, "🏡"], [/\b(street|road|way|path|direction)\b/, "🛣️"], [/\b(key|lock)\b/, "🔑"],
  [/\b(door)\b/, "🚪"], [/\b(window)\b/, "🪟"], [/\b(kitchen|cook)\b/, "🍳"], [/\b(sport|football|game|team|win)\b/, "⚽"],
  [/\b(swim|pool)\b/, "🏊"], [/\b(run|jog)\b/, "🏃"], [/\b(walk|hike)\b/, "🚶"], [/\b(travel|journey|trip|holiday|tourist)\b/, "🧳"],
  [/\b(hotel|room|stay)\b/, "🏨"], [/\b(police|thief|steal|crime)\b/, "🚓"], [/\b(fire)\b/, "🔥"],
  [/\b(help|support)\b/, "🙌"], [/\b(think|idea|opinion|believe|consider)\b/, "💭"], [/\b(learn|study|exam|test|practise)\b/, "📝"],
  [/\b(question|ask)\b/, "❓"], [/\b(answer|reply)\b/, "💡"], [/\b(news|newspaper|article|report)\b/, "📰"],
  [/\b(photo|camera|picture)\b/, "📷"], [/\b(film|cinema|series|tv|television)\b/, "🎬"], [/\b(art|paint|draw)\b/, "🎨"],
  [/\b(health|healthy|fit)\b/, "💪"], [/\b(pain|hurt|injur)/, "🤕"], [/\b(cold|freeze)\b/, "🥶"], [/\b(hot|warm|heat)\b/, "🥵"],
  [/\b(big|large|tall)\b/, "🐘"], [/\b(small|little)\b/, "🐭"], [/\b(fast|quick)\b/, "⚡"], [/\b(slow)\b/, "🐢"],
  [/\b(new)\b/, "✨"], [/\b(old)\b/, "🕰️"], [/\b(law|court|rule|right)\b/, "⚖️"], [/\b(politic|government|vote|election|parliament)/, "🏛️"],
  [/\b(environment|nature|climate)\b/, "🌍"], [/\b(science|research)/, "🔬"], [/\b(company|business|econom)/, "🏢"],
  [/\b(number|count)\b/, "🔢"], [/\b(colour|red|blue|green|yellow)\b/, "🎨"], [/\b(give|offer)\b/, "🤲"],
  [/\b(open)\b/, "🔓"], [/\b(close|shut)\b/, "🔒"], [/\b(go|come|arrive|leave)\b/, "🚶"], [/\b(wait)\b/, "⏳"],
  [/\b(begin|start)\b/, "🏁"], [/\b(end|finish|stop)\b/, "🛑"], [/\b(can|able|manage)\b/, "💪"], [/\b(want|wish|hope)\b/, "🌠"],
];

export function guessEmoji(meaning: string): string {
  const m = meaning.toLowerCase();
  for (const [re, e] of PICS) if (re.test(m)) return e;
  return "";
}

export type CardView = { gap: string; en: string; picture: string | null };

export function viewOf(card: Card): CardView {
  const x = store[keyOf(card)];
  return {
    gap: x?.gap || guessGap(card.word, card.sentence),
    en: x?.en ?? "",
    picture: pictureFor(card.meaning, x?.emoji ?? "", guessEmoji(card.meaning)),
  };
}

const pending = new Set<string>();

/** Fetches extras for the next cards in one small request (needs a Gemini key). */
export async function prefetchExtras(cards: Card[], apiKey: string, model: string) {
  await load();
  if (!apiKey) return;
  const todo = cards.filter((c) => c.sentence && !store[keyOf(c)] && !pending.has(keyOf(c))).slice(0, 12);
  if (!todo.length) return;
  todo.forEach((c) => pending.add(keyOf(c)));
  const res = await fetchCardExtras(apiKey, model, todo);
  todo.forEach((c, i) => {
    pending.delete(keyOf(c));
    const r = res[i];
    if (r) store[keyOf(c)] = r;
  });
  save();
  listeners.forEach((f) => f());
}

/** Re-renders when new extras arrive. */
export function useCardView(card: Card | null): CardView | null {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    listeners.add(f);
    load().then(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return card ? viewOf(card) : null;
}
