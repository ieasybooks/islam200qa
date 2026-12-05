import { InfoScreen } from "../../features/about/InfoScreen";
import { infoMeta } from "../../lib/meta";

export const generateMetadata = () => infoMeta("support", "en");

export default function Route() {
  return <InfoScreen page="support" lang="en" />;
}
