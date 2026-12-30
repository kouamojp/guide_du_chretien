import express, { type NextFunction, type Request, type Response } from 'express';
import {
  ApiError, dictionaries, errorText, fieldErrors, languageSchema, loginSchema, placeName, registerSchema,
  type AuthResponse, type Lang, type SampleResponse, type TodayResponse, type User,
} from '@gdc/shared';
import { createLimiter, hashPassword, hashToken, newToken, verifyPassword } from './auth.ts';
import { adminRoutes } from './admin.ts';
import { bibleRoutes } from './bible.ts';
import { favoriteRoutes } from './favorites.ts';
import { localDate } from './dates.ts';
import { fail, langOf } from './lang.ts';
import { inLang } from './verses.ts';
import type { Db } from './db.ts';

const COOKIE = 'gdc_session';
const SESSION_DAYS = 30;
const USER_COLUMNS = 'users.id, users.name, users.email, users.goal, users.timezone, users.is_admin as "isAdmin", users.language';

interface ContentRow {
  id: number; theme: string; book: string; chapter: number; verse: number; text: string;
  explanation: string; prayer: string; meditation: string; action: string; reviewed: boolean;
}

async function toContent(db: Db, c: ContentRow, lang: Lang) {
  const [group = []] = await inLang(db, [c], lang);
  const first = group[0]!;
  // Un commentaire anglais ne sort qu'une fois relu ; d'ici là, le français le remplace.
  const english = lang === 'en' ? (await db.query<Pick<ContentRow, 'explanation' | 'prayer' | 'meditation' | 'action' | 'reviewed'>>(
    'select explanation, prayer, meditation, action, reviewed from contents_en where content_id = $1 and reviewed',
    [c.id],
  )).rows[0] : undefined;
  const { explanation, prayer, meditation, action, reviewed } = english ?? c;
  return {
    theme: c.theme,
    verse: {
      place: { book: first.book, chapter: first.chapter, verse: first.verse },
      reference: placeName(first, lang),
      text: group.map((v) => v.text).join(' '),
      version: dictionaries[first.lang].bibleVersion,
      lang: first.lang,
    },
    explanation, prayer, meditation, action, reviewed,
    commentaryLang: english ? 'en' as const : 'fr' as const,
  };
}

interface Options {
  production?: boolean;
  now?: () => Date;
}

