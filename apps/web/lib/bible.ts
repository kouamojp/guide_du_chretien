import 'server-only';
import { notFound } from 'next/navigation';
import { getT } from './i18n';

export async function bibleGet<T>(path: string): Promise<T> {
  const { lang } = await getT();
  const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/bible${path}`, {
    headers: { 'Accept-Language': lang },
    cache: 'no-store',
  });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`API : ${res.status}`);
  return res.json() as Promise<T>;
}
