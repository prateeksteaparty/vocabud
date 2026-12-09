import * as Speech from "expo-speech";
import { Segment } from "./ai";
import { SpokenLang } from "./languages";

// Picks the best installed voice per language. Offline voices are preferred: online ("network")
// voices sound similar but wait for the internet before every sentence, which makes switching
// between German and English feel slow. "Enhanced" beats "Default".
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
              (id.includes("network") ? 0 : 50) +
              (v.quality === Speech.VoiceQuality.Enhanced ? 20 : 0)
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

/** Reads a reply part by part, switching between the German and English voice.
 *  Every part is queued at once, so Android moves straight to the next voice with no gap. */
export async function saySegments(segments: Segment[]) {
  await load();
  Speech.stop();
  for (const s of segments) {
    if (!s.text.trim()) continue;
    Speech.speak(s.text, opts(s.lang, s.lang === "de" ? 0.9 : 1.0));
  }
}

export const stopSpeaking = () => Speech.stop();
