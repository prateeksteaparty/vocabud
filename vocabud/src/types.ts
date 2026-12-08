export type Card = {
  id: string;
  word: string;
  meaning: string;
  sentence: string;
  box: number; // 0 = new or missed, higher = known better
  due: number; // timestamp (ms) when the card should come back
  right: number;
  wrong: number;
};

export type Settings = {
  apiKey: string;
  model: string;
  speakAnswers: boolean;
};
