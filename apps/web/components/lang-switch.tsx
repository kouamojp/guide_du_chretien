'use client';

import { usePathname } from 'next/navigation';
import { useState, type MouseEvent } from 'react';
import { ApiError, langNames } from '@gdc/shared';
import { api } from '@/lib/api';
import { switchPath } from '@/lib/paths';
import { useT } from './lang-provider';

/** Mène à la même page dans l'autre langue, et retient ce choix. */
export function LangSwitch({ signedIn = false }: { signedIn?: boolean }) {
  const { lang, t } = useT();
  const [error, setError] = useState('');
  const other = lang === 'fr' ? 'en' : 'fr';
  const href = switchPath(usePathname(), other);

  async function choose(event: MouseEvent) {
    // Ouvrir dans un nouvel onglet reste possible.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setError('');
    try {
      if (signedIn) await api.setLanguage(other);
    } catch (e) {
      // Une session expirée n'empêche pas de changer de langue.
      if (!(e instanceof ApiError && e.status === 401)) {
        setError(e instanceof ApiError ? e.message : t.errors.unknown);
        return;
      }
    }
    document.cookie = `gdc_lang=${other}; path=/; max-age=31536000; samesite=lax`;
    window.location.assign(href + window.location.search + window.location.hash);
  }

  return (
    <>
      <a href={href} lang={other} hrefLang={other} onClick={choose}>{langNames[other]}</a>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}
