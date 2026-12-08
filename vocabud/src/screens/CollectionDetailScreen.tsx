import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";
import { findCollection } from "../collections";
import { cardsFrom, cardsIn, norm } from "../collections/add";
import { Bar, Button } from "../components/ui";
import { LANGUAGES } from "../languages";
import { cardStatus } from "../stats";
import { colors, fonts } from "../theme";
import { Card } from "../types";

type Props = {
  id: string;
  cards: Card[];
  onBack: () => void;
  onAddCards: (cards: Card[]) => void;
  onRemove: (ids: string[]) => void;
  onStudyDeck: (cards: Card[]) => void;
};

const STATUS = {
  new: { label: "new", color: colors.muted },
  learning: { label: "learning", color: colors.accent },
  learned: { label: "learned", color: colors.good },
};

export default function CollectionDetailScreen({ id, cards, onBack, onAddCards, onRemove, onStudyDeck }: Props) {
  const col = findCollection(id);
  if (!col) return null;
  const voice = LANGUAGES[col.language].voice;
  const mine = cardsIn(col, cards);
  const byWord = new Map(mine.map((c) => [norm(c.word), c]));
  const missing = col.words.length - byWord.size;
  const learned = mine.filter((c) => cardStatus(c) === "learned").length;
  const added = mine.length > 0;

  const header = (
    <View style={styles.head}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Text style={styles.back}>← Collections</Text>
      </Pressable>
      <Text style={styles.emoji}>{col.emoji}</Text>
      <Text style={styles.title}>{col.title}</Text>
      <Text style={styles.sub}>{col.subtitle}</Text>

      {added && (
        <View style={{ gap: 6, marginTop: 6 }}>
          <Bar value={learned / col.words.length} color={colors.good} height={10} />
          <Text style={styles.progress}>
            {learned} of {col.words.length} learned{missing > 0 ? ` · ${missing} not added yet` : ""}
          </Text>
        </View>
      )}

      <View style={{ gap: 10, marginTop: 10 }}>
        {missing > 0 && (
          <Button
            label={added ? `Add the ${missing} missing words` : `Add all ${col.words.length} words`}
            onPress={() => onAddCards(cardsFrom(col, cards))}
          />
        )}
        {added && <Button kind="secondary" label="Study this collection" onPress={() => onStudyDeck(mine)} />}
        {added && (
          <Pressable
            hitSlop={8}
            onPress={() =>
              Alert.alert("Remove this collection?", "Its words and their progress will be removed from your cards.", [
                { text: "Cancel", style: "cancel" },
                { text: "Remove", style: "destructive", onPress: () => onRemove(mine.map((c) => c.id)) },
              ])
            }
          >
            <Text style={styles.remove}>Remove from my cards</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.listHead}>All {col.words.length} words · tap one to hear it</Text>
    </View>
  );

  return (
    <FlatList
      data={col.words}
      keyExtractor={(e) => e[0]}
      ListHeaderComponent={header}
      contentContainerStyle={styles.page}
      initialNumToRender={20}
      renderItem={({ item: [word, meaning, sentence] }) => {
        const c = byWord.get(norm(word));
        const st = c ? STATUS[cardStatus(c)] : null;
        return (
          <Pressable
            style={styles.word}
            onPress={() => {
              Speech.stop();
              Speech.speak(word, { language: voice, rate: 0.9 });
            }}
          >
            <View style={styles.wordTop}>
              <Text style={styles.w}>{word}</Text>
              {st && <Text style={[styles.badge, { color: st.color, borderColor: st.color }]}>{st.label}</Text>}
            </View>
            <Text style={styles.m}>{meaning}</Text>
            {!!sentence && <Text style={styles.s}>{sentence}</Text>}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingTop: 56, gap: 8, maxWidth: 560, width: "100%", alignSelf: "center" },
  head: { gap: 4, marginBottom: 8 },
  back: { color: colors.muted, fontSize: 15, marginBottom: 10 },
  emoji: { fontSize: 44 },
  title: { fontFamily: fonts.serif, fontSize: 30, color: colors.ink },
  sub: { color: colors.muted, fontSize: 14 },
  progress: { color: colors.muted, fontSize: 13 },
  remove: { color: colors.bad, textAlign: "center", fontSize: 14, marginTop: 4 },
  listHead: { color: colors.muted, fontSize: 13, fontWeight: "700", letterSpacing: 0.5, marginTop: 20 },
  word: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 3 },
  wordTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  w: { fontSize: 17, fontWeight: "700", color: colors.ink, flex: 1 },
  badge: { fontSize: 11, fontWeight: "700", borderWidth: 1, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, overflow: "hidden" },
  m: { fontSize: 15, color: colors.ink },
  s: { fontSize: 14, color: colors.muted, fontStyle: "italic", fontFamily: fonts.serif },
});
