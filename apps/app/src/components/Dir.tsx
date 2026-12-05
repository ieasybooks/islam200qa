import { createContext, useContext, type ComponentProps } from "react";
import { Platform, View } from "react-native";

type Direction = "rtl" | "ltr";
type Props = ComponentProps<typeof View> & { dir: Direction; lang?: string };

const DirContext = createContext<Direction>("rtl");

/** The reading direction where it's used: Arabic unless a Dir says otherwise. */
export const useDir = () => useContext(DirContext);

/**
 * A box with its own reading direction. React Native Web reads the `dir` attribute to resolve
 * start and end; native layout reads the `direction` style, and native text reads useDir().
 */
export function Dir({ dir, lang, style, ...rest }: Props) {
  const web = { dir, ...(lang ? { lang } : {}) } as object;
  return (
    <DirContext.Provider value={dir}>
      {Platform.OS === "web" ? <View {...rest} {...web} style={style} /> : <View {...rest} style={[{ direction: dir }, style]} />}
    </DirContext.Provider>
  );
}
