import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import type { AuthResponse, TodayResponse } from '@gdc/shared';
import { createApp, localDate } from '../src/app.ts';
import { bookNames, drafts } from '../src/content.ts';
import { openDb, type Db } from '../src/db.ts';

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
  const token = await signUp('prod@example.com');
  assert.equal((await call('GET', '/today', undefined, bearer(token), prod)).status, 503);
  await db.query('update daily_contents set reviewed = true where id = 1');
  const res = await call('GET', '/today', undefined, bearer(token), prod);
  assert.equal(((await res.json()) as TodayResponse).content.verse.reference, 'Hébreux 11:1');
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
