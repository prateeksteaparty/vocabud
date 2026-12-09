import * as Speech from "expo-speech";
import { Segment } from "./ai";
import { SpokenLang } from "./languages";

// Speaks with the phone's own text-to-speech in the right language. We pass only the language,
// not a named voice: looking a voice up makes Android list every installed voice first, which
// is what made the speaker button lag. Android then uses its default (offline) voice for that
// language, which starts instantly.

const LOCALE: Record<SpokenLang, string> = { de: "de-DE", en: "en-GB" };

/** Wakes the speech engine up silently at app start, so the first tap on 🔊 doesn't wait for it. */
export function warmUpSpeech() {
  try {
    Speech.speak(".", { language: LOCALE.de, volume: 0, rate: 2 });
  } catch {}
}

export function say(text: string, lang: SpokenLang, rate = 0.9) {
  Speech.stop();
  Speech.speak(text, { language: LOCALE[lang], rate });
}

/** Reads a reply part by part, switching between the German and English voice.
 *  Every part is queued at once, so Android moves straight to the next voice with no gap. */
export function saySegments(segments: Segment[]) {
  Speech.stop();
  for (const s of segments) {
    if (!s.text.trim()) continue;
    Speech.speak(s.text, { language: LOCALE[s.lang], rate: s.lang === "de" ? 0.9 : 1.0 });
  }
}

export const stopSpeaking = () => Speech.stop();
