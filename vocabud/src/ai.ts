import { Card } from "./types";
import { LANGUAGES, LanguageCode, SpokenLang } from "./languages";

// Google Gemini, free tier. Key from https://aistudio.google.com/apikey
export type Segment = { lang: SpokenLang; text: string };
export type Turn = { role: "user" | "assistant"; content: string; segments?: Segment[] };

export const MODELS = [
  { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", note: "smartest free model" },
  { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", note: "faster, more free questions per day" },
];
export const DEFAULT_MODEL = MODELS[0].id;
const BACKUP_MODEL = MODELS[1].id;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    segments: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { lang: { type: "STRING", enum: ["en", "de"] }, text: { type: "STRING" } },
        required: ["lang", "text"],
      },
    },
  },
  required: ["segments"],
};

async function callGemini(apiKey: string, model: string, system: string, contents: unknown) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.3, // steadier, more accurate answers
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
      },
    }),
  });
}

const msg = (text: string): Segment[] => [{ lang: "en", text }];

function toSegments(raw: string): Segment[] {
  try {
    const data = JSON.parse(raw);
    const segs: Segment[] = (data?.segments ?? [])
      .filter((s: Segment) => s && typeof s.text === "string" && s.text.trim())
      .map((s: Segment) => ({ lang: s.lang === "de" ? "de" : "en", text: s.text.replace(/[*_#`]/g, "").trim() }));
    if (segs.length) return segs;
  } catch {
    // not JSON: fall through and treat it as plain English
  }
  const plain = raw.replace(/[*_#`{}"]/g, "").trim();
  return plain ? msg(plain) : [];
}

export const segmentsToText = (segs: Segment[]) => segs.map((s) => s.text).join(" ");

export async function askTutor(opts: {
  apiKey: string;
  model: string;
  language: LanguageCode;
  level?: string;
  card: Card | null;
  history: Turn[];
  question: string;
}): Promise<Segment[]> {
  const lang = LANGUAGES[opts.language];
  const context = opts.card
    ? `Current flashcard (${lang.name}): word "${opts.card.word}", English meaning "${opts.card.meaning}", example sentence "${opts.card.sentence}".`
    : "No flashcard is open right now.";

  const contents = [
    ...opts.history.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
    { role: "user", parts: [{ text: `${context}\n\nLearner asks: ${opts.question}` }] },
  ];

  const system =
    lang.tutor + (opts.level ? `\nThe learner's level is ${opts.level} (CEFR). Pitch explanations and examples to that level.` : "");

  try {
    let res = await callGemini(opts.apiKey, opts.model, system, contents);
    // Free daily limit used up (or model unavailable)? Quietly try the lighter model.
    if ((res.status === 429 || res.status === 404) && opts.model !== BACKUP_MODEL) {
      res = await callGemini(opts.apiKey, BACKUP_MODEL, system, contents);
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return msg("Your Gemini key doesn't seem to work. Please check it in Profile.");
    }
    if (res.status === 429) return msg("You've used today's free questions. They reset tomorrow, so try again then.");
    if (!res.ok) return msg(`Something went wrong talking to the AI (error ${res.status}).`);

    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const raw = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    const segs = toSegments(raw);
    return segs.length ? segs : msg("Hmm, I didn't get an answer. Could you ask that another way?");
  } catch {
    return msg("I couldn't reach the AI. Are you connected to the internet?");
  }
}
