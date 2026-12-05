import { useSyncExternalStore } from "react";

/** A small external store, so fast-changing values (the playback clock) re-render only what reads them. */
export type Store<T> = {
  /** What it held at first: what pages rendered ahead of time show, so the browser renders that while it hydrates them. */
  initial: T;
  get: () => T;
  set: (patch: Partial<T>) => void;
  subscribe: (fn: () => void) => () => void;
};

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    initial,
    get: () => state,
    set(patch) {
      let changed = false;
      for (const k in patch) if (!Object.is(patch[k], state[k])) changed = true;
      if (!changed) return;
      state = { ...state, ...patch };
      subs.forEach((fn) => fn());
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

/** The store's state, or the part `select` picks. A selection must be a value the store keeps, not a new object. */
export function useStore<T, S = T>(store: Store<T>, select: (s: T) => S = (s) => s as unknown as S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.initial),
  );
}
