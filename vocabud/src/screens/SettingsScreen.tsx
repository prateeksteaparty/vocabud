import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { colors, fonts, radius } from "../theme";
import { Settings } from "../types";
import { MODELS } from "../ai";
import { LANGUAGES, LanguageCode } from "../languages";


type Props = { settings: Settings; onSave: (s: Settings) => void; onBack: () => void };

export default function SettingsScreen({ settings, onSave, onBack }: Props) {
  const [draft, setDraft] = useState(settings);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Text style={styles.back}>← back</Text>
      </Pressable>
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.label}>I'm learning</Text>
      <View style={styles.langRow}>
        {(Object.keys(LANGUAGES) as LanguageCode[]).map((code) => (
          <Pressable
            key={code}
            onPress={() => setDraft({ ...draft, language: code })}
            style={[styles.option, styles.langOption, draft.language === code && styles.optionOn]}
          >
            <Text style={styles.optionName}>{LANGUAGES[code].name}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Gemini API key (free)</Text>
      <TextInput
        value={draft.apiKey}
        onChangeText={(apiKey) => setDraft({ ...draft, apiKey: apiKey.trim() })}
        placeholder="AIza..."
        placeholderTextColor={colors.muted}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      <Pressable onPress={() => Linking.openURL("https://aistudio.google.com/apikey")}>
        <Text style={styles.link}>Get a free key at aistudio.google.com →</Text>
      </Pressable>
      <Text style={styles.note}>Free, no card needed. Your key stays on this device, in its encrypted keystore. On the free tier Google may use your questions to improve its products, so don't ask anything private.</Text>

      <Text style={styles.label}>AI model</Text>
      {MODELS.map((m) => (
        <Pressable
          key={m.id}
          onPress={() => setDraft({ ...draft, model: m.id })}
          style={[styles.option, draft.model === m.id && styles.optionOn]}
        >
          <Text style={styles.optionName}>{m.name}</Text>
          <Text style={styles.optionNote}>{m.note}</Text>
        </Pressable>
      ))}

      <View style={styles.switchRow}>
        <Text style={styles.label}>Read answers aloud</Text>
        <Switch
          value={draft.speakAnswers}
          onValueChange={(speakAnswers) => setDraft({ ...draft, speakAnswers })}
          trackColor={{ true: colors.good, false: colors.line }}
        />
      </View>

      <Pressable
        style={styles.save}
        onPress={() => {
          onSave(draft);
          onBack();
        }}
      >
        <Text style={styles.saveText}>Save</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 56, gap: 10, maxWidth: 560, width: "100%", alignSelf: "center" },
  back: { color: colors.muted, fontSize: 15 },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.ink, marginBottom: 10 },
  label: { color: colors.ink, fontSize: 16, fontWeight: "600", marginTop: 12 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    color: colors.ink,
    fontSize: 15,
  },
  link: { color: colors.accent, fontWeight: "600" },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  option: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: colors.line },
  langRow: { flexDirection: "row", gap: 10 },
  langOption: { flex: 1, alignItems: "center" },
  optionOn: { borderColor: colors.accent },
  optionName: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  optionNote: { color: colors.muted, fontSize: 13, marginTop: 2 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  save: { marginTop: 24, backgroundColor: colors.accent, borderRadius: radius, paddingVertical: 16, alignItems: "center" },
  saveText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
