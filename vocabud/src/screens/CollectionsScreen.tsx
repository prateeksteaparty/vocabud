import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { COLLECTIONS } from "../collections";
import { cardsIn } from "../collections/add";
import { Collection } from "../collections/types";
import { Bar, Sub, Title } from "../components/ui";
import { parseCsv } from "../csv";
import { LANGUAGES, LanguageCode } from "../languages";
import { LEARNED_BOX } from "../stats";
import { colors } from "../theme";
import Pic from "../components/Pic";
import { Card } from "../types";

type Props = {
  cards: Card[];
  language: LanguageCode;
  onOpen: (id: string) => void;
  onAddCards: (cards: Card[]) => void;
  myCols: Collection[];
  onCreate: (title: string, emoji: string) => void;
};

const EMOJIS = ["📘", "⭐", "🧳", "💼", "🍳", "🎬", "🎵", "⚽", "🏠", "💬", "🧠", "🌍"];

// Most CSVs are UTF-8. Older German Excel saves Windows-1252, which breaks ä ö ü ß, so fall back to that.
async function readText(file: File): Promise<string> {
  const text = await file.text();
  if (!text.includes("�")) return text;
  const bytes = await file.bytes();
  let out = "";
  for (const b of bytes) out += String.fromCharCode(b);
  return out;
}

export default function CollectionsScreen({ cards, language, onOpen, onAddCards, myCols, onCreate }: Props) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const mineList = myCols.filter((c) => c.language === language);
  const list = COLLECTIONS.filter((c) => c.language === language);
  const levels = list.filter((c) => c.group === "level");
  const themes = list.filter((c) => c.group === "theme");

  async function importCsv() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel", "*/*"],
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    try {
      const parsed = parseCsv(await readText(new File(res.assets[0].uri)));
      if (parsed.length === 0) {
        Alert.alert("No words found", "Your CSV needs at least a word and a meaning column.");
        return;
      }
      onAddCards(parsed.map((c) => ({ ...c, deck: "my-csv" })));
      Alert.alert("Imported", `Added ${parsed.length} words.`);
    } catch (e) {
      Alert.alert("Couldn't read that file", String(e));
    }
  }

  const row = (col: Collection) => {
    const mine = cardsIn(col, cards);
    const learned = mine.filter((c) => c.box >= LEARNED_BOX).length;
    const added = mine.length > 0;
    return (
      <Pressable key={col.id} onPress={() => onOpen(col.id)} style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}>
        <View style={styles.picBox}>
          <Pic emoji={col.emoji} size={34} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name}>{col.title}</Text>
          <Text style={styles.desc} numberOfLines={1}>
            {col.subtitle}
          </Text>
          {added ? (
            <View style={{ gap: 4, marginTop: 4 }}>
              <Bar value={col.words.length ? learned / col.words.length : 0} color={colors.good} height={6} />
              <Text style={styles.count}>
                {learned} of {col.words.length} learned
              </Text>
            </View>
          ) : (
            <Text style={styles.count}>{col.words.length} words</Text>
          )}
        </View>
        <Text style={styles.chev}>›</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Title>Collections</Title>
      <Sub>Make your own, or pick a ready-made {LANGUAGES[language].name} deck. Tap one to see every word.</Sub>

      <Text style={styles.section}>My collections</Text>
      {mineList.map(row)}
      {creating ? (
        <View style={styles.create}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name, e.g. Words from my course"
            placeholderTextColor={colors.muted}
            style={styles.input}
            autoFocus
          />
          <View style={styles.emojiRow}>
            {EMOJIS.map((e) => (
              <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiPick, emoji === e && styles.emojiOn]}>
                <Pic emoji={e} size={26} />
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable style={[styles.smallBtn, { backgroundColor: colors.soft }]} onPress={() => setCreating(false)}>
              <Text style={[styles.smallBtnText, { color: colors.ink }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.smallBtn, { backgroundColor: name.trim() ? colors.accent : colors.line, flex: 1 }]}
              disabled={!name.trim()}
              onPress={() => {
                onCreate(name.trim(), emoji);
                setName("");
                setCreating(false);
              }}
            >
              <Text style={styles.smallBtnText}>Create and add words</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable onPress={() => setCreating(true)} style={[styles.import, { flex: 1 }]}>
            <Text style={styles.importText}>＋ New collection</Text>
          </Pressable>
          <Pressable onPress={importCsv} style={[styles.import, { flex: 1, borderColor: colors.line }]}>
            <Text style={[styles.importText, { color: colors.muted }]}>Import CSV</Text>
          </Pressable>
        </View>
      )}

      {levels.length > 0 && <Text style={styles.section}>By level</Text>}
      {levels.map(row)}
      {themes.length > 0 && <Text style={styles.section}>Themes</Text>}
      {themes.map(row)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingTop: 56, gap: 10, maxWidth: 560, width: "100%", alignSelf: "center" },
  import: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.accent, borderRadius: 16, padding: 14, alignItems: "center", marginTop: 6 },
  importText: { color: colors.accent, fontWeight: "700", fontSize: 15 },
  create: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 12 },
  input: { backgroundColor: colors.bg, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  emojiRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  emojiPick: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  emojiOn: { backgroundColor: colors.accentSoft, borderWidth: 1.5, borderColor: colors.accent },
  smallBtn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: "center" },
  smallBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  section: { color: colors.muted, fontSize: 13, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginTop: 14 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  picBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center" },
  name: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  desc: { color: colors.muted, fontSize: 13 },
  count: { color: colors.accent, fontSize: 12, fontWeight: "600" },
  chev: { color: colors.muted, fontSize: 26 },
});
