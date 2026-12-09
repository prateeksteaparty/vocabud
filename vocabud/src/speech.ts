import * as Speech from "expo-speech";
import { Segment } from "./ai";
import { SpokenLang } from "./languages";

import { Linking, Platform } from "react-native";

// Speaks with the phone's own text-to-speech in the right language.
// Two Android gotchas, both handled here:
// - expo-speech builds the locale with Locale.Builder().setLanguage(...), which only accepts a bare
//   language code. "de-DE" is rejected and it silently falls back to the phone's language (English).
//   So on Android we pass "de" / "en".
// - We don't pass a named voice: looking one up makes Android list every installed voice first,
//   which made the speaker button lag.

const LOCALE: Record<SpokenLang, string> =
  Platform.OS === "android" ? { de: "de", en: "en" } : { de: "de-DE", en: "en-GB" };

let germanCheck: Promise<boolean> | null = null;
/** True if the phone has a German text-to-speech voice installed. */
export function hasGermanVoice(): Promise<boolean> {
  if (Platform.OS !== "android") return Promise.resolve(true);
  if (!germanCheck) {
    germanCheck = Speech.getAvailableVoicesAsync()
      .then((v) => v.length === 0 || v.some((x) => x.language.toLowerCase().startsWith("de")))
      .catch(() => true);
  }
  return germanCheck;
}

/** Opens Android's text-to-speech settings, where a German voice can be downloaded. */
export function openVoiceSettings() {
  Linking.sendIntent("com.android.settings.TTS_SETTINGS").catch(() => Linking.openSettings());
}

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
