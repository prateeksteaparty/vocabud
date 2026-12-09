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

async function callGemini(apiKey: string, model: string, system: string, contents: unknown, schema: object = SCHEMA) {
  const send = (thinking: boolean) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.3, // steadier, more accurate answers
          // Less thinking = much faster answers. Flash-Lite can skip it; Flash keeps a little.
          ...(thinking ? { thinkingConfig: { thinkingLevel: model.includes("lite") ? "minimal" : "low" } } : {}),
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      }),
    });
  const res = await send(true);
  // Some models reject a thinking setting with "400 Bad Request". Ask again without it rather than fail.
  if (res.status === 400) {
    const body = await res.clone().text().catch(() => "");
    if (!/api key/i.test(body)) return send(false);
  }
  return res;
}

async function isKeyProblem(res: Response) {
  if (res.status === 401 || res.status === 403) return true;
  if (res.status !== 400) return false;
  const body = await res.clone().text().catch(() => "");
  return /api key|API_KEY/i.test(body);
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
    if (await isKeyProblem(res)) {
      return msg("Your Gemini key doesn't seem to work. Please check it in Profile.");
    }
    if (res.status === 429) return msg("You've used today's free questions. They reset tomorrow, so try again then.");
    if (!res.ok) {
      // Last try with the lighter model before giving up.
      if (opts.model !== BACKUP_MODEL) res = await callGemini(opts.apiKey, BACKUP_MODEL, system, contents);
      if (!res.ok) return msg(`Something went wrong talking to the AI (error ${res.status}). Please try again.`);
    }

    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const raw = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    const segs = toSegments(raw);
    return segs.length ? segs : msg("Hmm, I didn't get an answer. Could you ask that another way?");
  } catch {
    return msg("I couldn't reach the AI. Are you connected to the internet?");
  }
}

// ---- Card extras: English translation of the example sentence, the exact word to blank out, and an emoji.

export type CardExtra = { en: string; gap: string; emoji: string };

const EXTRA_SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { i: { type: "INTEGER" }, en: { type: "STRING" }, gap: { type: "STRING" }, emoji: { type: "STRING" } },
        required: ["i", "en", "gap", "emoji"],
      },
    },
  },
  required: ["items"],
};

const EXTRA_PROMPT = `You prepare fill-in-the-gap flashcards for a learner.
For every item you get a vocabulary word, its English meaning and an example sentence in the language being learned.
Return for each item:
- "i": the item number you were given.
- "en": a natural, accurate English translation of the example sentence. Wrap the English words that translate the vocabulary word in double asterisks, like "I **can** help you."
- "gap": the exact text from the example sentence that is the vocabulary word as it appears there (conjugated, declined or with an ending), copied character for character. Leave out a separated prefix of a separable verb and leave out the article. Must be a substring of the sentence.
- "emoji": one single emoji that best pictures the word's meaning.`;

export async function fetchCardExtras(
  apiKey: string,
  model: string,
  items: { word: string; meaning: string; sentence: string }[]
): Promise<(CardExtra | null)[]> {
  const list = items.map((it, i) => `${i}. word: ${it.word} | meaning: ${it.meaning} | sentence: ${it.sentence}`).join("\n");
  const contents = [{ role: "user", parts: [{ text: list }] }];
  const out: (CardExtra | null)[] = items.map(() => null);
  for (const m of [BACKUP_MODEL, model]) {
    try {
      const res = await callGemini(apiKey, m, EXTRA_PROMPT, contents, EXTRA_SCHEMA);
      if (!res.ok) continue;
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      const parsed = JSON.parse(raw);
      for (const r of parsed?.items ?? []) {
        const it = items[r.i];
        if (!it || typeof r.en !== "string") continue;
        const gap = typeof r.gap === "string" && it.sentence.includes(r.gap.trim()) ? r.gap.trim() : "";
        out[r.i] = { en: r.en.trim(), gap, emoji: typeof r.emoji === "string" ? r.emoji.trim().slice(0, 8) : "" };
      }
      return out;
    } catch {
      // try the other model
    }
  }
  return out;
}

// ---- Fill in a new word for "My collections": article, meaning and an easy example sentence.
const ENTRY_SCHEMA = {
  type: "OBJECT",
  properties: { word: { type: "STRING" }, meaning: { type: "STRING" }, sentence: { type: "STRING" } },
  required: ["word", "meaning", "sentence"],
};

export async function suggestEntry(
  apiKey: string,
  model: string,
  language: LanguageCode,
  input: string
): Promise<{ word: string; meaning: string; sentence: string } | null> {
  const lang = language === "de" ? "German" : "British English";
  const system = `The user is adding a word to their ${lang} vocabulary list. They typed a ${lang} word or an English word.
Return:
- "word": the ${lang} word in dictionary form${language === "de" ? ", with der/die/das in front of nouns" : ""}.
- "meaning": a short, accurate English meaning (several meanings separated by ";").
- "sentence": one short, natural, everyday ${lang} example sentence that uses the word.`;
  for (const m of [BACKUP_MODEL, model]) {
    try {
      const res = await callGemini(apiKey, m, system, [{ role: "user", parts: [{ text: input }] }], ENTRY_SCHEMA);
      if (!res.ok) continue;
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      const r = JSON.parse(raw);
      if (r?.word && r?.meaning) return { word: String(r.word).trim(), meaning: String(r.meaning).trim(), sentence: String(r.sentence ?? "").trim() };
    } catch {
      // try the other model
    }
  }
  return null;
}
