import * as Speech from "expo-speech";
import { Segment } from "./ai";
import { SpokenLang } from "./languages";

// Picks the nicest installed voice per language: network ("online") Google voices sound
// far more natural than the offline ones, and "Enhanced" beats "Default".
const LOCALES: Record<SpokenLang, string[]> = { de: ["de-DE", "de-AT", "de-CH", "de"], en: ["en-GB", "en-US", "en"] };
const cache: Partial<Record<SpokenLang, string | null>> = {};
let loaded: Promise<void> | null = null;

function load() {
  if (!loaded) {
    loaded = Speech.getAvailableVoicesAsync()
      .then((voices) => {
        (Object.keys(LOCALES) as SpokenLang[]).forEach((lang) => {
          const score = (v: Speech.Voice) => {
            const loc = v.language.replace("_", "-").toLowerCase();
            const rank = LOCALES[lang].findIndex((l) => loc.startsWith(l.toLowerCase()));
            if (rank < 0) return -1;
            const id = v.identifier.toLowerCase();
            return (
              (10 - rank) * 100 +
              (id.includes("network") ? 50 : 0) +
              (v.quality === Speech.VoiceQuality.Enhanced ? 20 : 0) +
              (id.includes("local") ? 0 : 5)
            );
          };
          const best = voices.map((v) => ({ v, s: score(v) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s)[0];
          cache[lang] = best?.v.identifier ?? null;
        });
      })
      .catch(() => {});
  }
  return loaded;
}
load();

function opts(lang: SpokenLang, rate: number, onDone?: () => void): Speech.SpeechOptions {
  const voice = cache[lang] ?? undefined;
  return { language: LOCALES[lang][0], voice, rate, onDone, onStopped: onDone, onError: () => onDone?.() };
}

export async function say(text: string, lang: SpokenLang, rate = 0.9) {
  await load();
  Speech.stop();
  Speech.speak(text, opts(lang, rate));
}

/** Reads a reply part by part, switching between the German and English voice. */
export async function saySegments(segments: Segment[]) {
  await load();
  Speech.stop();
  let i = 0;
  let stopped = false;
  const next = () => {
    if (stopped || i >= segments.length) return;
    const s = segments[i++];
    Speech.speak(s.text, {
      ...opts(s.lang, s.lang === "de" ? 0.88 : 0.97),
      onDone: next,
      onStopped: () => {
        stopped = true;
      },
      onError: next,
    });
  };
  next();
}

export const stopSpeaking = () => Speech.stop();
