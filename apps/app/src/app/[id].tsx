import { useLocalSearchParams } from "expo-router";
import { LessonScreen } from "../features/lesson/LessonScreen";
import { lesson, LESSONS } from "../lib/book";
import { lessonMeta } from "../lib/meta";
import NotFound from "./+not-found";

export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: l.id }));
}

export const generateMetadata = (_request: unknown, params: Record<string, string | string[]>) => lessonMeta(String(params.id));

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = lesson(String(id));
  return l ? <LessonScreen key={l.id} l={l} /> : <NotFound />;
}
