import { LanguageCode } from "./languages";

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

export type Settings = {
  language: LanguageCode;
  apiKey: string;
  model: string;
  speakAnswers: boolean;
};

export type Level = "A1" | "A2" | "B1" | "B2" | "C1";

export type Profile = {
  signedIn: boolean;
  skippedLogin?: boolean; // only when Google sign-in failed and they chose to carry on
  googleId?: string;
  name: string;
  email?: string;
  photo?: string | null;
  onboarded: boolean;
  reasons: string[];
  level: Level;
  dailyGoal: number; // cards per day
};

// One entry per day, keyed "YYYY-MM-DD"
export type DayLog = { reviewed: number; correct: number; learned: number };
export type ActivityLog = Record<string, DayLog>;
