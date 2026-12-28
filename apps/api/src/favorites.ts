import { Router, type Request } from 'express';
import { ApiError, type Favorite, type User } from '@gdc/shared';
import type { Db } from './db.ts';

export function favoriteRoutes(db: Db, requireUser: (req: Request) => Promise<User>) {
  const router = Router();

  /** Tous les favoris, du plus récent au plus ancien, ou ceux d'un seul chapitre. */
  router.get('/', async (req, res) => {
    const user = await requireUser(req);
    const { book, chapter } = req.query;
    const one = typeof book === 'string' && /^\d{1,3}$/.test(String(chapter));
    const { rows } = await db.query<Favorite>(
      `select f.book, f.chapter, f.verse, v.text from favorites f
       join bible_verses v using (book, chapter, verse)
       where f.user_id = $1 and ($2::text is null or (f.book = $2 and f.chapter = $3::int))
       order by f.created_at desc, f.chapter, f.verse`,
      [user.id, one ? book : null, one ? Number(chapter) : null],
    );
    res.json(rows);
  });

  const verseOf = (req: Request) => {
    const { book, chapter, verse } = req.params;
    if (!/^\d{1,3}$/.test(String(chapter)) || !/^\d{1,3}$/.test(String(verse))) throw new ApiError('Verset introuvable.', 404);
    return [String(book), Number(chapter), Number(verse)] as const;
  };

  router.put('/:book/:chapter/:verse', async (req, res) => {
    const user = await requireUser(req);
    const place = verseOf(req);
    const known = await db.query('select 1 from bible_verses where book = $1 and chapter = $2 and verse = $3', [...place]);
    if (!known.rows[0]) throw new ApiError('Verset introuvable.', 404);
    await db.query(
      'insert into favorites (user_id, book, chapter, verse) values ($1, $2, $3, $4) on conflict do nothing',
      [user.id, ...place],
    );
    res.status(204).end();
  });

  router.delete('/:book/:chapter/:verse', async (req, res) => {
    const user = await requireUser(req);
    await db.query(
      'delete from favorites where user_id = $1 and book = $2 and chapter = $3 and verse = $4',
      [user.id, ...verseOf(req)],
    );
    res.status(204).end();
  });

  return router;
}
