import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { parseCsv } from "../csv";
import { SAMPLES } from "../sample";
import { LANGUAGES, LanguageCode } from "../languages";
import { dueCards } from "../srs";
import { colors, fonts, radius } from "../theme";
import { Card } from "../types";

type Props = {
  cards: Card[];
  language: LanguageCode;
  onAddCards: (cards: Card[]) => void;
  onClear: () => void;
  onStudy: (practiceAll: boolean) => void;
  onSettings: () => void;
  onCollections: () => void;
};

export default function HomeScreen({ cards, language, onAddCards, onClear, onStudy, onSettings, onCollections }: Props) {
  const due = dueCards(cards).length;
  const learned = cards.filter((c) => c.box >= 3).length;
  const learning = cards.filter((c) => c.box > 0 && c.box < 3).length;

  async function importCsv() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel", "*/*"],
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    try {
      const text = await readText(new File(res.assets[0].uri));
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        Alert.alert("No words found", "Your CSV needs at least a word and a meaning column.");
        return;
      }
      onAddCards(parsed);
      Alert.alert("Imported", `Added ${parsed.length} words.`);
    } catch (e) {
      Alert.alert("Couldn't read that file", String(e));
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <Text style={styles.logo}>VocaBud</Text>
        <Pressable onPress={onSettings} hitSlop={12}>
          <Text style={styles.gear}>⚙︎</Text>
        </Pressable>
      </View>
      <Text style={styles.greet}>a cosy corner for your words ☕</Text>

      <View style={styles.stats}>
        <Stat n={cards.length} label="words" />
        <Stat n={learning} label="learning" />
        <Stat n={learned} label="learned" />
      </View>

      <Pressable
        style={[styles.primary, cards.length === 0 && { opacity: 0.5 }]}
        disabled={cards.length === 0}
        onPress={() => onStudy(due === 0)}
      >
        <Text style={styles.primaryText}>{due > 0 ? `Study ${due} due` : "Practise anyway"}</Text>
        {due === 0 && cards.length > 0 && <Text style={styles.sub}>nothing due right now, nice work</Text>}
      </Pressable>

      <Pressable style={styles.secondary} onPress={onCollections}>
        <Text style={styles.secondaryText}>📚 Collections</Text>
      </Pressable>

      <Pressable style={styles.secondary} onPress={importCsv}>
        <Text style={styles.secondaryText}>Import CSV</Text>
      </Pressable>

      {cards.length === 0 && (
        <Pressable style={styles.secondary} onPress={() => onAddCards(parseCsv(SAMPLES[language]))}>
          <Text style={styles.secondaryText}>Try a sample {LANGUAGES[language].name} deck</Text>
        </Pressable>
      )}

      <Text style={styles.help}>
        CSV format: a header row with word, meaning, sentence. Example:{"\n"}
        {language === "de" ? 'der Regenschirm,umbrella,"Vergiss deinen Regenschirm nicht."' : 'knackered,very tired,"I\'m absolutely knackered."'}
      </Text>

      {cards.length > 0 && (
        <Pressable
          onPress={() =>
            Alert.alert("Delete all words?", "This removes every card and your progress.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: onClear },
            ])
          }
        >
          <Text style={styles.danger}>Delete all words</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

// Most CSVs are UTF-8. Older German Excel saves Windows-1252, which breaks ä ö ü ß, so fall back to that.
async function readText(file: File): Promise<string> {
  const text = await file.text();
  if (!text.includes("\uFFFD")) return text;
  const bytes = await file.bytes();
  let out = "";
  for (const b of bytes) out += String.fromCharCode(b);
  return out;
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statN}>{n}</Text>
      <Text style={styles.statL}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 56, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { fontFamily: fonts.serif, fontSize: 36, color: colors.ink },
  gear: { fontSize: 26, color: colors.muted },
  greet: { color: colors.muted, fontSize: 15, marginTop: -6, marginBottom: 10 },
  stats: { flexDirection: "row", gap: 10, marginBottom: 8 },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
  },
  statN: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink },
  statL: { color: colors.muted, fontSize: 13, marginTop: 2 },
  primary: { backgroundColor: colors.accent, borderRadius: radius, paddingVertical: 20, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  sub: { color: "#fff", opacity: 0.85, fontSize: 13, marginTop: 4 },
  secondary: {
    borderRadius: radius,
    paddingVertical: 16,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  secondaryText: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  help: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 10 },
  danger: { color: colors.bad, textAlign: "center", marginTop: 20, fontSize: 14 },
});
