// Loads data for a screen and reloads it every time the screen comes back into
// view (e.g. after saving on an edit screen). Gives the screen loading/error/data.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useData<T>(load: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Keep the latest loader without re-subscribing the focus effect on every render.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    try {
      setData(await loadRef.current(db));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong while reading your data.');
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { db, data, error, reload };
}
