import Papa from "papaparse";
import { SAMPLE_EN } from "../sample";
import { Level } from "../types";
import { LEVEL_WORDS as L } from "./levels";
import * as T from "./themes";
import { Collection, Entry } from "./types";

const ukSlang: Entry[] = Papa.parse<string[]>(SAMPLE_EN.trim(), { skipEmptyLines: true })
  .data.slice(1)
  .map((r) => [r[0], r[1], r[2]] as Entry);

const level = (id: string, title: string, subtitle: string, emoji: string, words: Entry[]): Collection => ({
  id, title, subtitle, emoji, words, language: "de", group: "level",
});
const theme = (id: string, title: string, subtitle: string, emoji: string, words: Entry[]): Collection => ({
  id, title, subtitle, emoji, words, language: "de", group: "theme",
});

export const COLLECTIONS: Collection[] = [
  level("de-a1", "A1 · Beginner", "Goethe A1 level words (unofficial list)", "🌱", L.A1),
  level("de-a2", "A2 · Elementary", "Goethe A2 level words (unofficial list)", "🌿", L.A2),
  level("de-b1", "B1 · Intermediate", "Goethe B1 level words (unofficial list)", "🌳", L.B1),
  level("de-b2", "B2 · Upper intermediate", "Goethe B2 level words (unofficial list)", "🏔️", L.B2),
  level("de-c1", "C1 · Advanced", "Goethe C1 level words and idioms (unofficial list)", "🎓", L.C1),
  theme("de-phrases", "Everyday phrases", "Greetings and things people say all the time", "💬", T.PHRASES),
  theme("de-verbs", "Common verbs", "Including separable and modal verbs", "🏃", T.VERBS),
  theme("de-adjectives", "Adjectives", "Describing people and things", "✨", T.ADJECTIVES),
  theme("de-colours", "Colours", "Die Farben", "🎨", T.COLOURS),
  theme("de-numbers", "Numbers", "Counting, ordinals and fractions", "🔢", T.NUMBERS),
  theme("de-time", "Days, months & seasons", "Talking about time", "📅", T.TIME),
  theme("de-family", "Family", "Die Familie", "👨‍👩‍👧", T.FAMILY),
  theme("de-food", "Food & drink", "Meals, shopping and restaurants", "🥨", T.FOOD),
  theme("de-home", "Home", "Rooms, furniture and chores", "🏠", T.HOME),
  theme("de-clothes", "Clothes", "Die Kleidung", "🧥", T.CLOTHES),
  theme("de-body", "Body & health", "At the doctor's", "🩺", T.BODY),
  theme("de-weather", "Weather & nature", "Das Wetter und die Natur", "🌦️", T.WEATHER),
  theme("de-travel", "Travel & directions", "Trains, buses, hotels, finding your way", "🚆", T.TRAVEL),
  theme("de-jobs", "Jobs & work", "Berufe und Arbeit", "💼", T.JOBS),
  theme("de-animals", "Animals", "Die Tiere", "🦔", T.ANIMALS),
  theme("de-feelings", "Feelings", "Gefühle", "💛", T.FEELINGS),
  { id: "en-slang", title: "British slang starter", subtitle: "Everyday UK words", emoji: "☕", language: "en-GB", group: "theme", words: ukSlang },
];

export const LEVEL_DECK: Record<Level, string> = {
  A1: "de-a1", A2: "de-a2", B1: "de-b1", B2: "de-b2", C1: "de-c1",
};

// Collections the user made themselves (kept in storage by App, registered here so every screen can find them).
let USER: Collection[] = [];
export const setUserCollections = (list: Collection[]) => {
  USER = list;
};

export const findCollection = (id: string) => USER.find((c) => c.id === id) ?? COLLECTIONS.find((c) => c.id === id);

export const allCollections = () => [...USER, ...COLLECTIONS];
