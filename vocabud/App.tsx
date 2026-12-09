import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, BackHandler, Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as NavigationBar from "expo-navigation-bar";
import { scheduleReminders, welcome } from "./src/notify";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TabBar, { Tab } from "./src/components/TabBar";
import HomeScreen from "./src/screens/HomeScreen";
import StudyScreen from "./src/screens/StudyScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import CollectionsScreen from "./src/screens/CollectionsScreen";
import CollectionDetailScreen from "./src/screens/CollectionDetailScreen";
import StatsScreen from "./src/screens/StatsScreen";
import LoginScreen from "./src/screens/LoginScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import { LEVEL_DECK, findCollection } from "./src/collections";
import { cardsFrom } from "./src/collections/add";
import { signOutGoogle } from "./src/auth";
import {
  loadCards, loadLog, loadProfile, loadSettings, saveCards, saveLog, saveProfile, saveSettings,
} from "./src/storage";
import { dueCards, shuffle } from "./src/srs";
import { recordReview } from "./src/stats";
import { colors } from "./src/theme";
import { ActivityLog, Card, Profile, Settings } from "./src/types";

SplashScreen.preventAutoHideAsync().catch(() => {});

type Overlay = { name: "study"; queue: Card[] } | { name: "collection"; id: string } | null;

// Full screen: hide Android's back / home / recents bar. Swipe up from the bottom edge to show it briefly.
function hideNavBar() {
  if (Platform.OS === "android") NavigationBar.setVisibilityAsync("hidden").catch(() => {});
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [log, setLog] = useState<ActivityLog>({});
  const [tab, setTab] = useState<Tab>("home");
  const [overlay, setOverlay] = useState<Overlay>(null);

  useEffect(() => {
    hideNavBar();
    // Android shows the bar again after the keyboard or another app, so hide it again on return.
    const sub = AppState.addEventListener("change", (s) => s === "active" && hideNavBar());
    const vis =
      Platform.OS === "android"
        ? NavigationBar.addVisibilityListener(({ visibility }) => {
            if (visibility === "visible") setTimeout(hideNavBar, 3000);
          })
        : null;
    return () => {
      sub.remove();
      vis?.remove();
    };
  }, []);

  useEffect(() => {
    Promise.all([loadCards(), loadSettings(), loadProfile(), loadLog()]).then(([c, s, p, l]) => {
      setCards(c);
      setSettings(s);
      setProfile(p);
      setLog(l);
      SplashScreen.hideAsync().catch(() => {});
      // Each time the app opens, the next practice reminder moves to 4 hours from now.
      if (p.onboarded) scheduleReminders(p.name);
    });
  }, []);

  // Android back button: close the open screen, then go back to Home, then leave the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (overlay) {
        setOverlay(null);
        return true;
      }
      if (tab !== "home") {
        setTab("home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [overlay, tab]);

  if (!cards || !settings || !profile) {
    return (
      <View style={[styles.root, { justifyContent: "center" }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const updateCards = (next: Card[]) => {
    setCards(next);
    saveCards(next);
  };
  const updateProfile = (p: Profile) => {
    setProfile(p);
    saveProfile(p);
  };
  const updateSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  // 1. Sign in
  if (!profile.signedIn && !profile.skippedLogin) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <LoginScreen
          onSignedIn={(u) =>
            updateProfile({
              ...profile, signedIn: true, skippedLogin: false, googleId: u.id, name: u.name, email: u.email, photo: u.photo,
            })
          }
          onSkip={() => updateProfile({ ...profile, skippedLogin: true })}
        />
      </View>
    );
  }

  // 2. Welcome questions
  if (!profile.onboarded) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <OnboardingScreen
          profile={profile}
          language={settings.language}
          onDone={(p, language) => {
            updateSettings({ ...settings, language });
            updateProfile(p);
            const starter = findCollection(language === "de" ? LEVEL_DECK[p.level] : "en-slang");
            if (starter) updateCards([...cards, ...cardsFrom(starter, cards)]);
            setTab("home");
            welcome(p.name);
          }}
        />
      </View>
    );
  }

  const startStudy = (queue: Card[]) => setOverlay({ name: "study", queue });
  const studyGoal = Math.max(profile.dailyGoal, 20);

  let body;
  if (overlay?.name === "study") {
    body = (
      <StudyScreen
        initialQueue={overlay.queue}
        settings={settings}
        level={settings.language === "de" ? profile.level : undefined}
        onReview={(card, knewIt, becameLearned) => {
          setCards((prev) => {
            const next = (prev ?? []).map((c) => (c.id === card.id ? card : c));
            saveCards(next);
            return next;
          });
          setLog((prev) => {
            const next = recordReview(prev, knewIt, becameLearned);
            saveLog(next);
            return next;
          });
        }}
        onBack={() => setOverlay(null)}
        onSettings={() => {
          setOverlay(null);
          setTab("profile");
        }}
      />
    );
  } else if (overlay?.name === "collection") {
    body = (
      <CollectionDetailScreen
        id={overlay.id}
        cards={cards}
        onBack={() => setOverlay(null)}
        onAddCards={(added) => updateCards([...cards, ...added])}
        onRemove={(ids) => {
          const drop = new Set(ids);
          updateCards(cards.filter((c) => !drop.has(c.id)));
        }}
        onStudyDeck={(deck) => {
          const due = dueCards(deck);
          startStudy((due.length ? due : shuffle(deck)).slice(0, studyGoal));
        }}
      />
    );
  } else if (tab === "home") {
    body = (
      <HomeScreen
        cards={cards}
        profile={profile}
        log={log}
        language={settings.language}
        onStudy={(practiceAll) => startStudy(practiceAll ? shuffle(cards).slice(0, 20) : dueCards(cards).slice(0, studyGoal))}
        onCollections={() => setTab("collections")}
      />
    );
  } else if (tab === "collections") {
    body = (
      <CollectionsScreen
        cards={cards}
        language={settings.language}
        onOpen={(id) => setOverlay({ name: "collection", id })}
        onAddCards={(added) => updateCards([...cards, ...added])}
      />
    );
  } else if (tab === "stats") {
    body = <StatsScreen cards={cards} log={log} profile={profile} language={settings.language} />;
  } else {
    body = (
      <SettingsScreen
        settings={settings}
        profile={profile}
        onSave={updateSettings}
        onProfile={updateProfile}
        onSignOut={async () => {
          await signOutGoogle();
          // Back to the sign-in screen. Words, progress and answers stay on the phone.
          updateProfile({ ...profile, signedIn: false, skippedLogin: false, googleId: undefined, email: undefined, photo: null });
        }}
        onDeleteAll={() => updateCards([])}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>{body}</View>
      {overlay?.name !== "study" && (
        <TabBar
          tab={tab}
          onChange={(t) => {
            setOverlay(null);
            setTab(t);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
