import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Local reminders only: no server, no account. A welcome note when you sign up, then a
// "come practise" nudge every 4 hours, skipping the night (22:00 to 08:00).

const EVERY_H = 4;
const DAYS_AHEAD = 3;

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

const NUDGES = [
  ["Time for a few cards ☕", "Five minutes of German now beats an hour on Sunday."],
  ["Your words miss you 🧡", "A quick round keeps your streak alive."],
  ["Kurze Pause? 🌿", "Flip a few cards while the kettle boils."],
  ["Ready for a round?", "Some of your words are waiting to come back."],
  ["Wie geht's? 👋", "Practise a few sentences with VocaBuddy."],
  ["Little and often 🌱", "Ten cards now, and they'll stick for good."],
  ["Gap-fill time ✏️", "Can you remember the missing words today?"],
];

async function ready(ask: boolean) {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Practice reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => {});
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!ask || !cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const isNight = (d: Date) => d.getHours() >= 22 || d.getHours() < 8;

/** Replaces the planned reminders with a fresh set starting 4 hours from now. */
export async function scheduleReminders(name?: string, ask = false) {
  try {
    if (!(await ready(ask))) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const end = Date.now() + DAYS_AHEAD * 24 * 3600e3;
    let t = new Date(Date.now() + EVERY_H * 3600e3);
    let n = Math.floor(Math.random() * NUDGES.length);
    while (t.getTime() < end) {
      if (isNight(t)) {
        // move to 9:00 the next morning
        const next = new Date(t);
        if (t.getHours() >= 22) next.setDate(next.getDate() + 1);
        next.setHours(9, 0, 0, 0);
        t = next;
        continue;
      }
      const [title, body] = NUDGES[n++ % NUDGES.length];
      await Notifications.scheduleNotificationAsync({
        content: { title: name && n % 3 === 0 ? `${name}, ${title.charAt(0).toLowerCase()}${title.slice(1)}` : title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t, channelId: "reminders" },
      });
      t = new Date(t.getTime() + EVERY_H * 3600e3);
    }
  } catch {
    // reminders are a nice-to-have; never break the app over them
  }
}

/** Sent once, right after sign-up. */
export async function welcome(name?: string) {
  try {
    if (!(await ready(true))) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Willkommen${name ? `, ${name}` : ""}! 🎉`,
        body: "VocaBuddy will nudge you every few hours to practise. Viel Spaß!",
      },
      trigger: { channelId: "reminders" },
    });
  } catch {}
  await scheduleReminders(name);
}
