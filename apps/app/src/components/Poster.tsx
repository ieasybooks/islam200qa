import { Image, type ImageStyle, type StyleProp } from "react-native";
import { mediaUrl } from "../lib/media";
import { dark } from "../lib/theme";

/** A lesson's poster, on a video's dark while it loads. */
export function Poster({ id, style, blur }: { id: string; style?: StyleProp<ImageStyle>; blur?: number }) {
  return <Image source={{ uri: mediaUrl(id, "poster") }} resizeMode="cover" blurRadius={blur || undefined} style={[{ backgroundColor: dark.card }, style]} />;
}
