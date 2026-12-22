// Which language the app is in. Read once from the database when the app opens;
// every screen gets the words through useT(). Changing it re-renders everything.
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DICTS, type Dict, type Lang } from './i18n';
import { getSetting, setSetting } from './queries';

type LangState = { lang: Lang; t: Dict; setLang: (l: Lang) => Promise<void> };

const LangContext = createContext<LangState>({ lang: 'en', t: DICTS.en, setLang: async () => {} });

export function LangProvider({ children, chooser }: { children: ReactNode; chooser: (choose: (l: Lang) => void) => ReactNode }) {
  const db = useSQLiteContext();
  // undefined = still loading, null = never chosen (first launch)
  const [lang, setLangState] = useState<Lang | null | undefined>(undefined);

  useEffect(() => {
    getSetting(db, 'language').then((v) => setLangState(v === 'hi' || v === 'en' ? v : null));
  }, [db]);

  const setLang = useCallback(
    async (l: Lang) => {
      setLangState(l);
      await setSetting(db, 'language', l);
    },
    [db],
  );

  const value = useMemo(() => ({ lang: lang ?? 'en', t: DICTS[lang ?? 'en'], setLang }), [lang, setLang]);

  if (lang === undefined) return null;
  return <LangContext.Provider value={value}>{lang === null ? chooser(setLang) : children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);
