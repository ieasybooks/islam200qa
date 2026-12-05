import { sectionMeta } from "../lib/meta";
import { SECTIONS } from "../lib/site";

export { SearchScreen as default } from "../features/search/SearchScreen";
export const generateMetadata = () => sectionMeta(SECTIONS.search);
