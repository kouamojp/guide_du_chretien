import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import {
  bookFromSlug, bookName, bookNames, bookSlug, contentSchema, formatDay, markWords, parseReference, pickLang, themeName, themes, toEnglish, toFrench, translationSchema,
  type AdminContent, type AdminOverview, type AuthResponse, type BibleChapter, type BibleSearch, type Favorite, type SampleResponse, type ScheduleDay, type TodayResponse,
} from '@gdc/shared';
import { createApp } from '../src/app.ts';
import { drafts } from '../src/content.ts';
import { englishDrafts } from '../src/content-en.ts';
import { localDate } from '../src/dates.ts';
import { openDb, seed, type Db } from '../src/db.ts';

let db: Db;
let now = new Date('2026-12-28T12:00:00Z');
const servers: ReturnType<ReturnType<typeof createApp>['listen']>[] = [];
let base: string;
let prod: string;

async function listen(production: boolean) {
  const server = createApp(db, { production, now: () => now }).listen(0);
  servers.push(server);
  await new Promise((r) => server.once('listening', r));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

before(async () => {
  db = await openDb({ memory: true });
  base = await listen(false);
  prod = await listen(true);
});
after(async () => {
  servers.forEach((s) => { s.close(); s.closeAllConnections(); });
  await db.close();
});

const person = (email: string, extra = {}) => ({
  name: 'Test', email, password: 'motdepasse', goal: 'paix', timezone: 'Africa/Douala', consent: true, ...extra,
});
const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}, root = base) =>
  fetch(root + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
const bearer = (token?: string) => ({ Authorization: `Bearer ${token}` });
async function signUp(email: string, extra = {}) {
  const res = await call('POST', '/auth/register', person(email, extra));
  assert.equal(res.status, 201);
  return ((await res.json()) as AuthResponse).token!;
}

test('la Bible complète est importée et chaque contenu a un nom de livre', async () => {
  const { rows } = await db.query<{ n: number; b: number }>('select count(*)::int n, count(distinct book)::int b from bible_verses');
  assert.deepEqual(rows[0], { n: 31170, b: 66 });
  const books = await db.query<{ book: string }>('select distinct book from bible_verses');
  assert.deepEqual(books.rows.map((r) => r.book).sort(), Object.keys(bookNames).sort());
  for (const d of drafts) assert.ok(bookNames[d.book], d.book);
});

test('mobile : inscription, verset du jour, déconnexion', async () => {
  const token = await signUp('Mobile@Example.com ');
  const res = await call('GET', '/today', undefined, bearer(token));
  const body = (await res.json()) as TodayResponse;
  assert.equal(body.user.email, 'mobile@example.com');
  assert.equal(body.content.date, '2026-12-28');
  assert.ok(body.content.verse.text.length > 20);
  assert.equal('password_hash' in body.user, false);
  assert.equal((await call('POST', '/auth/logout', undefined, bearer(token))).status, 204);
  assert.equal((await call('GET', '/today', undefined, bearer(token))).status, 401);
});

test('web : session par cookie httpOnly, sans jeton dans la réponse', async () => {
  const res = await call('POST', '/auth/register', person('web@example.com'), { 'X-Client': 'web' });
  assert.equal(((await res.json()) as AuthResponse).token, undefined);
  const cookie = res.headers.get('set-cookie')!;
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.equal((await call('GET', '/today', undefined, { Cookie: cookie.split(';')[0]! })).status, 200);
});

test('le même compte fonctionne sur les deux clients', async () => {
  await signUp('double@example.com');
  const res = await call('POST', '/auth/login', { email: 'DOUBLE@example.com', password: 'motdepasse' }, { 'X-Client': 'web' });
  assert.equal(res.status, 200);
});

test('refuse les données invalides, les doublons et les mauvais mots de passe', async () => {
  const bad = await call('POST', '/auth/register', person('x', { password: 'court', consent: false, timezone: 'Mars/Base' }));
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(((await bad.json()) as { fields: object }).fields).sort(), ['consent', 'email', 'password', 'timezone']);
  await signUp('seul@example.com');
  assert.equal((await call('POST', '/auth/register', person('seul@example.com'))).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'seul@example.com', password: 'faux' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'absent@example.com', password: 'faux' })).status, 401);
  assert.equal((await call('GET', '/today')).status, 401);
  assert.equal((await call('GET', '/today', undefined, bearer('invente'))).status, 401);
});

