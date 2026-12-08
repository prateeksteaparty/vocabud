import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COLLECTIONS } from "../collections";
import { Collection } from "../collections/types";
import { makeId } from "../csv";
import { LANGUAGES, LanguageCode } from "../languages";
import { colors, fonts } from "../theme";
import { Card } from "../types";

type Props = {
  cards: Card[];
  language: LanguageCode;
  onAddCards: (cards: Card[]) => void;
  onBack: () => void;
};

const norm = (w: string) => w.trim().toLowerCase();

export default function CollectionsScreen({ cards, language, onAddCards, onBack }: Props) {
  const have = new Set(cards.map((c) => norm(c.word)));
  const list = COLLECTIONS.filter((c) => c.language === language);

  function add(col: Collection) {
    const now = Date.now();
    const fresh = col.words
      .filter(([w]) => !have.has(norm(w)))
      .map(([word, meaning, sentence]) => ({
        id: makeId(word), word, meaning, sentence, box: 0, due: now, right: 0, wrong: 0, deck: col.id,
      }));
    if (fresh.length) onAddCards(fresh);
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Text style={styles.back}>← home</Text>
      </Pressable>
      <Text style={styles.title}>Collections</Text>
      <Text style={styles.sub}>
        Ready-made {LANGUAGES[language].name} decks. Tap Add and the words join your cards. Words you already have are skipped.
      </Text>

      {list.map((col) => {
        const missing = col.words.filter(([w]) => !have.has(norm(w))).length;
        const done = missing === 0;
        return (
          <View key={col.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{col.title}</Text>
              <Text style={styles.desc}>{col.subtitle}</Text>
              <Text style={styles.count}>
                {col.words.length} words{!done && missing < col.words.length ? ` · ${missing} new for you` : ""}
              </Text>
            </View>
            <Pressable
              disabled={done}
              onPress={() => add(col)}
              style={[styles.btn, done && styles.btnDone]}
            >
              <Text style={[styles.btnText, done && styles.btnTextDone]}>{done ? "Added ✓" : "Add"}</Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 56, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" },
  back: { color: colors.muted, fontSize: 15 },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.ink },
  sub: { color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 6 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  name: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  desc: { color: colors.muted, fontSize: 13, marginTop: 2 },
  count: { color: colors.accent, fontSize: 12, marginTop: 6, fontWeight: "600" },
  btn: { backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 18 },
  btnDone: { backgroundColor: colors.soft },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  btnTextDone: { color: colors.muted },
});
