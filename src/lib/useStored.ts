import { useCallback, useEffect, useState } from "react";
import type { Store } from "../storage/store";

/**
 * React state that is loaded from and saved to the Store.
 * First visit: seeds with `initial()`. Damaged saved data: reports an error and
 * does NOT overwrite it (see StoreCorruptError).
 */
export function useStored<T>(store: Store, key: string, initial: () => T, migrate?: (saved: T) => T) {
  const [value, setValue] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    store
      .load<T>(key)
      .then((saved) => {
        if (!live) return;
        if (saved === null) {
          const v = initial();
          setValue(v);
          return store.save(key, v);
        }
        // Older saves may lack newer fields; `migrate` fills them in.
        setValue(migrate ? migrate(saved) : saved);
      })
      .catch((e: unknown) => live && setError(String(e)));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev as T) : next;
        store.save(key, v).catch((e: unknown) => setError(`Not saved: ${String(e)}`));
        return v;
      });
    },
    [store, key],
  );

  return [value, update, error] as const;
}
