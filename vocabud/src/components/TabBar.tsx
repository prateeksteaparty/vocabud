import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";

export type Tab = "home" | "collections" | "stats" | "profile";

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "home", icon: "🏡", label: "Home" },
  { id: "collections", icon: "📚", label: "Collections" },
  { id: "stats", icon: "📈", label: "Stats" },
  { id: "profile", icon: "🙂", label: "Profile" },
];

export default function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: 14 + insets.bottom }]}>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Pressable key={t.id} style={styles.item} onPress={() => onChange(t.id)} hitSlop={6}>
            <Text style={[styles.icon, !on && { opacity: 0.45 }]}>{t.icon}</Text>
            <Text style={[styles.label, on && styles.labelOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
    paddingBottom: 14,
  },
  item: { flex: 1, alignItems: "center", gap: 2 },
  icon: { fontSize: 20 },
  label: { fontSize: 11, color: colors.muted },
  labelOn: { color: colors.accent, fontWeight: "700" },
});
