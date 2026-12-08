import { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import { LANGUAGES, LanguageCode } from "../languages";
import { colors, fonts, radius } from "../theme";
import { Card } from "../types";

const SWIPE_AT = 110;

type Props = {
  card: Card;
  language: LanguageCode;
  onSwipe: (knewIt: boolean) => void;
};

// Shows the sentence with the target word highlighted.
function Sentence({ sentence, word, articles }: { sentence: string; word: string; articles: string[] }) {
  if (!sentence) return <Text style={styles.sentence}>“{word}”</Text>;
  // "der Regenschirm" -> highlight "Regenschirm"; also catches endings like "Regenschirms".
  const parts0 = word.trim().split(/\s+/);
  const core = parts0.length > 1 && articles.includes(parts0[0].toLowerCase()) ? parts0.slice(1).join(" ") : word.trim();
  const re = new RegExp(`(${core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\wÀ-ÖØ-öø-ÿ]*)`, "i");
  const parts = sentence.split(re);
  return (
    <Text style={styles.sentence}>
      {parts.map((p, i) =>
        re.test(p) ? (
          <Text key={i} style={styles.highlight}>
            {p}
          </Text>
        ) : (
          p
        )
      )}
    </Text>
  );
}

export default function SwipeCard({ card, language, onSwipe }: Props) {
  const lang = LANGUAGES[language];
  const [revealed, setRevealed] = useState(false);
  const pan = useRef(new Animated.ValueXY()).current;
  const width = Dimensions.get("window").width;
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;

  useEffect(() => {
    setRevealed(false);
    pan.setValue({ x: 0, y: 0 });
  }, [card.id]);

  const flyOut = (right: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.timing(pan, {
      toValue: { x: (right ? 1 : -1) * width * 1.3, y: 0 },
      duration: 220,
      useNativeDriver: true,
    }).start(() => onSwipeRef.current(right));
  };

  const responder = useRef(
    PanResponder.create({
      // The whole card handles touches: a tap (finger barely moved) reveals, a drag swipes.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderTerminate: () => {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start();
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 10 && Math.abs(g.dy) < 10) {
          pan.setValue({ x: 0, y: 0 });
          setRevealed((r) => !r);
          return;
        }
        if (g.dx > SWIPE_AT) flyOut(true);
        else if (g.dx < -SWIPE_AT) flyOut(false);
        else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start();
      },
    })
  ).current;

  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ["-12deg", "0deg", "12deg"] });
  const yesOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_AT], outputRange: [0, 1], extrapolate: "clamp" });
  const noOpacity = pan.x.interpolate({ inputRange: [-SWIPE_AT, 0], outputRange: [1, 0], extrapolate: "clamp" });

  return (
    <View style={styles.wrap}>
      <Animated.View
        {...responder.panHandlers}
        style={[styles.card, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
      >
        <Animated.Text pointerEvents="none" style={[styles.stamp, styles.yes, { opacity: yesOpacity }]}>knew it</Animated.Text>
        <Animated.Text pointerEvents="none" style={[styles.stamp, styles.no, { opacity: noOpacity }]}>not yet</Animated.Text>
        <Pressable
          style={styles.speaker}
          hitSlop={12}
          onPress={() => {
            Speech.stop();
            Speech.speak(card.sentence || card.word, { language: lang.voice, rate: 0.9 });
          }}
        >
          <Text style={styles.speakerIcon}>🔊</Text>
        </Pressable>

        <View style={styles.inner} pointerEvents="none">
          <Sentence sentence={card.sentence} word={card.word} articles={lang.articles} />
          <Text style={styles.question}>
            What does <Text style={styles.word}>{card.word}</Text> mean?
          </Text>
          <View style={styles.divider} />
          {revealed ? (
            <Text style={styles.meaning}>{card.meaning}</Text>
          ) : (
            <Text style={styles.hint}>tap to reveal</Text>
          )}
        </View>
      </Animated.View>

      <View style={styles.buttons}>
        <Pressable style={[styles.btn, { borderColor: colors.bad }]} onPress={() => flyOut(false)}>
          <Text style={[styles.btnText, { color: colors.bad }]}>← not yet</Text>
        </Pressable>
        <Pressable style={[styles.btn, { borderColor: colors.good }]} onPress={() => flyOut(true)}>
          <Text style={[styles.btnText, { color: colors.good }]}>knew it →</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center" },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: "#7a5c3e",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  inner: { flex: 1, padding: 28, justifyContent: "center" },
  sentence: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 34, color: colors.ink, textAlign: "center" },
  highlight: { color: colors.accent, fontWeight: "700" },
  question: { marginTop: 28, fontSize: 16, color: colors.muted, textAlign: "center" },
  word: { color: colors.ink, fontWeight: "700" },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 24, marginHorizontal: 40 },
  meaning: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink, textAlign: "center", lineHeight: 30 },
  hint: { fontSize: 14, color: colors.muted, textAlign: "center", letterSpacing: 1 },
  stamp: {
    position: "absolute",
    top: 22,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 2,
    overflow: "hidden",
    zIndex: 2,
  },
  speaker: { position: "absolute", bottom: 18, right: 18, zIndex: 3, padding: 8 },
  speakerIcon: { fontSize: 22, opacity: 0.7 },
  yes: { left: 22, color: colors.good, borderColor: colors.good },
  no: { right: 22, color: colors.bad, borderColor: colors.bad },
  buttons: { flexDirection: "row", justifyContent: "space-between", marginTop: 18, gap: 14 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 1.5, alignItems: "center" },
  btnText: { fontSize: 16, fontWeight: "600" },
});
