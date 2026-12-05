import { sectionMeta } from "../../lib/meta";
import { SECTIONS } from "../../lib/site";

export { DownloadsScreen as default } from "../../features/downloads/DownloadsScreen";
export const generateMetadata = () => sectionMeta(SECTIONS.downloads);
