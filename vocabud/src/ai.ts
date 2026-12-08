import { Card } from "./types";

// Google Gemini, free tier. Key from https://aistudio.google.com/apikey
export type Turn = { role: "user" | "assistant"; content: string };

export const MODELS = [
  { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", note: "smartest free model" },
  { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", note: "faster, more free questions per day" },
];
export const DEFAULT_MODEL = MODELS[0].id;
const BACKUP_MODEL = MODELS[1].id;

const SYSTEM = `You are a warm, patient British English tutor inside a flashcard app.
The learner is studying UK English vocabulary and asks you questions out loud.
Your reply is read aloud, so:
- answer in 2 to 4 short, natural spoken sentences
- no markdown, asterisks, bullet points, emojis or headings
- use British spelling and everyday British examples
- if helpful, give one fresh example sentence and a quick tip to remember the word`;

async function callGemini(apiKey: string, model: string, contents: unknown) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: { maxOutputTokens: 2048 },
    }),
  });
}

export async function askTutor(opts: {
  apiKey: string;
  model: string;
  card: Card | null;
  history: Turn[];
  question: string;
}): Promise<string> {
  const context = opts.card
    ? `Current flashcard: word "${opts.card.word}", meaning "${opts.card.meaning}", example sentence "${opts.card.sentence}".`
    : "No flashcard is open right now.";

  const contents = [
    ...opts.history.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
    { role: "user", parts: [{ text: `${context}\n\nLearner asks: ${opts.question}` }] },
  ];

  try {
    let res = await callGemini(opts.apiKey, opts.model, contents);
    // Free daily limit used up (or model unavailable)? Quietly try the lighter model.
    if ((res.status === 429 || res.status === 404) && opts.model !== BACKUP_MODEL) {
      res = await callGemini(opts.apiKey, BACKUP_MODEL, contents);
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return "Your Gemini key doesn't seem to work. Please check it in Settings.";
    }
    if (res.status === 429) {
      return "You've used today's free questions. They reset tomorrow, so try again then.";
    }
    if (!res.ok) {
      return `Something went wrong talking to the AI (error ${res.status}).`;
    }

    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => p.text && !p.thought)
      .map((p) => p.text)
      .join(" ")
      .replace(/[*_#`]/g, "")
      .trim();
    return text || "Hmm, I didn't get an answer. Could you ask that another way?";
  } catch {
    return "I couldn't reach the AI. Are you connected to the internet?";
  }
}
