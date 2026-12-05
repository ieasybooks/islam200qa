import { StoresScreen } from "../features/stores/StoresScreen";
import { appMeta } from "../lib/meta";

export const generateMetadata = appMeta;

export default function Route() {
  return <StoresScreen />;
}
