import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { getT } from '@/lib/i18n';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: { default: t.bible.title, template: `%s | ${t.brand}` }, description: t.bible.description };
}

export default async function BibleLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <div className="page bible">
      <SiteHeader current="bible" />
      <main>
        {t.frenchOnly.bible && <p className="small">{t.frenchOnly.bible}</p>}
        {children}
      </main>
    </div>
  );
}
