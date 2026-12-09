import { useEffect, useRef, useState } from "react";
import { Image } from "expo-image";
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { CardView, useCardView } from "../cloze";
import Pic from "./Pic";
import { say } from "../speech";
import { LANGUAGES, LanguageCode } from "../languages";
import { colors, fonts, radius } from "../theme";
import { Card } from "../types";

const SWIPE_AT = 110;

type Props = {
  card: Card;
  language: LanguageCode;
  tag?: string; // e.g. "A1"
  onSwipe: (knewIt: boolean) => void;
};

/** Splits the German sentence around the gap word. */
function splitAt(sentence: string, gap: string): [string, string, string] | null {
  if (!gap) return null;
  const i = sentence.indexOf(gap);
  if (i < 0) return null;
  return [sentence.slice(0, i), gap, sentence.slice(i + gap.length)];
}

/** English line with the **marked** words in bold. */
function English({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <Text style={styles.english}>
      {parts.map((p, i) => (i % 2 ? <Text key={i} style={styles.englishBold}>{p}</Text> : p))}
    </Text>
  );
}

function Picture({ url }: { url: string | null }) {
  return (
    <View style={styles.picture}>
      <Image
        source={url ? { uri: url } : require("../../assets/logo-round.png")}
        placeholder={require("../../assets/logo-round.png")}
        cachePolicy="disk"
        transition={150}
        contentFit="contain"
        style={url ? styles.pictureImg : styles.pictureLogo}
      />
    </View>
  );
}

function Front({ card, v }: { card: Card; v: CardView }) {
  const parts = splitAt(card.sentence, v.gap);
  return (
    <>
      <Picture url={v.picture} />
      <Text style={styles.title}>{card.meaning}</Text>
      <View style={styles.underline} />
      {parts ? (
        <Text style={styles.german}>
          {parts[0]}
          <Text style={styles.blank}>{" ".repeat(Math.max(4, Math.min(12, parts[1].length)))}</Text>
          {parts[2]}
        </Text>
      ) : (
        <Text style={styles.germanHidden}>The German sentence shows when you flip</Text>
      )}
      {!!v.en && <English text={v.en} />}
      <View style={styles.footer}>
        <Text style={styles.hint}>Think of the word</Text>
        <Text style={styles.hintSmall}>tap to flip</Text>
      </View>
    </>
  );
}

function Back({ card, v }: { card: Card; v: CardView }) {
  const parts = splitAt(card.sentence, v.gap);
  return (
    <>
      <Picture url={v.picture} />
      <Text style={styles.titleDe}>{card.word}</Text>
      <View style={styles.underline} />
      <Text style={styles.meaningSmall}>{card.meaning}</Text>
      {parts ? (
        <Text style={styles.german}>
          {parts[0]}
          <Text style={styles.filled}>{parts[1]}</Text>
          {parts[2]}
        </Text>
      ) : (
        !!card.sentence && <Text style={styles.german}>{card.sentence}</Text>
      )}
      {!!v.en && <English text={v.en} />}
      <View style={styles.footer}>
        <Text style={styles.hintSmall}>swipe right if you knew it, left if not</Text>
      </View>
    </>
  );
}

