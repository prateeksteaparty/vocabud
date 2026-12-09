import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { signInWithGoogle, GoogleUser } from "../auth";
import { colors, fonts } from "../theme";

type Props = {
  onSignedIn: (user: GoogleUser) => void;
  onSkip: () => void;
};

export default function LoginScreen({ onSignedIn, onSkip }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setProblem(null);
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) return onSignedIn(res.user);
    if (res.reason === "cancelled") return;
    if (res.reason === "not-configured")
      setProblem("Google sign-in isn't switched on for this build yet. You can carry on without it for now.");
    else if (res.reason === "no-play-services")
      setProblem("This device doesn't have Google Play services, so Google sign-in can't work here.");
    else setProblem(`Sign-in didn't work${res.message ? `: ${res.message}` : "."} Check your internet and try again.`);
  }

  return (
    <View style={styles.page}>
      <View style={styles.center}>
        <Image source={require("../../assets/logo-round.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.brand}>VocaBuddy</Text>
        <Text style={styles.tag}>Your cosy little vocab buddy.{"\n"}A few cards a day, no subscriptions.</Text>
      </View>

      <View style={styles.bottom}>
        <Pressable style={({ pressed }) => [styles.google, pressed && { opacity: 0.85 }]} onPress={go} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <>
              <Text style={styles.g}>G</Text>
              <Text style={styles.googleText}>Continue with Google</Text>
            </>
          )}
        </Pressable>
        {problem && (
          <>
            <Text style={styles.problem}>{problem}</Text>
            <Pressable onPress={onSkip} hitSlop={10}>
              <Text style={styles.skip}>Continue without signing in</Text>
            </Pressable>
          </>
        )}
        <Text style={styles.small}>We only use your name and photo to personalise the app. Your words stay on this phone.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 28, paddingTop: 80, justifyContent: "space-between" },
  center: { alignItems: "center", gap: 24 },
  logo: { width: 190, height: 190, borderRadius: 95, marginBottom: 18 },
  brand: { fontFamily: fonts.serif, fontSize: 40, color: colors.ink, marginBottom: 6 },
  tag: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28, color: colors.ink, textAlign: "center" },
  bottom: { gap: 14, paddingBottom: 20, width: "100%", maxWidth: 440, alignSelf: "center" },
  google: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    elevation: 2,
  },
  g: { fontSize: 20, fontWeight: "800", color: "#4285F4" },
  googleText: { fontSize: 16, fontWeight: "700", color: colors.ink },
  problem: { color: colors.ink, fontSize: 14, lineHeight: 20, textAlign: "center" },
  skip: { color: colors.accent, fontWeight: "700", textAlign: "center", fontSize: 15 },
  small: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: "center" },
});
