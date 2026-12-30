import { Router, type Request } from 'express';
import {
  ApiError, bookNames, contentSchema, fieldErrors, placeName, translationSchema,
  type AdminContent, type AdminOverview, type ContentInput, type ScheduleDay, type User,
} from '@gdc/shared';
import { localDate } from './dates.ts';
import type { Db } from './db.ts';
import { inLang } from './verses.ts';

const CALENDAR_DAYS = 30;

const reference = (c: { book: string; chapter: number; verse: number }) =>
  `${bookNames[c.book] ?? c.book} ${c.chapter}:${c.verse}`;

const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** Un jour déjà commencé quelque part dans le monde (UTC+14) ne se modifie plus. */
const lastLockedDate = (now: Date) => localDate(now, 'Pacific/Kiritimati');

function readId(value: unknown) {
  if (!/^\d{1,9}$/.test(String(value))) throw new ApiError('Contenu introuvable.', 404);
  return Number(value);
}

export function adminRoutes(db: Db, requireUser: (req: Request) => Promise<User>, now: () => Date) {
  const router = Router();
  const admins = new WeakMap<Request, User>();

  router.use(async (req, _res, next) => {
    const user = await requireUser(req);
    if (!user.isAdmin) throw new ApiError("Cet espace est réservé à l’administration.", 403);
    admins.set(req, user);
    next();
  });

  async function list(id?: number) {
    const { rows } = await db.query<Omit<AdminContent, 'reference' | 'englishVerse'>>(
      `select c.id, c.theme, c.book, c.chapter, c.verse, v.text as "verseText",
         c.explanation, c.prayer, c.meditation, c.action, c.reviewed,
         u.name as "reviewedBy",
         case when e.content_id is not null then json_build_object(
           'explanation', e.explanation, 'prayer', e.prayer, 'meditation', e.meditation, 'action', e.action,
           'reviewed', e.reviewed, 'reviewedBy', eu.name
         ) end as english,
         (select max(s.date)::text from daily_schedule s where s.content_id = c.id) as "lastDate"
       from daily_contents c
       join bible_verses v using (book, chapter, verse)
       left join users u on u.id = c.reviewed_by
       left join contents_en e on e.content_id = c.id
       left join users eu on eu.id = e.reviewed_by
       where $1::int is null or c.id = $1::int
       order by c.reviewed, c.id`,
      [id ?? null],
    );
    const verses = await inLang(db, rows.map((c) => ({ book: c.book, chapter: c.chapter, verse: c.verse, text: c.verseText })), 'en');
    return rows.map((c, i): AdminContent => ({
      ...c,
      reference: reference(c),
      englishVerse: { reference: placeName(verses[i]![0]!, 'en'), text: verses[i]!.map((v) => v.text).join(' ') },
    }));
  }

  async function one(id: number) {
    const [content] = await list(id);
    if (!content) throw new ApiError('Contenu introuvable.', 404);
    return content;
  }

  async function verseText(book: string, chapter: number, verse: number) {
    const { rows } = await db.query<{ text: string }>(
      'select text from bible_verses where book = $1 and chapter = $2 and verse = $3',
      [book, chapter, verse],
    );
    return rows[0]?.text;
  }

  async function readContent(req: Request): Promise<ContentInput> {
    const parsed = contentSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError('Vérifiez les champs indiqués.', 400, fieldErrors(parsed.error));
    const c = parsed.data;
    if ((await verseText(c.book, c.chapter, c.verse)) === undefined) {
      const message = "Ce verset n’existe pas dans la Louis Segond 1910.";
      throw new ApiError(message, 400, { verse: message });
    }
    return c;
  }

  const values = (c: ContentInput, req: Request) => [
    c.theme, c.book, c.chapter, c.verse, c.explanation, c.prayer, c.meditation, c.action,
    c.reviewed, c.reviewed ? admins.get(req)!.id : null,
  ];

  router.get('/contents', async (_req, res) => {
    const { rows } = await db.query<{ n: number }>('select count(*)::int as n from users');
    const body: AdminOverview = { contents: await list(), accounts: rows[0]!.n };
    res.json(body);
  });

  router.get('/contents/:id', async (req, res) => {
    res.json(await one(readId(req.params.id)));
  });

  router.post('/contents', async (req, res) => {
    const c = await readContent(req);
    const { rows } = await db.query<{ id: number }>(
      `insert into daily_contents
         (theme, book, chapter, verse, explanation, prayer, meditation, action, reviewed, reviewed_by, reviewed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9::boolean, $10::uuid, case when $9::boolean then now() end)
       returning id`,
      values(c, req),
    );
    res.status(201).json(await one(rows[0]!.id));
  });

  router.put('/contents/:id', async (req, res) => {
    const id = readId(req.params.id);
    const c = await readContent(req);
    // Un autre verset : le commentaire anglais ne lui correspond plus et doit être relu.
    await db.query(
      `update contents_en set reviewed = false, reviewed_by = null, reviewed_at = null
       from daily_contents c
       where c.id = content_id and c.id = $1 and (c.book <> $2 or c.chapter <> $3 or c.verse <> $4)`,
      [id, c.book, c.chapter, c.verse],
    );
    await db.query(
      `update daily_contents set theme = $1, book = $2, chapter = $3, verse = $4, explanation = $5, prayer = $6,
         meditation = $7, action = $8, reviewed = $9::boolean, reviewed_by = $10::uuid,
         reviewed_at = case when $9::boolean then now() end
       where id = $11`,
      [...values(c, req), id],
    );
    res.json(await one(id));
  });

  router.put('/contents/:id/en', async (req, res) => {
    const id = readId(req.params.id);
    const parsed = translationSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError('Vérifiez les champs indiqués.', 400, fieldErrors(parsed.error));
    await one(id);
    const e = parsed.data;
    await db.query(
      `insert into contents_en
         (content_id, explanation, prayer, meditation, action, reviewed, reviewed_by, reviewed_at)
       values ($1, $2, $3, $4, $5, $6::boolean, $7::uuid, case when $6::boolean then now() end)
       on conflict (content_id) do update set explanation = excluded.explanation, prayer = excluded.prayer,
         meditation = excluded.meditation, action = excluded.action, reviewed = excluded.reviewed,
         reviewed_by = excluded.reviewed_by, reviewed_at = excluded.reviewed_at`,
      [id, e.explanation, e.prayer, e.meditation, e.action, e.reviewed, e.reviewed ? admins.get(req)!.id : null],
    );
    res.json(await one(id));
  });

  router.delete('/contents/:id', async (req, res) => {
    const id = readId(req.params.id);
    // La condition est dans la requête : une publication simultanée ne peut pas être effacée.
    const { rows } = await db.query('delete from daily_contents where id = $1 and not reviewed returning id', [id]);
    if (!rows[0]) {
      await one(id);
      throw new ApiError("Repassez ce contenu en brouillon avant de le supprimer.", 409);
    }
    res.status(204).end();
  });

  router.get('/verse', async (req, res) => {
    const { book, chapter, verse } = req.query;
    const parsed = contentSchema.pick({ book: true, chapter: true, verse: true }).safeParse({ book, chapter, verse });
    const text = parsed.success ? await verseText(parsed.data.book, parsed.data.chapter, parsed.data.verse) : undefined;
    if (text === undefined) throw new ApiError("Ce verset n’existe pas dans la Louis Segond 1910.", 404);
    res.json({ text });
  });

  router.get('/schedule', async (req, res) => {
    const today = localDate(now(), admins.get(req)!.timezone);
    const { rows } = await db.query<{
      date: string; id: number; theme: string; book: string; chapter: number; verse: number; reviewed: boolean;
    }>(
      `select s.date::text as date, c.id, c.theme, c.book, c.chapter, c.verse, c.reviewed
       from daily_schedule s join daily_contents c on c.id = s.content_id
       where s.date >= $1::date and s.date < $1::date + ${CALENDAR_DAYS}`,
      [today],
    );
    const days = Array.from({ length: CALENDAR_DAYS }, (_, i): ScheduleDay => {
      const date = addDays(today, i);
      const c = rows.find((r) => r.date === date);
      return {
        date,
        locked: date <= lastLockedDate(now()),
        content: c ? { id: c.id, theme: c.theme, reference: reference(c), reviewed: c.reviewed } : null,
      };
    });
    res.json(days);
  });

  function editableDate(req: Request) {
    const date = String(req.params.date);
    const time = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== date) throw new ApiError('Date invalide.', 400);
    if (date <= lastLockedDate(now())) {
      throw new ApiError('Cette journée a déjà commencé dans certains pays : son verset ne peut plus changer.', 409);
    }
    return date;
  }

  router.put('/schedule/:date', async (req, res) => {
    const date = editableDate(req);
    const content = await one(readId((req.body as { contentId?: unknown } | undefined)?.contentId));
    if (!content.reviewed) throw new ApiError('Seul un contenu publié peut être programmé.', 409);
    await db.query(
      `insert into daily_schedule (date, content_id) values ($1::date, $2)
       on conflict (date) do update set content_id = excluded.content_id`,
      [date, content.id],
    );
    res.status(204).end();
  });

  router.delete('/schedule/:date', async (req, res) => {
    await db.query('delete from daily_schedule where date = $1::date', [editableDate(req)]);
    res.status(204).end();
  });

  return router;
}
