import type { Metadata } from 'next';
import Link from 'next/link';
import { markWords, parseReference, placeName, searchWords, type BibleSearch } from '@gdc/shared';
import { BibleSearchForm } from '@/components/bible-search';
import { bibleGet } from '@/lib/bible';
import { getT } from '@/lib/i18n';
import { localPath, placeHref } from '@/lib/paths';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.search.title, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  const { lang, t } = await getT();
  const params = await searchParams;
  const q = String(params.q ?? '').trim().slice(0, 100);
  const usable = searchWords(q).length > 0 || parseReference(q, lang) !== null;
  const query = (page: number | string) => new URLSearchParams({ q, page: String(page) });
  const pageHref = (page: number) => localPath(`/bible/recherche?${query(page)}`, lang);
  const found = usable ? await bibleGet<BibleSearch>(`/search?${query(String(params.page ?? 1))}`) : null;

  return (
    <>
      <h1 className="admin-title">{t.search.title}</h1>
      <BibleSearchForm query={q} />
      {q && !usable && <p className="intro">{t.errors.searchTooShort}</p>}
      {found?.reference && (
        <p className="passage"><Link className="button" href={placeHref(found.reference, lang)}>{t.search.read(placeName(found.reference, lang))}</Link></p>
      )}
      {found && !(found.reference && found.total === 0) && (
        <p className="small" role="status">
          {found.total === 0 ? t.search.none : t.search.verses(found.total)}
        </p>
      )}
      {found && found.results.length > 0 && (
        <ul className="rows results">
          {found.results.map((r) => (
            <li key={`${r.book}${r.chapter}:${r.verse}`}>
              <Link href={placeHref(r, lang)} prefetch={false}>{placeName(r, lang)}</Link>
              <p lang="fr">{markWords(r.text, q).map((w, i) => (w.found ? <mark key={i}>{w.part}</mark> : w.part))}</p>
            </li>
          ))}
        </ul>
      )}
      {found && found.pages > 1 && (
        <nav className="turn" aria-label={t.search.pages}>
          {found.page > 1 ? <Link className="button quiet" href={pageHref(found.page - 1)}>{t.search.previous}</Link> : <span />}
          {found.page < found.pages && <Link className="button" href={pageHref(found.page + 1)}>{t.search.next}</Link>}
        </nav>
      )}
    </>
  );
}
