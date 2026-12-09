import { useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { suggestEntry } from "../ai";
import { Entry } from "../collections/types";
import { Settings } from "../types";
import { say } from "../speech";
import { findCollection } from "../collections";
import { cardsFrom, cardsIn, norm } from "../collections/add";
import { Bar, Button } from "../components/ui";
import { LANGUAGES } from "../languages";
import { cardStatus } from "../stats";
import { colors, fonts } from "../theme";
import Pic from "../components/Pic";
import { Card } from "../types";

type Props = {
  id: string;
  cards: Card[];
  onBack: () => void;
  onAddCards: (cards: Card[]) => void;
  onRemove: (ids: string[]) => void;
  onStudyDeck: (cards: Card[]) => void;
  settings: Settings;
  onAddWord: (entry: Entry) => void;
  onDeleteWord: (word: string) => void;
  onDeleteCollection: () => void;
};

/** Form for adding a word to your own collection, with an optional AI fill-in. */
function AddWord({ settings, onAdd }: { settings: Settings; onAdd: (e: Entry) => void }) {
  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [sentence, setSentence] = useState("");
  const [busy, setBusy] = useState(false);
  const de = settings.language === "de";

  async function fill() {
    if (!word.trim()) return;
    if (!settings.apiKey) return Alert.alert("Needs your Gemini key", "Add your free Gemini key in Profile, then AI can fill in the rest for you.");
    setBusy(true);
    const r = await suggestEntry(settings.apiKey, settings.model, settings.language, word.trim());
    setBusy(false);
    if (!r) return Alert.alert("Couldn't fill it in", "Check your internet and try again, or type it yourself.");
    setWord(r.word);
    setMeaning(r.meaning);
    setSentence(r.sentence);
  }

  function add() {
    if (!word.trim() || !meaning.trim()) return;
    onAdd([word.trim(), meaning.trim(), sentence.trim()]);
    setWord("");
    setMeaning("");
    setSentence("");
  }

  return (
    <View style={styles.form}>
      <Text style={styles.formTitle}>Add a word</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={word}
          onChangeText={setWord}
          placeholder={de ? "Word, e.g. der Regenschirm" : "Word, e.g. knackered"}
          placeholderTextColor={colors.muted}
          style={[styles.input, { flex: 1, minWidth: 0 }]}
          autoCapitalize="none"
        />
        <Pressable style={styles.ai} onPress={fill} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.accent} /> : <Text style={styles.aiText}>✨ AI</Text>}
        </Pressable>
      </View>
      <TextInput value={meaning} onChangeText={setMeaning} placeholder="Meaning in English" placeholderTextColor={colors.muted} style={styles.input} />
      <TextInput
        value={sentence}
        onChangeText={setSentence}
        placeholder="Example sentence (optional)"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
      <Pressable style={[styles.addBtn, !(word.trim() && meaning.trim()) && { opacity: 0.45 }]} onPress={add}>
        <Text style={styles.addBtnText}>Add to collection</Text>
      </Pressable>
      <Text style={styles.formHint}>Type a word and tap ✨ AI to fill in the meaning and a sentence.</Text>
    </View>
  );
}

const STATUS = {
  new: { label: "new", color: colors.muted },
  learning: { label: "learning", color: colors.accent },
  learned: { label: "learned", color: colors.good },
};

export default function CollectionDetailScreen({ id, cards, onBack, onAddCards, onRemove, onStudyDeck, settings, onAddWord, onDeleteWord, onDeleteCollection }: Props) {
  const col = findCollection(id);
  if (!col) return null;
  const spoken = LANGUAGES[col.language].spoken;
  const mine = cardsIn(col, cards);
  const byWord = new Map(mine.map((c) => [norm(c.word), c]));
  const missing = col.words.length - byWord.size;
  const learned = mine.filter((c) => cardStatus(c) === "learned").length;
  const added = mine.length > 0;
  const own = col.group === "mine";

  const header = (
    <View style={styles.head}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Text style={styles.back}>← Collections</Text>
      </Pressable>
      <Pic emoji={col.emoji} size={64} />
      <Text style={styles.title}>{col.title}</Text>
      <Text style={styles.sub}>{col.subtitle}</Text>

      {added && (
        <View style={{ gap: 6, marginTop: 6 }}>
          <Bar value={col.words.length ? learned / col.words.length : 0} color={colors.good} height={10} />
          <Text style={styles.progress}>
            {learned} of {col.words.length} learned{missing > 0 ? ` · ${missing} not added yet` : ""}
          </Text>
        </View>
      )}

      {own && <AddWord settings={settings} onAdd={onAddWord} />}

      <View style={{ gap: 10, marginTop: 10 }}>
        {missing > 0 && (
          <Button
            label={added ? `Add the ${missing} missing words` : `Add all ${col.words.length} words`}
            onPress={() => onAddCards(cardsFrom(col, cards))}
          />
        )}
        {added && <Button kind="secondary" label="Study this collection" onPress={() => onStudyDeck(mine)} />}
        {own && (
          <Pressable
            hitSlop={8}
            onPress={() =>
              Alert.alert("Delete this collection?", "The collection, its words and their progress will be deleted.", [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: onDeleteCollection },
              ])
            }
          >
            <Text style={styles.remove}>Delete collection</Text>
          </Pressable>
        )}
        {added && !own && (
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
      <Text style={styles.listHead}>
        {col.words.length === 0
          ? "No words yet. Add your first one above."
          : `${col.words.length === 1 ? "1 word" : `All ${col.words.length} words`} · tap to hear${own ? ", hold to delete" : ""}`}
      </Text>
    </View>
  );

  return (
    <FlatList
      data={col.words}
      keyExtractor={(e) => e[0]}
      ListHeaderComponent={header}
      contentContainerStyle={styles.page}
      initialNumToRender={20}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item: [word, meaning, sentence] }) => {
        const c = byWord.get(norm(word));
        const st = c ? STATUS[cardStatus(c)] : null;
        return (
          <Pressable
            style={styles.word}
            onPress={() => {
              say(word, spoken);
            }}
            onLongPress={
              own
                ? () =>
                    Alert.alert(`Delete "${word}"?`, undefined, [
                      { text: "Cancel", style: "cancel" },
                      { text: "Delete", style: "destructive", onPress: () => onDeleteWord(word) },
                    ])
                : undefined
            }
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
  form: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 10, marginTop: 12 },
  formTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
  formHint: { fontSize: 12, color: colors.muted, textAlign: "center" },
  input: { backgroundColor: colors.bg, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16, color: colors.ink },
  ai: { borderRadius: 12, borderWidth: 1.5, borderColor: colors.accent, paddingHorizontal: 14, justifyContent: "center", backgroundColor: colors.accentSoft },
  aiText: { color: colors.accent, fontWeight: "700", fontSize: 15 },
  addBtn: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  addBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  listHead: { color: colors.muted, fontSize: 13, fontWeight: "700", letterSpacing: 0.5, marginTop: 20 },
  word: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 3 },
  wordTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  w: { fontSize: 17, fontWeight: "700", color: colors.ink, flex: 1 },
  badge: { fontSize: 11, fontWeight: "700", borderWidth: 1, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, overflow: "hidden" },
  m: { fontSize: 15, color: colors.ink },
  s: { fontSize: 14, color: colors.muted, fontStyle: "italic", fontFamily: fonts.serif },
});
