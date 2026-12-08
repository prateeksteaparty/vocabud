import Anthropic from "@anthropic-ai/sdk";
import { Card } from "./types";

export type Turn = { role: "user" | "assistant"; content: string };

const SYSTEM = `You are a warm, patient British English tutor inside a flashcard app.
The learner is studying UK English vocabulary and asks you questions out loud.
Your reply is read aloud, so:
- answer in 2 to 4 short, natural spoken sentences
- no markdown, bullet points, emojis or headings
- use British spelling and everyday British examples
- if helpful, give one fresh example sentence and a quick tip to remember the word`;

export async function askTutor(opts: {
  apiKey: string;
  model: string;
  card: Card | null;
  history: Turn[];
  question: string;
}): Promise<string> {
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true });

  const context = opts.card
    ? `Current flashcard: word "${opts.card.word}", meaning "${opts.card.meaning}", example sentence "${opts.card.sentence}".`
    : "No flashcard is open right now.";

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...opts.history.map((t) => ({ role: t.role, content: t.content })),
    { role: "user", content: `${context}\n\nLearner asks: ${opts.question}` },
  ];

  const isHaiku = opts.model.startsWith("claude-haiku");

  try {
    const response = await client.beta.messages.create({
      model: opts.model,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low" },
      // If the main model declines, the API retries on a fallback model automatically.
      ...(isHaiku ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
      messages,
    });

    if (response.stop_reason === "refusal") {
      return "Sorry, I can't help with that one. Try asking about the word in a different way.";
    }
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ")
      .trim();
    return text || "Hmm, I didn't get an answer. Could you ask again?";
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return "Your API key doesn't seem to work. Please check it in Settings.";
    } else if (error instanceof Anthropic.RateLimitError) {
      return "I'm getting too many questions at once. Give me a moment and try again.";
    } else if (error instanceof Anthropic.APIError) {
      return `Something went wrong talking to the AI (error ${error.status}).`;
    }
    return "I couldn't reach the AI. Are you connected to the internet?";
  }
}