test('bloque les essais répétés de mot de passe', async () => {
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await call('POST', '/auth/login', { email: 'force@example.com', password: 'faux' })).status;
  assert.equal(last, 429);
});

test('le verset change à minuit, heure locale', async () => {
  const token = await signUp('minuit@example.com');
  const at = async (iso: string) => {
    now = new Date(iso);
    return ((await (await call('GET', '/today', undefined, bearer(token))).json()) as TodayResponse).content;
  };
  // Douala est à UTC+1 : minuit y correspond à 23 h UTC.
  const before = await at('2026-12-28T22:59:00Z');
  const next = await at('2026-12-28T23:01:00Z');
  assert.equal(next.date, '2026-12-29');
  assert.notEqual(before.verse.reference, next.verse.reference);
  assert.equal(localDate(new Date('2026-12-28T23:01:00Z'), 'America/Toronto'), '2026-12-28');
});

test('la suppression du compte efface aussi les sessions', async () => {
  const token = await signUp('adieu@example.com');
  assert.equal((await call('DELETE', '/me', undefined, bearer(token))).status, 204);
  assert.equal((await call('GET', '/today', undefined, bearer(token))).status, 401);
  assert.equal((await db.query("select 1 from users where email = 'adieu@example.com'")).rows.length, 0);
});

test('en production, un contenu non relu ne sort pas', async () => {
  const sample = async (root: string) => (await (await call('GET', '/sample', undefined, {}, root)).json()) as SampleResponse;
  assert.deepEqual(await sample(prod), { content: null, themes: [] });
  assert.equal((await sample(base)).content?.reviewed, false);
  const token = await signUp('prod@example.com');
  assert.equal((await call('GET', '/today', undefined, bearer(token), prod)).status, 503);
  await db.query('update daily_contents set reviewed = true where id = 1');
  const res = await call('GET', '/today', undefined, bearer(token), prod);
  assert.equal(((await res.json()) as TodayResponse).content.verse.reference, 'Hébreux 11:1');
  const shown = await sample(prod);
  assert.deepEqual([shown.content?.verse.reference, shown.content?.reviewed, shown.themes], ['Hébreux 11:1', true, ['Foi']]);
});

test('valider ou retirer des contenus ne change pas le verset en cours de journée', async () => {
  const token = await signUp('stable@example.com');
  const at = async (iso: string) => {
    now = new Date(iso);
    const res = await call('GET', '/today', undefined, bearer(token), prod);
    assert.equal(res.status, 200);
    return ((await res.json()) as TodayResponse).content.verse.reference;
  };
  await db.query('update daily_contents set reviewed = (id in (2, 4))');
  const morning = await at('2027-01-10T08:00:00Z');
  await db.query('update daily_contents set reviewed = true');
  assert.equal(await at('2027-01-10T18:00:00Z'), morning);
  const tomorrow = await at('2027-01-11T08:00:00Z');
  assert.notEqual(tomorrow, morning);
  assert.equal(await at('2027-01-10T18:00:00Z'), morning);

  // Seule exception : le contenu du jour est lui-même retiré.
  await db.query("update daily_contents set reviewed = false where id = (select content_id from daily_schedule where date = '2027-01-10')");
  assert.notEqual(await at('2027-01-10T19:00:00Z'), morning);
});

async function signUpAdmin(email: string) {
  const token = await signUp(email);
  await db.query('update users set is_admin = true where email = $1', [email]);
  return bearer(token);
}
const draft = {
  theme: 'Paix', book: 'JOH', chapter: 14, verse: 27, explanation: 'Explication', prayer: 'Prière',
  meditation: 'Méditation', action: 'Action', reviewed: false,
};

