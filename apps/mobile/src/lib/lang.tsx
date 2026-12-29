import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dictionaries, isLang, pickLang, type Lang } from '@gdc/shared';

const KEY = 'gdc_lang';

// Lue par le client HTTP, hors de React. Au premier lancement, c'est la langue du téléphone.
let current: Lang = pickLang(Intl.DateTimeFormat().resolvedOptions().locale);
export const currentLang = () => current;

function useLangValue() {
  const [lang, setLang] = useState(current);
  const [ready, setReady] = useState(false);

  const apply = useCallback((next: Lang) => {
    if (next === current) return;
    current = next;
    setLang(next);
    // Le choix reste valable pour cette session même s'il n'a pas pu être enregistré.
    SecureStore.setItemAsync(KEY, next).catch(() => undefined);
  }, []);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .catch(() => null)
      .then((stored) => {
        if (isLang(stored)) {
          current = stored;
          setLang(stored);
        }
        setReady(true);
      });
  }, []);

  return useMemo(() => ({ lang, t: dictionaries[lang], ready, apply }), [lang, ready, apply]);
}

const LangContext = createContext<ReturnType<typeof useLangValue> | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  return <LangContext value={useLangValue()}>{children}</LangContext>;
}

/** Langue et textes de l'interface. */
export function useLang() {
  const value = use(LangContext);
  if (!value) throw new Error('useLang doit être utilisé dans LangProvider.');
  return value;
}
