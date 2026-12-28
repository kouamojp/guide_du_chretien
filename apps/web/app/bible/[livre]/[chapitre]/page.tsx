import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookFromSlug, bookNames, type BibleChapter } from '@gdc/shared';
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
  return (
    <>
      <p className="small back"><Link href={`/bible/${livre}`}>{bookNames[book]}, tous les chapitres</Link></p>
      <article className="leaf scripture">
        <h1>{bookNames[book]} <span className="sr-only">{data.chapter}</span></h1>
        <p>
          <span className="chapter" aria-hidden="true">{data.chapter}</span>
          {data.verses.map((v) => (
            <span key={v.verse} id={`v${v.verse}`} className={String(v.verse) === verset ? 'chosen' : undefined}>
              <sup>{v.verse}</sup>{v.text}{' '}
            </span>
          ))}
        </p>
        <p className="leaf-note">Louis Segond 1910</p>
      </article>
      <nav className="turn" aria-label="Changer de chapitre">
        {data.previous ? <Link className="button quiet" rel="prev" href={placeHref(data.previous)}>{placeName(data.previous)}</Link> : <span />}
        {data.next && <Link className="button" rel="next" href={placeHref(data.next)}>{placeName(data.next)}</Link>}
      </nav>
    </>
  );
}
