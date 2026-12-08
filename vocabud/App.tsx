import { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import HomeScreen from "./src/screens/HomeScreen";
import StudyScreen from "./src/screens/StudyScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import CollectionsScreen from "./src/screens/CollectionsScreen";
import { loadCards, loadSettings, saveCards, saveSettings } from "./src/storage";
import { dueCards, shuffle } from "./src/srs";
import { colors } from "./src/theme";
import { Card, Settings } from "./src/types";

type Screen = { name: "home" } | { name: "study"; queue: Card[] } | { name: "settings"; from: Screen } | { name: "collections" };

export default function App() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "home" });

  useEffect(() => {
    loadCards().then(setCards);
    loadSettings().then(setSettings);
  }, []);

  // Android back button goes to the previous screen instead of closing the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen.name === "home") return false;
      setScreen(screen.name === "settings" ? screen.from : { name: "home" });
      return true;
    });
    return () => sub.remove();
  }, [screen]);

  function updateCards(next: Card[]) {
    setCards(next);
    saveCards(next);
  }

  if (!cards || !settings) {
    return (
      <View style={[styles.root, { justifyContent: "center" }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {screen.name === "home" && (
        <HomeScreen
          cards={cards}
          language={settings.language}
          onAddCards={(added) => updateCards([...cards, ...added])}
          onClear={() => updateCards([])}
          onStudy={(practiceAll) => {
            const queue = practiceAll ? shuffle(cards).slice(0, 20) : dueCards(cards).slice(0, 30);
            setScreen({ name: "study", queue });
          }}
          onSettings={() => setScreen({ name: "settings", from: screen })}
          onCollections={() => setScreen({ name: "collections" })}
        />
      )}
      {screen.name === "collections" && (
        <CollectionsScreen
          cards={cards}
          language={settings.language}
          onAddCards={(added) => updateCards([...cards, ...added])}
          onBack={() => setScreen({ name: "home" })}
        />
      )}
      {screen.name === "study" && (
        <StudyScreen
          initialQueue={screen.queue}
          settings={settings}
          onUpdateCard={(card) => setCards((prev) => {
            const next = (prev ?? []).map((c) => (c.id === card.id ? card : c));
            saveCards(next);
            return next;
          })}
          onBack={() => setScreen({ name: "home" })}
          onSettings={() => setScreen({ name: "settings", from: screen })}
        />
      )}
      {screen.name === "settings" && (
        <SettingsScreen
          settings={settings}
          onSave={(s) => {
            setSettings(s);
            saveSettings(s);
          }}
          onBack={() => setScreen(screen.from)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