test("l'administration est fermée aux visiteurs et aux comptes ordinaires", async () => {
  // S'inscrire en se déclarant administrateur ne donne aucun droit.
  const user = bearer(await signUp('curieux@example.com', { isAdmin: true, is_admin: true }));
  for (const [method, path] of [
    ['GET', '/admin/contents'], ['GET', '/admin/contents/1'], ['POST', '/admin/contents'], ['PUT', '/admin/contents/1'], ['PUT', '/admin/contents/1/en'],
    ['DELETE', '/admin/contents/1'], ['GET', '/admin/verse'], ['GET', '/admin/schedule'],
    ['PUT', '/admin/schedule/2030-01-01'], ['DELETE', '/admin/schedule/2030-01-01'],
  ] as const) {
    const body = method === 'POST' || method === 'PUT' ? draft : undefined;
    assert.equal((await call(method, path, body)).status, 401, path);
    assert.equal((await call(method, path, body, user)).status, 403, path);
  }
});

test('admin : créer, relire, publier, puis supprimer un contenu', async () => {
  const admin = await signUpAdmin('admin@example.com');
  const bad = await call('POST', '/admin/contents', { ...draft, verse: 99, prayer: 'x' }, admin);
  assert.equal(bad.status, 400);
  assert.ok(((await bad.json()) as { fields: Record<string, string> }).fields.verse);
  assert.equal((await call('POST', '/admin/contents', { ...draft, prayer: '  ' }, admin)).status, 400);

  const created = await call('POST', '/admin/contents', draft, admin);
  assert.equal(created.status, 201);
  const content = (await created.json()) as AdminContent;
  assert.equal(content.reference, 'Jean 14:27');
  assert.match(content.verseText, /paix/);
  assert.equal(content.reviewedBy, null);

  const path = `/admin/contents/${content.id}`;
  const published = (await (await call('PUT', path, { ...draft, prayer: 'Corrigée', reviewed: true }, admin)).json()) as AdminContent;
  assert.deepEqual([published.prayer, published.reviewed, published.reviewedBy], ['Corrigée', true, 'Test']);
  assert.equal((await call('DELETE', path, undefined, admin)).status, 409);
  await call('PUT', path, draft, admin);
  assert.equal((await call('DELETE', path, undefined, admin)).status, 204);
  assert.equal((await call('GET', path, undefined, admin)).status, 404);
  assert.equal((await call('GET', '/admin/contents/abc', undefined, admin)).status, 404);
  const { contents } = (await (await call('GET', '/admin/contents', undefined, admin)).json()) as AdminOverview;
  assert.equal(contents.length, drafts.length);
});

test('admin : un contenu programmé sort à la date prévue, sans toucher aux jours commencés', async () => {
  now = new Date('2027-03-01T08:00:00Z');
  const admin = await signUpAdmin('calendrier@example.com');
  const create = async (reviewed: boolean) =>
    ((await (await call('POST', '/admin/contents', { ...draft, reviewed }, admin)).json()) as AdminContent).id;
  const id = await create(true);
  const put = async (date: string, contentId: number) =>
    (await call('PUT', `/admin/schedule/${date}`, { contentId }, admin)).status;
  assert.equal(await put('2027-03-05', id), 204);
  assert.equal(await put('2027-03-05', await create(false)), 409);
  assert.equal(await put('2027-03-01', id), 409);
  assert.equal(await put('2027-02-31', id), 400);
  assert.equal(await put('2027-03-06', id), 204);
  assert.equal((await call('DELETE', '/admin/schedule/2027-03-06', undefined, admin)).status, 204);

  const days = (await (await call('GET', '/admin/schedule', undefined, admin)).json()) as ScheduleDay[];
  assert.equal(days.length, 30);
  assert.deepEqual([days[0]!.date, days[0]!.locked, days[1]!.locked], ['2027-03-01', true, false]);
  assert.deepEqual([days[4]!.content?.id, days[5]!.content], [id, null]);

  now = new Date('2027-03-05T08:00:00Z');
  const today = (await (await call('GET', '/today', undefined, admin, prod)).json()) as TodayResponse;
  assert.equal(today.content.verse.reference, 'Jean 14:27');
  // À 11 h UTC, le 6 mars a commencé à Kiritimati.
  now = new Date('2027-03-05T11:00:00Z');
  assert.equal(await put('2027-03-06', id), 409);
});

