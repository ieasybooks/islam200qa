import { sectionMeta } from "../../lib/meta";
import { SECTIONS } from "../../lib/site";

export { SettingsScreen as default } from "../../features/settings/SettingsScreen";
export const generateMetadata = () => sectionMeta(SECTIONS.settings);
