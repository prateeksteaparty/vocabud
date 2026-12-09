import { Collection } from "./collections/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { ActivityLog, Card, Profile, Settings } from "./types";
import { DEFAULT_MODEL, MODELS } from "./ai";
import { DEFAULT_LANGUAGE } from "./languages";

const CARDS_KEY = "vocabud.cards.v1";
const SETTINGS_KEY = "vocabud.settings.v1";
const PROFILE_KEY = "vocabud.profile.v1";
const LOG_KEY = "vocabud.activity.v1";
const API_KEY = "vocabud.geminikey";

export const EMPTY_PROFILE: Profile = {
  signedIn: false,
  name: "",
  onboarded: false,
  reasons: [],
  level: "A1",
  dailyGoal: 20,
};

async function getJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
}

export async function loadCards(): Promise<Card[]> {
  const raw = await AsyncStorage.getItem(CARDS_KEY);
  return raw ? (JSON.parse(raw) as Card[]) : [];
}

export async function saveCards(cards: Card[]): Promise<void> {
  await AsyncStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

export const loadProfile = () => getJson<Profile>(PROFILE_KEY, EMPTY_PROFILE);
export const saveProfile = (p: Profile) => AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(p));

export async function loadLog(): Promise<ActivityLog> {
  const raw = await AsyncStorage.getItem(LOG_KEY);
  return raw ? JSON.parse(raw) : {};
}
export const saveLog = (l: ActivityLog) => AsyncStorage.setItem(LOG_KEY, JSON.stringify(l));

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  const base = raw ? JSON.parse(raw) : {};
  const apiKey = (await SecureStore.getItemAsync(API_KEY)) ?? "";
  const settings = { language: DEFAULT_LANGUAGE, model: DEFAULT_MODEL, speakAnswers: true, ...base, apiKey };
  if (!MODELS.some((m) => m.id === settings.model)) settings.model = DEFAULT_MODEL;
  return settings;
}

export async function saveSettings(s: Settings): Promise<void> {
  const { apiKey, ...rest } = s;
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(rest));
  // The API key lives in the phone's encrypted keystore, not plain storage.
  if (apiKey) await SecureStore.setItemAsync(API_KEY, apiKey);
  else await SecureStore.deleteItemAsync(API_KEY);
}

// ---- Collections the user made
const MY_COLS = "vocabud.mycollections.v1";
export async function loadMyCollections(): Promise<Collection[]> {
  try {
    const raw = await AsyncStorage.getItem(MY_COLS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
export const saveMyCollections = (list: Collection[]) => AsyncStorage.setItem(MY_COLS, JSON.stringify(list)).catch(() => {});