test('Bible : lecture d\'un chapitre, passage au livre voisin et adresses inconnues', async () => {
  const get = async (path: string) => (await (await call('GET', path)).json()) as BibleChapter;
  const john = await get('/bible/JOH/3');
  assert.equal(john.verses.length, 36);
  assert.match(john.verses[15]!.text, /Dieu a tant aimé le monde/);
  assert.deepEqual((await get('/bible/JOH/21')).next, { book: 'ACT', chapter: 1 });
  assert.deepEqual((await get('/bible/JOH/1')).previous, { book: 'LUK', chapter: 24 });
  assert.equal((await get('/bible/GEN/1')).previous, null);
  assert.equal((await get('/bible/REV/22')).next, null);
  for (const path of ['/bible/JOH/22', '/bible/JOH/0', '/bible/XXX/1', '/bible/JOH/abc']) {
    assert.equal((await call('GET', path)).status, 404, path);
  }
  for (const book of Object.keys(bookNames)) assert.equal(bookFromSlug(bookSlug(book)), book);
});

test('Bible : recherche sans accents, par mots entiers ou par référence', async () => {
  const search = async (q: string, page = 1) =>
    (await (await call('GET', `/bible/search?${new URLSearchParams({ q, page: String(page) })}`)).json()) as BibleSearch;
  const plain = await search('berger manquerai');
  assert.deepEqual(plain.results.map((r) => [r.book, r.chapter, r.verse]), [['PSA', 23, 1]]);
  assert.equal((await search('ÉTERNEL')).total, (await search('eternel')).total);
  assert.ok((await search('cœur')).total > 100);
  assert.equal((await search('cœur')).total, (await search('coeur')).total);
  // « roi » ne doit pas trouver « croire ».
  for (const r of (await search('roi')).results) assert.ok(markWords(r.text, 'roi').some((p) => p.found), r.text);
  const first = await search('foi');
  const second = await search('foi', 2);
  assert.equal(first.results.length, 50);
  assert.notDeepEqual(first.results[0], second.results[0]);
  assert.deepEqual((await search('Jean 3:16')).reference, { book: 'JOH', chapter: 3, verse: 16 });
  assert.equal((await search('Jean 3:99')).reference, null);
  assert.deepEqual(parseReference('1 cor 13'), { book: '1CO', chapter: 13 });
  assert.deepEqual(parseReference('psaume 23.4'), { book: 'PSA', chapter: 23, verse: 4 });
  assert.equal(parseReference('grâce'), null);
  assert.equal((await search('zzzzz')).total, 0);
  assert.equal((await call('GET', '/bible/search?q=a')).status, 400);
  assert.equal((await call('GET', '/bible/search?q=.*%27%3B--')).status, 400);
});

