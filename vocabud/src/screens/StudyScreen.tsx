import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { prefetchExtras, viewOf } from "../cloze";
import { findCollection } from "../collections";
import SwipeCard from "../components/SwipeCard";
import VoiceWarning from "../components/VoiceWarning";
import VoiceAssistant from "../components/VoiceAssistant";
import { markRight, markWrong } from "../srs";
import { LEARNED_BOX } from "../stats";
import { colors, fonts, radius } from "../theme";
import { Card, Settings } from "../types";

type Props = {
  initialQueue: Card[];
  settings: Settings;
  level?: string;
  onReview: (updated: Card, knewIt: boolean, becameLearned: boolean) => void;
  onBack: () => void;
  onSettings: () => void;
};

export default function StudyScreen({ initialQueue, settings, level, onReview, onBack, onSettings }: Props) {
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState(initialQueue);
  const [done, setDone] = useState(0);
  const [missed, setMissed] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const card = queue[0] ?? null;
  const tag = card?.deck ? findCollection(card.deck)?.title.split(" · ")[0] : undefined;

  // Fetch the English translation, gap word and picture for the next few cards ahead of time.
  useEffect(() => {
    if (settings.language === "de" && settings.apiKey) prefetchExtras(queue.slice(0, 12), settings.apiKey, settings.model);
    // Download the next pictures now, so each card shows its picture instantly.
    const urls = queue.slice(0, 8).map((c) => viewOf(c).picture).filter((u): u is string => !!u);
    if (urls.length) Image.prefetch(urls, { cachePolicy: "disk" }).catch(() => {});
  }, [queue[0]?.id, settings.apiKey]);

  function handleSwipe(knewIt: boolean) {
    if (!card) return;
    const rest = queue.slice(1);
    if (knewIt) {
      const updated = markRight(card);
      onReview(updated, true, card.box < LEARNED_BOX && updated.box >= LEARNED_BOX);
      setDone((d) => d + 1);
      setQueue(rest);
    } else {
      const updated = markWrong(card);
      onReview(updated, false, false);
      setMissed((m) => m + 1);
      // Missed cards come back a few cards later in this same session.
      const at = Math.min(3, rest.length);
      setQueue([...rest.slice(0, at), updated, ...rest.slice(at)]);
    }
  }

  return (
    <View style={[styles.page, { paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={styles.back}>← back</Text>
        </Pressable>
        <Text style={styles.count}>{queue.length} left</Text>
        <Pressable style={styles.tutor} onPress={() => setAssistantOpen(true)} hitSlop={8}>
          <Text style={styles.tutorText}>🎙 tutor</Text>
        </Pressable>
      </View>

      <VoiceWarning language={settings.language} />
      {card ? (
        <View style={styles.cardArea}>
          <SwipeCard card={card} language={settings.language} tag={tag} onSwipe={handleSwipe} />
        </View>
      ) : (
        <View style={styles.finished}>
          <Text style={styles.doneTitle}>All done 🌿</Text>
          <Text style={styles.doneText}>
            {done} known · {missed} to revisit
          </Text>
          <Pressable style={styles.homeBtn} onPress={onBack}>
            <Text style={styles.homeBtnText}>Back home</Text>
          </Pressable>
        </View>
      )}


      {assistantOpen && (
        <VoiceAssistant
          level={level}
          card={card}
          settings={settings}
          onClose={() => setAssistantOpen(false)}
          onOpenSettings={onSettings}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, paddingTop: 44 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  tutor: { backgroundColor: colors.ink, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  tutorText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  back: { color: colors.muted, fontSize: 15 },
  count: { color: colors.muted, fontSize: 15 },
  cardArea: { flex: 1, paddingBottom: 12 },
  finished: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  doneTitle: { fontFamily: fonts.serif, fontSize: 32, color: colors.ink },
  doneText: { color: colors.muted, fontSize: 16 },
  homeBtn: { marginTop: 16, backgroundColor: colors.accent, borderRadius: radius, paddingVertical: 14, paddingHorizontal: 36 },
  homeBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  fab: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  fabIcon: { fontSize: 26 },
});
