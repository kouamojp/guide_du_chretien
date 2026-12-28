import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookFromSlug, bookNames, type BibleBook } from '@gdc/shared';
import { bibleGet } from '@/lib/bible';

type Props = { params: Promise<{ livre: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: bookNames[bookFromSlug((await params).livre) ?? ''] };
}

export default async function Page({ params }: Props) {
  const { livre } = await params;
  const book = (await bibleGet<BibleBook[]>('')).find((b) => b.book === bookFromSlug(livre));
  if (!book) notFound();
  return (
    <>
      <p className="small back"><Link href="/bible">Tous les livres</Link></p>
      <h1 className="admin-title">{bookNames[book.book]}</h1>
      <h2 className="chapters-title">Choisir un chapitre</h2>
      <ol className="chapters">
        {Array.from({ length: book.chapters }, (_, i) => (
          <li key={i}><Link href={`/bible/${livre}/${i + 1}`} prefetch={false} aria-label={`Chapitre ${i + 1}`}>{i + 1}</Link></li>
        ))}
      </ol>
    </>
  );
}
