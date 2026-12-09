import { ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { askTutor, Segment, segmentsToText, Turn } from "../ai";
import { LANGUAGES } from "../languages";
import { saySegments, stopSpeaking } from "../speech";
import { colors, fonts, radius } from "../theme";
import { Card, Settings } from "../types";

type Props = {
  level?: string;
  card: Card | null;
  settings: Settings;
  onClose: () => void;
  onOpenSettings: () => void;
};

export default function VoiceAssistant({ level, card, settings, onClose, onOpenSettings }: Props) {
  const insets = useSafeAreaInsets();
  const lang = LANGUAGES[settings.language];
  const [micLang, setMicLang] = useState<"en" | "target">("en");
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [thinking, setThinking] = useState(false);
  const [history, setHistory] = useState<Turn[]>([]);
  const [typed, setTyped] = useState("");
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const finalText = useRef("");
  const micReady = useRef(false);
  const onDevice = useRef<string[]>([]);

  // Ask for the mic and look up offline speech models once, up front, so a tap starts listening at once.
  useEffect(() => {
    if (Platform.OS === "web") return;
    ExpoSpeechRecognitionModule.requestPermissionsAsync()
      .then((p) => (micReady.current = p.granted))
      .catch(() => {});
    try {
      if (ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
        ExpoSpeechRecognitionModule.getSupportedLocales({})
          .then((r) => (onDevice.current = r.installedLocales.map((l) => l.toLowerCase())))
          .catch(() => {});
      }
    } catch {}
  }, []);

  const quick = card
    ? settings.language === "de"
      ? [
          `What does "${card.word}" mean?`,
          `Is it der, die or das, and what's the plural?`,
          `Give me two easy example sentences with "${card.word}".`,
          `Translate this sentence word by word: "${card.sentence}"`,
        ]
      : [`What does "${card.word}" mean?`, `Give me two example sentences with "${card.word}".`, `Is "${card.word}" formal or slang?`]
    : [];

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("result", (e) => {
    const text = e.results[0]?.transcript ?? "";
    setPartial(text);
    if (e.isFinal) finalText.current = text;
  });
  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    const q = finalText.current.trim();
    finalText.current = "";
    setPartial("");
    if (q) ask(q);
  });
  useSpeechRecognitionEvent("error", (e) => {
    setListening(false);
    setPartial("");
    if (e.error !== "no-speech" && e.error !== "aborted") {
      setHistory((h) => [...h, { role: "assistant", content: `(Mic problem: ${e.message})` }]);
    }
  });

  const say = (content: string) => setHistory((h) => [...h, { role: "assistant", content }]);

  async function ask(question: string) {
    if (!settings.apiKey) return say("Add your free Gemini key in Profile first, then ask me anything.");
    stopSpeaking();
    const before = history;
    setHistory([...before, { role: "user", content: question }]);
    setThinking(true);
    const segs: Segment[] = await askTutor({
      apiKey: settings.apiKey, model: settings.model, language: settings.language, level, card, history: before, question,
    });
    setThinking(false);
    setHistory([...before, { role: "user", content: question }, { role: "assistant", content: segmentsToText(segs), segments: segs }]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    if (settings.speakAnswers) saySegments(segs);
  }

  async function toggleMic() {
    if (listening) return ExpoSpeechRecognitionModule.stop();
    stopSpeaking();
    setListening(true); // show it straight away; the recogniser catches up in a few ms
    if (!micReady.current) {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      micReady.current = perm.granted;
      if (!perm.granted) {
        setListening(false);
        return say("I need microphone permission to hear you.");
      }
    }
    // Hint the recogniser with the words on screen, so it hears "Erfahrung" instead of "Kindle".
    const hints = card
      ? [card.word, ...card.word.split(/\s+/), ...card.sentence.split(/[\s.,!?;:"]+/)].filter((w) => w.length > 2).slice(0, 40)
      : [];
    const locale = micLang === "en" ? "en-GB" : lang.voice;
    // The offline model starts and answers much faster than the online one, when it's installed.
    const offline = onDevice.current.some((l) => l.replace("_", "-") === locale.toLowerCase());
    ExpoSpeechRecognitionModule.start({
      lang: locale,
      requiresOnDeviceRecognition: offline,
      androidIntentOptions: {
        EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 900,
        EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 700,
      },
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
      contextualStrings: hints,
    });
  }

  function sendTyped() {
    const q = typed.trim();
    if (!q) return;
    setTyped("");
    ask(q);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.wrap} pointerEvents="box-none">
      <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Ask your tutor</Text>
          <Pressable
            onPress={() => {
              stopSpeaking();
              onClose();
            }}
            hitSlop={12}
          >
            <Text style={styles.close}>close</Text>
          </Pressable>
        </View>

        <ScrollView ref={scroll} style={styles.chat} contentContainerStyle={{ paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
          {history.length === 0 && quick.length > 0 && (
            <View style={styles.quick}>
              {quick.map((q) => (
                <Pressable key={q} style={styles.quickChip} onPress={() => ask(q)}>
                  <Text style={styles.quickText} numberOfLines={2}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {history.map((t, i) =>
            t.role === "user" ? (
              <View key={i} style={[styles.bubble, styles.me]}>
                <Text style={styles.bubbleText}>{t.content}</Text>
              </View>
            ) : (
              <Pressable key={i} onPress={() => t.segments && saySegments(t.segments)} style={[styles.bubble, styles.them]}>
                <Text style={styles.bubbleText}>
                  {(t.segments ?? [{ lang: "en", text: t.content }]).map((s, j) => (
                    <Text key={j} style={s.lang === "de" && settings.language === "de" ? styles.de : undefined}>
                      {s.text}{" "}
                    </Text>
                  ))}
                </Text>
                {t.segments && <Text style={styles.replay}>🔊 tap to hear again</Text>}
              </Pressable>
            )
          )}
          {thinking && <ActivityIndicator color={colors.accent} style={{ marginTop: 8 }} />}
          {!!partial && <Text style={styles.partial}>{partial}…</Text>}
        </ScrollView>

        {!settings.apiKey && (
          <Pressable onPress={onOpenSettings}>
            <Text style={styles.link}>Set up your free AI key →</Text>
          </Pressable>
        )}

        <View style={styles.row}>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={sendTyped}
            placeholder="type a question…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="send"
          />
          {settings.language === "de" && (
            <Pressable onPress={() => setMicLang((m) => (m === "en" ? "target" : "en"))} style={styles.langBtn} hitSlop={6}>
              <Text style={styles.langText}>{micLang === "en" ? "EN" : "DE"}</Text>
            </Pressable>
          )}
          <Pressable onPress={toggleMic} style={[styles.mic, listening && styles.micOn]}>
            <Text style={styles.micIcon}>{listening ? "■" : "🎙"}</Text>
          </Pressable>
        </View>
        {settings.language === "de" && (
          <Text style={styles.hint}>Mic listens in {micLang === "en" ? "English" : "German"}. Tap EN/DE to switch.</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0, top: 0, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "70%",
    backgroundColor: colors.card,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 20,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  title: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink },
  close: { color: colors.muted, fontSize: 15 },
  chat: { flexGrow: 0, minHeight: 60 },
  quick: { gap: 8, marginVertical: 6 },
  quickChip: { backgroundColor: colors.accentSoft, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  quickText: { color: colors.ink, fontSize: 14 },
  bubble: { padding: 12, borderRadius: 16, marginVertical: 4, maxWidth: "90%" },
  me: { alignSelf: "flex-end", backgroundColor: colors.soft },
  them: { alignSelf: "flex-start", backgroundColor: "#F3EBDD" },
  bubbleText: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  de: { color: colors.accent, fontWeight: "700" },
  replay: { color: colors.muted, fontSize: 11, marginTop: 6 },
  partial: { color: colors.muted, fontStyle: "italic", marginTop: 6, alignSelf: "flex-end" },
  link: { color: colors.accent, fontWeight: "600", marginVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  input: { flex: 1, backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, color: colors.ink, fontSize: 15 },
  langBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  langText: { fontWeight: "800", color: colors.ink, fontSize: 13 },
  mic: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  micOn: { backgroundColor: colors.bad },
  micIcon: { fontSize: 22, color: "#fff" },
  hint: { color: colors.muted, fontSize: 11, marginTop: 6, textAlign: "right" },
});
