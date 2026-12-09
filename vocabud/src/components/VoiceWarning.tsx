import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { hasGermanVoice, openVoiceSettings } from "../speech";
import { colors } from "../theme";

/** Shown only when the phone has no German text-to-speech voice. */
export default function VoiceWarning({ language }: { language: string }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (language === "de") hasGermanVoice().then((ok) => setMissing(!ok));
  }, [language]);
  if (!missing) return null;
  return (
    <Pressable style={styles.box} onPress={openVoiceSettings}>
      <Text style={styles.title}>No German voice on this phone</Text>
      <Text style={styles.text}>
        German is being read in an English voice. Tap here, choose Google as the engine, then download German
        (Deutschland). Come back and it just works.
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 1, borderRadius: 14, padding: 12, gap: 4, marginBottom: 10 },
  title: { color: colors.ink, fontWeight: "700", fontSize: 14 },
  text: { color: colors.ink, fontSize: 13, lineHeight: 18 },
});
