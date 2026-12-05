import { useLocalSearchParams } from "expo-router";
import { ChapterScreen } from "../../features/book/ChapterScreen";
import { chapter, CHAPTERS } from "../../lib/book";
import { chapterMeta } from "../../lib/meta";
import NotFound from "../+not-found";

export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ id: String(c.id) }));
}

export const generateMetadata = (_request: unknown, params: Record<string, string | string[]>) => chapterMeta(Number(params.id));

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = chapter(Number(id));
  return c ? <ChapterScreen key={c.id} c={c} /> : <NotFound />;
}