function readToken(req: Request) {
  const bearer = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
  if (bearer) return bearer;
  const cookies = (req.headers.cookie ?? '').split(';').map((c) => c.trim());
  return cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

export function createApp(db: Db, { production = false, now = () => new Date() }: Options = {}) {
  const app = express();
  app.disable('x-powered-by');
  // Next.js relaie les appels du web depuis la même machine.
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '16kb' }));
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: production, path: '/' } as const;
  const loginLimit = createLimiter(10, 15 * 60_000);
  const registerLimit = createLimiter(20, 60 * 60_000);
  const tooMany = () => fail('tooMany', 429);

  async function openSession(req: Request, res: Response, user: User, status: number) {
    const token = newToken();
    await db.query('delete from sessions where expires_at < now()');
    await db.query(
      `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`,
      [hashToken(token), user.id],
    );
    const body: AuthResponse = { user };
    if (req.get('X-Client') === 'web') {
      res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 86_400_000 });
    } else {
      body.token = token;
    }
    res.status(status).json(body);
  }

  async function requireUser(req: Request): Promise<User> {
    const token = readToken(req);
    if (token) {
      const { rows } = await db.query<User>(
        `select ${USER_COLUMNS} from sessions join users on users.id = sessions.user_id
         where token_hash = $1 and expires_at > now()`,
        [hashToken(token)],
      );
      if (rows[0]) return rows[0];
    }
    throw fail('signInFirst', 401);
  }

  /** En production, seuls les contenus relus sont servis. */
  async function contentFor(date: string) {
    const find = async () => (await db.query<ContentRow>(
      `select c.*, v.text from daily_schedule s
       join daily_contents c on c.id = s.content_id
       join bible_verses v using (book, chapter, verse)
       where s.date = $1::date and (c.reviewed or not $2::boolean)`,
      [date, production],
    )).rows[0];
    const found = await find();
    if (found) return found;
    // Première demande pour cette date : on retient un contenu jamais montré, sinon le plus ancien,
    // en alternant les thèmes.
    // Un choix existant n'est remplacé que si son contenu n'est plus publiable.
    await db.query(
      `insert into daily_schedule (date, content_id)
       select $1::date, c.id from daily_contents c
       where c.reviewed or not $2::boolean
       order by (select max(s.date) from daily_schedule s where s.content_id = c.id) nulls first,
         (select max(s.date) from daily_schedule s join daily_contents t on t.id = s.content_id
          where t.theme = c.theme) nulls first, c.id
       limit 1
       on conflict (date) do update set content_id = excluded.content_id
       where not exists (
         select 1 from daily_contents c
         where c.id = daily_schedule.content_id and (c.reviewed or not $2::boolean)
       )`,
      [date, production],
    );
    return find();
  }

  app.get('/health', async (_req, res) => {
    await db.query('select 1');
    res.json({ ok: true });
  });

  app.get('/sample', async (req, res) => {
    const { rows } = await db.query<ContentRow>(
      `select c.*, v.text from daily_contents c join bible_verses v using (book, chapter, verse)
       where c.reviewed or not $1::boolean order by c.reviewed desc, c.id limit 1`,
      [production],
    );
    const themes = await db.query<{ theme: string }>(
      'select distinct theme from daily_contents where reviewed or not $1::boolean', [production],
    );
    const body: SampleResponse = {
      content: rows[0] ? await toContent(db, rows[0], langOf(req)) : null,
      themes: themes.rows.map((r) => r.theme),
    };
    res.json(body);
  });

  app.post('/auth/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError('checkFields', 400, fieldErrors(parsed.error, langOf(req)));
    if (!registerLimit(req.ip ?? '')) throw tooMany();
    const { email, password, name, goal, timezone, language } = parsed.data;
    const { rows } = await db.query<User>(
      `insert into users (email, password_hash, name, goal, timezone, language) values ($1, $2, $3, $4, $5, $6)
       on conflict (email) do nothing returning ${USER_COLUMNS}`,
      [email, await hashPassword(password), name, goal, timezone, language ?? null],
    );
    if (!rows[0]) throw fail('emailTaken', 409, { email: 'emailTaken' });
    await openSession(req, res, rows[0], 201);
  });

  app.post('/auth/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError('checkFields', 400, fieldErrors(parsed.error, langOf(req)));
    const { email, password } = parsed.data;
    if (!loginLimit(`${req.ip} ${email}`)) throw tooMany();
    const { rows } = await db.query<User & { password_hash: string }>(
      `select ${USER_COLUMNS}, password_hash from users where email = $1`,
      [email],
    );
    if (!(await verifyPassword(password, rows[0]?.password_hash))) {
      throw fail('badLogin', 401);
    }
    const { password_hash: _, ...user } = rows[0]!;
    await openSession(req, res, user, 200);
  });

  app.post('/auth/logout', async (req, res) => {
    const token = readToken(req);
    if (token) await db.query('delete from sessions where token_hash = $1', [hashToken(token)]);
    res.clearCookie(COOKIE, cookieOptions).status(204).end();
  });

  app.put('/me/language', async (req, res) => {
    const user = await requireUser(req);
    const parsed = languageSchema.safeParse(req.body);
    if (!parsed.success) throw fail('invalidRequest', 400);
    await db.query('update users set language = $2 where id = $1', [user.id, parsed.data.language]);
    res.status(204).end();
  });

  app.delete('/me', async (req, res) => {
    const user = await requireUser(req);
    await db.query('delete from users where id = $1', [user.id]);
    res.clearCookie(COOKIE, cookieOptions).status(204).end();
  });

  app.get('/today', async (req, res) => {
    const user = await requireUser(req);
    const date = localDate(now(), user.timezone);
    const c = await contentFor(date);
    if (!c) throw fail('noVerseToday', 503);
    const favorite = await db.query(
      'select 1 from favorites where user_id = $1 and book = $2 and chapter = $3 and verse = $4',
      [user.id, c.book, c.chapter, c.verse],
    );
    const body: TodayResponse = {
      user,
      content: { date, ...await toContent(db, c, langOf(req)) },
      favorite: !!favorite.rows[0],
    };
    res.json(body);
  });

  app.use('/bible', bibleRoutes(db));
  app.use('/favorites', favoriteRoutes(db, requireUser));
  app.use('/admin', adminRoutes(db, requireUser, now));

  app.use((_req, _res, next) => next(fail('notFound', 404)));
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const lang = langOf(req);
    if (err instanceof ApiError) {
      const fields = Object.fromEntries(Object.entries(err.fields).map(([name, text]) => [name, errorText(lang, text)]));
      res.status(err.status).json({ error: errorText(lang, err.message), fields });
      return;
    }
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      res.status(status).json({ error: errorText(lang, 'invalidRequest') });
      return;
    }
    console.error(err);
    res.status(500).json({ error: errorText(lang, 'unknown') });
  });
  return app;
}