export default function SwipeCard({ card, language, tag, onSwipe }: Props) {
  const lang = LANGUAGES[language];
  const v = useCardView(card)!;
  const [flipped, setFlipped] = useState(false);
  const pan = useRef(new Animated.ValueXY()).current;
  const flip = useRef(new Animated.Value(0)).current;
  const width = Dimensions.get("window").width;
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;
  const toggleRef = useRef(() => {});

  useEffect(() => {
    setFlipped(false);
    flip.setValue(0);
    pan.setValue({ x: 0, y: 0 });
  }, [card.id]);

  const speak = () => say(card.sentence || card.word, lang.spoken);

  toggleRef.current = () => {
    const to = flipped ? 0 : 1;
    setFlipped(!flipped);
    Haptics.selectionAsync().catch(() => {});
    Animated.timing(flip, { toValue: to, duration: 320, useNativeDriver: true }).start();
    if (to === 1) speak(); // read only the German sentence
  };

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
      // The whole card handles touches: a tap (finger barely moved) flips, a drag swipes.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderTerminate: () => {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start();
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 10 && Math.abs(g.dy) < 10) {
          pan.setValue({ x: 0, y: 0 });
          toggleRef.current();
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
  const frontTurn = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const backTurn = flip.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "360deg"] });
  const frontOpacity = flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity = flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] });

  return (
    <View style={styles.wrap}>
      <View style={styles.stack}>
        {/* two paper sheets peeking out behind the card */}
        <View style={[styles.sheet, styles.sheet2]} />
        <View style={[styles.sheet, styles.sheet1]} />

        <Animated.View
          {...responder.panHandlers}
          style={[styles.cardBox, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
        >
          <Animated.View
            pointerEvents="none"
            style={[styles.face, { opacity: frontOpacity, transform: [{ perspective: 1200 }, { rotateY: frontTurn }] }]}
          >
            <Front card={card} v={v} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.face, { opacity: backOpacity, transform: [{ perspective: 1200 }, { rotateY: backTurn }] }]}
          >
            <Back card={card} v={v} />
          </Animated.View>

          <View pointerEvents="none" style={styles.topRow}>
            <Text style={styles.tag}>{tag ?? ""}</Text>
          </View>
          <Pressable style={styles.speaker} hitSlop={12} onPress={speak}>
            <Pic emoji="🔊" size={26} />
          </Pressable>
          <Animated.Text pointerEvents="none" style={[styles.stamp, styles.yes, { opacity: yesOpacity }]}>knew it</Animated.Text>
          <Animated.Text pointerEvents="none" style={[styles.stamp, styles.no, { opacity: noOpacity }]}>not yet</Animated.Text>
        </Animated.View>
      </View>

      {flipped ? (
        <View style={styles.answerRow}>
          <Pressable style={[styles.round, { borderColor: colors.bad }]} onPress={() => flyOut(false)}>
            <Text style={[styles.roundIcon, { color: colors.bad }]}>✕</Text>
          </Pressable>
          <Pressable style={styles.listen} onPress={speak}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Pic emoji="🔊" size={20} />
              <Text style={styles.listenText}>listen</Text>
            </View>
          </Pressable>
          <Pressable style={[styles.round, { borderColor: colors.good }]} onPress={() => flyOut(true)}>
            <Text style={[styles.roundIcon, { color: colors.good }]}>✓</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.reveal} onPress={() => toggleRef.current()}>
          <Text style={styles.revealText}>Reveal</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center" },
  stack: { flex: 1, marginTop: 6 },
  sheet: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sheet1: { transform: [{ rotate: "1.6deg" }, { translateX: 5 }, { translateY: 4 }], opacity: 0.9 },
  sheet2: { transform: [{ rotate: "-1.8deg" }, { translateX: -5 }, { translateY: 6 }], opacity: 0.7 },
  cardBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: "#7a5c3e",
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
    overflow: "hidden",
  },
  face: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    paddingHorizontal: 26,
    justifyContent: "center",
    paddingTop: 40,
    paddingBottom: 70,
    backfaceVisibility: "hidden",
  },
  topRow: { position: "absolute", top: 16, left: 20, right: 20, flexDirection: "row", justifyContent: "flex-end" },
  tag: { fontFamily: fonts.serif, fontSize: 14, color: colors.muted, letterSpacing: 0.5 },
  picture: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  pictureImg: { width: 104, height: 104 },
  pictureLogo: { width: 92, height: 92, borderRadius: 46, opacity: 0.95 },
  title: { fontFamily: fonts.serif, fontSize: 30, color: colors.ink, textAlign: "center", lineHeight: 38 },
  titleDe: { fontFamily: fonts.serif, fontSize: 34, color: colors.ink, textAlign: "center", lineHeight: 42 },
  underline: { width: 70, height: 3, borderRadius: 2, backgroundColor: colors.gold, marginTop: 8, marginBottom: 22, opacity: 0.8 },
  meaningSmall: { fontSize: 15, color: colors.muted, marginTop: -12, marginBottom: 18, textAlign: "center" },
  german: { fontSize: 20, lineHeight: 30, color: colors.ink, textAlign: "center" },
  germanHidden: { fontSize: 14, color: colors.muted, textAlign: "center", fontStyle: "italic" },
  blank: { textDecorationLine: "underline", color: colors.ink, letterSpacing: 2 },
  filled: { fontWeight: "800", color: colors.accent },
  english: { fontSize: 16, lineHeight: 24, color: colors.muted, textAlign: "center", marginTop: 10 },
  englishBold: { fontWeight: "700", color: colors.ink },
  footer: { position: "absolute", bottom: 22, left: 0, right: 0, alignItems: "center" },
  hint: { fontFamily: fonts.serif, fontSize: 17, color: colors.gold, textAlign: "center" },
  hintSmall: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 4, letterSpacing: 0.5 },
  stamp: {
    position: "absolute",
    top: 16,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 2,
    overflow: "hidden",
    zIndex: 2,
    backgroundColor: colors.card,
  },
  speaker: { position: "absolute", top: 8, left: 12, zIndex: 3, padding: 8 },
  speakerIcon: { fontSize: 20, opacity: 0.65 },
  yes: { left: 60, color: colors.good, borderColor: colors.good },
  no: { right: 60, color: colors.bad, borderColor: colors.bad },
  reveal: {
    marginTop: 22,
    paddingVertical: 16,
    borderRadius: 30,
    backgroundColor: colors.accentSoft,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: "center",
  },
  revealText: { fontFamily: fonts.serif, fontSize: 19, color: colors.ink, letterSpacing: 0.5 },
  answerRow: { marginTop: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  round: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },
  roundIcon: { fontSize: 26, fontWeight: "700" },
  listen: { paddingVertical: 12, paddingHorizontal: 22, borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  listenText: { fontSize: 15, color: colors.ink },
});