test('favoris : ajouter, retrouver, retirer, sans voir ceux des autres', async () => {
  const join = async (email: string) =>
    bearer(((await (await call('POST', '/auth/register', person(email))).json()) as AuthResponse).token);
  const [ana, ben] = [await join('ana@example.com'), await join('ben@example.com')];
  const list = async (who: Record<string, string>, query = '') =>
    ((await (await call('GET', `/favorites${query}`, undefined, who)).json()) as Favorite[]).map((f) => `${f.book} ${f.chapter}:${f.verse}`);

  assert.equal((await call('GET', '/favorites')).status, 401);
  assert.equal((await call('PUT', '/favorites/JOH/3/16')).status, 401);
  for (const path of ['JOH/3/16', 'JOH/3/16', 'PSA/23/1']) {
    assert.equal((await call('PUT', `/favorites/${path}`, undefined, ana)).status, 204);
  }
  for (const path of ['JOH/3/99', 'XXX/1/1', 'JOH/3/a']) {
    assert.equal((await call('PUT', `/favorites/${path}`, undefined, ana)).status, 404, path);
  }
  assert.deepEqual(await list(ana), ['PSA 23:1', 'JOH 3:16']);
  assert.deepEqual(await list(ana, '?book=JOH&chapter=3'), ['JOH 3:16']);
  assert.deepEqual(await list(ben), []);
  await call('DELETE', '/favorites/JOH/3/16', undefined, ben);
  assert.equal((await list(ana)).length, 2);
  assert.equal((await call('DELETE', '/favorites/JOH/3/16', undefined, ana)).status, 204);
  assert.deepEqual(await list(ana), ['PSA 23:1']);

  const today = async () => (await (await call('GET', '/today', undefined, ana)).json()) as TodayResponse;
  const place = parseReference((await today()).content.verse.reference)!;
  assert.equal((await today()).favorite, false);
  await call('PUT', `/favorites/${place.book}/${place.chapter}/${place.verse}`, undefined, ana);
  assert.equal((await today()).favorite, true);
  assert.equal((await call('DELETE', '/me', undefined, ana)).status, 204);
  assert.equal((await db.query('select 1 from favorites')).rows.length, 0);
});

test('brouillons : cinq par thème au moins, textes complets, et un brouillon supprimé ne revient pas', async () => {
  for (const theme of themes) assert.ok(drafts.filter((d) => d.theme === theme).length >= 5, theme);
  for (const d of drafts) assert.ok(contentSchema.safeParse({ ...d, reviewed: false }).success, `${d.book} ${d.chapter}:${d.verse}`);
  assert.equal(new Set(drafts.map((d) => `${d.book} ${d.chapter}:${d.verse}`)).size, drafts.length);
  await db.query('delete from daily_contents where id = 9');
  await seed(db);
  assert.equal((await db.query('select 1 from daily_contents where id = 9')).rows.length, 0);
  // Ancienne base : 7 contenus, sans suivi des brouillons.
  await db.query('delete from daily_contents where id > 6');
  await db.query('delete from seeded_drafts');
  await seed(db);
  const ids = (await db.query<{ id: number }>('select id from daily_contents where id < 10 order by id')).rows.map((r) => r.id);
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 8, 9]);
});

test('langue : choix à partir des préférences, français par défaut', () => {
  for (const [given, expected] of [
    [undefined, 'fr'], ['', 'fr'], ['*', 'fr'], ['de-DE', 'fr'], ['en-US,en;q=0.9', 'en'], ['de,en;q=0.5', 'en'],
    ['en;q=0.3, fr-CA;q=0.8', 'fr'], ['en;q=0', 'fr'], ['en-GB', 'en'],
  ] as const) assert.equal(pickLang(given), expected, String(given));
});

test('langue : livres, thèmes, dates et références en anglais', () => {
  const slugs = Object.keys(bookNames).map((b) => bookSlug(b, 'en'));
  assert.equal(new Set(slugs).size, 66);
  for (const b of Object.keys(bookNames)) {
    assert.notEqual(bookName(b, 'en'), b);
    assert.equal(bookFromSlug(bookSlug(b, 'en'), 'en'), b);
    assert.deepEqual(parseReference(`${bookName(b, 'en')} 1:2`, 'en'), { book: b, chapter: 1, verse: 2 });
  }
  assert.deepEqual(parseReference('psalm 23', 'en'), { book: 'PSA', chapter: 23 });
  assert.equal(themeName('Foi', 'en'), 'Faith');
  assert.equal(themeName('Foi', 'fr'), 'Foi');
  assert.equal(formatDay('2026-12-28', 'en'), 'Monday, December 28');
  assert.equal(formatDay('2027-01-01'), 'vendredi 1er janvier');
});

