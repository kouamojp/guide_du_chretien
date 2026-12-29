import { Router, type Request } from 'express';
import { mainVerse, toFrench, type Favorite, type Lang, type User, type VersePlace } from '@gdc/shared';
import type { Db } from './db.ts';
import { fail, langOf } from './lang.ts';
import { inLang } from './verses.ts';

/** Les favoris sont enregistrés dans la numérotation de la Louis Segond, quelle que soit la langue de lecture. */
export function favoriteRoutes(db: Db, requireUser: (req: Request) => Promise<User>) {
  const router = Router();

  /** Tous les favoris, du plus récent au plus ancien, ou ceux d'un seul chapitre. */
  router.get('/', async (req, res) => {
    const user = await requireUser(req);
    const { book, chapter } = req.query;
    const one = typeof book === 'string' && /^\d{1,3}$/.test(String(chapter));
    // Le chapitre est filtré après conversion : son numéro peut changer d'une Bible à l'autre.
    const { rows } = await db.query<VersePlace & { text: string }>(
      `select f.book, f.chapter, f.verse, v.text from favorites f
       join bible_verses v using (book, chapter, verse)
       where f.user_id = $1 and ($2::text is null or f.book = $2)
       order by f.created_at desc, f.chapter, f.verse`,
      [user.id, one ? book : null],
    );
    const seen = new Set<string>();
    const body: Favorite[] = (await inLang(db, rows, langOf(req))).flat().filter((v) => {
      // Le titre et le premier verset d'un psaume ne font qu'un en anglais.
      const key = `${v.book} ${v.chapter}:${v.verse}`;
      if (seen.has(key) || (one && v.chapter !== Number(chapter))) return false;
      seen.add(key);
      return true;
    });
    res.json(body);
  });

  const verseOf = (req: Request): VersePlace => {
    const { book, chapter, verse } = req.params;
    if (!/^\d{1,3}$/.test(String(chapter)) || !/^\d{1,3}$/.test(String(verse))) throw fail('noVerse', 404);
    return { book: String(book), chapter: Number(chapter), verse: Number(verse) };
  };
  const stored = (place: VersePlace, lang: Lang) => (lang === 'en' ? toFrench(place) : [place]);

  router.put('/:book/:chapter/:verse', async (req, res) => {
    const user = await requireUser(req);
    const target = mainVerse(stored(verseOf(req), langOf(req)));
    if (!target) throw fail('noVerse', 404);
    const known = await db.query(
      'select 1 from bible_verses where book = $1 and chapter = $2 and verse = $3',
      [target.book, target.chapter, target.verse],
    );
    if (!known.rows[0]) throw fail('noVerse', 404);
    await db.query(
      'insert into favorites (user_id, book, chapter, verse) values ($1, $2, $3, $4) on conflict do nothing',
      [user.id, target.book, target.chapter, target.verse],
    );
    res.status(204).end();
  });

  router.delete('/:book/:chapter/:verse', async (req, res) => {
    const user = await requireUser(req);
    for (const place of stored(verseOf(req), langOf(req))) {
      await db.query(
        'delete from favorites where user_id = $1 and book = $2 and chapter = $3 and verse = $4',
        [user.id, place.book, place.chapter, place.verse],
      );
    }
    res.status(204).end();
  });

  return router;
}
