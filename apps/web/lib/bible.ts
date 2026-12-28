import 'server-only';
import { notFound } from 'next/navigation';
import { bookNames, bookSlug, type BiblePlace } from '@gdc/shared';

export async function bibleGet<T>(path: string): Promise<T> {
  const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/bible${path}`, { cache: 'no-store' });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`API : ${res.status}`);
  return res.json() as Promise<T>;
}

export const placeName = (p: BiblePlace) => `${bookNames[p.book] ?? p.book} ${p.chapter}${p.verse ? `:${p.verse}` : ''}`;
export const placeHref = (p: BiblePlace) =>
  `/bible/${bookSlug(p.book)}/${p.chapter}${p.verse ? `?verset=${p.verse}#v${p.verse}` : ''}`;
