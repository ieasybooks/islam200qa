import { Link, router } from "expo-router";
import type { ReactNode } from "react";
import { Platform, Pressable, View, type StyleProp, type ViewStyle } from "react-native";

/**
 * A box that opens a page: a real link on the website, a press in the apps, and nothing on the
 * page it opens (`here`, which the list works out once, so rows don't each follow the address).
 * Link hands its child one plain style object and drops a style that's a function of the press,
 * so the box's looks, pressed and hovered too, sit on a view inside it.
 */
export function LinkBox({
  href,
  push,
  replace,
  style,
  outer,
  active,
  label,
  here = false,
  children,
}: {
  href: string;
  here?: boolean;
  push?: boolean;
  replace?: boolean;
  style?: StyleProp<ViewStyle>;
  /** The pressable's own box, for one that fills what holds it: a plain style, as Link takes. */
  outer?: ViewStyle;
  /** How it looks pressed, or hovered on the website. */
  active?: ViewStyle;
  label?: string;
  children: ReactNode;
}) {
  // The apps have no addresses to show, so a press is enough there; a long chapter has 150 of these.
  const go = Platform.OS === "web" || here ? undefined : () => (replace ? router.replace(href as never) : push ? router.push(href as never) : router.navigate(href as never));
  const box = (
    <Pressable disabled={here} accessibilityRole={go && "link"} accessibilityLabel={label} style={outer} onPress={go}>
      {(state) => <View style={[style, !here && (state.pressed || (state as { hovered?: boolean }).hovered) && active]}>{children}</View>}
    </Pressable>
  );
  if (here || go) return box;
  return (
    <Link href={href as never} push={push} replace={replace} asChild>
      {box}
    </Link>
  );
}
