import { Image } from "expo-image";
import { Text } from "react-native";
import { LOCAL_PICS } from "../localPics";
import { pictureForEmoji } from "../pictures";

const clean = (e: string) => e.replace(/[️\u{1F3FB}-\u{1F3FF}]/gu, "");

/** Shows an emoji as a soft 3D picture: bundled when we have it, downloaded otherwise. */
export default function Pic({ emoji, size = 28, dim = false }: { emoji: string; size?: number; dim?: boolean }) {
  const local = LOCAL_PICS[clean(emoji)];
  const url = local ? null : pictureForEmoji(emoji);
  if (!local && !url) return <Text style={{ fontSize: size * 0.85, opacity: dim ? 0.45 : 1 }}>{emoji}</Text>;
  return (
    <Image
      source={local ?? { uri: url! }}
      cachePolicy="disk"
      contentFit="contain"
      style={{ width: size, height: size, opacity: dim ? 0.45 : 1 }}
    />
  );
}
