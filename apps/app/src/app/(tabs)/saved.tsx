import { sectionMeta } from "../../lib/meta";
import { SECTIONS } from "../../lib/site";

export { SavedScreen as default } from "../../features/saved/SavedScreen";
export const generateMetadata = () => sectionMeta(SECTIONS.saved);
