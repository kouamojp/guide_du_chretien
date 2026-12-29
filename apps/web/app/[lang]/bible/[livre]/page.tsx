import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookFromSlug, bookName, type BibleBook } from '@gdc/shared';
import { bibleGet } from '@/lib/bible';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';

type Props = { params: Promise<{ livre: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await getT();
  const book = bookFromSlug((await params).livre, lang);
  return book ? { title: bookName(book, lang) } : {};
}

export default async function Page({ params }: Props) {
  const { lang, t } = await getT();
  const { livre } = await params;
  const book = (await bibleGet<BibleBook[]>('')).find((b) => b.book === bookFromSlug(livre, lang));
  if (!book) notFound();
  return (
    <>
      <p className="small back"><Link href={localPath('/bible', lang)}>{t.bible.allBooks}</Link></p>
      <h1 className="admin-title">{bookName(book.book, lang)}</h1>
      <h2 className="chapters-title">{t.bible.chooseChapter}</h2>
      <ol className="chapters">
        {Array.from({ length: book.chapters }, (_, i) => (
          <li key={i}><Link href={localPath(`/bible/${livre}/${i + 1}`, lang)} prefetch={false} aria-label={t.bible.chapter(i + 1)}>{i + 1}</Link></li>
        ))}
      </ol>
    </>
  );
}
