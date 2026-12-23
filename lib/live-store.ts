/**
 * Lists that are kept live and shared: however many components ask for the same one, there is a
 * single connection, and each document is read and checked once. A list nobody is showing stays
 * connected for a minute, so going back to a page shows it straight away.
 */
export interface LiveList<T> {
  items: T[];
  loading: boolean;
  error: Error | null;
}

/** Connect to a list. Returns how to disconnect. */
export type Connect<T> = (
  onItems: (items: T[]) => void,
  onError: (error: Error) => void,
) => () => void;

interface Entry {
  state: LiveList<unknown>;
  listeners: Set<() => void>;
  disconnect: () => void;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const KEEP_FOR_MS = 60 * 1000;
const LOADING: LiveList<never> = { items: [], loading: true, error: null };

const entries = new Map<string, Entry>();

function close(key: string, entry: Entry) {
  clearTimeout(entry.timer);
  entry.disconnect();
  if (entries.get(key) === entry) entries.delete(key);
}

function open<T>(key: string, connect: Connect<T>): Entry {
  const entry: Entry = {
    state: LOADING,
    listeners: new Set(),
    disconnect: () => {},
    timer: undefined,
  };
  entries.set(key, entry);
  const update = (state: LiveList<unknown>) => {
    entry.state = state;
    entry.listeners.forEach((listener) => listener());
  };
  entry.disconnect = connect(
    (items) => update({ items, loading: false, error: null }),
    (error) => {
      update({ ...entry.state, loading: false, error });
      // A failed connection never recovers, so don't keep it for the next page.
      if (entry.listeners.size === 0) close(key, entry);
    },
  );
  return entry;
}

/** The same `key` must always mean the same list, for the same person. */
export function subscribeToList<T>(
  key: string,
  connect: Connect<T>,
  listener: () => void,
): () => void {
  const entry = entries.get(key) ?? open(key, connect);
  clearTimeout(entry.timer);
  entry.listeners.add(listener);
  return () => {
    entry.listeners.delete(listener);
    if (entry.listeners.size > 0 || entries.get(key) !== entry) return;
    if (entry.state.error) close(key, entry);
    else entry.timer = setTimeout(() => close(key, entry), KEEP_FOR_MS);
  };
}

export function readList<T>(key: string): LiveList<T> {
  return (entries.get(key)?.state ?? LOADING) as LiveList<T>;
}

/** Disconnect everything, when a different person (or nobody) is signed in. */
export function closeAllLists(): void {
  for (const [key, entry] of [...entries]) close(key, entry);
}
