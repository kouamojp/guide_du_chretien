import type { Metadata } from 'next';
import Link from 'next/link';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.notFound.title };
}

export default async function NotFound() {
  const { lang, t } = await getT();
  return (
    <main className="page">
      <div className="hero">
        <h1>{t.notFound.heading}</h1>
        <p className="intro">{t.notFound.text}</p>
        <Link className="button" href={localPath('/', lang)}>{t.notFound.home}</Link>
      </div>
    </main>
  );
}
