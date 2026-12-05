import { InfoScreen } from "../../features/about/InfoScreen";
import { infoMeta } from "../../lib/meta";

export const generateMetadata = () => infoMeta("about", "en");

export default function Route() {
  return <InfoScreen page="about" lang="en" />;
}
