import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>
            {language === "de" ? greeting() : "Hello"}, {profile.name || "friend"}
          </Text>
          <Text style={styles.sub}>Learning {LANGUAGES[language].name} · level {profile.level}</Text>
        </View>
        <View style={styles.streak}>
          <Text style={styles.streakN}>🔥 {streak}</Text>
          <Text style={styles.streakL}>day streak</Text>
        </View>
      </View>

      <Panel style={{ gap: 12 }}>
        <View style={styles.row}>
          <Text style={styles.panelTitle}>Today's goal</Text>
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
          <Image source={require("../../assets/splash-icon.png")} style={{ width: 110, height: 110 }} />
          <Text style={styles.emptyText}>No words yet. Pick a collection to get started!</Text>
          <Button label="📚 Browse collections" onPress={onCollections} style={{ alignSelf: "stretch" }} />
        </Panel>
      ) : (
        <>
          <Pressable style={({ pressed }) => [styles.study, pressed && { opacity: 0.9 }]} onPress={() => onStudy(due === 0)}>
            <Text style={styles.studyText}>{due > 0 ? `Study now · ${due} due` : "Practise anyway"}</Text>
            <Text style={styles.studySub}>
              {due > 0 ? "Swipe right if you know it, left if not" : "Nothing due. Nice work! Here's a random mix."}
            </Text>
          </Pressable>

          <View style={styles.stats}>
            <Stat n={counts.new} label="new" color={colors.muted} />
            <Stat n={counts.learning} label="learning" color={colors.accent} />
            <Stat n={counts.learned} label="learned" color={colors.good} />
          </View>

          <Button kind="secondary" label="📚 Add more words" onPress={onCollections} />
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
  hello: { fontFamily: fonts.serif, fontSize: 30, color: colors.ink },
  sub: { color: colors.muted, fontSize: 14, marginTop: 2 },
  streak: { alignItems: "center", backgroundColor: colors.card, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line },
  streakN: { fontSize: 20, fontWeight: "800", color: colors.ink },
  streakL: { fontSize: 11, color: colors.muted },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  panelTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
  panelNum: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  note: { color: colors.muted, fontSize: 13 },
  emptyText: { color: colors.ink, fontSize: 16, textAlign: "center" },
  study: { backgroundColor: colors.accent, borderRadius: 22, paddingVertical: 22, alignItems: "center", gap: 4 },
  studyText: { color: "#fff", fontSize: 20, fontWeight: "800" },
  studySub: { color: "#fff", opacity: 0.9, fontSize: 13 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 18, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  statN: { fontFamily: fonts.serif, fontSize: 26 },
  statL: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
