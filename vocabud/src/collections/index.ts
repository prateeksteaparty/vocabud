import Papa from "papaparse";
import { SAMPLE_EN } from "../sample";
import { A1 } from "./a1";
import { A2 } from "./a2";
import * as T from "./themes";
import { Collection, Entry } from "./types";

const ukSlang: Entry[] = Papa.parse<string[]>(SAMPLE_EN.trim(), { skipEmptyLines: true })
  .data.slice(1)
  .map((r) => [r[0], r[1], r[2]] as Entry);

export const COLLECTIONS: Collection[] = [
  { id: "de-a1", title: "Goethe A1 level", subtitle: "Core beginner words for the A1 exam (my own list, not the official one)", language: "de", words: A1 },
  { id: "de-a2", title: "Goethe A2 level", subtitle: "Next-step words for the A2 exam (my own list, not the official one)", language: "de", words: A2 },
  { id: "de-phrases", title: "Everyday phrases", subtitle: "Greetings and things people say all the time", language: "de", words: T.PHRASES },
  { id: "de-verbs", title: "Common verbs", subtitle: "Including separable and modal verbs", language: "de", words: T.VERBS },
  { id: "de-adjectives", title: "Adjectives", subtitle: "Describing people and things", language: "de", words: T.ADJECTIVES },
  { id: "de-colours", title: "Colours", subtitle: "Die Farben", language: "de", words: T.COLOURS },
  { id: "de-numbers", title: "Numbers", subtitle: "Counting, ordinals and fractions", language: "de", words: T.NUMBERS },
  { id: "de-time", title: "Days, months & seasons", subtitle: "Talking about time", language: "de", words: T.TIME },
  { id: "de-family", title: "Family", subtitle: "Die Familie", language: "de", words: T.FAMILY },
  { id: "de-food", title: "Food & drink", subtitle: "Meals, shopping and restaurants", language: "de", words: T.FOOD },
  { id: "de-home", title: "Home", subtitle: "Rooms, furniture and chores", language: "de", words: T.HOME },
  { id: "de-clothes", title: "Clothes", subtitle: "Die Kleidung", language: "de", words: T.CLOTHES },
  { id: "de-body", title: "Body & health", subtitle: "At the doctor's", language: "de", words: T.BODY },
  { id: "de-weather", title: "Weather & nature", subtitle: "Das Wetter und die Natur", language: "de", words: T.WEATHER },
  { id: "de-travel", title: "Travel & directions", subtitle: "Trains, buses, hotels, finding your way", language: "de", words: T.TRAVEL },
  { id: "de-jobs", title: "Jobs & work", subtitle: "Berufe und Arbeit", language: "de", words: T.JOBS },
  { id: "de-animals", title: "Animals", subtitle: "Die Tiere", language: "de", words: T.ANIMALS },
  { id: "de-feelings", title: "Feelings", subtitle: "Gefühle", language: "de", words: T.FEELINGS },
  { id: "en-slang", title: "British slang starter", subtitle: "Everyday UK words", language: "en-GB", words: ukSlang },
];
