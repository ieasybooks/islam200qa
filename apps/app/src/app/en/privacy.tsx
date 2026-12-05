import { InfoScreen } from "../../features/about/InfoScreen";
import { infoMeta } from "../../lib/meta";

export const generateMetadata = () => infoMeta("privacy", "en");

export default function Route() {
  return <InfoScreen page="privacy" lang="en" />;
}
