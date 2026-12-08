import { LanguageCode } from "../languages";

// [word, meaning, example sentence]
export type Entry = [string, string, string];

export type Collection = {
  id: string;
  title: string;
  subtitle: string;
  language: LanguageCode;
  words: Entry[];
};
