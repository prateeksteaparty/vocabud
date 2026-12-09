import { Image as RNImage, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import Pic from "../components/Pic";
import { viewOf } from "../cloze";
import { say } from "../speech";
import { Bar, Button, Panel } from "../components/ui";
import { LANGUAGES, LanguageCode } from "../languages";
import { dueCards } from "../srs";
import { cardStatus, currentStreak, dayKey } from "../stats";
import { colors, fonts } from "../theme";
import { ActivityLog, Card, Profile } from "../types";

type Props = {
  cards: Card[];
  profile: Profile;
  log: ActivityLog;
  language: LanguageCode;
  onStudy: (practiceAll: boolean) => void;
  onCollections: () => void;
};

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Guten Morgen";
  if (h < 18) return "Hallo";
  return "Guten Abend";
}

export default function HomeScreen({ cards, profile, log, language, onStudy, onCollections }: Props) {
  const due = dueCards(cards).length;
  const today = log[dayKey()]?.reviewed ?? 0;
  const goal = profile.dailyGoal;
  const streak = currentStreak(log);
  const counts = { new: 0, learning: 0, learned: 0 };
  cards.forEach((c) => counts[cardStatus(c)]++);
  const goalDone = today >= goal;
  // Word of the day: the same card all day, a different one tomorrow.
  const seed = Number(dayKey().replace(/\D/g, ""));
  const wotd = cards.length ? cards[seed % cards.length] : null;
  const wotdPic = wotd ? viewOf(wotd).picture : null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <RNImage source={require("../../assets/logo-round.png")} style={styles.avatar} />
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>
            {language === "de" ? greeting() : "Hello"}, {profile.name || "friend"}
          </Text>
          <Text style={styles.sub}>Learning {LANGUAGES[language].name} · level {profile.level}</Text>
        </View>
        <View style={styles.streak}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Pic emoji="🔥" size={22} />
            <Text style={styles.streakN}>{streak}</Text>
          </View>
          <Text style={styles.streakL}>day streak</Text>
        </View>
      </View>

      <Panel style={{ gap: 12 }}>
        <View style={styles.row}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pic emoji="🎯" size={24} />
            <Text style={styles.panelTitle}>Today's goal</Text>
          </View>
          <Text style={styles.panelNum}>
            {Math.min(today, goal)} / {goal}
          </Text>
        </View>
        <Bar value={today / goal} color={goalDone ? colors.good : colors.accent} height={12} />
        <Text style={styles.note}>
          {goalDone ? "Goal reached. Wunderbar! Anything extra is a bonus 🌟" : `${goal - today} cards to go today.`}
        </Text>
      </Panel>

      {cards.length === 0 ? (
        <Panel style={{ alignItems: "center", gap: 12 }}>
          <RNImage source={require("../../assets/logo-round.png")} style={{ width: 110, height: 110, borderRadius: 55 }} />
          <Text style={styles.emptyText}>No words yet. Pick a collection to get started!</Text>
          <Button label="Browse collections" onPress={onCollections} style={{ alignSelf: "stretch" }} />
        </Panel>
      ) : (
        <>
          <Pressable style={({ pressed }) => [styles.study, pressed && { transform: [{ scale: 0.99 }] }]} onPress={() => onStudy(due === 0)}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.studyText}>{due > 0 ? "Study now" : "Practise anyway"}</Text>
              <Text style={styles.studySub}>{due > 0 ? `${due} cards waiting for you` : "Nothing due. Nice work! Here's a random mix."}</Text>
              <View style={styles.studyGo}>
                <Text style={styles.studyGoText}>Start  →</Text>
              </View>
            </View>
            <Pic emoji="📚" size={84} />
          </Pressable>

          {wotd && (
            <Pressable style={styles.wotd} onPress={() => say(wotd.sentence || wotd.word, LANGUAGES[language].spoken)}>
              <View style={styles.wotdPic}>
                {wotdPic ? (
                  <Image source={{ uri: wotdPic }} cachePolicy="disk" contentFit="contain" style={{ width: 58, height: 58 }} />
                ) : (
                  <Pic emoji="✨" size={46} />
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.wotdLabel}>WORD OF THE DAY</Text>
                <Text style={styles.wotdWord}>{wotd.word}</Text>
                <Text style={styles.wotdMeaning} numberOfLines={1}>{wotd.meaning}</Text>
                {!!wotd.sentence && <Text style={styles.wotdSentence} numberOfLines={2}>{wotd.sentence}</Text>}
              </View>
              <Pic emoji="🔊" size={22} />
            </Pressable>
          )}

          <View style={styles.stats}>
            <Stat n={counts.new} label="new" color={colors.muted} />
            <Stat n={counts.learning} label="learning" color={colors.accent} />
            <Stat n={counts.learned} label="learned" color={colors.good} />
          </View>

          <Button kind="secondary" label="＋ Add more words" onPress={onCollections} />
        </>
      )}
    </ScrollView>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statN, { color }]}>{n}</Text>
      <Text style={styles.statL}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingTop: 56, gap: 16, maxWidth: 560, width: "100%", alignSelf: "center" },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  hello: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink },
  sub: { color: colors.muted, fontSize: 14, marginTop: 2 },
  streak: { alignItems: "center", backgroundColor: colors.card, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line },
  streakN: { fontSize: 20, fontWeight: "800", color: colors.ink },
  streakL: { fontSize: 11, color: colors.muted },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  panelTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
  panelNum: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  note: { color: colors.muted, fontSize: 13 },
  emptyText: { color: colors.ink, fontSize: 16, textAlign: "center" },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  study: {
    backgroundColor: colors.accent,
    borderRadius: 26,
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  studyText: { color: "#fff", fontSize: 26, fontFamily: fonts.serif },
  studySub: { color: "#fff", opacity: 0.92, fontSize: 14 },
  studyGo: { alignSelf: "flex-start", marginTop: 10, backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 14, paddingVertical: 7, paddingHorizontal: 14 },
  studyGoText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  wotd: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.card, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: colors.line },
  wotdPic: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center" },
  wotdLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: colors.gold },
  wotdWord: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  wotdMeaning: { fontSize: 14, color: colors.muted },
  wotdSentence: { fontSize: 13, color: colors.ink, fontStyle: "italic", marginTop: 2 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 18, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  statN: { fontFamily: fonts.serif, fontSize: 26 },
  statL: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
