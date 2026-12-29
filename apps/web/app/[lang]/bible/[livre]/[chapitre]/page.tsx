import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookFromSlug, bookName, placeName, type BibleChapter } from '@gdc/shared';
import { Scripture } from '@/components/scripture';
import { getFavorites } from '@/lib/session';
import { bibleGet } from '@/lib/bible';
import { getT } from '@/lib/i18n';
import { localPath, placeHref } from '@/lib/paths';

type Props = {
  params: Promise<{ livre: string; chapitre: string }>;
  searchParams: Promise<{ verset?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await getT();
  const { livre, chapitre } = await params;
  const book = bookFromSlug(livre, lang);
  return book ? { title: `${bookName(book, lang)} ${chapitre}` } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, t } = await getT();
  const { livre, chapitre } = await params;
  const { verset } = await searchParams;
  const book = bookFromSlug(livre, lang);
  if (!book) notFound();
  const name = bookName(book, lang);
  const data = await bibleGet<BibleChapter>(`/${book}/${encodeURIComponent(chapitre)}`);
  // Le chapitre reste lisible même si les favoris ne répondent pas.
  const favorites = await getFavorites(`?book=${book}&chapter=${data.chapter}`).catch(() => []);
  return (
    <>
      <p className="small back"><Link href={localPath(`/bible/${livre}`, lang)}>{t.bible.allChapters(name)}</Link></p>
      <article className="leaf scripture">
        <h1>{name} <span className="sr-only">{data.chapter}</span></h1>
        <Scripture
          key={`${book}${data.chapter}`} data={data} bookName={name}
          target={Number(verset) || undefined} kept={favorites?.map((f) => f.verse) ?? null}
        />
        <p className="leaf-note">{t.bibleVersion}</p>
      </article>
      <nav className="turn" aria-label={t.bible.turn}>
        {data.previous ? <Link className="button quiet" rel="prev" href={placeHref(data.previous, lang)}>{placeName(data.previous, lang)}</Link> : <span />}
        {data.next && <Link className="button" rel="next" href={placeHref(data.next, lang)}>{placeName(data.next, lang)}</Link>}
      </nav>
    </>
  );
}
