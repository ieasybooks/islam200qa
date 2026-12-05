import { InfoScreen } from "../features/about/InfoScreen";
import { infoMeta } from "../lib/meta";

export const generateMetadata = () => infoMeta("terms", "ar");

export default function Route() {
  return <InfoScreen page="terms" lang="ar" />;
}
