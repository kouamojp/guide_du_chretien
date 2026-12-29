import { notFound } from 'next/navigation';
import { lang as langParam } from 'next/root-params';
import { dictionaries, isLang } from '@gdc/shared';

/** Langue et textes de la page, pour les composants serveur. */
export async function getT() {
  const lang = await langParam();
  if (!isLang(lang)) notFound();
  return { lang, t: dictionaries[lang] };
}
