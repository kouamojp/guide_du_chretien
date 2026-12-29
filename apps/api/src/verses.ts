import { toEnglish, type Lang, type VersePlace } from '@gdc/shared';
import type { Db } from './db.ts';

export const bibleTable = (lang: Lang) => (lang === 'en' ? 'bible_verses_en' : 'bible_verses');

export interface ShownVerse extends VersePlace {
  text: string;
  lang: Lang;
}

/**
 * Traduit des versets de la Louis Segond vers la langue demandée, texte et numéro compris.
 * Le résultat garde l'ordre ; un verset français peut en donner plusieurs en anglais.
 * Un verset que la Bible anglaise n'a pas reste en français.
 */
export async function inLang(db: Db, verses: (VersePlace & { text: string })[], lang: Lang): Promise<ShownVerse[][]> {
  if (lang === 'fr') return verses.map(({ book, chapter, verse, text }) => [{ book, chapter, verse, text, lang }]);
  const groups = verses.map(toEnglish);
  const all = groups.flat();
  const { rows } = await db.query<VersePlace & { text: string }>(
    `select book, chapter, verse, text from bible_verses_en
     where (book, chapter, verse) in (select * from unnest($1::text[], $2::int[], $3::int[]))`,
    [all.map((p) => p.book), all.map((p) => p.chapter), all.map((p) => p.verse)],
  );
  const found = new Map(rows.map((r) => [`${r.book} ${r.chapter}:${r.verse}`, r.text]));
  return groups.map((group, i) => {
    const shown = group.flatMap((p): ShownVerse[] => {
      const text = found.get(`${p.book} ${p.chapter}:${p.verse}`);
      return text === undefined ? [] : [{ ...p, text, lang: 'en' }];
    });
    const { book, chapter, verse, text } = verses[i]!;
    return shown.length > 0 ? shown : [{ book, chapter, verse, text, lang: 'fr' }];
  });
}
