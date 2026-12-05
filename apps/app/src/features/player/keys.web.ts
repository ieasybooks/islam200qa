import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { skip, toggle } from "./controller";

/** How far an arrow key moves the lesson. */
const STEP = 5;

/**
 * The lesson page's keys on the website, as in a browser's player: space or K plays and pauses,
 * and the arrows move five seconds along the bar, which runs from the right: left is later.
 * Only on the page in front, and not while typing or on a button that space presses.
 */
export function useLessonKeys(id: string) {
  useFocusEffect(
    useCallback(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
        const at = e.target instanceof Element ? e.target : null;
        if (at?.closest("input, textarea, [contenteditable]")) return;
        const key = e.key.toLowerCase();
        if (key === " " && at?.closest("button, a, [role=button], [role=link], [role=switch], [role=slider]")) return;
        if (key === " " || key === "k") toggle(id);
        else if (e.key === "ArrowLeft") skip(id, STEP);
        else if (e.key === "ArrowRight") skip(id, -STEP);
        else return;
        e.preventDefault();
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }, [id]),
  );
}
