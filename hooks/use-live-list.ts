"use client";

import { onSnapshot, type Query } from "firebase/firestore";
import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { readDocs } from "@/lib/firestore/converters";
import { readList, subscribeToList, type LiveList } from "@/lib/live-store";

export interface LiveSource<T> {
  /** Names the list. Two sources with the same key must ask for the same thing. */
  key: string;
  /** For "Couldn't load your …". */
  what: string;
  query: (uid: string) => Query<T>;
}

const NOTHING: LiveList<never> = { items: [], loading: false, error: null };

/**
 * A list of the signed-in person's documents, kept live and shared between components. Null loads
 * nothing. Keep `source` stable: a constant, or useMemo.
 */
export function useLiveList<T>(source: LiveSource<T> | null): LiveList<T> {
  const { uid } = useSession();
  const key = source && `${uid}/${source.key}`;

  const subscribe = useCallback(
    (listener: () => void) => {
      if (!source || !key) return () => {};
      const { what, query } = source;
      return subscribeToList<T>(
        key,
        (onItems, onError) =>
          onSnapshot(
            query(uid),
            (snapshot) => onItems(readDocs(snapshot)),
            (error) => {
              toast.error(`Couldn't load your ${what}`, {
                id: `load-${what}`,
                description: error.message,
              });
              onError(error);
            },
          ),
        listener,
      );
    },
    [source, key, uid],
  );

  const read = () => (key ? readList<T>(key) : NOTHING);
  return useSyncExternalStore(subscribe, read, read);
}
