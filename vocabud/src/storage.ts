import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Card, Settings } from "./types";

const CARDS_KEY = "vocabud.cards.v1";
const SETTINGS_KEY = "vocabud.settings.v1";
const API_KEY = "vocabud.apikey";

export const DEFAULT_MODEL = "claude-opus-5-5";

export async function loadCards(): Promise<Card[]> {
  const raw = await AsyncStorage.getItem(CARDS_KEY);
  return raw ? (JSON.parse(raw) as Card[]) : [];
}

export async function saveCards(cards: Card[]): Promise<void> {
  await AsyncStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  const base = raw ? JSON.parse(raw) : {};
  const apiKey = (await SecureStore.getItemAsync(API_KEY)) ?? "";
  return { model: DEFAULT_MODEL, speakAnswers: true, ...base, apiKey };
}

export async function saveSettings(s: Settings): Promise<void> {
  const { apiKey, ...rest } = s;
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(rest));
  // The API key lives in the phone's encrypted keystore, not plain storage.
  if (apiKey) await SecureStore.setItemAsync(API_KEY, apiKey);
  else await SecureStore.deleteItemAsync(API_KEY);
}
