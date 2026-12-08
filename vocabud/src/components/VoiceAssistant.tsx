import { ComponentRef, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as Speech from "expo-speech";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { askTutor, Turn } from "../ai";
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
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [thinking, setThinking] = useState(false);
  const [history, setHistory] = useState<Turn[]>([]);
  const [typed, setTyped] = useState("");
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const finalText = useRef("");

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

  async function ask(question: string) {
    if (!settings.apiKey) {
      setHistory((h) => [...h, { role: "assistant", content: "Add your free Gemini key in Settings first, then ask me anything." }]);
      return;
    }
    Speech.stop();
    const before = history;
    setHistory([...before, { role: "user", content: question }]);
    setThinking(true);
    const answer = await askTutor({ apiKey: settings.apiKey, model: settings.model, language: settings.language, level, card, history: before, question });
    setThinking(false);
    setHistory([...before, { role: "user", content: question }, { role: "assistant", content: answer }]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    if (settings.speakAnswers) Speech.speak(answer, { language: "en-GB", rate: 0.95 });
  }

  async function toggleMic() {
    if (listening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    Speech.stop();
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setHistory((h) => [...h, { role: "assistant", content: "I need microphone permission to hear you." }]);
      return;
    }
    ExpoSpeechRecognitionModule.start({ lang: "en-GB", interimResults: true, continuous: false });
  }

  function sendTyped() {
    const q = typed.trim();
    if (!q) return;
    setTyped("");
    ask(q);
  }

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.title}>Ask your tutor</Text>
        <Pressable onPress={() => { Speech.stop(); onClose(); }} hitSlop={12}>
          <Text style={styles.close}>close</Text>
        </Pressable>
      </View>

      <ScrollView ref={scroll} style={styles.chat} contentContainerStyle={{ paddingBottom: 8 }}>
        {history.length === 0 && (
          <Text style={styles.empty}>
            {card
              ? `Tap the mic and ask something like “How do I use ${card.word} in a sentence?” or “Is it der, die or das?”`
              : "Tap the mic and ask about any word."}
          </Text>
        )}
        {history.map((t, i) => (
          <Pressable
            key={i}
            onPress={() => t.role === "assistant" && Speech.speak(t.content, { language: "en-GB", rate: 0.95 })}
            style={[styles.bubble, t.role === "user" ? styles.me : styles.them]}
          >
            <Text style={styles.bubbleText}>{t.content}</Text>
          </Pressable>
        ))}
        {thinking && <ActivityIndicator color={colors.accent} style={{ marginTop: 8 }} />}
        {!!partial && <Text style={styles.partial}>{partial}…</Text>}
      </ScrollView>

      {!settings.apiKey && (
        <Pressable onPress={onOpenSettings}>
          <Text style={styles.link}>Set up your AI key →</Text>
        </Pressable>
      )}

      <View style={styles.row}>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          onSubmitEditing={sendTyped}
          placeholder="or type a question"
          placeholderTextColor={colors.muted}
          style={styles.input}
          returnKeyType="send"
        />
        <Pressable onPress={toggleMic} style={[styles.mic, listening && styles.micOn]}>
          <Text style={styles.micIcon}>{listening ? "■" : "🎙"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "60%",
    backgroundColor: colors.card,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    paddingBottom: 28,
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 20,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  title: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink },
  close: { color: colors.muted, fontSize: 15 },
  chat: { flexGrow: 0, minHeight: 80 },
  empty: { color: colors.muted, fontSize: 15, lineHeight: 22, marginVertical: 10 },
  bubble: { padding: 12, borderRadius: 16, marginVertical: 4, maxWidth: "88%" },
  me: { alignSelf: "flex-end", backgroundColor: colors.soft },
  them: { alignSelf: "flex-start", backgroundColor: "#F3EBDD" },
  bubbleText: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  partial: { color: colors.muted, fontStyle: "italic", marginTop: 6, alignSelf: "flex-end" },
  link: { color: colors.accent, fontWeight: "600", marginVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.ink,
    fontSize: 15,
  },
  mic: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  micOn: { backgroundColor: colors.bad },
  micIcon: { fontSize: 22, color: "#fff" },
});
