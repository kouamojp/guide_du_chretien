import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { drafts } from './content.ts';
import { englishDrafts } from './content-en.ts';

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  close(): Promise<void>;
}

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Texte sans accents ni majuscules pour la recherche : même règle que searchWords,
// sans dépendre de la langue configurée dans PostgreSQL.
const accents = 'ÀÂÄàâäÇçÉÈÊËéèêëÎÏîïÔÖôöÙÛÜùûü';
const letters = 'AAAaaaCcEEEEeeeeIIiiOOooUUUuuu';
const plainText = `lower(replace(replace(translate(text, '${accents}', '${letters}'), 'œ', 'oe'), 'Œ', 'OE'))`;

const schema = [
  `create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    name text not null,
    goal text not null,
    timezone text not null,
    consent_at timestamptz not null default now(),
    created_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    token_hash text primary key,
    user_id uuid not null references users(id) on delete cascade,
    expires_at timestamptz not null
  )`,
  `create index if not exists sessions_user on sessions(user_id)`,
  `create table if not exists bible_verses (
    book text not null,
    chapter int not null,
    verse int not null,
    text text not null,
    primary key (book, chapter, verse)
  )`,
  // Bible anglaise, dans sa propre numérotation. Contenus et favoris suivent toujours bible_verses ;
  // verse-map.ts fait le lien entre les deux.
  `create table if not exists bible_verses_en (
    book text not null,
    chapter int not null,
    verse int not null,
    text text not null,
    simple text generated always as (${plainText}) stored,
    primary key (book, chapter, verse)
  )`,
  `create table if not exists daily_contents (
    id int primary key,
    theme text not null,
    book text not null,
    chapter int not null,
    verse int not null,
    explanation text not null,
    prayer text not null,
    meditation text not null,
    action text not null,
    reviewed boolean not null default false,
    foreign key (book, chapter, verse) references bible_verses(book, chapter, verse)
  )`,
  // Commentaires anglais. Le thème et le verset restent ceux du contenu français.
  `create table if not exists contents_en (
    content_id int primary key references daily_contents(id) on delete cascade,
    explanation text not null,
    prayer text not null,
    meditation text not null,
    action text not null,
    reviewed boolean not null default false,
    reviewed_by uuid references users(id) on delete set null,
    reviewed_at timestamptz
  )`,
  // Contenu attribué à chaque date : une fois choisi, il ne change plus de la journée.
  `create table if not exists daily_schedule (
    date date primary key,
    content_id int not null references daily_contents(id) on delete cascade
  )`,
  `alter table users add column if not exists is_admin boolean not null default false`,
  // null : le compte n'a jamais choisi, l'interface garde la langue de l'appareil.
  `alter table users add column if not exists language text`,
  `alter table daily_contents add column if not exists reviewed_by uuid references users(id) on delete set null`,
  `alter table daily_contents add column if not exists reviewed_at timestamptz`,
  `alter table bible_verses add column if not exists simple text generated always as (${plainText}) stored`,
  // Brouillons déjà ajoutés : un brouillon supprimé ou corrigé ne revient pas au démarrage suivant.
  `create table if not exists seeded_drafts (id int primary key)`,
  `create table if not exists favorites (
    user_id uuid not null references users(id) on delete cascade,
    book text not null,
    chapter int not null,
    verse int not null,
    created_at timestamptz not null default now(),
    primary key (user_id, book, chapter, verse),
    foreign key (book, chapter, verse) references bible_verses(book, chapter, verse)
  )`,
  // Les brouillons fournis occupent les premiers numéros.
  `create sequence if not exists daily_contents_id_seq start 1000`,
  `alter table daily_contents alter column id set default nextval('daily_contents_id_seq')`,
];

/** memory: true sert aux tests. */
export async function openDb(options: { url?: string; memory?: boolean } = {}): Promise<Db> {
  let db: Db;
  if (options.url) {
    const pool = new pg.Pool({ connectionString: options.url });
    db = { query: (sql, params) => pool.query(sql, params) as never, close: () => pool.end() };
  } else {
    const dir = here('../.data');
    if (!options.memory) mkdirSync(dir, { recursive: true });
    const lite = await PGlite.create(options.memory ? undefined : `${dir}/pglite`);
    db = { query: (sql, params) => lite.query(sql, params) as never, close: () => lite.close() };
  }
  for (const statement of schema) await db.query(statement);
  await seed(db);
  return db;
}

async function seedBible(db: Db, table: string, file: string) {
  const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from ${table}`);
  const verses = readFileSync(here(`../data/${file}`), 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .flatMap((line) => {
      const m = /^(\w{3}) (\d+):(\d+) (.+)$/.exec(line);
      return m ? [[m[1]!, Number(m[2]), Number(m[3]), m[4]!.trim()] as const] : [];
    });
  if (rows[0]!.n < verses.length) {
    for (let i = 0; i < verses.length; i += 5000) {
      const part = verses.slice(i, i + 5000);
      await db.query(
        `insert into ${table} (book, chapter, verse, text)
         select * from unnest($1::text[], $2::int[], $3::int[], $4::text[])
         on conflict do nothing`,
        [part.map((v) => v[0]), part.map((v) => v[1]), part.map((v) => v[2]), part.map((v) => v[3])],
      );
    }
  }
}

/** Ajoute les Bibles et les brouillons qui n'ont jamais été ajoutés. */
export async function seed(db: Db) {
  await seedBible(db, 'bible_verses', 'lsg1910.txt');
  await seedBible(db, 'bible_verses_en', 'bsb.txt');
  // Bases remplies avant l'existence de seeded_drafts : elles ont déjà reçu les 7 premiers.
  await db.query(
    `insert into seeded_drafts select generate_series(1, 7)
     where exists (select 1 from daily_contents) and not exists (select 1 from seeded_drafts)`,
  );
  for (const [i, d] of drafts.entries()) {
    await db.query(
      `with added as (insert into seeded_drafts values ($1::int) on conflict do nothing returning id)
       insert into daily_contents (id, theme, book, chapter, verse, explanation, prayer, meditation, action)
       select id, $2, $3, $4::int, $5::int, $6, $7, $8, $9 from added on conflict (id) do nothing`,
      [i + 1, d.theme, d.book, d.chapter, d.verse, d.explanation, d.prayer, d.meditation, d.action],
    );
    const english = englishDrafts[`${d.book} ${d.chapter}:${d.verse}`];
    if (!english) continue;
    // Seulement si le contenu existe encore et porte toujours sur ce verset. Un texte déjà présent n'est pas touché.
    await db.query(
      `insert into contents_en (content_id, explanation, prayer, meditation, action)
       select id, $5, $6, $7, $8 from daily_contents
       where id = $1::int and book = $2 and chapter = $3::int and verse = $4::int
       on conflict do nothing`,
      [i + 1, d.book, d.chapter, d.verse, ...english],
    );
  }
}
