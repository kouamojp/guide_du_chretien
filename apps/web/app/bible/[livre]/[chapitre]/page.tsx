import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookFromSlug, bookNames, type BibleChapter } from '@gdc/shared';
import { Scripture } from '@/components/scripture';
import { getFavorites } from '@/lib/session';
import { bibleGet, placeHref, placeName } from '@/lib/bible';

type Props = {
  params: Promise<{ livre: string; chapitre: string }>;
  searchParams: Promise<{ verset?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { livre, chapitre } = await params;
  const book = bookFromSlug(livre);
  return book ? { title: `${bookNames[book]} ${chapitre}` } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { livre, chapitre } = await params;
  const { verset } = await searchParams;
  const book = bookFromSlug(livre);
  if (!book) notFound();
  const data = await bibleGet<BibleChapter>(`/${book}/${encodeURIComponent(chapitre)}`);
  // Le chapitre reste lisible même si les favoris ne répondent pas.
  const favorites = await getFavorites(`?book=${book}&chapter=${data.chapter}`).catch(() => []);
  return (
    <>
      <p className="small back"><Link href={`/bible/${livre}`}>{bookNames[book]}, tous les chapitres</Link></p>
      <article className="leaf scripture">
        <h1>{bookNames[book]} <span className="sr-only">{data.chapter}</span></h1>
        <Scripture
          key={`${book}${data.chapter}`} data={data} bookName={bookNames[book]!}
          target={Number(verset) || undefined} kept={favorites?.map((f) => f.verse) ?? null}
        />
        <p className="leaf-note">Louis Segond 1910</p>
      </article>
      <nav className="turn" aria-label="Changer de chapitre">
        {data.previous ? <Link className="button quiet" rel="prev" href={placeHref(data.previous)}>{placeName(data.previous)}</Link> : <span />}
        {data.next && <Link className="button" rel="next" href={placeHref(data.next)}>{placeName(data.next)}</Link>}
      </nav>
    </>
  );
}
