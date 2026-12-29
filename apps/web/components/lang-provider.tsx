'use client';

import { createContext, use, type ReactNode } from 'react';
import { dictionaries, type Lang } from '@gdc/shared';

const LangContext = createContext<Lang>('fr');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** Langue et textes de la page, pour les composants du navigateur. */
export function useT() {
  const lang = use(LangContext);
  return { lang, t: dictionaries[lang] };
}
