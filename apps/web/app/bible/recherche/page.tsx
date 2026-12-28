import type { Metadata } from 'next';
import Link from 'next/link';
import { markWords, parseReference, searchWords, type BibleSearch } from '@gdc/shared';
import { BibleSearchForm } from '@/components/bible-search';
import { bibleGet, placeHref, placeName } from '@/lib/bible';

export const metadata: Metadata = { title: 'Chercher dans la Bible', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  const params = await searchParams;
  const q = String(params.q ?? '').trim().slice(0, 100);
  const usable = searchWords(q).length > 0 || parseReference(q) !== null;
  const query = (page: number | string) => new URLSearchParams({ q, page: String(page) });
  const found = usable ? await bibleGet<BibleSearch>(`/search?${query(String(params.page ?? 1))}`) : null;

  return (
    <>
      <h1 className="admin-title">Chercher dans la Bible</h1>
      <BibleSearchForm query={q} />
      {q && !usable && <p className="intro">Écrivez un mot d’au moins deux lettres, ou une référence comme Jean 3:16.</p>}
      {found?.reference && (
        <p className="passage"><Link className="button" href={placeHref(found.reference)}>Lire {placeName(found.reference)}</Link></p>
      )}
      {found && !(found.reference && found.total === 0) && (
        <p className="small" role="status">
          {found.total === 0
            ? 'Aucun verset ne contient tous ces mots. Essayez avec un seul mot, ou son début.'
            : `${found.total.toLocaleString('fr')} ${found.total > 1 ? 'versets' : 'verset'}`}
        </p>
      )}
      {found && found.results.length > 0 && (
        <ul className="rows results">
          {found.results.map((r) => (
            <li key={`${r.book}${r.chapter}:${r.verse}`}>
              <Link href={placeHref(r)} prefetch={false}>{placeName(r)}</Link>
              <p>{markWords(r.text, q).map((w, i) => (w.found ? <mark key={i}>{w.part}</mark> : w.part))}</p>
            </li>
          ))}
        </ul>
      )}
      {found && found.pages > 1 && (
        <nav className="turn" aria-label="Pages de résultats">
          {found.page > 1 ? <Link className="button quiet" href={`/bible/recherche?${query(found.page - 1)}`}>Page précédente</Link> : <span />}
          {found.page < found.pages && <Link className="button" href={`/bible/recherche?${query(found.page + 1)}`}>Page suivante</Link>}
        </nav>
      )}
    </>
  );
}
