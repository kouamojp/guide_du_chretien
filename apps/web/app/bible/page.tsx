import Link from 'next/link';
import { bookNames, bookSlug, type BibleBook } from '@gdc/shared';
import { BibleSearchForm } from '@/components/bible-search';
import { bibleGet } from '@/lib/bible';

export default async function Page() {
  const books = await bibleGet<BibleBook[]>('');
  const split = books.findIndex((b) => b.book === 'MAT');
  return (
    <>
      <h1 className="admin-title">La Bible</h1>
      <BibleSearchForm />
      {[['Ancien Testament', books.slice(0, split)], ['Nouveau Testament', books.slice(split)]].map(([title, list]) => (
        <section key={title as string} className="testament">
          <h2>{title as string}</h2>
          <ul className="books">
            {(list as BibleBook[]).map(({ book }) => (
              <li key={book}><Link href={`/bible/${bookSlug(book)}`} prefetch={false}>{bookNames[book]}</Link></li>
            ))}
          </ul>
        </section>
      ))}
      <p className="small">Louis Segond 1910, domaine public.</p>
    </>
  );
}
