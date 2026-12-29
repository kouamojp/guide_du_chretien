import Link from 'next/link';
import { bookName, bookSlug, type BibleBook } from '@gdc/shared';
import { BibleSearchForm } from '@/components/bible-search';
import { bibleGet } from '@/lib/bible';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';

export default async function Page() {
  const { lang, t } = await getT();
  const books = await bibleGet<BibleBook[]>('');
  const split = books.findIndex((b) => b.book === 'MAT');
  return (
    <>
      <h1 className="admin-title">{t.bible.title}</h1>
      <BibleSearchForm />
      {[[t.bible.old, books.slice(0, split)], [t.bible.new, books.slice(split)]].map(([title, list]) => (
        <section key={title as string} className="testament">
          <h2>{title as string}</h2>
          <ul className="books">
            {(list as BibleBook[]).map(({ book }) => (
              <li key={book}><Link href={localPath(`/bible/${bookSlug(book, lang)}`, lang)} prefetch={false}>{bookName(book, lang)}</Link></li>
            ))}
          </ul>
        </section>
      ))}
      <p className="small">{t.bible.source}</p>
    </>
  );
}