test('langue : l’API répond dans la langue demandée', async () => {
  const english = { 'Accept-Language': 'en' };
  const read = async (res: Response) => (await res.json()) as { error: string; fields: Record<string, string> };
  assert.equal((await read(await call('GET', '/today', undefined, english))).error, 'Sign in to continue.');
  assert.equal((await read(await call('GET', '/today'))).error, 'Connectez-vous pour continuer.');
  const bad = await read(await call('POST', '/auth/register', person('x'), english));
  assert.equal(bad.error, 'Check the highlighted fields.');
  assert.equal(bad.fields.email, 'Invalid email address.');
  const search = (await (await call('GET', '/bible/search?q=John%203:16', undefined, english)).json()) as BibleSearch;
  assert.deepEqual(search.reference, { book: 'JOH', chapter: 3, verse: 16 });
});

test('langue : le compte garde la langue choisie', async () => {
  const today = async (token: string, headers = {}) =>
    (await (await call('GET', '/today', undefined, { ...bearer(token), ...headers })).json()) as TodayResponse;
  assert.equal((await today(await signUp('langue-vide@example.com'))).user.language, null);
  const token = await signUp('langue@example.com', { language: 'en' });
  const body = await today(token, { 'Accept-Language': 'en' });
  assert.equal(body.user.language, 'en');
  const { place, reference } = body.content.verse;
  assert.equal(reference, `${bookName(place.book, 'en')} ${place.chapter}:${place.verse}`);
  assert.equal((await call('PUT', '/me/language', { language: 'fr' }, bearer(token))).status, 204);
  assert.equal((await today(token)).user.language, 'fr');
  assert.equal((await call('PUT', '/me/language', { language: 'de' }, bearer(token))).status, 400);
  assert.equal((await call('PUT', '/me/language', { language: 'en' })).status, 401);
});

const english = { 'Accept-Language': 'en' };

test('correspondance : chaque verset des deux Bibles retrouve son équivalent', async () => {
  type Row = { book: string; chapter: number; verse: number };
  const key = (p: Row) => `${p.book} ${p.chapter}:${p.verse}`;
  const fr = (await db.query<Row>('select book, chapter, verse from bible_verses')).rows;
  const en = (await db.query<Row>('select book, chapter, verse from bible_verses_en')).rows;
  assert.equal(en.length, 31086);
  const [inFr, inEn] = [new Set(fr.map(key)), new Set(en.map(key))];
  const missing: string[] = [];
  for (const p of fr) {
    const found = toEnglish(p);
    if (found.length === 0) missing.push(key(p));
    for (const e of found) assert.ok(inEn.has(key(e)), `${key(p)} -> ${key(e)}`);
  }
  // Versets que la Berean Standard Bible donne en note.
  assert.equal(missing.length, 14);
  for (const e of en) {
    const back = toFrench(e);
    assert.ok(back.length > 0, key(e));
    for (const p of back) {
      assert.ok(inFr.has(key(p)), `${key(e)} -> ${key(p)}`);
      assert.ok(toEnglish(p).some((x) => key(x) === key(e)), key(e));
    }
  }
  const at = (book: string, chapter: number, verse: number) => ({ book, chapter, verse });
  assert.deepEqual(toEnglish(at('PSA', 4, 9)), [at('PSA', 4, 8)]);
  assert.deepEqual(toEnglish(at('PSA', 51, 12)), [at('PSA', 51, 10)]);
  assert.deepEqual(toEnglish(at('JOH', 3, 16)), [at('JOH', 3, 16)]);
  assert.deepEqual(toFrench(at('ISA', 9, 6)), [at('ISA', 9, 5)]);
});

