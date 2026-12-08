export type Card = {
  id: string;
  word: string;
  meaning: string;
  sentence: string;
  box: number; // 0 = new or missed, higher = known better
  due: number; // timestamp (ms) when the card should come back
  right: number;
  wrong: number;
  deck?: string; // which collection it came from, if any
};

import { LanguageCode } from "./languages";

export type Settings = {
  language: LanguageCode;
  apiKey: string;
  model: string;
  speakAnswers: boolean;
};
