import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Chip, Sub, Title } from "../components/ui";
import { LANGUAGES, LanguageCode } from "../languages";
import { colors, fonts } from "../theme";
import { Level, Profile } from "../types";

const REASONS = [
  "✈️ Travel",
  "💼 Work or career",
  "🎓 Studies or an exam",
  "🏡 Moving to a German-speaking country",
  "❤️ Family, partner or friends",
  "🎬 Films, music and books",
  "🧠 Keeping my brain busy",
];

const LEVELS: { id: Level; title: string; note: string }[] = [
  { id: "A1", title: "Complete beginner", note: "A1 · I know a few words" },
  { id: "A2", title: "I know the basics", note: "A2 · simple everyday chats" },
  { id: "B1", title: "Intermediate", note: "B1 · I can get by" },
  { id: "B2", title: "Upper intermediate", note: "B2 · I can discuss most things" },
  { id: "C1", title: "Advanced", note: "C1 · polishing and idioms" },
];

const GOALS = [
  { n: 10, label: "Casual", note: "about 3 minutes a day" },
  { n: 20, label: "Regular", note: "about 6 minutes a day" },
  { n: 30, label: "Serious", note: "about 10 minutes a day" },
  { n: 50, label: "Intense", note: "about 15 minutes a day" },
];

type Props = {
  profile: Profile;
  language: LanguageCode;
  onDone: (p: Profile, language: LanguageCode) => void;
};

export default function OnboardingScreen({ profile, language: lang0, onDone }: Props) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile.name);
  const [language, setLanguage] = useState<LanguageCode>(lang0);
  const [reasons, setReasons] = useState<string[]>(profile.reasons);
  const [level, setLevel] = useState<Level>(profile.level);
  const [goal, setGoal] = useState(profile.dailyGoal);
  const langName = LANGUAGES[language].name;

  const steps = [
    {
      ok: name.trim().length > 0,
      body: (
        <>
          <Title>{profile.name ? `Hallo, ${profile.name}!` : "Hallo!"}</Title>
          <Sub>Let's set things up. It takes 30 seconds.</Sub>
          {!profile.name && (
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="What should I call you?"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          )}
          <Text style={styles.q}>What are you learning?</Text>
          <View style={styles.wrap}>
            {(Object.keys(LANGUAGES) as LanguageCode[]).map((c) => (
              <Chip key={c} label={LANGUAGES[c].name} on={language === c} onPress={() => setLanguage(c)} />
            ))}
          </View>
        </>
      ),
    },
    {
      ok: reasons.length > 0,
      body: (
        <>
          <Title>Why {langName}?</Title>
          <Sub>Pick as many as you like. It helps your tutor give better examples.</Sub>
          <View style={styles.wrap}>
            {REASONS.map((r) => (
              <Chip
                key={r}
                label={r}
                on={reasons.includes(r)}
                onPress={() => setReasons((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]))}
              />
            ))}
          </View>
        </>
      ),
    },
    {
      ok: true,
      body: (
        <>
          <Title>How much {langName} do you know?</Title>
          <Sub>No pressure, you can change this later.</Sub>
          <View style={{ gap: 10 }}>
            {LEVELS.map((l) => (
              <Chip key={l.id} label={`${l.title}  ·  ${l.note.split(" · ")[1]}`} on={level === l.id} onPress={() => setLevel(l.id)} />
            ))}
          </View>
        </>
      ),
    },
    {
      ok: true,
      body: (
        <>
          <Title>Daily goal</Title>
          <Sub>How many cards a day? Small and steady beats big and rare.</Sub>
          <View style={{ gap: 10 }}>
            {GOALS.map((g) => (
              <Chip key={g.n} label={`${g.label}: ${g.n} cards  ·  ${g.note}`} on={goal === g.n} onPress={() => setGoal(g.n)} />
            ))}
          </View>
        </>
      ),
    },
    {
      ok: true,
      body: (
        <View style={{ alignItems: "center", gap: 16 }}>
          <Image source={require("../../assets/splash-icon.png")} style={{ width: 160, height: 160 }} />
          <Title>All set, {name.trim()}!</Title>
          <Text style={styles.summary}>
            {language === "de"
              ? `I've added the ${level} words to your cards so you can start right away. Find more in Collections.`
              : "I've added a starter deck so you can begin. Find more in Collections."}
            {"\n\n"}Goal: {goal} cards a day. Tap the 🎙 while studying to ask your tutor anything.
          </Text>
        </View>
      ),
    },
  ];

  const cur = steps[step];
  const last = step === steps.length - 1;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.dots}>
        {steps.map((_, i) => (
          <View key={i} style={[styles.dot, i <= step && { backgroundColor: colors.accent }]} />
        ))}
      </View>
      <View style={{ gap: 14, flex: 1 }}>{cur.body}</View>
      <View style={styles.nav}>
        {step > 0 && !last && <Button kind="ghost" label="Back" onPress={() => setStep(step - 1)} style={{ flex: 1 }} />}
        <Button
          label={last ? "Let's go" : "Next"}
          disabled={!cur.ok}
          style={{ flex: 2 }}
          onPress={() =>
            last
              ? onDone({ ...profile, name: name.trim(), reasons, level, dailyGoal: goal, onboarded: true }, language)
              : setStep(step + 1)
          }
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 24, paddingTop: 56, gap: 24, maxWidth: 560, width: "100%", alignSelf: "center" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { flex: 1, height: 5, borderRadius: 5, backgroundColor: colors.soft },
  q: { color: colors.ink, fontSize: 16, fontWeight: "700", marginTop: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    color: colors.ink,
    fontSize: 16,
  },
  summary: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 26, color: colors.ink, textAlign: "center" },
  nav: { flexDirection: "row", gap: 10 },
});