test('Bible anglaise : lecture et recherche', async () => {
  const get = async (path: string) => call('GET', path, undefined, english);
  const psalm = await get('/bible/PSA/51');
  assert.match(psalm.headers.get('vary') ?? '', /Accept-Language/i);
  const { verses } = (await psalm.json()) as BibleChapter;
  assert.equal(verses.length, 19);
  assert.match(verses[9]!.text, /clean heart/);
  assert.equal(((await (await call('GET', '/bible/PSA/51')).json()) as BibleChapter).verses.length, 21);
  const found = (await (await get('/bible/search?q=shepherd')).json()) as BibleSearch;
  assert.ok(found.results.some((r) => r.book === 'PSA' && r.chapter === 23 && r.verse === 1));
  const reference = async (q: string) => ((await (await get(`/bible/search?q=${encodeURIComponent(q)}`)).json()) as BibleSearch).reference;
  assert.deepEqual(await reference('Psalm 51:19'), { book: 'PSA', chapter: 51, verse: 19 });
  assert.equal(await reference('Psalm 51:21'), null);
});

test('favoris : gardés dans une langue, retrouvés dans l’autre avec le bon numéro', async () => {
  const auth = bearer(await signUp('deux-langues@example.com'));
  const list = async (headers = {}, query = '') =>
    ((await (await call('GET', `/favorites${query}`, undefined, { ...auth, ...headers })).json()) as Favorite[])
      .map((f) => `${f.book} ${f.chapter}:${f.verse} ${f.lang}`).sort();
  const set = async (method: string, place: string, headers = {}) =>
    assert.equal((await call(method, `/favorites/${place}`, undefined, { ...auth, ...headers })).status, 204, place);

  await set('PUT', 'PSA/51/10', english);
  assert.deepEqual(await list(), ['PSA 51:12 fr']);
  assert.deepEqual(await list(english), ['PSA 51:10 en']);
  await set('DELETE', 'PSA/51/12');
  assert.deepEqual(await list(english), []);

  // Le titre du psaume et son premier verset ne font qu'un en anglais.
  await set('PUT', 'PSA/3/1');
  await set('PUT', 'PSA/3/2');
  assert.deepEqual(await list(english), ['PSA 3:1 en']);
  await set('DELETE', 'PSA/3/1', english);
  assert.deepEqual(await list(), []);

  // Le chapitre change de numéro d'une Bible à l'autre.
  await set('PUT', 'JON/1/17', english);
  assert.deepEqual(await list({}, '?book=JON&chapter=2'), ['JON 2:1 fr']);
  assert.deepEqual(await list(english, '?book=JON&chapter=1'), ['JON 1:17 en']);
  assert.deepEqual(await list(english, '?book=JON&chapter=2'), []);
  await set('DELETE', 'JON/1/17', english);

  // Absent de la Bible anglaise : le favori reste visible, en français.
  await set('PUT', 'ACT/8/37');
  assert.deepEqual(await list(english), ['ACT 8:37 fr']);
  await set('DELETE', 'ACT/8/37', english);
  assert.deepEqual(await list(), []);
  assert.equal((await call('PUT', '/favorites/PSA/51/99', undefined, { ...auth, ...english })).status, 404);
});

test('verset du jour : même contenu dans les deux langues, avec la numérotation de chacune', async () => {
  const auth = bearer(await signUp('jour-anglais@example.com'));
  const { rows } = await db.query<{ id: number }>("select id from daily_contents where book = 'PSA' and chapter = 4 and verse = 9");
  now = new Date('2028-03-01T12:00:00Z');
  await db.query("insert into daily_schedule (date, content_id) values ('2028-03-01', $1)", [rows[0]!.id]);
  const read = async (headers = {}) => (await (await call('GET', '/today', undefined, { ...auth, ...headers })).json()) as TodayResponse;
  const [fr, en] = [await read(), await read(english)];
  assert.equal(fr.content.verse.reference, 'Psaumes 4:9');
  assert.equal(en.content.verse.reference, 'Psalm 4:8');
  assert.equal(en.content.verse.version, 'Berean Standard Bible');
  assert.match(en.content.verse.text, /^I will lie down and sleep in peace/);
  assert.equal(en.content.explanation, fr.content.explanation);
  assert.equal((await call('PUT', '/favorites/PSA/4/8', undefined, { ...auth, ...english })).status, 204);
  assert.equal((await read()).favorite, true);
});

