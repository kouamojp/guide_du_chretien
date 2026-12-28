import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: { default: 'La Bible', template: '%s | Le Guide du Chrétien' },
  description: 'Lire et chercher dans la Bible Louis Segond 1910.',
};

export default function BibleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page bible">
      <SiteHeader current="bible" />
      <main>{children}</main>
    </div>
  );
}
