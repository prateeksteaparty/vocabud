import { useState } from "react";
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import VoiceWarning from "../components/VoiceWarning";
import Constants from "expo-constants";
import { MODELS } from "../ai";
import { Button, Chip, Panel, Title } from "../components/ui";
import { LANGUAGES, LanguageCode } from "../languages";
import { colors, fonts } from "../theme";
import { Level, Profile, Settings } from "../types";

const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
const GOALS = [10, 20, 30, 50];

type Props = {
  settings: Settings;
  profile: Profile;
  onSave: (s: Settings) => void;
  onProfile: (p: Profile) => void;
  onSignOut: () => void;
  onDeleteAll: () => void;
};

export default function SettingsScreen({ settings, profile, onSave, onProfile, onSignOut, onDeleteAll }: Props) {
  const [key, setKey] = useState(settings.apiKey);
  const keyChanged = key !== settings.apiKey;

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Title>Profile</Title>

      <Panel style={styles.me}>
        {profile.photo ? (
          <Image source={{ uri: profile.photo }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarEmpty]}>
            <Text style={styles.initial}>{(profile.name || "?")[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{profile.name || "Friend"}</Text>
          <Text style={styles.email}>{profile.email || "Not signed in with Google"}</Text>
        </View>
      </Panel>
      {!!profile.reasons.length && <Text style={styles.reasons}>Learning for: {profile.reasons.join("  ")}</Text>}

      <Text style={styles.label}>Daily goal (cards)</Text>
      <View style={styles.wrap}>
        {GOALS.map((g) => (
          <Chip key={g} label={String(g)} on={profile.dailyGoal === g} onPress={() => onProfile({ ...profile, dailyGoal: g })} />
        ))}
      </View>

      <Text style={styles.label}>My level</Text>
      <View style={styles.wrap}>
        {LEVELS.map((l) => (
          <Chip key={l} label={l} on={profile.level === l} onPress={() => onProfile({ ...profile, level: l })} />
        ))}
      </View>

      <Text style={styles.label}>I'm learning</Text>
      <View style={styles.wrap}>
        {(Object.keys(LANGUAGES) as LanguageCode[]).map((code) => (
          <Chip key={code} label={LANGUAGES[code].name} on={settings.language === code} onPress={() => onSave({ ...settings, language: code })} />
        ))}
      </View>

      <Text style={styles.label}>AI tutor: Gemini API key (free)</Text>
      <TextInput
        value={key}
        onChangeText={(t) => setKey(t.trim())}
        placeholder="AIza..."
        placeholderTextColor={colors.muted}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      {keyChanged && <Button label="Save key" onPress={() => onSave({ ...settings, apiKey: key })} />}
      <Pressable onPress={() => Linking.openURL("https://aistudio.google.com/apikey")}>
        <Text style={styles.link}>Get a free key at aistudio.google.com →</Text>
      </Pressable>
      <Text style={styles.note}>
        Free, no card needed. The key stays on this phone in its encrypted keystore. On the free tier Google may use your
        questions to improve its products, so don't ask anything private.
      </Text>

      <Text style={styles.label}>AI model</Text>
      {MODELS.map((m) => (
        <Pressable
          key={m.id}
          onPress={() => onSave({ ...settings, model: m.id })}
          style={[styles.option, settings.model === m.id && styles.optionOn]}
        >
          <Text style={styles.optionName}>{m.name}</Text>
          <Text style={styles.optionNote}>{m.note}</Text>
        </Pressable>
      ))}

      <View style={styles.switchRow}>
        <Text style={styles.label}>Read tutor answers aloud</Text>
        <Switch
          value={settings.speakAnswers}
          onValueChange={(speakAnswers) => onSave({ ...settings, speakAnswers })}
          trackColor={{ true: colors.good, false: colors.line }}
        />
      </View>

      <View style={{ gap: 14, marginTop: 24 }}>
        <Button kind="secondary" label={profile.signedIn ? "Sign out" : "Sign in with Google"} onPress={onSignOut} />
        <Pressable
          onPress={() =>
            Alert.alert("Delete all words?", "This removes every card and your progress. Your streak history stays.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: onDeleteAll },
            ])
          }
        >
          <Text style={styles.danger}>Delete all words</Text>
        </Pressable>
      </View>

      <VoiceWarning language={settings.language} />

      <View style={styles.credit}>
        <Image source={require("../../assets/logo-round.png")} style={{ width: 64, height: 64, borderRadius: 32 }} />
        <Text style={styles.creditText}>VocaBuddy · v{Constants.expoConfig?.version ?? "1"}</Text>
        <Text style={styles.creditBy}>Made by Pratik ☕</Text>
        <Text style={styles.creditText}>Pictures: Microsoft Fluent Emoji (MIT licence)</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingTop: 56, gap: 10, maxWidth: 560, width: "100%", alignSelf: "center", paddingBottom: 40 },
  me: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarEmpty: { backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" },
  initial: { fontFamily: fonts.serif, fontSize: 24, color: colors.accent },
  name: { fontSize: 18, fontWeight: "700", color: colors.ink },
  email: { fontSize: 13, color: colors.muted },
  reasons: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: { color: colors.ink, fontSize: 16, fontWeight: "700", marginTop: 14 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, color: colors.ink, fontSize: 15 },
  link: { color: colors.accent, fontWeight: "600" },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  option: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: colors.line },
  optionOn: { borderColor: colors.accent },
  optionName: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  optionNote: { color: colors.muted, fontSize: 13, marginTop: 2 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  credit: { alignItems: "center", gap: 4, marginTop: 36, opacity: 0.9 },
  creditText: { color: colors.muted, fontSize: 12 },
  creditBy: { fontFamily: fonts.serif, color: colors.ink, fontSize: 16 },
  danger: { color: colors.bad, textAlign: "center", fontSize: 14 },
});
