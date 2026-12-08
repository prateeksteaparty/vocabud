import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors, fonts, radius } from "../theme";

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}

export function Sub({ children }: { children: ReactNode }) {
  return <Text style={s.sub}>{children}</Text>;
}

export function Bar({ value, color = colors.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[s.barTrack, { height, borderRadius: height }]}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Button({
  label, onPress, kind = "primary", disabled, style,
}: { label: string; onPress: () => void; kind?: "primary" | "secondary" | "ghost"; disabled?: boolean; style?: ViewStyle }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        kind === "primary" && s.primary,
        kind === "secondary" && s.secondary,
        kind === "ghost" && s.ghost,
        (disabled || pressed) && { opacity: disabled ? 0.45 : 0.85 },
        style,
      ]}
    >
      <Text style={[s.btnText, kind === "primary" ? { color: "#fff" } : { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: colors.ink, fontWeight: "700" }]}>{label}</Text>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.ink },
  sub: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  barTrack: { backgroundColor: colors.soft, overflow: "hidden", width: "100%" },
  btn: { borderRadius: radius, paddingVertical: 16, alignItems: "center", paddingHorizontal: 20 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.line },
  ghost: {},
  btnText: { fontSize: 16, fontWeight: "700" },
  chip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  chipOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  chipText: { color: colors.ink, fontSize: 15 },
  panel: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
  },
});
