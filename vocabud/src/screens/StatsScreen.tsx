import { ScrollView, StyleSheet, Text, View } from "react-native";
import { allCollections } from "../collections";
import { cardsIn } from "../collections/add";
import { Bar, Panel, Sub, Title } from "../components/ui";
import { LanguageCode } from "../languages";
import { bestStreak, cardStatus, currentStreak, dayKey, lastDays, totals } from "../stats";
import Pic from "../components/Pic";
import { colors, fonts } from "../theme";
import { ActivityLog, Card, Profile } from "../types";

type Props = { cards: Card[]; log: ActivityLog; profile: Profile; language: LanguageCode };

export default function StatsScreen({ cards, log, profile, language }: Props) {
  const streak = currentStreak(log);
  const best = bestStreak(log);
  const today = log[dayKey()]?.reviewed ?? 0;
  const days = lastDays(log, 14);
  const maxDay = Math.max(profile.dailyGoal, ...days.map((d) => d.reviewed), 1);
  const t = totals(log);
  const counts = { new: 0, learning: 0, learned: 0 };
  cards.forEach((c) => counts[cardStatus(c)]++);
  const goalDays = days.filter((d) => d.reviewed >= profile.dailyGoal).length;
  const decks = allCollections().filter((c) => c.language === language)
    .map((col) => {
      const mine = cardsIn(col, cards);
      return { col, mine: mine.length, learned: mine.filter((c) => cardStatus(c) === "learned").length };
    })
    .filter((d) => d.mine > 0);
  const own = cards.filter((c) => c.deck === "my-csv" || !c.deck);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Your progress</Title>
      <Sub>Keep the flame going</Sub>

      <View style={styles.row}>
        <Big pic="🔥" n={`${streak}`} label="day streak" />
        <Big pic="🏆" n={`${best}`} label="best streak" />
        <Big pic="🎯" n={`${Math.min(today, profile.dailyGoal)}/${profile.dailyGoal}`} label="today" />
      </View>

      <Panel style={{ gap: 12 }}>
        <View style={styles.between}>
          <Text style={styles.h}>Last 14 days</Text>
          <Text style={styles.small}>goal hit {goalDays}×</Text>
        </View>
        <View style={styles.chart}>
          <View style={[styles.goalLine, { bottom: (profile.dailyGoal / maxDay) * 110 }]} />
          {days.map((d) => (
            <View key={d.key} style={styles.col}>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(3, (d.reviewed / maxDay) * 110),
                    backgroundColor: d.reviewed >= profile.dailyGoal ? colors.good : d.reviewed ? colors.accent : colors.soft,
                  },
                ]}
              />
              <Text style={[styles.dayLabel, d.key === dayKey() && { color: colors.ink, fontWeight: "800" }]}>{d.label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.small}>Dashed line = your daily goal of {profile.dailyGoal} cards.</Text>
      </Panel>

      <Panel style={{ gap: 12 }}>
        <Text style={styles.h}>Your words</Text>
        <Bar value={cards.length ? counts.learned / cards.length : 0} color={colors.good} height={12} />
        <View style={styles.row}>
          <Small n={cards.length} label="total" color={colors.ink} />
          <Small n={counts.new} label="new" color={colors.muted} />
          <Small n={counts.learning} label="learning" color={colors.accent} />
          <Small n={counts.learned} label="learned" color={colors.good} />
        </View>
      </Panel>

      <Panel style={{ gap: 8 }}>
        <Text style={styles.h}>All-time</Text>
        <Line label="Cards reviewed" value={t.reviewed} />
        <Line label="Knew it" value={`${t.accuracy}%`} />
        <Line label="Days studied" value={Object.values(log).filter((d) => d.reviewed > 0).length} />
      </Panel>

      {(decks.length > 0 || own.length > 0) && (
        <Panel style={{ gap: 14 }}>
          <Text style={styles.h}>By collection</Text>
          {decks.map(({ col, mine, learned }) => (
            <View key={col.id} style={{ gap: 6 }}>
              <View style={styles.between}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                  <Pic emoji={col.emoji} size={22} />
                  <Text style={styles.deck}>{col.title}</Text>
                </View>
                <Text style={styles.small}>
                  {learned}/{col.words.length}
                </Text>
              </View>
              <Bar value={learned / col.words.length} color={colors.good} />
              {mine < col.words.length && <Text style={styles.tiny}>{col.words.length - mine} words not added yet</Text>}
            </View>
          ))}
          {own.length > 0 && (
            <View style={{ gap: 6 }}>
              <View style={styles.between}>
                <Text style={styles.deck}>📄 My own words</Text>
                <Text style={styles.small}>
                  {own.filter((c) => cardStatus(c) === "learned").length}/{own.length}
                </Text>
              </View>
              <Bar value={own.filter((c) => cardStatus(c) === "learned").length / own.length} color={colors.good} />
            </View>
          )}
        </Panel>
      )}
      <Text style={styles.tiny}>A word counts as learned after you know it 3 times in a row, days apart.</Text>
    </ScrollView>
  );
}

const Big = ({ n, label, pic }: { n: string; label: string; pic: string }) => (
  <View style={styles.big}>
    <Pic emoji={pic} size={30} />
    <Text style={styles.bigN}>{n}</Text>
    <Text style={styles.small}>{label}</Text>
  </View>
);
const Small = ({ n, label, color }: { n: number; label: string; color: string }) => (
  <View style={{ flex: 1, alignItems: "center" }}>
    <Text style={[styles.smallN, { color }]}>{n}</Text>
    <Text style={styles.small}>{label}</Text>
  </View>
);
const Line = ({ label, value }: { label: string; value: string | number }) => (
  <View style={styles.between}>
    <Text style={styles.lineL}>{label}</Text>
    <Text style={styles.lineV}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  page: { padding: 22, paddingTop: 56, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" },
  row: { flexDirection: "row", gap: 10 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  big: { flex: 1, backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, paddingVertical: 14, alignItems: "center", gap: 2 },
  bigN: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  h: { fontSize: 16, fontWeight: "700", color: colors.ink },
  small: { color: colors.muted, fontSize: 12 },
  tiny: { color: colors.muted, fontSize: 12 },
  smallN: { fontFamily: fonts.serif, fontSize: 22 },
  chart: { height: 132, flexDirection: "row", alignItems: "flex-end", gap: 4, paddingBottom: 18 },
  goalLine: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: colors.muted, marginBottom: 18 },
  col: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" },
  bar: { width: "70%", borderRadius: 4 },
  dayLabel: { position: "absolute", bottom: -16, fontSize: 10, color: colors.muted },
  deck: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  lineL: { color: colors.ink, fontSize: 15 },
  lineV: { color: colors.ink, fontSize: 15, fontWeight: "700" },
});
