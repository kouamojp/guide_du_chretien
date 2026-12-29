import { Router } from 'express';
import {
  bookNames, parseReference, searchWords,
  type BibleBook, type BibleChapter, type BiblePlace, type BibleSearch, type Lang,
} from '@gdc/shared';
import type { Db } from './db.ts';
import { fail, langOf } from './lang.ts';
import { bibleTable } from './verses.ts';

const PAGE = 50;
const order = Object.keys(bookNames);

export function bibleRoutes(db: Db) {
  const router = Router();
  const books: Partial<Record<Lang, Promise<BibleBook[]>>> = {};

  /** Le texte ne change pas pendant que l'API tourne : le nombre de chapitres est lu une fois. */
  function allBooks(lang: Lang) {
    return books[lang] ??= db
      .query<BibleBook>(`select book, max(chapter)::int as chapters from ${bibleTable(lang)} group by book`)
      .then(({ rows }) => rows.sort((a, b) => order.indexOf(a.book) - order.indexOf(b.book)))
      .catch((e: unknown) => {
        delete books[lang];
        throw e;
      });
  }

  router.get('/', async (req, res) => {
    res.json(await allBooks(langOf(req)));
  });

  router.get('/search', async (req, res) => {
    const lang = langOf(req);
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : '';
    const page = /^[1-9]\d{0,3}$/.test(String(req.query.page)) ? Number(req.query.page) : 1;
    let reference: BiblePlace | null = parseReference(q, lang);
    if (reference) {
      const { rows } = await db.query(
        `select 1 from ${bibleTable(lang)} where book = $1 and chapter = $2 and verse = $3`,
        [reference.book, reference.chapter, reference.verse ?? 1],
      );
      if (!rows[0]) reference = null;
    }
    // Des lettres et des chiffres seulement : rien à échapper dans l'expression régulière.
    const words = searchWords(q);
    if (words.length === 0) {
      if (!reference) throw fail('searchTooShort', 400);
      res.json({ reference, total: 0, page: 1, pages: 0, results: [] } satisfies BibleSearch);
      return;
    }
    const { rows } = await db.query<{ book: string; chapter: number; verse: number; text: string; total: number }>(
      `select book, chapter, verse, text, count(*) over ()::int as total from ${bibleTable(lang)}
       where simple like all($4::text[]) and simple ~ all($1::text[])
       order by array_position($2::text[], book), chapter, verse
       limit ${PAGE} offset $3`,
      [words.map((w) => `\\m${w}`), order, (page - 1) * PAGE, words.map((w) => `%${w}%`)],
    );
    const total = rows[0]?.total ?? 0;
    const body: BibleSearch = {
      reference, total, page, pages: Math.ceil(total / PAGE),
      results: rows.map(({ total: _, ...verse }) => verse),
    };
    res.json(body);
  });

  router.get('/:book/:chapter', async (req, res) => {
    const lang = langOf(req);
    const list = await allBooks(lang);
    const index = list.findIndex((b) => b.book === req.params.book);
    const current = list[index];
    const chapter = /^[1-9]\d{0,2}$/.test(req.params.chapter) ? Number(req.params.chapter) : 0;
    if (!current || chapter < 1 || chapter > current.chapters) {
      throw fail('noChapter', 404);
    }
    const { rows } = await db.query<{ verse: number; text: string }>(
      `select verse, text from ${bibleTable(lang)} where book = $1 and chapter = $2 order by verse`,
      [current.book, chapter],
    );
    const before = list[index - 1];
    const after = list[index + 1];
    const body: BibleChapter = {
      book: current.book, chapter, chapters: current.chapters, verses: rows,
      previous: chapter > 1 ? { book: current.book, chapter: chapter - 1 }
        : before ? { book: before.book, chapter: before.chapters } : null,
      next: chapter < current.chapters ? { book: current.book, chapter: chapter + 1 }
        : after ? { book: after.book, chapter: 1 } : null,
    };
    res.set('Cache-Control', 'public, max-age=86400').vary('Accept-Language').json(body);
  });

  return router;
}