test('commentaires anglais : un brouillon par contenu, avec des citations exactes', async () => {
  const keys = drafts.map((d) => `${d.book} ${d.chapter}:${d.verse}`);
  assert.deepEqual(Object.keys(englishDrafts).sort(), keys.sort());
  const { rows } = await db.query<{ text: string }>('select text from bible_verses_en');
  const bible = rows.map((r) => r.text).join('\n');
  // Mots de l'original ou du lecteur, qui ne sont pas des citations.
  const own = ['peace, peace,', 'us', 'we'];
  for (const [key, [explanation, prayer, meditation, action]] of Object.entries(englishDrafts)) {
    assert.ok(translationSchema.safeParse({ explanation, prayer, meditation, action, reviewed: false }).success, key);
    assert.match(prayer, / Amen\.$/, key);
    for (const [, quote] of [explanation, prayer, meditation, action].join(' ').matchAll(/“([^”]+)”/g)) {
      assert.ok(own.includes(quote!) || bible.includes(quote!.replace(/[.,]$/, '')), `${key} : ${quote}`);
    }
  }
});

test('commentaires anglais : le français reste affiché jusqu’à la relecture', async () => {
  now = new Date('2028-04-01T08:00:00Z');
  const admin = await signUpAdmin('relecture@example.com');
  const id = ((await (await call('POST', '/admin/contents', { ...draft, reviewed: true }, admin)).json()) as AdminContent).id;
  await db.query("insert into daily_schedule (date, content_id) values ('2028-04-01', $1)", [id]);
  const today = async (headers = {}) => {
    const { content } = (await (await call('GET', '/today', undefined, { ...admin, ...headers }, prod)).json()) as TodayResponse;
    return [content.verse.lang, content.commentaryLang, content.prayer, content.reviewed];
  };
  const path = `/admin/contents/${id}`;
  const english = { explanation: 'Explanation', prayer: 'Prayer', meditation: 'Meditation', action: 'Act' };
  const save = async (body: object) => call('PUT', `${path}/en`, body, admin);

  assert.deepEqual(await today({ 'Accept-Language': 'en' }), ['en', 'fr', 'Prière', true]);
  assert.equal((await save({ ...english, prayer: ' ', reviewed: false })).status, 400);
  const saved = (await (await save({ ...english, reviewed: false })).json()) as AdminContent;
  assert.deepEqual([saved.english?.prayer, saved.english?.reviewed, saved.english?.reviewedBy], ['Prayer', false, null]);
  assert.equal(saved.englishVerse.reference, 'John 14:27');
  assert.deepEqual(await today({ 'Accept-Language': 'en' }), ['en', 'fr', 'Prière', true]);

  const published = (await (await save({ ...english, reviewed: true })).json()) as AdminContent;
  assert.deepEqual([published.english?.reviewed, published.english?.reviewedBy], [true, 'Test']);
  assert.deepEqual(await today({ 'Accept-Language': 'en' }), ['en', 'en', 'Prayer', true]);
  assert.deepEqual(await today(), ['fr', 'fr', 'Prière', true]);

  // Corriger le français ne touche pas à l'anglais ; changer de verset oblige à le relire.
  const put = async (body: object) => ((await (await call('PUT', path, body, admin)).json()) as AdminContent).english?.reviewed;
  assert.equal(await put({ ...draft, prayer: 'Corrigée', reviewed: true }), true);
  assert.equal(await put({ ...draft, verse: 26, reviewed: true }), false);
  // Un nouveau démarrage ne remplace pas un texte corrigé.
  await db.query("update contents_en set prayer = 'Fixed' where content_id = 1");
  await seed(db);
  assert.equal((await db.query<{ prayer: string }>('select prayer from contents_en where content_id = 1')).rows[0]!.prayer, 'Fixed');
  assert.equal((await call('PUT', '/admin/contents/99999/en', { ...english, reviewed: false }, admin)).status, 404);
});
